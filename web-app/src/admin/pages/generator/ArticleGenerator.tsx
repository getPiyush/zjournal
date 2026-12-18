import { useEffect, useRef, useState } from "react";
import { getDate, PageTitle } from "@zjournal/ui-library";
import { applicationProperties } from "../../../ApplicationConstants";
import {
  GeneratorApiError,
  getGeneratorRunAPI,
  getGeneratorSpecAPI,
  startGeneratorRunAPI,
} from "../../../datastore/generatorApi";
import { formatCommand, isSet, toArgs, validateValues } from "./args";
import CommandPreview from "./CommandPreview";
import GenerationHistory from "./GenerationHistory";
import UploadWebsitesFile from "./UploadWebsitesFile";
import OptionField from "./OptionField";
import RunOutput from "./RunOutput";
import { addToHistory, HistoryEntry, loadHistory, saveHistory } from "./runHistory";
import { GeneratorSpec, LogLine, OptionValue, OptionValues, RunStatus, ValidationError } from "./types";

const errorMessage = (err: unknown) => (err instanceof Error && err.message ? err.message : String(err));

// Only the options that are set, so the request matches the preview.
const onlySetValues = (values: OptionValues): OptionValues => {
  const out: OptionValues = {};
  Object.keys(values).forEach((key) => {
    if (isSet(values[key])) out[key] = values[key];
  });
  return out;
};

const firstErrorByKey = (errors: ValidationError[]) => {
  const byKey: Record<string, string> = {};
  errors.forEach((error) => {
    if (error.key && !byKey[error.key]) byKey[error.key] = error.message;
  });
  return byKey;
};

// Runs the article-generator commands (generate, migrate, sync) through the generator server.
// The form is built from the server's option spec, which comes from the commands' own parsers.
export default function ArticleGenerator({ pollMs = 1000 }: { pollMs?: number }) {
  const [spec, setSpec] = useState<GeneratorSpec | null>(null);
  const [specError, setSpecError] = useState<string>();
  const [commandId, setCommandId] = useState<string>("");
  // The Generation history tab, shown instead of the command's form.
  const [showHistory, setShowHistory] = useState(false);
  const [values, setValues] = useState<Record<string, OptionValues>>({});
  const [showErrors, setShowErrors] = useState(false);
  const [serverErrors, setServerErrors] = useState<ValidationError[]>([]);
  const [starting, setStarting] = useState(false);
  const [run, setRun] = useState<RunStatus | null>(null);
  const [log, setLog] = useState<LogLine[]>([]);
  const [requestError, setRequestError] = useState<string>();
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const runOptions = useRef<OptionValues>({});

  useEffect(() => {
    getGeneratorSpecAPI()
      .then((loaded) => {
        setSpec(loaded);
        setCommandId(loaded.commands[0]?.id ?? "");
      })
      .catch((err) =>
        setSpecError(
          `Couldn't load the generator options from ${applicationProperties.generatorUrl} (${errorMessage(err)}). ` +
            "Is the generator server running? Start it with npm run article-generator:server."
        )
      );
  }, []);

  const finished = (result: RunStatus) => {
    setHistory((current) => {
      const next = addToHistory(current, result, runOptions.current);
      saveHistory(next);
      return next;
    });
  };

  // Poll the running run for its new log lines until it finishes. A failed poll is retried.
  useEffect(() => {
    if (!run || run.status !== "running") return;
    const timer = setTimeout(async () => {
      try {
        const next = await getGeneratorRunAPI(run.id, run.nextSince);
        setRequestError(undefined);
        setLog((current) => [...current, ...next.log]);
        setRun(next);
        if (next.status !== "running") finished(next);
      } catch (err) {
        setRequestError(`Lost contact with the generator server, retrying: ${errorMessage(err)}`);
        setRun({ ...run });
      }
    }, pollMs);
    return () => clearTimeout(timer);
  }, [run, pollMs]);

  if (specError) {
    return (
      <div className="container">
        <PageTitle title="Article Generator" />
        <div className="alert alert-warning" role="alert">
          {specError}
        </div>
      </div>
    );
  }

  const command = spec?.commands.find((c) => c.id === commandId);
  if (!spec || !command) {
    return (
      <div className="container">
        <PageTitle title="Article Generator" />
        <p className="text-muted">Loading the generator options…</p>
      </div>
    );
  }

  const commandValues = values[command.id] || {};
  const running = starting || run?.status === "running";
  const clientErrors = validateValues(command, commandValues);
  const fieldErrors = firstErrorByKey([...(showErrors ? clientErrors : []), ...serverErrors]);
  const preview = formatCommand(spec, command, toArgs(command, commandValues));

  const setOption = (key: string, value: OptionValue) => {
    setServerErrors([]);
    setValues((current) => ({ ...current, [command.id]: { ...(current[command.id] || {}), [key]: value } }));
  };

  const switchCommand = (id: string) => {
    setShowHistory(false);
    setCommandId(id);
    setShowErrors(false);
    setServerErrors([]);
  };

  // `values` defaults to the form's; an upload's confirmed run passes its own.
  const startRun = async (values: OptionValues = commandValues) => {
    setShowErrors(true);
    if (validateValues(command, values).length > 0) return;

    const options = onlySetValues(values);
    runOptions.current = options;
    setStarting(true);
    setRequestError(undefined);
    setLog([]);
    setRun(null);
    try {
      const started = await startGeneratorRunAPI({ command: command.id, options });
      setLog(started.log);
      setRun(started);
      if (started.status !== "running") finished(started);
    } catch (err) {
      if (err instanceof GeneratorApiError && err.details.length > 0) setServerErrors(err.details);
      setRequestError(`Couldn't start the run: ${errorMessage(err)}`);
    } finally {
      setStarting(false);
    }
  };

  const reuse = (entry: HistoryEntry) => {
    switchCommand(entry.command);
    setValues((current) => ({ ...current, [entry.command]: entry.options }));
  };

  const formErrorsWithoutField = showErrors ? clientErrors.filter((error) => !error.key) : [];

  return (
    <div className="container article-generator">
      <PageTitle title="Article Generator" />

      <div className="btn-group mb-2" role="group" aria-label="Generator command">
        {spec.commands.map((c) => (
          <span key={c.id}>
            <input
              type="radio"
              className="btn-check"
              name="generatorCommand"
              id={`generatorCommand-${c.id}`}
              autoComplete="off"
              checked={!showHistory && c.id === command.id}
              // While a run is going, only its own command can be switched back to.
              disabled={running && c.id !== command.id}
              onChange={() => switchCommand(c.id)}
            />
            <label className="btn btn-outline-primary" htmlFor={`generatorCommand-${c.id}`}>
              {c.label}
            </label>
          </span>
        ))}
        <span>
          <input
            type="radio"
            className="btn-check"
            name="generatorCommand"
            id="generatorCommand-history"
            autoComplete="off"
            checked={showHistory}
            onChange={() => setShowHistory(true)}
          />
          <label className="btn btn-outline-primary" htmlFor="generatorCommand-history">
            <i className="bi bi-clock-history" aria-hidden="true" /> Generation history
          </label>
        </span>
      </div>

      {showHistory ? (
        <>
          <p className="text-muted">
            Every date the generator ran, with how many articles it created in each category. Click a date to list its
            articles, or a category to list just that category's.
          </p>
          <hr />
          {/* Reloads when a run finishes (it becomes the newest history entry). */}
          <GenerationHistory refreshKey={history[0]?.id} />
        </>
      ) : (
        <>
          <p className="text-muted">{command.description}</p>
          {command.exactlyOne.map((group) => (
            <p className="small" key={group.join()}>
              Set exactly one of{" "}
              {group.map((key, i) => (
                <span key={key}>
                  {i > 0 && " or "}
                  <code>{command.options.find((o) => o.key === key)?.flag}</code>
                </span>
              ))}
              . Fields marked <span className="text-danger">*</span> are required.
            </p>
          ))}
          {command.options.some((o) => o.key === "categories_file") && (
            <UploadWebsitesFile
              spec={spec}
              command={command}
              formValues={commandValues}
              disabled={running}
              onRun={(options) => {
                // The form shows what ran, so the run can be tweaked and repeated from it.
                setServerErrors([]);
                setValues((current) => ({ ...current, [command.id]: options }));
                startRun(options);
              }}
            />
          )}
          <hr />

          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              startRun();
            }}
          >
            <div className="row">
              {command.options.map((option) => (
                <div className="col-md-6" key={`${command.id}-${option.key}`}>
                  <OptionField
                    idPrefix={`generator-${command.id}`}
                    option={option}
                    value={commandValues[option.key]}
                    error={fieldErrors[option.key]}
                    disabled={running}
                    onChange={(value) => setOption(option.key, value)}
                  />
                </div>
              ))}
            </div>

            <CommandPreview command={preview} />

            {formErrorsWithoutField.map((error) => (
              <div className="text-danger small" key={error.message}>
                {error.message}
              </div>
            ))}
            <button type="submit" className="btn btn-primary mb-3" disabled={running}>
              {running ? (
                <>
                  <span className="spinner-border spinner-border-sm me-1" aria-hidden="true" />
                  Running…
                </>
              ) : (
                <>
                  <i className="bi bi-play-fill" /> Run
                </>
              )}
            </button>
          </form>

          <RunOutput run={run} log={log} requestError={requestError} />

          {history.length > 0 && (
            <section aria-label="Recent runs">
              <h6 className="admin-module-title">Recent runs (this browser)</h6>
              <table className="table table-sm align-middle">
                <tbody>
                  {history.map((entry) => (
                    <tr key={entry.id}>
                      <td className="text-nowrap">
                        {getDate(new Date(entry.startedAt))} {new Date(entry.startedAt).toLocaleTimeString()}
                      </td>
                      <td>{spec.commands.find((c) => c.id === entry.command)?.label ?? entry.command}</td>
                      <td>
                        <span className={`badge ${entry.status === "succeeded" ? "bg-success" : "bg-danger"}`}>
                          exit {entry.exitCode}
                        </span>
                      </td>
                      <td className="font-monospace small text-break">{entry.argv.join(" ") || "(defaults)"}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-outline-secondary btn-sm"
                          disabled={running}
                          onClick={() => reuse(entry)}
                        >
                          Use these options
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </>
      )}
    </div>
  );
}
