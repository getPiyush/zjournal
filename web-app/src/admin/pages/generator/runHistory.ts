import { OptionValues, RunStatus } from "./types";

// The last few runs, kept in this browser only so the admin can see recent results and re-use
// their options. Storage can be unavailable (private mode, blocked site data): then there's
// simply no history.

export type HistoryEntry = {
  id: string;
  command: string;
  options: OptionValues;
  argv: string[];
  status: RunStatus["status"];
  exitCode: number | null;
  startedAt: number;
  durationMs: number;
};

const KEY = "zjournal.generatorRuns";
export const HISTORY_LIMIT = 10;

export const loadHistory = (): HistoryEntry[] => {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const saveHistory = (entries: HistoryEntry[]) => {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(entries.slice(0, HISTORY_LIMIT)));
  } catch {
    // Not worth bothering the admin about.
  }
};

export const addToHistory = (entries: HistoryEntry[], run: RunStatus, options: OptionValues): HistoryEntry[] =>
  [
    {
      id: run.id,
      command: run.command,
      options,
      argv: run.argv,
      status: run.status,
      exitCode: run.exitCode,
      startedAt: run.startedAt,
      durationMs: run.durationMs,
    },
    ...entries.filter((entry) => entry.id !== run.id),
  ].slice(0, HISTORY_LIMIT);
