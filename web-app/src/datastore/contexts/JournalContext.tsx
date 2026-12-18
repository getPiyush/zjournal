import * as React from "react";
import { defaultJournal } from "../../ApplicationConstants";
import { ArticleT, Journal } from "@zjournal/ui-library";

type Action =
  | { type: "get_journal_success"; value: Journal }
  | { type: "get_journal_loading" }
  | { type: "get_journal_error" }
  | { type: "update_journal_success"; value: Journal }
  | { type: "update_journal_loading" }
  | { type: "update_journal_error" }
  | { type: "update_page"; value: string }
  | { type: "close_panel" }
  | { type: "reset_page" }
  | { type: "update_current_article"; value: ArticleT };
type Dispatch = (action: Action) => void;

// panelOpen: whether the side panel (categories or archive, per journal.selectedPage) is showing.
type State = { journal: Journal; status: string; panelOpen?: boolean };

type JournalProviderProps = { children: React.ReactNode };

const JournalStateContext = React.createContext<
  { state: State; dispatch: Dispatch } | undefined
>(undefined);

// Choosing a page opens the side panel on it; close_panel hides it again. Everything else keeps
// the panel as it is.
function journalReducer(state: State, action: Action): State {
  if (action.type === "close_panel") return { ...state, panelOpen: false };
  const next = journalDataReducer(state, action);
  return { ...next, panelOpen: action.type === "update_page" ? true : state.panelOpen ?? false };
}

function journalDataReducer(state: State, action: Exclude<Action, { type: "close_panel" }>) {
  switch (action.type) {
    case "get_journal_loading": {
      return { status: "loading", journal: state.journal };
    }

    case "get_journal_error": {
      return { status: "error", journal: state.journal };
    }

    // currentArticle is the editor's working copy and lives only in this tab: keep it, whatever
    // the server sends (it no longer stores it, and hides any old copy from anonymous reads).
    case "update_journal_success": {
      return { status: "success", journal: { ...action.value, currentArticle: state.journal.currentArticle } };
    }

    case "update_journal_loading": {
      return { status: "loading", journal: state.journal };
    }

    case "update_journal_error": {
      return { status: "error", journal: state.journal };
    }

    case "get_journal_success": {
      return { status: "success", journal: { ...action.value, currentArticle: state.journal.currentArticle } };
    }

    case "update_page": {
      return {
        journal: { ...state.journal, selectedPage: action.value },
        status: "",
      };
    }

    case "reset_page": {
      return {
        journal: { ...state.journal, selectedPage: "home" },
        status: "",
      };
    }

    case "update_current_article": {
      return {
        journal: { ...state.journal, currentArticle: action.value },
        status: "",
      };
    }

    default: {
      throw new Error(`Unhandled action type: ${action}`);
    }
  }
}

function JournalProvider({ children }: JournalProviderProps) {
  const [state, dispatch] = React.useReducer(journalReducer, {
    journal: defaultJournal,
    status: "",
    panelOpen: false,
  });

  const value = { state, dispatch };
  return (
    <JournalStateContext.Provider value={value}>
      {children}
    </JournalStateContext.Provider>
  );
}

function useJournal() {
  const context = React.useContext(JournalStateContext);
  if (context === undefined) {
    throw new Error("useJournal must be used within a JournalProvider");
  }
  return context;
}

export { JournalProvider, useJournal };
