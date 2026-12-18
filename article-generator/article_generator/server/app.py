"""HTTP API behind the admin panel's Article Generator page.

    GET  /generator/options          the option spec (see spec.py)
    POST /generator/runs             {"command": "generate", "options": {...}} -> 202 + the run
    GET  /generator/runs/{id}?since= the run's status, plus log lines from index `since` on
    GET  /generator/history          one row per date generate ran: runs, articles, per category
    GET  /generator/history/{date}   the articles generated that date (YYYY-MM-DD), by category
    POST /generator/websites-file    {"filename", "data"}: saves an uploaded websites-by-category
                                     file under article-generator/uploads/ for --categories-file,
                                     and answers with its saved path and its categories' sites

Plain JSON (no ezjData envelope: this isn't one of the db.json API backends). Errors are
`{"error": {"code", "message"}}` like the backends', with `details` for invalid options.
"""

from __future__ import annotations

import json
import os
import re
from pathlib import Path
from typing import Any, Dict, Optional

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from starlette.middleware.cors import CORSMiddleware

from ..category_map import websites_file_problems
from ..generation_log import DEFAULT_LOG_FILE, articles_on, load_runs, summarize
from .auth import AdminAuthMiddleware
from .runner import RunInProgress, RunManager, backend_of
from .spec import build_spec, find_command
from .validation import GENERATOR_DIR, REPO_ROOT, is_set, resolve_path, to_argv, validate

_DATE = re.compile(r"\d{4}-\d{2}-\d{2}")
# Uploaded websites-by-category files are kept here (not committed), so the CLI can be pointed at
# them with --categories-file like any other file. Runs update their "invalid" flags in place.
DEFAULT_UPLOADS_DIR = GENERATOR_DIR / "uploads"
MAX_UPLOAD_BYTES = 1_000_000
_UNSAFE_NAME_CHARS = re.compile(r"[^A-Za-z0-9._-]+")


def upload_name(filename: str) -> str:
    """A safe file name for an upload: letters, digits, `.`, `_` and `-` only, ending in .json."""
    stem = Path(str(filename)).name
    stem = stem[:-5] if stem.lower().endswith(".json") else stem
    stem = _UNSAFE_NAME_CHARS.sub("_", stem).strip("._-")[:80]
    return f"{stem or 'websites'}.json"


def websites_categories(payload: dict) -> list:
    """The categories and sites of a websites-by-category file that passed websites_file_problems."""
    return [
        {
            "categoryId": entry["categoryId"].strip(),
            "websites": [
                {"name": site.get("name") or site["url"], "url": site["url"].strip(), "invalid": site.get("invalid", False)}
                for site in entry["websites"]
            ],
        }
        for entry in payload["categories"]
    ]


def _error(status: int, code: str, message: str, **extra) -> JSONResponse:
    return JSONResponse(status_code=status, content={"error": {"code": code, "message": message, **extra}})


def target_file(command_id: str, options: Dict[str, Any]) -> Optional[Path]:
    """The articles file a run writes, so the server can report what it created."""
    if command_id == "generate":
        if options.get("append"):
            return resolve_path(options["db"])
        output = options.get("output")
        return resolve_path(output if is_set(output) else "generated_articles.json")
    if command_id == "migrate" and not options.get("dry_run"):
        return resolve_path(options["db"])
    return None


def _with_location(article: Dict[str, Any]) -> Dict[str, Any]:
    """Swaps a logged article's `target` (as the CLI was given it) for the file's repo-relative
    path and, for a backend's db.json, the backend, so the page can link into the editor."""
    article = dict(article)
    target = article.pop("target", None)
    path = resolve_path(target) if target else None
    article["path"] = str(path.relative_to(REPO_ROOT)) if path and path.is_relative_to(REPO_ROOT) else target
    article["backend"] = backend_of(path) if path else None
    return article


def create_app(
    manager: Optional[RunManager] = None,
    auth_options: Optional[dict] = None,
    log_file: Optional[Path] = None,
    uploads_dir: Optional[Path] = None,
) -> FastAPI:
    manager = manager or RunManager()
    # The log a generate run writes by default; a run given another --log-file isn't shown.
    log_file = log_file or resolve_path(str(DEFAULT_LOG_FILE))
    uploads_dir = uploads_dir or DEFAULT_UPLOADS_DIR
    spec = build_spec()
    app = FastAPI(title="zJournal article generator", version="v1")

    # add_middleware() wraps what's already there, so CORS (added last) is outermost and its
    # headers reach 401/403 responses too.
    if auth_options:
        app.add_middleware(AdminAuthMiddleware, **auth_options)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["*"],
    )

    @app.get("/health")
    def health():
        return {"status": "ok"}

    @app.get("/generator/options")
    def options():
        return spec

    @app.post("/generator/runs")
    async def start_run(request: Request):
        try:
            body = await request.json()
        except ValueError:
            return _error(400, "INVALID_REQUEST", "Body must be JSON")
        if not isinstance(body, dict):
            return _error(400, "INVALID_REQUEST", "Body must be a JSON object")

        command = find_command(spec, body.get("command"))
        if command is None:
            return _error(400, "INVALID_REQUEST", f"Unknown command {body.get('command')!r}")

        values = body.get("options", {})
        errors = validate(command, values)
        if errors:
            return _error(400, "INVALID_OPTIONS", errors[0]["message"], details=errors)

        try:
            run = manager.start(
                command["id"], command["module"], to_argv(command, values), target_file(command["id"], values)
            )
        except RunInProgress:
            return _error(409, "RUN_IN_PROGRESS", "Another generator run is still going")
        return JSONResponse(status_code=202, content=manager.snapshot(run.id))

    @app.get("/generator/runs/{run_id}")
    def get_run(run_id: str, since: int = 0):
        snapshot = manager.snapshot(run_id, max(since, 0))
        if snapshot is None:
            return _error(404, "NOT_FOUND", "No run with that id")
        return snapshot

    @app.post("/generator/websites-file")
    async def upload_websites_file(request: Request):
        raw = await request.body()
        if len(raw) > MAX_UPLOAD_BYTES:
            return _error(413, "TOO_LARGE", f"Uploads are limited to {MAX_UPLOAD_BYTES // 1000} KB")
        try:
            body = json.loads(raw)
        except ValueError:
            return _error(400, "INVALID_REQUEST", "Body must be JSON")
        if not isinstance(body, dict) or not isinstance(body.get("filename"), str):
            return _error(400, "INVALID_REQUEST", 'Body must be {"filename": "...", "data": {...}}')

        if not body["filename"].lower().endswith(".json"):
            return _error(400, "INVALID_FILE", f"{body['filename']} isn't a .json file")
        # Checked in full before anything is written: a bad file is never saved.
        problems = websites_file_problems(body.get("data"))
        if problems:
            more = f" (and {len(problems) - 1} more)" if len(problems) > 1 else ""
            return _error(
                400, "INVALID_FILE",
                f"{body['filename']} isn't a valid websites-by-category file: {problems[0]['message']}{more}",
                details=problems,
            )

        name = upload_name(body["filename"])
        categories = websites_categories(body["data"])
        uploads_dir.mkdir(parents=True, exist_ok=True)
        saved = uploads_dir / name
        # The file as uploaded (not the trimmed view below), so it reads the same to the CLI.
        saved.write_text(json.dumps(body["data"], indent=2, ensure_ascii=False) + "\n")
        return {"path": os.path.relpath(saved, GENERATOR_DIR), "categories": categories}

    @app.get("/generator/history")
    def history():
        return {"dates": summarize(load_runs(log_file))}

    @app.get("/generator/history/{date}")
    def history_on(date: str):
        if not _DATE.fullmatch(date):
            return _error(400, "INVALID_REQUEST", "date must be YYYY-MM-DD")
        day = articles_on(load_runs(log_file), date)
        if day is None:
            return _error(404, "NOT_FOUND", "The generator didn't run on that date")
        for group in day["categories"]:
            group["articles"] = [_with_location(a) for a in group["articles"]]
        return day

    return app
