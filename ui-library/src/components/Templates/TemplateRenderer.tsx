import { ArticleT } from "../../Types";
import { getArticleFromId } from "../../utils/componentUtil";
import ArticleCard from "../Home/ArticleCard";
import HeroArticle from "../Home/HeroArticle";
import { Card, CardBody, CardTitle, SpinnerIcon } from "../../ui/elements";
import { cn } from "../../ui/cn";

// A template line starting with "#" is a section heading ("# Latest") rather than article ids.
const headingPattern = /^\s*#+\s*(.*)$/;
export const getTemplateHeading = (line: string): string | null => {
  const match = line.match(headingPattern);
  return match ? match[1].trim() : null;
};

export const parseTemplateArticleIds = (dataString: string): string[] =>
  dataString
    .split("\n")
    .filter((line) => getTemplateHeading(line) === null)
    .join(",")
    .replace(/\|/g, ",")
    .split(",")
    .filter(Boolean);

type TemplateRendererProps = {
  dataString: string;
  invalidArticleError: (articleId: string, flag: boolean) => void;
  mode: "view" | "edit";
  articles: ArticleT[];
  status: string;
};

export const TemplateRenderer = ({
  dataString,
  invalidArticleError,
  mode,
  articles,
  status,
}: TemplateRendererProps) => {
  const invalidArticleCard = (id) => {
    if (status === "loading") {
      return articleLoadingCard();
    } else {
      return (
        <Card className="mb-4 border-danger">
          <CardBody className="text-danger">
            <CardTitle>Invalid Article</CardTitle>
            <p className="mb-0">
              The article id : <b>{id}</b> is invald/corrupt, <br />
              Please use a valid article id.
            </p>
          </CardBody>
        </Card>
      );
    }
  };

  const articleLoadingCard = () => (
    <Card className="mb-4 border-info">
      <CardBody>
        <div className="flex justify-center">
          <div className="m-4">
            <SpinnerIcon className="text-primary" />
          </div>
          <div className="m-4">Please wait while the Article gets loaded..</div>
        </div>
      </CardBody>
    </Card>
  );

  const invalidArticleFound = (articleId, flag) => {
    if (status !== "loading") invalidArticleError(articleId, flag);
  };

  const rowData = dataString.split("\n");
  // Only the template's first article row can be the hero, and only when it holds one article.
  const firstArticleRow = rowData.findIndex((row) => getTemplateHeading(row) === null);

  return (
    <div className="container">
      {rowData.map((row, index) => {
        const heading = getTemplateHeading(row);
        if (heading !== null) {
          return heading ? (
            <h4 className="template-heading mt-6 mb-4 border-b border-primary/25 pb-2" key={`heading_${index}`}>
              {heading}
            </h4>
          ) : null;
        }

        const columnData = row.split("|");
        // A lone article spans the row; several stack on phones, pair up on tablets and
        // share the row from desktop width. Each card fills its column, so every card in a row has
        // the same height.
        const colClass = cn(
          "flex w-full min-w-0 px-3 [&>*]:min-w-0 [&>*]:flex-auto",
          columnData.length > 1 && "md:w-1/2 lg:w-auto lg:flex-1"
        );
        return (
          <div className="-mx-3 flex flex-wrap" data-columns={columnData.length} key={`row_${index}`}>
            {columnData.map((articleId, colIndex) => {
              const article = getArticleFromId(articleId, articles);
              let articleComp =
                mode === "edit"
                  ? invalidArticleCard(articleId)
                  : status === "loading"
                    ? articleLoadingCard()
                    : null;

              if (article && article.id) {
                invalidArticleFound(articleId, false);
                const single = columnData.length === 1;
                articleComp =
                  single && index === firstArticleRow ? (
                    <HeroArticle mode={mode} article={article} />
                  ) : (
                    // Any other article with a row to itself gets a wide, image-beside-text card.
                    <ArticleCard mode={mode} article={article} horizontal={single} />
                  );
              } else {
                invalidArticleFound(articleId, true);
              }

              // Readers never see a slot for an article that could not be found.
              if (!articleComp) return null;

              return (
                <div className={colClass} key={`col_${index}_${colIndex}_${articleId}`}>
                  {articleComp}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};
