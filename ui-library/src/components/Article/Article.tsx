import { articleViewerClasses, subHeaderClasses } from "./Article.styles";
import { Badge } from "../../ui/elements";

import { parsex } from "../../utils/parserUtil";
import { ArticleT } from "../../Types";
import { getDate } from "../../utils/componentUtil";
import { PageNotFound } from "../PageNotFound";
import LoadingPage from "../Loader/LoadingPage";
import ArticleContainer from "./ArticleContainer";

type ArticleProps = {
  article: ArticleT | null;
  status?: string;
  disableTextSelect?: boolean;
  onBrowseCategories?: () => void;
  basePath?: string;
};

export default function Article({ article, status, disableTextSelect, onBrowseCategories, basePath = "/web" }: ArticleProps) {
  const getNoArticle = () => {
    return status === "loading" ? (
      <LoadingPage />
    ) : (
      <PageNotFound onBrowseCategories={onBrowseCategories} basePath={basePath} />
    );
  };

  return (
    <div className={articleViewerClasses()}>
      {article && article.title !== "" && !article.deleteFlag ? (
        <div className={articleViewerClasses(disableTextSelect)}>
          <h1>{parsex(article.title)}</h1>
          <div className={subHeaderClasses}>
            <span>
              By{" "}
              <a href={`${basePath}/articles?authorId=${encodeURIComponent(article.author)}`}>
                <b>{article.author}</b>
              </a>{" "}
              on {getDate(article.createdAt)}
            </span>
            <div>
              <Badge variant="success">{article.categryId}</Badge>
            </div>
          </div>
          <ArticleContainer containerJson={article.content} category={article.categryId} />
          {article.createdAt !== article.updatedAt && (
            <div className={subHeaderClasses}>
              <i>
                Last Updated on <b>{getDate(article.updatedAt)}</b>
              </i>
            </div>
          )}
        </div>
      ) : (
        getNoArticle()
      )}
    </div>
  );
}
