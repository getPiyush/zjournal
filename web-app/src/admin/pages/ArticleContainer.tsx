import React, { useEffect, useRef, useState } from "react";
import { ArticleT, Article, ArticleEditor, SaveButton, PageTitle } from "@zjournal/ui-library";
import { useArticle } from "../../datastore/contexts/ArticleContext";
import { useJournal } from "../../datastore/contexts/JournalContext";
import { addArticleToDB, updateArticleinDB } from "../../datastore/actions/ArticleActions";
import { defaultArticle } from "../../ApplicationConstants";
import { properties } from "../../properties";
import { useUnsavedChangesGuard } from "../useUnsavedChangesGuard";
import { clearDraft, loadDraft, saveDraft, StoredDraft } from "../draftStorage";

const UNSAVED_CHANGES_MESSAGE = "You have unsaved changes to this article. Leave without saving them?";

const sameArticle = (a: ArticleT, b: ArticleT) => JSON.stringify(a) === JSON.stringify(b);

type ArticleContainerProps = {
  inArticle: ArticleT;
  setOutArticle: (article: ArticleT) => void;
};

export default function ArticleContainer({
  inArticle,
  setOutArticle,
}: ArticleContainerProps) {
  const { dispatch, state: aState } = useArticle();
  const { state: jState } = useJournal();

  const [article, setArticle] = useState(inArticle);
  const [editMode, setEditMode] = useState(true);
  // The latest edits (previewed or not) and the version last saved to the server. They differ
  // while there are unsaved changes; leaving the editor then asks first.
  const [draft, setDraft] = useState(inArticle);
  const [lastSaved, setLastSaved] = useState(inArticle);
  const pendingSave = useRef<ArticleT | null>(null);
  // The id the edits were backed up under. A new article gets its id from SaveButton, so the
  // article being saved no longer carries it.
  const pendingSaveDraftId = useRef("");
  // Bumped to remount ArticleEditor (which only reads articleIn on mount) with a restored draft.
  const [editorKey, setEditorKey] = useState(0);
  // A backup left by an earlier visit (e.g. the session expired mid-edit), offered once on open.
  const [restorable, setRestorable] = useState<StoredDraft | null>(() => {
    const stored = loadDraft(inArticle.id);
    if (stored && sameArticle(stored.article, inArticle)) {
      clearDraft(inArticle.id);
      return null;
    }
    return stored;
  });

  const dirty = !sameArticle(draft, lastSaved);
  useUnsavedChangesGuard(dirty, UNSAVED_CHANGES_MESSAGE, () => clearDraft(draft.id));

  // Back up unsaved edits locally. Not while a backup is still on offer: editing first must not
  // overwrite it before the admin has chosen to restore or discard it.
  useEffect(() => {
    if (dirty && !restorable) saveDraft(draft);
  }, [draft, lastSaved, restorable]);

  const restoreDraft = () => {
    if (!restorable) return;
    setArticle(restorable.article);
    setDraft(restorable.article);
    setEditMode(true);
    setEditorKey((key) => key + 1);
    setRestorable(null);
  };

  const discardDraft = () => {
    clearDraft(inArticle.id);
    setRestorable(null);
  };

  const savedArticle = aState.status === "add_article_success" && aState.articles.length > 0 ? aState.articles[0] : null;

  // Settle a save once its request finishes. A failed save leaves the changes unsaved.
  useEffect(() => {
    const saving = pendingSave.current;
    if (!saving || aState.status === "loading") return;
    pendingSave.current = null;
    if (aState.status === "add_article_success" && aState.articles[0]) {
      clearDraft(pendingSaveDraftId.current);
      // Continue with the created article (it now has an id), so saving again updates it
      // instead of creating a duplicate.
      const created = aState.articles[0];
      setArticle(created);
      setDraft(created);
      setLastSaved(created);
    } else if (aState.status === "success") {
      clearDraft(pendingSaveDraftId.current);
      // Continue with the saved version too: SaveButton stamps a new updatedAt on it, so keeping
      // the pre-save draft would look like unsaved changes straight after saving.
      setArticle(saving);
      setDraft(saving);
      setLastSaved(saving);
    }
  }, [aState]);

  const onSave = (savedArticleOut: ArticleT, isNew: boolean) => {
    pendingSave.current = savedArticleOut;
    pendingSaveDraftId.current = article.id;
    if (isNew) {
      addArticleToDB(dispatch, savedArticleOut);
    } else {
      updateArticleinDB(dispatch, savedArticleOut);
    }
  };

  const showPreview = (updatedArticle: ArticleT) => {
    setArticle(updatedArticle);
    setDraft(updatedArticle);
    setOutArticle(updatedArticle);
    setEditMode(false);
  };

  const hidePreview = () => {
    setEditMode(true);
  };

  return (
    <div id="article_editor" className="editor container">
      <div className="row">
        <div className="col">
          <PageTitle title="Article Editor" />{" "}
        </div>
      </div>
      {restorable && (
        <div className="alert alert-warning d-flex flex-wrap align-items-center gap-2" role="alert">
          <span className="me-auto">
            <i className="bi bi-clock-history me-2" />
            You have unsaved changes to this article from{" "}
            {new Date(restorable.savedAt).toLocaleString()}.
          </span>
          <button type="button" className="btn btn-warning btn-sm" onClick={restoreDraft}>
            Restore unsaved changes
          </button>
          <button type="button" className="btn btn-outline-secondary btn-sm" onClick={discardDraft}>
            Discard
          </button>
        </div>
      )}
      <div className="row">
        <div className="col">
          {editMode && (
            <ArticleEditor
              key={editorKey}
              articleIn={article}
              setPreview={showPreview}
              defaultArticle={defaultArticle}
              availableComponents={jState.journal?.components ?? []}
              categories={jState.journal?.categories ?? []}
              savedArticle={savedArticle}
              onChange={setDraft}
            />
          )}
          {!editMode && (
            <React.Fragment>
              <div className="top-action-box">
                <SaveButton article={article} onSave={onSave} />
                <button
                  className="btn btn-primary btn-sm"
                  onClick={hidePreview}
                >
                  <i className="bi bi-pencil"></i>&nbsp;&nbsp;Edit
                </button>
              </div>
              <hr />
              <Article article={article} status="success" disableTextSelect={properties.disableTextSelect} />
            </React.Fragment>
          )}
        </div>
      </div>
    </div>
  );
}
