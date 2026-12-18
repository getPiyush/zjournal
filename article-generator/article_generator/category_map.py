"""Loads a websites-by-category input file (see websites_by_category.json) into a flat list.

Unlike the free-form `--websites` string, every site here already carries a known category,
so articles scraped from it are tagged with that category directly instead of being run
through the keyword classifier in categorize.py.

Sites that turn out to be non-navigable (fetch failure, blocked by robots.txt, etc.) get an
`"invalid": true` property written back onto their entry after a run (see update_site_status),
so future runs can skip the wasted request by default.
"""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, List, Optional, Set
from urllib.parse import urlparse


@dataclass
class CategorySite:
    category_id: str
    name: str
    url: str
    invalid: bool = False


MAX_PROBLEMS = 20


def websites_file_problems(payload: Any) -> List[Dict[str, str]]:
    """Everything wrong with a parsed websites-by-category file, as [{"key", "message"}] where
    `key` says where (e.g. "categories[2].websites[0].url"); empty when it's valid. Stricter than
    load_categorized_websites, which skips bad entries: a file uploaded from the admin page is
    checked in full, so a typo is reported instead of silently browsing fewer sites."""
    problems: List[Dict[str, str]] = []

    def problem(key: str, message: str) -> None:
        problems.append({"key": key, "message": f"{key}: {message}" if key else message})

    if not isinstance(payload, dict):
        problem("", 'The file must be a JSON object like {"categories": [...]}')
        return problems
    if "categories" not in payload:
        hint = " (this looks like an articles file, not a websites file)" if "articles" in payload else ""
        problem("", f'The file has no "categories" list{hint}')
        return problems
    categories = payload["categories"]
    if not isinstance(categories, list):
        problem("categories", "must be a list")
        return problems
    if not categories:
        problem("categories", "is empty: add at least one category")

    seen_categories: Set[str] = set()
    seen_urls: Dict[str, str] = {}
    for i, entry in enumerate(categories):
        where = f"categories[{i}]"
        if not isinstance(entry, dict):
            problem(where, 'must be an object like {"categoryId": "...", "websites": [...]}')
            continue

        category_id = entry.get("categoryId")
        if not isinstance(category_id, str) or not category_id.strip():
            problem(f"{where}.categoryId", "is missing or empty")
        elif "," in category_id:
            problem(f"{where}.categoryId", f"{category_id!r} can't contain a comma (--categories is comma-separated)")
        elif category_id.strip() in seen_categories:
            problem(f"{where}.categoryId", f"{category_id!r} is listed more than once")
        else:
            seen_categories.add(category_id.strip())

        websites = entry.get("websites")
        if not isinstance(websites, list):
            problem(f"{where}.websites", "is missing or isn't a list")
            continue
        if not websites:
            problem(f"{where}.websites", "is empty: add at least one website")

        for j, site in enumerate(websites):
            at = f"{where}.websites[{j}]"
            if not isinstance(site, dict):
                problem(at, 'must be an object like {"name": "...", "url": "https://..."}')
                continue
            url = site.get("url")
            if not isinstance(url, str) or not url.strip():
                problem(f"{at}.url", "is missing or empty")
            else:
                parsed = urlparse(url.strip())
                if parsed.scheme not in ("http", "https") or not parsed.netloc:
                    problem(f"{at}.url", f"{url!r} isn't an http(s) URL")
                elif url.strip() in seen_urls:
                    problem(f"{at}.url", f"{url!r} is already listed at {seen_urls[url.strip()]}")
                else:
                    seen_urls[url.strip()] = at
            if "name" in site and (not isinstance(site["name"], str) or not site["name"].strip()):
                problem(f"{at}.name", "must be a non-empty string when given")
            if "invalid" in site and not isinstance(site["invalid"], bool):
                problem(f"{at}.invalid", "must be true or false")

    return problems[:MAX_PROBLEMS]


def load_categorized_websites(
    path: Path,
    only_categories: Optional[List[str]] = None,
    sites_per_category: Optional[int] = None,
    include_invalid: bool = False,
) -> List[CategorySite]:
    payload = json.loads(Path(path).read_text())
    wanted = {c.strip() for c in only_categories} if only_categories else None

    sites: List[CategorySite] = []
    for entry in payload.get("categories", []):
        category_id = entry.get("categoryId")
        if not category_id:
            continue
        if wanted and category_id not in wanted:
            continue

        usable = []
        for site in entry.get("websites", []):
            url = site.get("url")
            if not url:
                continue
            invalid = bool(site.get("invalid", False))
            if invalid and not include_invalid:
                continue
            usable.append(CategorySite(category_id=category_id, name=site.get("name", url), url=url, invalid=invalid))

        if sites_per_category is not None:
            usable = usable[:sites_per_category]
        sites.extend(usable)

    return sites


def count_invalid(path: Path, only_categories: Optional[List[str]] = None) -> int:
    """Counts sites already marked invalid, matching the given category filter."""
    payload = json.loads(Path(path).read_text())
    wanted = {c.strip() for c in only_categories} if only_categories else None
    count = 0
    for entry in payload.get("categories", []):
        if wanted and entry.get("categoryId") not in wanted:
            continue
        count += sum(1 for site in entry.get("websites", []) if site.get("invalid"))
    return count


def update_site_status(path: Path, invalid_urls: Set[str], valid_urls: Set[str]) -> int:
    """Marks sites as invalid/valid in-place in a websites-by-category file.

    `invalid_urls` are homepages that couldn't be browsed this run (robots.txt disallowed,
    fetch failure, etc.) and get `"invalid": true` added. `valid_urls` are homepages that
    succeeded — if one was previously marked invalid, the flag is cleared (sites can come
    back online). Returns the number of entries changed; the file is only rewritten if
    something actually changed.
    """
    payload = json.loads(Path(path).read_text())
    changed = 0

    for entry in payload.get("categories", []):
        for site in entry.get("websites", []):
            url = site.get("url")
            if not url:
                continue
            if url in invalid_urls and not site.get("invalid"):
                site["invalid"] = True
                changed += 1
            elif url in valid_urls and site.get("invalid"):
                del site["invalid"]
                changed += 1

    if changed:
        Path(path).write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n")

    return changed
