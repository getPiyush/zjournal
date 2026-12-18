import { Pencil } from "lucide-react";

import { ArticleT } from "../../Types";
import { Button } from "../../ui/button";
import { getUid } from "../../utils/componentUtil";

type SaveButtonProps = {
  article: ArticleT;
  onSave: (article: ArticleT, isNew: boolean) => void;
};

export default function SaveButton({ article, onSave }: SaveButtonProps) {
  const saveArticle = () => {
    const isNew = article.origin === "local";
    const finalArticle = isNew
      ? { ...article, id: getUid(), origin: "server" as const }
      : { ...article, updatedAt: new Date() };
    onSave(finalArticle, isNew);
  };

  return (
    <Button size="sm" disabled={article.title === "" || article.content.length === 0} onClick={saveArticle}>
      <Pencil aria-hidden="true" className="size-4" />
      {article.origin === "local" ? "Add Article" : "Update Article"}
    </Button>
  );
}
