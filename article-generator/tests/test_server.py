"""Tests for the generator server (article_generator/server). No network: the routes are driven
straight through ASGI and runs use either a stub process or the offline migrate/sync commands."""

import asyncio
import json
import sys
import tempfile
import threading
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from article_generator.server.app import create_app, target_file
from article_generator.server.auth import AuthError, auth_options_from_env, authenticate, requires_admin
from article_generator.server.runner import RunManager
from article_generator.server.spec import build_spec, find_command
from article_generator.server.validation import GENERATOR_DIR, to_argv, validate

FIXTURES = Path(__file__).resolve().parent / "fixtures"
SPEC = build_spec()
GENERATE = find_command(SPEC, "generate")
MIGRATE = find_command(SPEC, "migrate")
SYNC = find_command(SPEC, "sync")


def messages(command, options):
    return [error["message"] for error in validate(command, options)]


class SpecTests(unittest.TestCase):
    def test_matches_committed_snapshot(self):
        # web-app's tests render the form from this snapshot. After changing a CLI flag, refresh it:
        #   .venv/bin/python -c "import json; from article_generator.server.spec import build_spec; \
        #   open('tests/fixtures/generator_spec.json','w').write(json.dumps(build_spec(), indent=2, ensure_ascii=False)+'\n')"
        snapshot = json.loads((FIXTURES / "generator_spec.json").read_text())
        self.assertEqual(snapshot, json.loads(json.dumps(SPEC)), "tests/fixtures/generator_spec.json is stale")

    def test_covers_every_cli_flag(self):
        from article_generator import cli, migrate, sync_db

        for command, build_parser in [(GENERATE, cli.build_parser), (MIGRATE, migrate.build_parser), (SYNC, sync_db.build_parser)]:
            flags = {a.dest for a in build_parser()._actions if a.dest != "help"}
            self.assertEqual({o["key"] for o in command["options"]}, flags, command["id"])

    def test_types(self):
        types = {o["key"]: o["type"] for c in SPEC["commands"] for o in c["options"]}
        self.assertEqual(types["websites"], "string")
        self.assertEqual(types["categories_file"], "path")
        self.assertEqual(types["sites_per_category"], "integer")
        self.assertEqual(types["delay"], "number")
        self.assertEqual(types["append"], "boolean")
        self.assertEqual(types["source"], "enum")
        self.assertEqual(types["targets"], "multiEnum")

    def test_defaults_come_from_the_cli(self):
        defaults = {o["key"]: o["default"] for o in GENERATE["options"]}
        self.assertEqual(defaults["max_per_site"], 5)
        self.assertEqual(defaults["workers"], 6)
        self.assertEqual(defaults["delay"], 0.5)
        self.assertEqual(defaults["output"], "generated_articles.json")
        self.assertEqual({o["key"]: o["default"] for o in SYNC["options"]}["targets"], ["java", "node", "php"])


class ArgvTests(unittest.TestCase):
    def test_shared_cases(self):
        for case in json.loads((FIXTURES / "generator_argv_cases.json").read_text())["cases"]:
            command = find_command(SPEC, case["command"])
            with self.subTest(case["name"]):
                self.assertEqual(validate(command, case["options"]), [])
                self.assertEqual(to_argv(command, case["options"]), case["argv"])


class ValidationTests(unittest.TestCase):
    def test_rejects_unknown_options(self):
        self.assertIn("Unknown option 'shell'", messages(GENERATE, {"websites": "a.com", "shell": "rm -rf /"}))
        self.assertIn("Unknown option '--websites'", messages(GENERATE, {"--websites": "a.com"}))

    def test_rejects_non_object_options(self):
        self.assertEqual(messages(GENERATE, ["--websites=a.com"]), ["options must be an object"])

    def test_rejects_wrong_types(self):
        cases = [
            ({"websites": 5}, "--websites must be a string"),
            ({"websites": "a.com", "workers": "6"}, "--workers must be a whole number"),
            ({"websites": "a.com", "workers": 2.5}, "--workers must be a whole number"),
            ({"websites": "a.com", "workers": True}, "--workers must be a whole number"),
            ({"websites": "a.com", "delay": "0.5"}, "--delay must be a number"),
            ({"websites": "a.com", "verbose": "yes"}, "--verbose must be true or false"),
        ]
        for options, message in cases:
            with self.subTest(options):
                self.assertIn(message, messages(GENERATE, options))

    def test_enforces_minimums(self):
        self.assertIn("--workers must be at least 1", messages(GENERATE, {"websites": "a.com", "workers": 0}))
        self.assertIn("--delay must be at least 0", messages(GENERATE, {"websites": "a.com", "delay": -1}))
        self.assertEqual(messages(GENERATE, {"websites": "a.com", "delay": 0}), [])

    def test_choices(self):
        self.assertIn("--source must be one of java, node, php, python", messages(SYNC, {"source": "mysql"}))
        self.assertIn("--targets must be a list of java, node, php, python", messages(SYNC, {"targets": ["node", "x"]}))
        self.assertIn("--targets must be a list of java, node, php, python", messages(SYNC, {"targets": "node"}))
        self.assertIn("--targets lists the same value more than once", messages(SYNC, {"targets": ["node", "node"]}))

    def test_paths_stay_inside_the_repo_and_are_json(self):
        self.assertIn("--db must be inside the zJournal repository", messages(GENERATE, {"websites": "a", "db": "/etc/db.json"}))
        self.assertIn("--db must be inside the zJournal repository", messages(GENERATE, {"websites": "a", "db": "../../x.json"}))
        self.assertIn("--output must be a .json file", messages(GENERATE, {"websites": "a", "output": "../server/node/server.js"}))
        self.assertEqual(messages(GENERATE, {"websites": "a", "db": "../server/node/db.json"}), [])

    def test_rejects_control_characters_and_stray_newlines(self):
        self.assertIn("--author contains characters that aren't allowed", messages(GENERATE, {"websites": "a", "author": "a\x00b"}))
        self.assertIn("--author contains characters that aren't allowed", messages(GENERATE, {"websites": "a", "author": "a\nb"}))
        self.assertEqual(messages(GENERATE, {"websites": "a.com\nb.com"}), [])

    def test_pattern(self):
        hint = "--template-shape Comma-separated row widths starting with 1, e.g. 1,1,2,3"
        self.assertIn(hint, messages(MIGRATE, {"db": "../server/node/db.json", "template_shape": "2,3"}))
        self.assertIn(hint, messages(MIGRATE, {"db": "../server/node/db.json", "template_shape": "1,a"}))

    def test_required(self):
        self.assertEqual(messages(MIGRATE, {}), ["--db is required"])
        self.assertEqual(messages(MIGRATE, {"db": "  "}), ["--db is required"])

    def test_requires_and_conflicts(self):
        self.assertEqual(messages(GENERATE, {"websites": "a", "append": True}), ["--append needs --db"])
        self.assertEqual(messages(GENERATE, {"websites": "a", "retry_invalid": True}), ["--retry-invalid needs --categories-file"])
        self.assertEqual(
            messages(GENERATE, {"websites": "a", "db": "../server/node/db.json", "append": True, "output": "o.json"}),
            ["--output can't be used with --append"],
        )

    def test_exactly_one_website_source(self):
        self.assertEqual(messages(GENERATE, {}), ["Set one of --websites or --categories-file"])
        self.assertEqual(
            messages(GENERATE, {"websites": "a", "categories_file": "websites_by_category.json"}),
            ["Set only one of --websites or --categories-file"],
        )


class TargetFileTests(unittest.TestCase):
    def test_where_each_command_writes(self):
        self.assertEqual(target_file("generate", {"websites": "a"}), GENERATOR_DIR / "generated_articles.json")
        self.assertEqual(target_file("generate", {"output": "x.json"}), GENERATOR_DIR / "x.json")
        db = (GENERATOR_DIR / "../server/node/db.json").resolve()
        self.assertEqual(target_file("generate", {"db": "../server/node/db.json", "append": True}), db)
        self.assertEqual(target_file("migrate", {"db": "../server/node/db.json"}), db)
        self.assertIsNone(target_file("migrate", {"db": "../server/node/db.json", "dry_run": True}))
        self.assertIsNone(target_file("sync", {}))


def wait_for(manager, run_id, timeout=20):
    done = threading.Event()
    for _ in range(int(timeout / 0.05)):
        snapshot = manager.snapshot(run_id)
        if snapshot["status"] != "running":
            return snapshot
        done.wait(0.05)
    raise AssertionError("run didn't finish")


class RunnerTests(unittest.TestCase):
    def test_runs_the_cli_and_reports_created_articles(self):
        with tempfile.TemporaryDirectory() as tmp:
            db = Path(tmp) / "db.json"
            batch = Path(tmp) / "batch.json"
            db.write_text(json.dumps({"articles": [], "journal": {"categories": []}}))
            article = {"id": "abc", "title": "New", "categryId": "Space", "published": True,
                       "content": [{"type": "Paragraph", "content": "<a href='https://x.com/a'>x</a>"}]}
            batch.write_text(json.dumps({"articles": [article]}))

            manager = RunManager()
            argv = [f"--db={db}", f"--input={batch}", "--template-shape=1"]
            run = manager.start("migrate", "article_generator.migrate", argv, target=db)
            result = wait_for(manager, run.id)

        self.assertEqual(result["status"], "succeeded", result["log"])
        self.assertEqual(result["exitCode"], 0)
        self.assertIn({"stream": "stdout", "text": "Added 1 new article(s) (0 already present, skipped)."}, result["log"])
        self.assertEqual(result["created"]["articles"], [{"id": "abc", "title": "New"}])
        self.assertIsNone(result["created"]["backend"])

    def test_reports_failure_with_stderr(self):
        manager = RunManager()
        run = manager.start("migrate", "article_generator.migrate", ["--db=/nonexistent/db.json"])
        result = wait_for(manager, run.id)
        self.assertEqual(result["status"], "failed")
        self.assertEqual(result["exitCode"], 1)
        self.assertIn({"stream": "stderr", "text": "/nonexistent/db.json does not exist."}, result["log"])
        self.assertIsNone(result["created"])

    def test_log_is_paged_by_since(self):
        manager = RunManager()
        run = manager.start("migrate", "article_generator.migrate", ["--db=/nonexistent/db.json"])
        full = wait_for(manager, run.id)
        self.assertEqual(manager.snapshot(run.id, since=full["nextSince"])["log"], [])

    def test_one_run_at_a_time_and_never_a_shell(self):
        release = threading.Event()
        calls = []

        class Stream:
            def __iter__(self):
                return iter(())

            def close(self):
                pass

        class Process:
            stdout = Stream()
            stderr = Stream()

            def wait(self):
                release.wait(5)
                return 0

        def popen(args, **kwargs):
            calls.append((args, kwargs))
            return Process()

        from article_generator.server.runner import RunInProgress

        manager = RunManager(python="py", popen=popen)
        first = manager.start("sync", "article_generator.sync_db", ["--dry-run"])
        with self.assertRaises(RunInProgress):
            manager.start("sync", "article_generator.sync_db", [])
        release.set()
        wait_for(manager, first.id)
        manager.start("sync", "article_generator.sync_db", [])

        args, kwargs = calls[0]
        self.assertEqual(args, ["py", "-m", "article_generator.sync_db", "--dry-run"])
        self.assertNotIn("shell", kwargs)
        self.assertEqual(kwargs["cwd"], GENERATOR_DIR)


def call(app, method, path, body=None, headers=None):
    """Drives one request through the ASGI app; returns (status, json body)."""
    raw = json.dumps(body).encode() if body is not None else b""
    path, _, query = path.partition("?")
    scope = {
        "type": "http", "asgi": {"version": "3.0"}, "http_version": "1.1", "method": method,
        "scheme": "http", "path": path, "raw_path": path.encode(), "query_string": query.encode(),
        "root_path": "", "server": ("test", 80), "client": ("test", 1),
        "headers": [(k.lower().encode(), v.encode()) for k, v in {"content-type": "application/json", **(headers or {})}.items()],
    }
    sent = []

    async def receive():
        return {"type": "http.request", "body": raw, "more_body": False}

    async def send(message):
        sent.append(message)

    asyncio.run(app(scope, receive, send))
    status = next(m["status"] for m in sent if m["type"] == "http.response.start")
    payload = b"".join(m.get("body", b"") for m in sent if m["type"] == "http.response.body")
    return status, json.loads(payload) if payload else None


class FakeManager(RunManager):
    def __init__(self, busy=False):
        super().__init__()
        self.busy = busy
        self.started = []

    def start(self, command, module, argv, target=None):
        from article_generator.server.runner import Run, RunInProgress

        if self.busy:
            raise RunInProgress()
        self.started.append((command, module, argv, target))
        run = Run(id="r1", command=command, argv=argv, target=target, before={})
        self._runs[run.id] = run
        return run


class WebsitesFileProblemsTests(unittest.TestCase):
    def problems(self, payload):
        from article_generator.category_map import websites_file_problems

        return [p["message"] for p in websites_file_problems(payload)]

    def test_the_committed_file_is_valid(self):
        self.assertEqual(self.problems(json.loads((GENERATOR_DIR / "websites_by_category.json").read_text())), [])

    def test_wrong_kind_of_file(self):
        self.assertEqual(self.problems([]), ['The file must be a JSON object like {"categories": [...]}'])
        self.assertEqual(self.problems({"articles": []}),
                         ['The file has no "categories" list (this looks like an articles file, not a websites file)'])
        self.assertEqual(self.problems({"categories": {}}), ["categories: must be a list"])
        self.assertEqual(self.problems({"categories": []}), ["categories: is empty: add at least one category"])

    def test_points_at_each_bad_entry(self):
        site = {"name": "A", "url": "https://a.com"}
        self.assertEqual(self.problems({"categories": [
            "Space",
            {"categoryId": "Space", "websites": [site]},
            {"categoryId": "Space", "websites": [site, {"url": "ftp://b.com"}, {"name": "", "url": "https://c.com", "invalid": "yes"}, 3]},
            {"categoryId": "A, B", "websites": "https://d.com"},
            {"categoryId": 7, "websites": []},
        ]}), [
            'categories[0]: must be an object like {"categoryId": "...", "websites": [...]}',
            "categories[2].categoryId: 'Space' is listed more than once",
            "categories[2].websites[0].url: 'https://a.com' is already listed at categories[1].websites[0]",
            "categories[2].websites[1].url: 'ftp://b.com' isn't an http(s) URL",
            "categories[2].websites[2].name: must be a non-empty string when given",
            "categories[2].websites[2].invalid: must be true or false",
            'categories[2].websites[3]: must be an object like {"name": "...", "url": "https://..."}',
            "categories[3].categoryId: 'A, B' can't contain a comma (--categories is comma-separated)",
            "categories[3].websites: is missing or isn't a list",
            "categories[4].categoryId: is missing or empty",
            "categories[4].websites: is empty: add at least one website",
        ])

    def test_reports_at_most_twenty(self):
        sites = [{"url": "bad"} for _ in range(30)]
        self.assertEqual(len(self.problems({"categories": [{"categoryId": "X", "websites": sites}]})), 20)


class AppTests(unittest.TestCase):
    def test_options(self):
        status, body = call(create_app(FakeManager()), "GET", "/generator/options")
        self.assertEqual(status, 200)
        self.assertEqual([c["id"] for c in body["commands"]], ["generate", "migrate", "sync"])

    def test_starts_a_validated_run(self):
        manager = FakeManager()
        status, body = call(create_app(manager), "POST", "/generator/runs",
                            {"command": "generate", "options": {"websites": "a.com", "workers": 2}})
        self.assertEqual(status, 202)
        self.assertEqual(body["argv"], ["--websites=a.com", "--workers=2"])
        self.assertEqual(body["status"], "running")
        self.assertEqual(manager.started[0][:3], ("generate", "article_generator", ["--websites=a.com", "--workers=2"]))

        status, body = call(create_app(manager), "GET", "/generator/runs/r1?since=0")
        self.assertEqual((status, body["id"]), (200, "r1"))

    def test_rejects_unknown_and_malformed_options(self):
        manager = FakeManager()
        app = create_app(manager)
        status, body = call(app, "POST", "/generator/runs", {"command": "generate", "options": {"websites": "a", "evil": "x"}})
        self.assertEqual((status, body["error"]["code"]), (400, "INVALID_OPTIONS"))
        self.assertEqual(body["error"]["details"], [{"key": "evil", "message": "Unknown option 'evil'"}])

        status, body = call(app, "POST", "/generator/runs", {"command": "generate", "options": {"websites": "a", "workers": "6; rm -rf /"}})
        self.assertEqual((status, body["error"]["message"]), (400, "--workers must be a whole number"))

        status, body = call(app, "POST", "/generator/runs", {"command": "bash", "options": {}})
        self.assertEqual((status, body["error"]["code"]), (400, "INVALID_REQUEST"))

        status, body = call(app, "POST", "/generator/runs", ["generate"])
        self.assertEqual((status, body["error"]["code"]), (400, "INVALID_REQUEST"))
        self.assertEqual(manager.started, [])

    def test_busy_and_missing_runs(self):
        status, body = call(create_app(FakeManager(busy=True)), "POST", "/generator/runs",
                            {"command": "sync", "options": {}})
        self.assertEqual((status, body["error"]["code"]), (409, "RUN_IN_PROGRESS"))
        status, body = call(create_app(FakeManager()), "GET", "/generator/runs/nope")
        self.assertEqual((status, body["error"]["code"]), (404, "NOT_FOUND"))

    def test_routes_need_an_admin_when_auth_is_on(self):
        def verify(token):
            if token == "admin":
                return {"email": "admin@example.com", "email_verified": True}
            raise ValueError("bad token")

        manager = FakeManager()
        app = create_app(manager, {"verify_token": verify, "admin_emails": ["admin@example.com"]})
        self.assertEqual(call(app, "GET", "/health")[0], 200)
        self.assertEqual(call(app, "GET", "/generator/options")[0], 401)
        self.assertEqual(call(app, "POST", "/generator/runs", {"command": "sync", "options": {}})[0], 401)
        self.assertEqual(call(app, "GET", "/generator/options", headers={"Authorization": "Bearer nope"})[0], 401)
        self.assertEqual(call(app, "GET", "/generator/options", headers={"Authorization": "Bearer admin"})[0], 200)
        self.assertEqual(call(app, "GET", "/generator/history")[0], 401)
        self.assertEqual(manager.started, [])

    def test_uploads_a_websites_by_category_file(self):
        from article_generator.server.app import upload_name

        self.assertEqual(upload_name("My Sites (2).JSON"), "My_Sites_2.json")
        self.assertEqual(upload_name("../../etc/passwd"), "passwd.json")
        self.assertEqual(upload_name("..json"), "websites.json")

        data = {"categories": [{"categoryId": "Space", "websites": [{"name": "NASA", "url": "https://nasa.gov"}]}]}
        with tempfile.TemporaryDirectory(dir=GENERATOR_DIR) as tmp:
            uploads = Path(tmp) / "uploads"
            app = create_app(FakeManager(), uploads_dir=uploads)

            status, body = call(app, "POST", "/generator/websites-file", {"filename": "../mine.json", "data": data})
            self.assertEqual(status, 200)
            self.assertEqual(body["path"], str((uploads / "mine.json").relative_to(GENERATOR_DIR)))
            self.assertEqual(body["categories"][0]["websites"][0]["url"], "https://nasa.gov")
            self.assertEqual(json.loads((uploads / "mine.json").read_text()), data)
            self.assertEqual(validate(GENERATE, {"categories_file": body["path"]}), [])

            for bad in [{"filename": "x.json", "data": {"articles": []}},
                        {"filename": "x.json", "data": {"categories": []}},
                        {"filename": "x.json", "data": ["a"]}]:
                self.assertEqual(call(app, "POST", "/generator/websites-file", bad)[1]["error"]["code"], "INVALID_FILE")
            self.assertEqual(call(app, "POST", "/generator/websites-file", {"data": data})[0], 400)

            # A bad file is rejected with every problem, and never saved.
            bad = {"categories": [{"categoryId": "Space", "websites": [{"name": "NASA", "url": "nasa.gov"}]},
                                  {"categoryId": "", "websites": []}]}
            status, body = call(app, "POST", "/generator/websites-file", {"filename": "bad.json", "data": bad})
            self.assertEqual((status, body["error"]["code"]), (400, "INVALID_FILE"))
            self.assertEqual(body["error"]["message"],
                             "bad.json isn't a valid websites-by-category file: "
                             "categories[0].websites[0].url: 'nasa.gov' isn't an http(s) URL (and 2 more)")
            self.assertEqual([d["key"] for d in body["error"]["details"]],
                             ["categories[0].websites[0].url", "categories[1].categoryId", "categories[1].websites"])
            self.assertFalse((uploads / "bad.json").exists())

            status, body = call(app, "POST", "/generator/websites-file", {"filename": "sites.txt", "data": data})
            self.assertEqual((status, body["error"]["message"]), (400, "sites.txt isn't a .json file"))

            huge = {"filename": "x.json", "data": {"categories": [], "pad": "x" * 1_000_001}}
            self.assertEqual(call(app, "POST", "/generator/websites-file", huge)[0], 413)
            self.assertFalse((uploads / "x.json").exists())

    def test_generation_history_drilldown(self):
        from datetime import datetime, timedelta, timezone
        from article_generator.generation_log import record_run

        when = datetime(2026, 10, 28, 9, tzinfo=timezone(timedelta(hours=5, minutes=30)))
        with tempfile.TemporaryDirectory() as tmp:
            log = Path(tmp) / "log.json"
            record_run(log, [{"id": "a", "title": "A", "categryId": "Space"}], Path("../server/node/db.json"), when)
            record_run(log, [{"id": "b", "title": "B", "categryId": "Art"}], Path("generated_articles.json"), when)
            app = create_app(FakeManager(), log_file=log)

            status, body = call(app, "GET", "/generator/history")
            self.assertEqual(status, 200)
            self.assertEqual(body["dates"], [{
                "date": "2026-10-28", "runs": 2, "articles": 2,
                "categories": [{"category": "Art", "count": 1}, {"category": "Space", "count": 1}],
            }])

            status, body = call(app, "GET", "/generator/history/2026-10-28")
            self.assertEqual(status, 200)
            articles = {a["id"]: a for g in body["categories"] for a in g["articles"]}
            self.assertEqual((articles["a"]["path"], articles["a"]["backend"]), ("server/node/db.json", "node"))
            self.assertEqual((articles["b"]["path"], articles["b"]["backend"]),
                             ("article-generator/generated_articles.json", None))
            self.assertNotIn("target", articles["a"])

            self.assertEqual(call(app, "GET", "/generator/history/2026-01-01")[0], 404)
            self.assertEqual(call(app, "GET", "/generator/history/yesterday")[0], 400)

        with tempfile.TemporaryDirectory() as tmp:
            status, body = call(create_app(FakeManager(), log_file=Path(tmp) / "none.json"), "GET", "/generator/history")
            self.assertEqual((status, body), (200, {"dates": []}))


class AuthTests(unittest.TestCase):
    def test_only_health_and_preflight_are_open(self):
        self.assertFalse(requires_admin("GET", "/health"))
        self.assertFalse(requires_admin("OPTIONS", "/generator/runs"))
        self.assertTrue(requires_admin("GET", "/generator/options"))
        self.assertTrue(requires_admin("POST", "/generator/runs"))
        self.assertTrue(requires_admin("POST", "/health"))

    def test_rejects_non_admins(self):
        verify = lambda token: {"email": "someone@example.com", "email_verified": True}
        with self.assertRaises(AuthError) as ctx:
            authenticate("Bearer t", verify, ["admin@example.com"])
        self.assertEqual(ctx.exception.status, 403)

    def test_refuses_to_run_open_outside_development(self):
        with self.assertRaises(RuntimeError):
            auth_options_from_env({})
        self.assertIsNone(auth_options_from_env({"ZJOURNAL_ENV": "development"}))


if __name__ == "__main__":
    unittest.main()
