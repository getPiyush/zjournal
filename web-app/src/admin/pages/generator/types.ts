// Types for the Article Generator page and the generator server's API
// (article-generator/article_generator/server). The server builds the option spec from the
// commands' own argparse parsers, so a new CLI flag reaches this page without a change here as
// long as its type is one of OptionType.

export type OptionType = "string" | "path" | "boolean" | "integer" | "number" | "enum" | "multiEnum";

export type OptionValue = string | number | boolean | string[] | null;

// One CLI flag. `key` is the argparse dest (e.g. "max_per_site"); `flag` is how it's spelled on
// the command line ("--max-per-site").
export type GeneratorOption = {
  key: string;
  flag: string;
  type: OptionType;
  label: string;
  description: string;
  default: OptionValue;
  required: boolean;
  choices?: string[];
  min?: number;
  pattern?: string;
  patternHint?: string;
  multiline?: boolean;
  // Option keys that must also be set for this one to apply.
  requires?: string[];
  // Option keys that can't be set together with this one.
  conflicts?: string[];
};

export type GeneratorCommand = {
  id: string;
  label: string;
  description: string;
  // Run as `python -m <module>`.
  module: string;
  // Groups of option keys where exactly one must be set.
  exactlyOne: string[][];
  options: GeneratorOption[];
};

export type GeneratorSpec = {
  invocation: { cwd: string; python: string };
  commands: GeneratorCommand[];
};

export type OptionValues = Record<string, OptionValue>;

export type ValidationError = { key: string | null; message: string };

// POST /generator/runs
export type RunRequest = { command: string; options: OptionValues };

export type LogLine = { stream: "stdout" | "stderr"; text: string };

export type CreatedArticles = {
  // Relative to the repo root, e.g. "article-generator/generated_articles.json".
  path: string;
  // Set when the file is a backend's db.json ("node", "python", ...).
  backend: string | null;
  articles: { id: string; title: string }[];
};

// POST /generator/runs (202) and GET /generator/runs/:id
export type RunStatus = {
  id: string;
  command: string;
  argv: string[];
  status: "running" | "succeeded" | "failed";
  exitCode: number | null;
  error: string | null;
  startedAt: number;
  durationMs: number;
  // Only the lines from `since` on; append them to what you already have.
  log: LogLine[];
  nextSince: number;
  created: CreatedArticles | null;
};

// The error body every non-2xx response carries.
export type ApiErrorBody = {
  error: { code: string; message: string; details?: ValidationError[] };
};

// GET /generator/history: one row per date the generate command ran, newest first.
export type GenerationDate = {
  date: string; // YYYY-MM-DD, the local day of the run
  runs: number;
  articles: number;
  // Most articles first.
  categories: { category: string; count: number }[];
};

export type GeneratedArticle = {
  id: string;
  title: string;
  category: string;
  sourceUrl: string | null;
  // When the run that created it started; null for articles backfilled from an existing file.
  ranAt: string | null;
  // The file the run wrote, relative to the repo root.
  path: string | null;
  // Set when that file is a backend's db.json, so the article can be opened in the editor.
  backend: string | null;
};

// GET /generator/history/:date
export type GenerationDay = {
  date: string;
  runs: number;
  categories: { category: string; articles: GeneratedArticle[] }[];
};

// POST /generator/websites-file: an uploaded websites-by-category file, saved for --categories-file.
export type WebsitesFile = {
  // Where it was saved, relative to article-generator/ (e.g. "uploads/mine.json").
  path: string;
  categories: { categoryId: string; websites: { name: string; url: string; invalid: boolean }[] }[];
};
