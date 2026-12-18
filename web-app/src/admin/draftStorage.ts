import { ArticleT } from "@zjournal/ui-library";

// A local backup of the article being edited, so unsaved work survives what the unsaved-changes
// guard can't stop: the session expiring (which swaps the editor for the sign-in page), a crash,
// or the tab being closed anyway. Kept per article in localStorage until the article is saved or
// the admin discards it.

const KEY_PREFIX = "zjournal.admin.draft.";

export type StoredDraft = {
  article: ArticleT;
  savedAt: number;
};

// A new article has no id until its first save.
const keyFor = (articleId: string) => `${KEY_PREFIX}${articleId || "new"}`;

export const loadDraft = (articleId: string): StoredDraft | null => {
  try {
    const raw = localStorage.getItem(keyFor(articleId));
    if (!raw) return null;
    const draft = JSON.parse(raw);
    return draft && typeof draft.savedAt === "number" && draft.article ? draft : null;
  } catch {
    return null;
  }
};

export const saveDraft = (article: ArticleT) => {
  try {
    const draft: StoredDraft = { article, savedAt: Date.now() };
    localStorage.setItem(keyFor(article.id), JSON.stringify(draft));
  } catch {
    // storage unavailable or full: the in-tab guard still protects the edits
  }
};

export const clearDraft = (articleId: string) => {
  try {
    localStorage.removeItem(keyFor(articleId));
  } catch {
    // storage unavailable: nothing to clear
  }
};
