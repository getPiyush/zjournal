"""Checks a run request's options against the spec (the allowlist) and turns them into the
argument list the command is run with.

An option is passed to the command only when it's set: a non-empty string or path, a number, a
true boolean, or a non-empty list. Everything else is left to the command's own default, so the
argv (and the page's command preview) only shows what the admin actually chose.

Values are passed as `--flag=value` rather than `--flag value`, so a value that starts with `-`
can't be mistaken for another flag.
"""

from __future__ import annotations

import math
import re
from pathlib import Path
from typing import Any, Dict, List

# article-generator/article_generator/server/validation.py
GENERATOR_DIR = Path(__file__).resolve().parents[2]
REPO_ROOT = GENERATOR_DIR.parent

_CONTROL_CHARS = re.compile(r"[\x00-\x08\x0b-\x1f\x7f]")


def is_set(value: Any) -> bool:
    if value is None or value is False:
        return False
    if isinstance(value, str):
        return value.strip() != ""
    if isinstance(value, list):
        return len(value) > 0
    return True


def resolve_path(value: str) -> Path:
    """Where a path option points: relative paths are relative to article-generator/, the
    directory every command runs in."""
    return (GENERATOR_DIR / value.strip()).resolve()


def path_problem(text: str) -> str | None:
    """Why a path option's value can't be used, or None: it must be a .json file in the repo."""
    resolved = resolve_path(text)
    if not resolved.is_relative_to(REPO_ROOT):
        return "must be inside the zJournal repository"
    if resolved.suffix != ".json":
        return "must be a .json file"
    return None


def _type_error(option: Dict[str, Any], value: Any) -> str | None:
    kind = option["type"]
    if kind == "boolean":
        return None if isinstance(value, bool) else "must be true or false"

    if kind in ("string", "path"):
        if not isinstance(value, str):
            return "must be a string"
        text = value.strip()
        if _CONTROL_CHARS.search(text) or ("\n" in text and not option.get("multiline")):
            return "contains characters that aren't allowed"
        if option.get("pattern") and not re.fullmatch(option["pattern"], text):
            return option.get("patternHint") or f"must match {option['pattern']}"
        if kind == "path":
            return path_problem(text)
        return None

    if kind in ("integer", "number"):
        is_number = isinstance(value, int) or (kind == "number" and isinstance(value, float))
        if isinstance(value, bool) or not is_number or not math.isfinite(value):
            return "must be a whole number" if kind == "integer" else "must be a number"
        if "min" in option and value < option["min"]:
            return f"must be at least {option['min']}"
        return None

    if kind == "enum":
        return None if value in option["choices"] else f"must be one of {', '.join(option['choices'])}"

    if kind == "multiEnum":
        if not isinstance(value, list) or not all(v in option["choices"] for v in value):
            return f"must be a list of {', '.join(option['choices'])}"
        if len(set(value)) != len(value):
            return "lists the same value more than once"
        return None

    return f"has an unsupported type {kind!r}"


def validate(command: Dict[str, Any], values: Any) -> List[Dict[str, Any]]:
    """Returns a list of {"key", "message"} errors; empty when the options can be run."""
    if not isinstance(values, dict):
        return [{"key": None, "message": "options must be an object"}]

    options = {option["key"]: option for option in command["options"]}
    errors: List[Dict[str, Any]] = []

    for key in values:
        if key not in options:
            errors.append({"key": key, "message": f"Unknown option {key!r}"})

    present = {key for key, value in values.items() if key in options and is_set(value)}

    for key, option in options.items():
        flag = option["flag"]
        if key not in present:
            if option["required"]:
                errors.append({"key": key, "message": f"{flag} is required"})
            continue
        problem = _type_error(option, values[key])
        if problem:
            errors.append({"key": key, "message": f"{flag} {problem}"})
            continue
        for needed in option.get("requires", []):
            if needed not in present:
                errors.append({"key": key, "message": f"{flag} needs {options[needed]['flag']}"})
        for clash in option.get("conflicts", []):
            if clash in present:
                errors.append({"key": key, "message": f"{flag} can't be used with {options[clash]['flag']}"})

    for group in command.get("exactlyOne", []):
        chosen = [key for key in group if key in present]
        if len(chosen) != 1:
            flags = " or ".join(options[key]["flag"] for key in group)
            message = f"Set one of {flags}" if not chosen else f"Set only one of {flags}"
            errors.append({"key": group[0], "message": message})

    return errors


def format_value(value: Any) -> str:
    # Matches JavaScript's String(n) for the values the form can produce, so the page's preview
    # spells numbers the same way (2.0 -> "2", 0.5 -> "0.5").
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    if isinstance(value, str):
        return value.strip()
    return str(value)


def to_argv(command: Dict[str, Any], values: Dict[str, Any]) -> List[str]:
    """The command's arguments, in spec order. Assumes `validate` passed."""
    argv: List[str] = []
    for option in command["options"]:
        value = values.get(option["key"])
        if not is_set(value):
            continue
        if option["type"] == "boolean":
            argv.append(option["flag"])
        elif option["type"] == "multiEnum":
            argv.extend([option["flag"], *value])
        else:
            argv.append(f"{option['flag']}={format_value(value)}")
    return argv
