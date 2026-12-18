"""Runs the article-generator commands for the server, one at a time, and keeps their logs.

Each run is the real CLI in a child process (`python -m <module> <argv>`, never through a shell),
started in article-generator/ like the documented commands. Only one runs at a time because the
commands rewrite shared files (seen_urls.json, the categories file, db.json). Runs are kept in
memory, newest last, so the admin page can poll a run's log while it's going.
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
import threading
import time
import uuid
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional

from .validation import GENERATOR_DIR, REPO_ROOT

_KEEP_RUNS = 20


class RunInProgress(Exception):
    pass


def read_articles(path: Optional[Path]) -> Dict[str, str]:
    """id -> title for every article in a generated_articles.json / db.json file."""
    if path is None or not path.exists():
        return {}
    try:
        articles = json.loads(path.read_text()).get("articles", [])
    except (OSError, ValueError, AttributeError):
        return {}
    return {str(a.get("id")): str(a.get("title", "")) for a in articles if isinstance(a, dict)}


def backend_of(path: Path) -> Optional[str]:
    """"node" for server/node/db.json, etc.; None for any other file."""
    parts = path.relative_to(REPO_ROOT).parts if path.is_relative_to(REPO_ROOT) else ()
    return parts[1] if len(parts) == 3 and parts[0] == "server" and parts[2] == "db.json" else None


@dataclass
class Run:
    id: str
    command: str
    argv: List[str]
    target: Optional[Path]
    before: Dict[str, str]
    started_at: float = field(default_factory=time.time)
    finished_at: Optional[float] = None
    exit_code: Optional[int] = None
    error: Optional[str] = None
    log: List[Dict[str, str]] = field(default_factory=list)
    created: Optional[Dict[str, Any]] = None

    @property
    def status(self) -> str:
        if self.finished_at is None:
            return "running"
        return "succeeded" if self.exit_code == 0 else "failed"

    def to_json(self, since: int = 0) -> Dict[str, Any]:
        end = self.finished_at or time.time()
        return {
            "id": self.id,
            "command": self.command,
            "argv": self.argv,
            "status": self.status,
            "exitCode": self.exit_code,
            "error": self.error,
            "startedAt": int(self.started_at * 1000),
            "durationMs": int((end - self.started_at) * 1000),
            "log": self.log[since:],
            "nextSince": len(self.log),
            "created": self.created,
        }


class RunManager:
    def __init__(self, python: str = sys.executable, popen: Callable[..., Any] = subprocess.Popen):
        self._python = python
        self._popen = popen
        self._lock = threading.Lock()
        self._runs: Dict[str, Run] = {}

    def snapshot(self, run_id: str, since: int = 0) -> Optional[Dict[str, Any]]:
        """The run as JSON, with its log from line `since` on; None for an unknown id."""
        with self._lock:
            run = self._runs.get(run_id)
            return run.to_json(since) if run else None

    def start(self, command: str, module: str, argv: List[str], target: Optional[Path] = None) -> Run:
        """Starts `python -m module *argv`. `target` is the articles file the run writes, if any;
        it's compared before and after to report which articles the run created."""
        with self._lock:
            if any(run.finished_at is None for run in self._runs.values()):
                raise RunInProgress()
            run = Run(id=uuid.uuid4().hex, command=command, argv=argv, target=target, before=read_articles(target))
            self._runs[run.id] = run
            for old in list(self._runs)[:-_KEEP_RUNS]:
                del self._runs[old]

        try:
            process = self._popen(
                [self._python, "-m", module, *argv],
                cwd=GENERATOR_DIR,
                # Nothing to type into: without this, a command that prompts would hang the run.
                stdin=subprocess.DEVNULL,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                bufsize=1,
                env={**os.environ, "PYTHONUNBUFFERED": "1"},
            )
        except OSError as err:
            self._finish(run, None, str(err))
            return run

        readers = [
            threading.Thread(target=self._read, args=(run, process.stdout, "stdout"), daemon=True),
            threading.Thread(target=self._read, args=(run, process.stderr, "stderr"), daemon=True),
        ]
        for reader in readers:
            reader.start()

        def wait():
            code = process.wait()
            for reader in readers:
                reader.join()
            self._finish(run, code)

        threading.Thread(target=wait, daemon=True).start()
        return run

    def _read(self, run: Run, stream, name: str) -> None:
        for line in stream:
            with self._lock:
                run.log.append({"stream": name, "text": line.rstrip("\n")})
        stream.close()

    def _finish(self, run: Run, code: Optional[int], error: Optional[str] = None) -> None:
        created = None
        if code == 0 and run.target is not None:
            after = read_articles(run.target)
            new_ids = [i for i in after if i not in run.before]
            created = {
                "path": str(run.target.relative_to(REPO_ROOT)) if run.target.is_relative_to(REPO_ROOT) else str(run.target),
                "backend": backend_of(run.target),
                "articles": [{"id": i, "title": after[i]} for i in new_ids],
            }
        with self._lock:
            run.created = created
            run.exit_code = code if code is not None else -1
            run.error = error
            run.finished_at = time.time()
