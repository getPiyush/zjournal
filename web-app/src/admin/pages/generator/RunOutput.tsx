import { Link } from "react-router-dom";
import { parsex } from "@zjournal/ui-library";
import { CreatedArticles, LogLine, RunStatus } from "./types";

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

function Created({ created }: { created: CreatedArticles }) {
  const count = created.articles.length;
  return (
    <div className="mt-3">
      <p className="mb-1">
        {count === 0 ? "No new articles in " : `${count} new article${count === 1 ? "" : "s"} in `}
        <code>{created.path}</code>
      </p>
      {created.backend && count > 0 && created.backend !== "php" && (
        <p className="small text-muted mb-1">
          A running {created.backend} backend keeps db.json in memory: restart it to see these articles. Until then, a
          save from the admin panel can overwrite them.
        </p>
      )}
      {count > 0 && (
        <ul className="generator-created">
          {created.articles.map((article) => (
            <li key={article.id}>
              {created.backend ? (
                <Link to={`/admin/editor?id=${encodeURIComponent(article.id)}`}>{parsex(article.title) || article.id}</Link>
              ) : (
                parsex(article.title) || article.id
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

type RunOutputProps = {
  run: RunStatus | null;
  log: LogLine[];
  // A request that failed before (or while) the run was going, e.g. the server being down.
  requestError?: string;
};

export default function RunOutput({ run, log, requestError }: RunOutputProps) {
  if (!run && !requestError) return null;

  return (
    <section aria-label="Run output" className="mb-4">
      {requestError && (
        <div className="alert alert-danger" role="alert">
          {requestError}
        </div>
      )}
      {run?.status === "running" && (
        <div className="alert alert-info d-flex align-items-center" role="status">
          <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
          Running… {seconds(run.durationMs)}
        </div>
      )}
      {run?.status === "succeeded" && (
        <div className="alert alert-success" role="status">
          <i className="bi bi-check-circle-fill" /> Finished: exit code {run.exitCode} in {seconds(run.durationMs)}
        </div>
      )}
      {run?.status === "failed" && (
        <div className="alert alert-danger" role="alert">
          <i className="bi bi-x-circle-fill" /> Failed: exit code {run.exitCode} after {seconds(run.durationMs)}
          {run.error && <div className="small">{run.error}</div>}
          {!run.error && log.length > 0 && <div className="small">{lastError(log)}</div>}
        </div>
      )}
      {run && (
        <pre className="generator-log font-monospace" data-testid="run-log">
          {log.length === 0 && <span className="text-muted">No output yet.</span>}
          {log.map((line, index) => (
            <div key={index} className={line.stream === "stderr" ? "generator-log-stderr" : undefined}>
              {line.text}
            </div>
          ))}
        </pre>
      )}
      {run?.status === "succeeded" && run.created && <Created created={run.created} />}
    </section>
  );
}

// The most useful one-line reason for a failure: the last thing the command wrote to stderr.
const lastError = (log: LogLine[]) => {
  for (let i = log.length - 1; i >= 0; i--) {
    if (log[i].stream === "stderr" && log[i].text.trim()) return log[i].text;
  }
  return "";
};
