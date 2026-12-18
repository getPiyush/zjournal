import { formatCommand, shellQuote, toArgs, validateValues } from "./args";
import { GeneratorSpec, OptionValues } from "./types";

// The generator server's committed spec and its argv cases: article-generator/tests/test_server.py
// checks the server against the same two files, so this preview can't drift from what runs.
import specFixture from "../../../../../article-generator/tests/fixtures/generator_spec.json";
import argvFixture from "../../../../../article-generator/tests/fixtures/generator_argv_cases.json";

const spec = specFixture as unknown as GeneratorSpec;
const command = (id: string) => spec.commands.find((c) => c.id === id)!;
const generate = command("generate");
const migrate = command("migrate");
const sync = command("sync");
const messages = (id: string, values: OptionValues) => validateValues(command(id), values).map((e) => e.message);

describe("toArgs", () => {
  test.each(argvFixture.cases.map((c) => [c.name, c] as const))("%s", (_, c) => {
    const values = c.options as OptionValues;
    expect(validateValues(command(c.command), values)).toEqual([]);
    expect(toArgs(command(c.command), values)).toEqual(c.argv);
  });

  test("covers every option type", () => {
    const covered = new Set<string>();
    argvFixture.cases.forEach((c) =>
      command(c.command).options.forEach((option) => {
        if ((c.options as OptionValues)[option.key] != null) covered.add(option.type);
      })
    );
    expect(Array.from(covered).sort()).toEqual(["boolean", "enum", "integer", "multiEnum", "number", "path", "string"]);
  });

  test("leaves every option at its default when nothing is set", () => {
    expect(toArgs(generate, {})).toEqual([]);
    expect(toArgs(sync, { source: null, targets: [], dry_run: false })).toEqual([]);
  });
});

describe("formatCommand", () => {
  test("runs the module from article-generator/ with shell-quoted arguments", () => {
    expect(formatCommand(spec, generate, ["--websites=a.com, b.com", "--author=O'Brien", "--workers=4"])).toBe(
      "cd article-generator && .venv/bin/python -m article_generator '--websites=a.com, b.com' '--author=O'\\''Brien' --workers=4"
    );
    expect(formatCommand(spec, sync, [])).toBe("cd article-generator && .venv/bin/python -m article_generator.sync_db");
  });

  test("leaves plain arguments unquoted", () => {
    expect(shellQuote("--db=../server/python/db.json")).toBe("--db=../server/python/db.json");
    expect(shellQuote("a b")).toBe("'a b'");
  });
});

describe("validateValues (mirrors the server's checks)", () => {
  test("needs exactly one website source", () => {
    expect(messages("generate", {})).toEqual(["Set one of --websites or --categories-file"]);
    expect(messages("generate", { websites: "a", categories_file: "websites_by_category.json" })).toEqual([
      "Set only one of --websites or --categories-file",
    ]);
  });

  test("required options", () => {
    expect(messages("migrate", {})).toEqual(["--db is required"]);
    expect(messages("migrate", { db: "  " })).toEqual(["--db is required"]);
  });

  test("options that depend on, or rule out, others", () => {
    expect(messages("generate", { websites: "a", append: true })).toEqual(["--append needs --db"]);
    expect(messages("generate", { websites: "a", categories: "Space" })).toEqual(["--categories needs --categories-file"]);
    expect(messages("generate", { websites: "a", db: "../server/node/db.json", append: true, output: "x.json" })).toEqual([
      "--output can't be used with --append",
    ]);
  });

  test("numbers, patterns and paths", () => {
    expect(messages("generate", { websites: "a", workers: 0 })).toEqual(["--workers must be at least 1"]);
    expect(messages("generate", { websites: "a", workers: 1.5 })).toEqual(["--workers must be a whole number"]);
    expect(messages("generate", { websites: "a", delay: -0.1 })).toEqual(["--delay must be at least 0"]);
    expect(messages("generate", { websites: "a", db: "db.txt" })).toEqual(["--db must be a .json file"]);
    expect(messages("generate", { websites: "a", author: "a\nb" })).toEqual(["--author contains characters that aren't allowed"]);
    expect(messages("migrate", { db: "db.json", template_shape: "2,3" })).toEqual([
      "--template-shape Comma-separated row widths starting with 1, e.g. 1,1,2,3",
    ]);
    expect(messages("sync", { source: "mysql" })).toEqual(["--source must be one of java, node, php, python"]);
  });
});
