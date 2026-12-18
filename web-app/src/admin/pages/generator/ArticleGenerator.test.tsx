import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

jest.mock("../../../datastore/generatorApi", () => ({
  ...jest.requireActual("../../../datastore/generatorApi"),
  getGeneratorSpecAPI: jest.fn(),
  startGeneratorRunAPI: jest.fn(),
  getGeneratorRunAPI: jest.fn(),
  getGenerationHistoryAPI: jest.fn(),
  getGenerationDayAPI: jest.fn(),
  uploadWebsitesFileAPI: jest.fn(),
}));

import ArticleGenerator from "./ArticleGenerator";
import {
  GeneratorApiError,
  getGenerationHistoryAPI,
  getGeneratorRunAPI,
  getGeneratorSpecAPI,
  startGeneratorRunAPI,
  uploadWebsitesFileAPI,
} from "../../../datastore/generatorApi";
import { toArgs } from "./args";
import { GeneratorSpec, RunStatus } from "./types";
import specFixture from "../../../../../article-generator/tests/fixtures/generator_spec.json";

const spec = specFixture as unknown as GeneratorSpec;
const generate = spec.commands.find((c) => c.id === "generate")!;

const runStatus = (overrides: Partial<RunStatus> = {}): RunStatus => ({
  id: "run-1",
  command: "generate",
  argv: [],
  status: "running",
  exitCode: null,
  error: null,
  startedAt: Date.parse("2026-10-28T10:00:00Z"),
  durationMs: 0,
  log: [],
  nextSince: 0,
  created: null,
  ...overrides,
});

const renderPage = async () => {
  render(
    <MemoryRouter>
      <ArticleGenerator pollMs={0} />
    </MemoryRouter>
  );
  await screen.findByRole("button", { name: /Run/ });
};

const preview = () => screen.getByTestId("command-preview").textContent;
const field = (command: string, key: string) => document.getElementById(`generator-${command}-${key}`) as HTMLInputElement;

beforeEach(() => {
  window.localStorage.clear();
  jest.clearAllMocks();
  (getGeneratorSpecAPI as jest.Mock).mockResolvedValue(spec);
  (getGenerationHistoryAPI as jest.Mock).mockResolvedValue([]);
});

describe("ArticleGenerator", () => {
  test("Generation history is its own tab, next to the commands", async () => {
    await renderPage();
    expect(screen.queryByRole("region", { name: "Generation history" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByLabelText("Generation history"));
    expect(await screen.findByRole("region", { name: "Generation history" })).toBeInTheDocument();
    expect(getGenerationHistoryAPI).toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: /^Run$/ })).not.toBeInTheDocument();
    expect(screen.getByLabelText(generate.label)).not.toBeChecked();

    await userEvent.click(screen.getByLabelText(generate.label));
    expect(screen.queryByRole("region", { name: "Generation history" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Run/ })).toBeInTheDocument();
  });

  const uploaded = {
    path: "uploads/mine.json",
    categories: [
      {
        categoryId: "Space",
        websites: [
          { name: "NASA", url: "https://nasa.gov", invalid: false },
          { name: "ESA", url: "https://esa.int", invalid: false },
        ],
      },
      { categoryId: "Science", websites: [{ name: "Nature", url: "https://nature.com", invalid: true }] },
    ],
  };
  const pickFile = (content: string, name = "mine.json") =>
    userEvent.upload(screen.getByTestId("generator-upload"), new File([content], name, { type: "application/json" }));

  test("uploading a websites JSON previews the run and runs it once confirmed", async () => {
    (uploadWebsitesFileAPI as jest.Mock).mockResolvedValue(uploaded);
    (startGeneratorRunAPI as jest.Mock).mockResolvedValue(runStatus());
    await renderPage();
    await userEvent.type(field("generate", "websites"), "https://a.com");
    await userEvent.type(field("generate", "max_per_site"), "3");

    await pickFile(JSON.stringify({ categories: [] }));
    expect(uploadWebsitesFileAPI).toHaveBeenCalledWith("mine.json", { categories: [] });

    const preview = await screen.findByRole("region", { name: "Generation preview" });
    expect(preview).toHaveTextContent("Generate from mine.json?");
    expect(preview).toHaveTextContent("Browses 2 sites in 1 category, up to 3 articles per site (at most 6 new articles");
    expect(preview).toHaveTextContent("generated_articles.json");
    expect(preview).toHaveTextContent("NASA, ESA");
    expect(preview).toHaveTextContent("1 marked invalid, skipped");
    expect(within(preview).getByTestId("command-preview")).toHaveTextContent("--categories-file=uploads/mine.json --max-per-site=3");
    expect(startGeneratorRunAPI).not.toHaveBeenCalled();

    await userEvent.click(within(preview).getByRole("button", { name: /Run generator/ }));
    expect(startGeneratorRunAPI).toHaveBeenCalledWith({
      command: "generate",
      options: { categories_file: "uploads/mine.json", max_per_site: 3 },
    });
    expect(screen.queryByRole("region", { name: "Generation preview" })).not.toBeInTheDocument();
    expect(field("generate", "websites")).toHaveValue("");
    expect(field("generate", "categories_file")).toHaveValue("uploads/mine.json");
  });

  test("an upload's preview can be cancelled, and flags settings the run can't use", async () => {
    (uploadWebsitesFileAPI as jest.Mock).mockResolvedValue(uploaded);
    await renderPage();
    await userEvent.click(field("generate", "append"));

    await pickFile("{}");
    const preview = await screen.findByRole("region", { name: "Generation preview" });
    expect(preview).toHaveTextContent("--append needs --db. Change it in the form below.");
    expect(within(preview).getByRole("button", { name: /Run generator/ })).toBeDisabled();

    await userEvent.click(within(preview).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("region", { name: "Generation preview" })).not.toBeInTheDocument();
    expect(startGeneratorRunAPI).not.toHaveBeenCalled();
  });

  test("checks a file before uploading it", async () => {
    await renderPage();

    await pickFile("{ not json", "broken.json");
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't use broken.json: it isn't valid JSON");

    await pickFile("{}", "sites.txt");
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Couldn't use sites.txt: it isn't a .json file"));

    await pickFile("", "empty.json");
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Couldn't use empty.json: it's empty"));

    await pickFile("x".repeat(1_000_001), "huge.json");
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Couldn't use huge.json: it's larger than 1000 KB"));

    expect(uploadWebsitesFileAPI).not.toHaveBeenCalled();
  });

  test("lists every problem the server found in the file's content", async () => {
    (uploadWebsitesFileAPI as jest.Mock).mockRejectedValue(
      new GeneratorApiError(400, "bad.json isn't a valid websites-by-category file: ...", "INVALID_FILE", [
        { key: "categories[0].websites[0].url", message: "categories[0].websites[0].url: 'nasa.gov' isn't an http(s) URL" },
        { key: "categories[1].categoryId", message: "categories[1].categoryId: is missing or empty" },
      ])
    );
    await renderPage();

    await pickFile("{}", "bad.json");
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("bad.json isn't a valid websites-by-category file. Fix these and upload it again:");
    expect(within(alert).getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "categories[0].websites[0].url: 'nasa.gov' isn't an http(s) URL",
      "categories[1].categoryId: is missing or empty",
    ]);
    expect(screen.queryByRole("region", { name: "Generation preview" })).not.toBeInTheDocument();

    (uploadWebsitesFileAPI as jest.Mock).mockRejectedValue(new Error("Network Error"));
    await pickFile("{}", "bad.json");
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Couldn't use bad.json: Network Error"));
  });

  test("renders a control for every option of every command", async () => {
    await renderPage();

    for (const command of spec.commands) {
      await userEvent.click(screen.getByLabelText(command.label));
      for (const option of command.options) {
        const id = `generator-${command.id}-${option.key}`;
        expect(document.querySelector(`[id^="${id}"]`)).not.toBeNull();
      }
    }
  });

  test("shows each control by type, marks required fields and shows defaults", async () => {
    await renderPage();

    expect(field("generate", "websites").tagName).toBe("TEXTAREA");
    expect(field("generate", "workers")).toHaveAttribute("type", "number");
    expect(field("generate", "workers")).toHaveAttribute("placeholder", "6");
    expect(field("generate", "verbose")).toHaveAttribute("role", "switch");
    expect(screen.getAllByText("generated_articles.json", { selector: "code" }).length).toBeGreaterThan(0);

    await userEvent.click(screen.getByLabelText("Sync backends"));
    expect(field("sync", "source").tagName).toBe("SELECT");
    expect(screen.getByRole("option", { name: "Default (python)" })).toBeInTheDocument();
    expect(field("sync", "targets-node")).toHaveAttribute("type", "checkbox");

    await userEvent.click(screen.getByLabelText("Migrate into db.json"));
    expect(screen.getByText("--db", { selector: "code" }).parentElement).toHaveTextContent("*");
  });

  test("the command preview follows the options", async () => {
    await renderPage();
    expect(preview()).toBe("cd article-generator && .venv/bin/python -m article_generator");

    await userEvent.type(field("generate", "websites"), "https://a.com");
    await userEvent.type(field("generate", "workers"), "4");
    await userEvent.click(field("generate", "verbose"));
    expect(preview()).toBe(
      "cd article-generator && .venv/bin/python -m article_generator --websites=https://a.com --workers=4 --verbose"
    );

    await userEvent.clear(field("generate", "workers"));
    expect(preview()).not.toContain("--workers");
  });

  test("copies the command", async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    await renderPage();

    await userEvent.click(screen.getByRole("button", { name: /Copy/ }));
    expect(writeText).toHaveBeenCalledWith("cd article-generator && .venv/bin/python -m article_generator");
    expect(screen.getByRole("button", { name: /Copied/ })).toBeInTheDocument();
  });

  test("validates before running", async () => {
    await renderPage();

    await userEvent.click(screen.getByRole("button", { name: /Run/ }));

    expect(screen.getByText("Set one of --websites or --categories-file")).toBeInTheDocument();
    expect(startGeneratorRunAPI).not.toHaveBeenCalled();

    await userEvent.type(field("generate", "websites"), "a.com");
    await userEvent.click(field("generate", "append"));
    await userEvent.click(screen.getByRole("button", { name: /Run/ }));
    expect(screen.getByText("--append needs --db")).toBeInTheDocument();
    expect(startGeneratorRunAPI).not.toHaveBeenCalled();
  });

  test("runs the previewed command, polls its log and shows the result", async () => {
    let finish: (status: RunStatus) => void = () => {};
    (startGeneratorRunAPI as jest.Mock).mockResolvedValue(runStatus({ argv: ["--websites=a.com"] }));
    (getGeneratorRunAPI as jest.Mock).mockImplementation(
      () => new Promise<RunStatus>((resolve) => (finish = resolve))
    );
    await renderPage();

    await userEvent.type(field("generate", "websites"), "a.com");
    await userEvent.type(field("generate", "author"), "Desk");
    await userEvent.click(screen.getByRole("button", { name: /Run/ }));

    const request = (startGeneratorRunAPI as jest.Mock).mock.calls[0][0];
    expect(request).toEqual({ command: "generate", options: { websites: "a.com", author: "Desk" } });
    expect(preview()).toContain(toArgs(generate, request.options).join(" "));

    expect(await screen.findByRole("button", { name: /Running/ })).toBeDisabled();
    expect(field("generate", "websites")).toBeDisabled();
    expect(getGeneratorRunAPI).toHaveBeenCalledWith("run-1", 0);

    await act(async () =>
      finish(
        runStatus({
          status: "succeeded",
          exitCode: 0,
          durationMs: 3200,
          argv: ["--websites=a.com", "--author=Desk"],
          log: [
            { stream: "stdout", text: "Generated 1 new article(s)." },
            { stream: "stderr", text: "INFO fetched a.com" },
          ],
          nextSince: 2,
          created: {
            path: "server/node/db.json",
            backend: "node",
            articles: [{ id: "abc123", title: "Fresh <b>news</b>" }],
          },
        })
      )
    );

    expect(screen.getByRole("status")).toHaveTextContent("Finished: exit code 0 in 3.2 s");
    const log = screen.getByTestId("run-log");
    expect(log).toHaveTextContent("Generated 1 new article(s).");
    expect(within(log).getByText("INFO fetched a.com")).toHaveClass("generator-log-stderr");
    expect(screen.getByRole("link", { name: "Fresh news" })).toHaveAttribute("href", "/admin/editor?id=abc123");
    expect(screen.getByText("server/node/db.json")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Run/ })).toBeEnabled();
  });

  test("shows a failed run's exit code and error", async () => {
    (startGeneratorRunAPI as jest.Mock).mockResolvedValue(runStatus({ command: "migrate" }));
    (getGeneratorRunAPI as jest.Mock).mockResolvedValue(
      runStatus({
        command: "migrate",
        status: "failed",
        exitCode: 1,
        durationMs: 100,
        log: [{ stream: "stderr", text: "../x.json does not exist." }],
        nextSince: 1,
      })
    );
    await renderPage();

    await userEvent.click(screen.getByLabelText("Migrate into db.json"));
    await userEvent.type(field("migrate", "db"), "../x.json");
    await userEvent.click(screen.getByRole("button", { name: /Run/ }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Failed: exit code 1");
    expect(alert).toHaveTextContent("../x.json does not exist.");
  });

  test("shows the server's reasons when it rejects the options", async () => {
    (startGeneratorRunAPI as jest.Mock).mockRejectedValue(
      new GeneratorApiError(400, "--db must be inside the zJournal repository", "INVALID_OPTIONS", [
        { key: "db", message: "--db must be inside the zJournal repository" },
      ])
    );
    await renderPage();

    await userEvent.type(field("generate", "websites"), "a.com");
    await userEvent.type(field("generate", "db"), "/etc/db.json");
    await userEvent.click(screen.getByRole("button", { name: /Run/ }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't start the run");
    expect(field("generate", "db")).toHaveClass("is-invalid");
    expect(getGeneratorRunAPI).not.toHaveBeenCalled();
  });

  test("says how to start the generator server when it can't be reached", async () => {
    (getGeneratorSpecAPI as jest.Mock).mockRejectedValue(new Error("Failed to fetch"));
    render(
      <MemoryRouter>
        <ArticleGenerator />
      </MemoryRouter>
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("npm run article-generator:server");
  });

  test("remembers recent runs and can reuse their options", async () => {
    (startGeneratorRunAPI as jest.Mock).mockResolvedValue(
      runStatus({ command: "sync", status: "succeeded", exitCode: 0, argv: ["--source=node", "--dry-run"] })
    );
    await renderPage();

    await userEvent.click(screen.getByLabelText("Sync backends"));
    await userEvent.selectOptions(field("sync", "source"), "node");
    await userEvent.click(field("sync", "dry_run"));
    await userEvent.click(screen.getByRole("button", { name: /Run/ }));

    await waitFor(() => expect(JSON.parse(window.localStorage.getItem("zjournal.generatorRuns")!)).toHaveLength(1));
    const recent = screen.getByRole("region", { name: "Recent runs" });
    expect(recent).toHaveTextContent("--source=node --dry-run");

    await userEvent.selectOptions(field("sync", "source"), "");
    await userEvent.click(field("sync", "dry_run"));
    await userEvent.click(within(recent).getByRole("button", { name: "Use these options" }));
    expect(field("sync", "source")).toHaveValue("node");
    expect(field("sync", "dry_run")).toBeChecked();
  });
});
