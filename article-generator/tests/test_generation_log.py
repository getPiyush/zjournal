"""Tests for the generation log (article_generator/generation_log.py)."""

import json
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from article_generator.generation_log import articles_on, backfill, load_runs, record_run, summarize


def article(id, category, url=None, updated="2026-10-27T00:38:21.686Z"):
    content = [{"componenType": "Paragraph", "data": f'Read <a target="_blank" href="{url}">{url}</a>'}] if url else []
    return {"id": id, "title": f"Title {id}", "categryId": category, "updatedAt": updated, "content": content}


IST = timezone(timedelta(hours=5, minutes=30))


class RecordRunTests(unittest.TestCase):
    def test_records_each_run_with_its_articles(self):
        with tempfile.TemporaryDirectory() as tmp:
            log = Path(tmp) / "log.json"
            record_run(log, [article("a", "Space", "https://x.com/a?b=1&amp;c=2")], Path("out.json"),
                       when=datetime(2026, 10, 28, 9, 15, tzinfo=IST))
            record_run(log, [], Path("out.json"), when=datetime(2026, 10, 28, 23, 0, tzinfo=IST))
            runs = load_runs(log)

        self.assertEqual(len(runs), 2)
        self.assertEqual(runs[0]["ranAt"], "2026-10-28T09:15:00+05:30")
        self.assertEqual(runs[0]["date"], "2026-10-28")
        self.assertEqual(runs[0]["target"], "out.json")
        self.assertEqual(runs[0]["articles"], [
            {"id": "a", "title": "Title a", "category": "Space", "sourceUrl": "https://x.com/a?b=1&c=2"},
        ])
        self.assertEqual(runs[1]["articles"], [])

    def test_unreadable_log_starts_over(self):
        with tempfile.TemporaryDirectory() as tmp:
            log = Path(tmp) / "log.json"
            log.write_text("not json")
            self.assertEqual(load_runs(log), [])
            record_run(log, [article("a", None)], None)
            self.assertEqual(load_runs(log)[0]["articles"][0]["category"], "Uncategorized")


class DrilldownTests(unittest.TestCase):
    runs = [
        {"date": "2026-10-27", "ranAt": "r1", "target": "a.json",
         "articles": [{"id": "1", "category": "Space"}, {"id": "2", "category": "Art"}]},
        {"date": "2026-10-28", "ranAt": "r2", "target": "a.json",
         "articles": [{"id": "3", "category": "Space"}]},
        {"date": "2026-10-28", "ranAt": "r3", "target": "b.json",
         "articles": [{"id": "4", "category": "Space"}, {"id": "5", "category": "Art"}, {"id": "6", "category": "Code"}]},
        {"date": "2026-10-29", "ranAt": "r4", "target": "a.json", "articles": []},
    ]

    def test_summarize_one_row_per_date_newest_first(self):
        rows = summarize(self.runs)
        self.assertEqual([r["date"] for r in rows], ["2026-10-29", "2026-10-28", "2026-10-27"])
        self.assertEqual(rows[0], {"date": "2026-10-29", "runs": 1, "articles": 0, "categories": []})
        self.assertEqual(rows[1]["runs"], 2)
        self.assertEqual(rows[1]["articles"], 4)
        self.assertEqual(rows[1]["categories"], [
            {"category": "Space", "count": 2}, {"category": "Art", "count": 1}, {"category": "Code", "count": 1},
        ])

    def test_articles_on_a_date_by_category(self):
        day = articles_on(self.runs, "2026-10-28")
        self.assertEqual(day["runs"], 2)
        self.assertEqual([g["category"] for g in day["categories"]], ["Space", "Art", "Code"])
        self.assertEqual(day["categories"][0]["articles"], [
            {"id": "3", "category": "Space", "ranAt": "r2", "target": "a.json"},
            {"id": "4", "category": "Space", "ranAt": "r3", "target": "b.json"},
        ])
        self.assertIsNone(articles_on(self.runs, "2026-01-01"))


class BackfillTests(unittest.TestCase):
    def test_dates_existing_articles_by_updated_at_once(self):
        with tempfile.TemporaryDirectory() as tmp:
            log = Path(tmp) / "log.json"
            batch = Path(tmp) / "batch.json"
            batch.write_text(json.dumps({"articles": [
                article("a", "Space", updated="2026-10-26T10:00:00Z"),
                article("b", "Art", updated="2026-10-27T10:00:00Z"),
                article("c", "Art", updated="2026-10-27T11:00:00Z"),
            ]}))
            record_run(log, [article("c", "Art")], batch, when=datetime(2026, 10, 27, 12, tzinfo=IST))

            self.assertEqual(backfill(log, batch), 2)
            self.assertEqual(backfill(log, batch), 0)
            runs = load_runs(log)

        self.assertEqual([(r["date"], [a["id"] for a in r["articles"]]) for r in runs],
                         [("2026-10-26", ["a"]), ("2026-10-27", ["c"]), ("2026-10-27", ["b"])])
        self.assertTrue(runs[0]["backfilled"])


class CliTests(unittest.TestCase):
    def test_generate_records_the_run_after_writing(self):
        from article_generator import cli
        from article_generator.pipeline import RunResult

        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            result = RunResult(articles=[article("a", "Space", "https://x.com/a")], invalid_sites=set(), valid_sites=set())
            with mock.patch.object(cli, "run", return_value=result):
                code = cli.main(["--websites", "https://x.com", "--output", str(tmp / "out.json"),
                                 "--seen-file", str(tmp / "seen.json"), "--log-file", str(tmp / "log.json")])
            runs = load_runs(tmp / "log.json")
            written = json.loads((tmp / "out.json").read_text())["articles"]

        self.assertEqual(code, 0)
        self.assertEqual([a["id"] for a in written], ["a"])
        self.assertEqual(runs[0]["target"], str(tmp / "out.json"))
        self.assertEqual([a["id"] for a in runs[0]["articles"]], ["a"])


if __name__ == "__main__":
    unittest.main()
