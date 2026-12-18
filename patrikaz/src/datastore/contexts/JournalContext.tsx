import * as React from "react";
import { defaultJournal } from "../../ApplicationConstants";
import type { ArticleT, Journal } from "../../types/domain";

type Action =
  | { type: "get_journal_success"; value: Journal }
  | { type: "update_journal_success"; value: Journal }
  | { type: "update_journal_loading" }
  | { type: "update_journal_error" }
  | { type: "update_page"; value: string }
  | { type: "close_panel" }
  | { type: "reset_page" }
  | { type: "update_current_article"; value: ArticleT };
type Dispatch = (action: Action) => void;

// panelOpen: whether the side panel (Categories / Archive sheet) is showing.
type State = { journal: Journal; status: string; panelOpen?: boolean };

type JournalProviderProps = { children: React.ReactNode };

const JournalStateContext = React.createContext<
  { state: State; dispatch: Dispatch } | undefined
>(undefined);

// Picking a panel page opens the side panel; close_panel hides it again.
function journalReducer(state: State, action: Action): State {
  if (action.type === "close_panel") return { ...state, panelOpen: false };
  const next = journalDataReducer(state, action);
  return { ...next, panelOpen: action.type === "update_page" ? true : state.panelOpen };
}

function journalDataReducer(state: State, action: Action): State {
  switch (action.type) {
    case "update_journal_success": {
      return { status: "success", journal: action.value };
    }

    case "update_journal_loading": {
      return { status: "loading", journal: state.journal };
    }

    case "update_journal_error": {
      return { status: "error", journal: state.journal };
    }

    case "get_journal_success": {
      return { status: "success", journal: action.value };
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
