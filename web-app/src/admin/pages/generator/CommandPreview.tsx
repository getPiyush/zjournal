import { useEffect, useState } from "react";
import { notifyError } from "../../../datastore/notifications";

// The command the current options amount to, as you'd type it from the repo root.
export default function CommandPreview({ command }: { command: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => setCopied(false), [command]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
    } catch (err) {
      notifyError("Couldn't copy the command", err);
    }
  };

  return (
    <div className="mb-3">
      <div className="d-flex justify-content-between align-items-center mb-1">
        <span className="form-label mb-0">Command preview</span>
        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={copy}>
          <i className={`bi ${copied ? "bi-clipboard-check" : "bi-clipboard"}`} />
          &nbsp;{copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="generator-command font-monospace" data-testid="command-preview">
        {command}
      </pre>
    </div>
  );
}
