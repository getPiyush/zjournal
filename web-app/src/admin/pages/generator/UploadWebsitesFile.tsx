import { useRef, useState } from "react";
import { GeneratorApiError, uploadWebsitesFileAPI } from "../../../datastore/generatorApi";
import { formatCommand, isSet, toArgs, validateValues } from "./args";
import CommandPreview from "./CommandPreview";
import { GeneratorCommand, GeneratorSpec, OptionValues, WebsitesFile } from "./types";

const errorMessage = (err: unknown) => (err instanceof Error && err.message ? err.message : String(err));

// The generator server's upload limit (MAX_UPLOAD_BYTES in server/app.py), checked here first so
// a big file isn't read and sent only to be refused.
const MAX_BYTES = 1_000_000;

const plural = (n: number, word: string, words = `${word}s`) => `${n} ${n === 1 ? word : words}`;

// FileReader rather than File.text(), which older browsers (and jsdom) don't have.
const readText = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });

// The generate options for a run over an uploaded file: the rest of the form as it is, with the
// file as --categories-file. --websites and --categories are dropped: the file replaces the one,
// and every category in it is browsed.
export const runOptionsFor = (file: WebsitesFile, formValues: OptionValues): OptionValues => {
  const options: OptionValues = {};
  Object.keys(formValues).forEach((key) => {
    if (key !== "websites" && key !== "categories" && isSet(formValues[key])) options[key] = formValues[key];
  });
  options.categories_file = file.path;
  return options;
};

// Which sites a run will browse, per category, as category_map.load_categorized_websites picks
// them: invalid sites are skipped unless --retry-invalid, then --sites-per-category caps the rest.
export const sitesToBrowse = (file: WebsitesFile, options: OptionValues) =>
  file.categories.map((category) => {
    const usable = category.websites.filter((site) => options.retry_invalid === true || !site.invalid);
    const cap = typeof options.sites_per_category === "number" ? options.sites_per_category : usable.length;
    return {
      category: category.categoryId,
      sites: usable.slice(0, cap),
      skippedInvalid: category.websites.length - usable.length,
    };
  });

type UploadWebsitesFileProps = {
  spec: GeneratorSpec;
  command: GeneratorCommand;
  // The generate form's current values; everything but --websites/--categories applies to the run.
  formValues: OptionValues;
  disabled?: boolean;
  onRun: (options: OptionValues) => void;
};

// Upload a websites-by-category JSON from this computer, see what the run will do, and run it.
// The file is saved on the generator server (article-generator/uploads/), since the CLI reads
// --categories-file from disk.
export default function UploadWebsitesFile({ spec, command, formValues, disabled, onRun }: UploadWebsitesFileProps) {
  const [file, setFile] = useState<WebsitesFile | null>(null);
  const [fileName, setFileName] = useState("");
  const [uploading, setUploading] = useState(false);
  // Why the file can't be used, plus each problem the server found in its content.
  const [error, setError] = useState<{ message: string; details: string[] }>();
  const input = useRef<HTMLInputElement>(null);

  const upload = async (picked: File | undefined) => {
    if (!picked) return;
    setUploading(true);
    setError(undefined);
    setFile(null);
    try {
      if (!picked.name.toLowerCase().endsWith(".json")) throw new Error("it isn't a .json file");
      if (picked.size > MAX_BYTES) throw new Error(`it's larger than ${MAX_BYTES / 1000} KB`);
      if (picked.size === 0) throw new Error("it's empty");
      let data: unknown;
      try {
        data = JSON.parse(await readText(picked));
      } catch {
        throw new Error("it isn't valid JSON");
      }
      // The server checks the content in full and only saves a valid file.
      setFile(await uploadWebsitesFileAPI(picked.name, data));
      setFileName(picked.name);
    } catch (err) {
      const details = err instanceof GeneratorApiError ? err.details.map((d) => d.message) : [];
      setError({
        message: details.length > 0 ? `${picked.name} isn't a valid websites-by-category file.` : `Couldn't use ${picked.name}: ${errorMessage(err)}`,
        details,
      });
    } finally {
      setUploading(false);
      // Lets the same file be picked again after editing it.
      if (input.current) input.current.value = "";
    }
  };

  const options = file ? runOptionsFor(file, formValues) : {};
  const problems = file ? validateValues(command, options) : [];
  const groups = file ? sitesToBrowse(file, options).filter((g) => g.sites.length > 0) : [];
  const siteCount = groups.reduce((n, g) => n + g.sites.length, 0);
  const perSite = typeof options.max_per_site === "number" ? options.max_per_site : Number(
    command.options.find((o) => o.key === "max_per_site")?.default ?? 5
  );
  const destination = options.append
    ? String(options.db)
    : String(options.output ?? command.options.find((o) => o.key === "output")?.default ?? "generated_articles.json");

  return (
    <div className="mb-3">
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        className="d-none"
        data-testid="generator-upload"
        disabled={disabled || uploading}
        onChange={(e) => upload(e.target.files?.[0])}
      />
      <button
        type="button"
        className="btn btn-outline-primary m-0"
        disabled={disabled || uploading}
        onClick={() => input.current?.click()}
      >
        <i className="bi bi-upload" aria-hidden="true" /> {uploading ? "Uploading…" : "Upload websites JSON"}
      </button>
      <span className="form-text ms-2">
        A websites-by-category <code>.json</code> file (up to {MAX_BYTES / 1000} KB), like{" "}
        <code>article-generator/websites_by_category.json</code>.
      </span>

      {error && (
        <div className="alert alert-danger mt-2" role="alert">
          {error.message}
          {error.details.length > 0 && (
            <>
              {" "}
              Fix {error.details.length === 1 ? "this" : "these"} and upload it again:
              <ul className="mb-0 mt-1 small">
                {error.details.map((detail) => (
                  <li key={detail}>{detail}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      {file && (
        <div className="card mt-2" role="region" aria-label="Generation preview">
          <div className="card-body">
            <h6 className="card-title">Generate from {fileName}?</h6>
            <p className="mb-2">
              {siteCount === 0
                ? "No sites to browse: every site in this file is marked invalid."
                : `Browses ${plural(siteCount, "site")} in ${plural(groups.length, "category", "categories")}, up to ${plural(
                    perSite,
                    "article"
                  )} per site (at most ${siteCount * perSite} new articles; ones already generated are skipped). `}
              {siteCount > 0 && (
                <>
                  New articles go to <code>{destination}</code>.
                </>
              )}
            </p>

            <table className="table table-sm align-middle mb-2">
              <thead>
                <tr>
                  <th scope="col">Category</th>
                  <th scope="col">Sites</th>
                </tr>
              </thead>
              <tbody>
                {sitesToBrowse(file, options).map((group) => (
                  <tr key={group.category}>
                    <td className="text-nowrap">
                      {group.category} <span className="badge bg-secondary">{group.sites.length}</span>
                    </td>
                    <td className="small">
                      {group.sites.map((site) => site.name).join(", ") || <span className="text-muted">none</span>}
                      {group.skippedInvalid > 0 && (
                        <span className="text-muted"> ({group.skippedInvalid} marked invalid, skipped)</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <CommandPreview command={formatCommand(spec, command, toArgs(command, options))} />

            {problems.map((problem) => (
              <div className="text-danger small" key={problem.message}>
                {problem.message}. Change it in the form below.
              </div>
            ))}

            <div className="mt-2">
              <button
                type="button"
                className="btn btn-primary"
                disabled={disabled || problems.length > 0 || siteCount === 0}
                onClick={() => {
                  onRun(options);
                  setFile(null);
                }}
              >
                <i className="bi bi-play-fill" /> Run generator
              </button>
              <button type="button" className="btn btn-outline-secondary" onClick={() => setFile(null)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
