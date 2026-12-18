"""The option spec the admin panel's Article Generator page renders its form from, and the
allowlist the server validates run requests against.

It's derived from the commands' own argparse parsers, so the CLI stays the single source of
truth: a new flag shows up in the UI (and becomes runnable) without touching this file, as long
as its type is one of the ones `_option_type` understands. `_OVERRIDES` only adds what argparse
can't express — friendlier labels, minimum values, and which options depend on each other.
"""

from __future__ import annotations

import argparse
from pathlib import Path
from typing import Any, Callable, Dict, List

from .. import cli, migrate, sync_db

# How the page's command preview spells the invocation (relative to the repo root).
INVOCATION = {"cwd": "article-generator", "python": ".venv/bin/python"}

# id -> (module run with `python -m`, label, parser factory)
_COMMANDS: Dict[str, tuple] = {
    "generate": ("article_generator", "Generate articles", cli.build_parser),
    "migrate": ("article_generator.migrate", "Migrate into db.json", migrate.build_parser),
    "sync": ("article_generator.sync_db", "Sync backends", sync_db.build_parser),
}

# Per command: option overrides keyed by argparse dest, plus "exactlyOne" groups.
_OVERRIDES: Dict[str, Dict[str, Any]] = {
    "generate": {
        "exactlyOne": [["websites", "categories_file"]],
        "options": {
            "websites": {"multiline": True},
            "categories": {"requires": ["categories_file"]},
            "sites_per_category": {"min": 1, "requires": ["categories_file"]},
            "retry_invalid": {"requires": ["categories_file"]},
            "db": {"label": "Database (db.json)"},
            "append": {"label": "Append into database", "requires": ["db"]},
            "output": {"conflicts": ["append"]},
            "author": {"label": "Fallback author"},
            "max_per_site": {"min": 1},
            "workers": {"min": 1},
            "delay": {"label": "Delay (seconds)", "min": 0},
            "no_dedupe": {"label": "Disable duplicate avoidance"},
            "log_file": {"label": "Generation log"},
        },
    },
    "migrate": {
        "options": {
            "db": {"label": "Database (db.json)"},
            "input": {"label": "Input batch"},
            "template_shape": {
                "pattern": r"1(,[1-9][0-9]*)*",
                "patternHint": "Comma-separated row widths starting with 1, e.g. 1,1,2,3",
            },
        },
    },
    "sync": {
        "options": {
            "source": {"choices": list(sync_db.KNOWN_BACKENDS)},
            "targets": {"choices": list(sync_db.KNOWN_BACKENDS)},
        },
    },
}


def _flag(action: argparse.Action) -> str:
    longs = [s for s in action.option_strings if s.startswith("--")]
    return max(longs or action.option_strings, key=len)


def _label(flag: str) -> str:
    words = flag.lstrip("-").replace("-", " ")
    return words[:1].upper() + words[1:]


def _option_type(action: argparse.Action, choices) -> str:
    if isinstance(action, argparse._StoreTrueAction):
        return "boolean"
    if action.nargs in ("+", "*"):
        if choices:
            return "multiEnum"
    elif choices:
        return "enum"
    elif action.type is int:
        return "integer"
    elif action.type is float:
        return "number"
    elif action.type is Path:
        return "path"
    elif action.type is None:
        return "string"
    raise ValueError(f"{_flag(action)}: no UI control for this kind of option; add one to spec.py")


def _default(value: Any) -> Any:
    if isinstance(value, Path):
        return str(value)
    if isinstance(value, (list, tuple)):
        return list(value)
    return value


def _command_spec(command_id: str) -> Dict[str, Any]:
    module, label, build_parser = _COMMANDS[command_id]
    parser: argparse.ArgumentParser = build_parser()
    overrides = _OVERRIDES.get(command_id, {})
    option_overrides = overrides.get("options", {})

    options: List[Dict[str, Any]] = []
    for action in parser._actions:
        if isinstance(action, argparse._HelpAction):
            continue
        extra = dict(option_overrides.get(action.dest, {}))
        choices = extra.pop("choices", None) or (list(action.choices) if action.choices else None)
        flag = _flag(action)
        option: Dict[str, Any] = {
            "key": action.dest,
            "flag": flag,
            "type": _option_type(action, choices),
            "label": extra.pop("label", _label(flag)),
            "description": action.help or "",
            "default": _default(action.default),
            "required": bool(action.required),
        }
        if choices:
            option["choices"] = choices
        option.update(extra)
        options.append(option)

    return {
        "id": command_id,
        "label": label,
        "description": parser.description or "",
        "module": module,
        "exactlyOne": overrides.get("exactlyOne", []),
        "options": options,
    }


def build_spec() -> Dict[str, Any]:
    return {"invocation": INVOCATION, "commands": [_command_spec(c) for c in _COMMANDS]}


def find_command(spec: Dict[str, Any], command_id: Any) -> Dict[str, Any] | None:
    return next((c for c in spec["commands"] if c["id"] == command_id), None)
