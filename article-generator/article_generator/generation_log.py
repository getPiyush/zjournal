"""A record of every generate run: when it ran and which articles it created, by category.

`--log-file` (default ./generation_log.json) holds one entry per run, newest last:

    {"runs": [{"ranAt": "2026-10-28T09:15:02+05:30", "date": "2026-10-28",
               "target": "generated_articles.json",
               "articles": [{"id": "...", "title": "...", "category": "Space",
                             "sourceUrl": "https://..."}]}]}

`date` is the local calendar day of the run, so the admin page's drilldown groups runs the way
the person running them would. A run that found nothing new is still recorded, with no articles.

Runs from before this log existed can be filled in from an articles file, dated by each
article's `updatedAt` (when the generator built it):

    python -m article_generator.generation_log --backfill generated_articles.json
"""

from __future__ import annotations

import argparse
import json
import sys
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence

from .dedupe import extract_urls_from_articles

DEFAULT_LOG_FILE = Path("generation_log.json")
UNCATEGORIZED = "Uncategorized"


def load_runs(path: Path) -> List[Dict[str, Any]]:
    if not path.exists():
        return []
    try:
        runs = json.loads(path.read_text()).get("runs", [])
    except (OSError, ValueError, AttributeError):
        return []
    return [run for run in runs if isinstance(run, dict) and isinstance(run.get("date"), str)]


def save_runs(path: Path, runs: List[Dict[str, Any]]) -> None:
    path.write_text(json.dumps({"runs": runs}, indent=2, ensure_ascii=False) + "\n")


def article_entry(article: dict) -> Dict[str, Any]:
    urls = sorted(extract_urls_from_articles([article]))
    return {
        "id": str(article.get("id", "")),
        "title": str(article.get("title", "")),
        "category": article.get("categryId") or UNCATEGORIZED,
        "sourceUrl": urls[0] if urls else None,
    }


def record_run(path: Path, articles: List[dict], target: Optional[Path], when: Optional[datetime] = None) -> None:
    """Appends one run, with the articles it created, to the log at `path`."""
    when = when or datetime.now()
    if when.tzinfo is None:
        when = when.astimezone()
    runs = load_runs(path)
    runs.append({
        "ranAt": when.isoformat(timespec="seconds"),
        "date": when.date().isoformat(),
        "target": str(target) if target else None,
        "articles": [article_entry(a) for a in articles],
    })
    save_runs(path, runs)


def summarize(runs: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """One row per date, newest first: how many runs, how many articles, and per category."""
    by_date: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    for run in runs:
        by_date[run["date"]].append(run)

    rows = []
    for date in sorted(by_date, reverse=True):
        categories: Counter = Counter()
        for run in by_date[date]:
            categories.update(a.get("category") or UNCATEGORIZED for a in run.get("articles", []))
        rows.append({
            "date": date,
            "runs": len(by_date[date]),
            "articles": sum(categories.values()),
            "categories": [{"category": c, "count": n} for c, n in sorted(categories.items(), key=lambda i: (-i[1], i[0]))],
        })
    return rows


def articles_on(runs: List[Dict[str, Any]], date: str) -> Optional[Dict[str, Any]]:
    """Every article generated on `date`, grouped by category; None if nothing ran that day."""
    day = [run for run in runs if run["date"] == date]
    if not day:
        return None

    by_category: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    for run in day:
        for article in run.get("articles", []):
            by_category[article.get("category") or UNCATEGORIZED].append(
                {**article, "ranAt": run.get("ranAt"), "target": run.get("target")}
            )
    return {
        "date": date,
        "runs": len(day),
        "categories": [
            {"category": c, "articles": by_category[c]}
            for c in sorted(by_category, key=lambda c: (-len(by_category[c]), c))
        ],
    }


def backfill(path: Path, articles_file: Path) -> int:
    """Adds a run per `updatedAt` day for articles in `articles_file` the log doesn't have yet."""
    runs = load_runs(path)
    logged = {a.get("id") for run in runs for a in run.get("articles", [])}
    articles = json.loads(articles_file.read_text()).get("articles", [])

    by_date: Dict[str, List[dict]] = defaultdict(list)
    for article in articles:
        stamp = str(article.get("updatedAt", ""))
        if article.get("id") in logged or len(stamp) < 10:
            continue
        by_date[stamp[:10]].append(article)

    for date in sorted(by_date):
        runs.append({
            "ranAt": None,
            "date": date,
            "target": str(articles_file),
            "backfilled": True,
            "articles": [article_entry(a) for a in by_date[date]],
        })
    runs.sort(key=lambda run: run["date"])
    save_runs(path, runs)
    return sum(len(a) for a in by_date.values())


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = argparse.ArgumentParser(
        prog="article-generator-log",
        description="Fill the generation log in from an existing articles file.",
    )
    parser.add_argument("--backfill", type=Path, required=True, help="Articles file to backfill from, e.g. generated_articles.json.")
    parser.add_argument("--log-file", type=Path, default=DEFAULT_LOG_FILE, help="The generation log (default: ./generation_log.json).")
    args = parser.parse_args(argv)

    if not args.backfill.exists():
        print(f"{args.backfill} does not exist.", file=sys.stderr)
        return 1
    added = backfill(args.log_file, args.backfill)
    print(f"Backfilled {added} article(s) into {args.log_file}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
