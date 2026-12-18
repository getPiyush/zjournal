import { parsex } from "../../utils/parserUtil";
import { ArticleT } from "../../Types";
import { Badge, Card, CardBody, CardFooter } from "../../ui";
import { cn } from "../../ui/cn";
import { Byline, ReadLink, getArticleSummary, liftOnHover } from "./articleCardParts";
import { Cover } from "./Cover";

type HeroProps = {
  article: ArticleT;
  mode?: "view" | "edit";
};

// The lead story: image beside the text from tablet width, stacked above it on phones.
export default function HeroArticle({ article, mode = "view" }: HeroProps) {
  const { image, excerpt } = getArticleSummary(article, 320);

  return (
    <Card className={cn("hero-article mb-4 border-light", liftOnHover)}>
      <div className="flex flex-wrap items-center">
        <div className="w-full md:w-7/12" data-slot="card-media">
          <Cover className="rounded-md" image={image} category={article.categryId} />
        </div>
        <div className="w-full md:w-5/12">
          <CardBody>
            <h2>{parsex(article.title)}</h2>
            <small className="article-author text-muted">
              <Byline article={article} mode={mode} />
            </small>
            {excerpt && <div className="my-4 line-clamp-5 text-xl font-light">{parsex(excerpt)}</div>}
            <div className={excerpt ? "" : "mt-4"}>
              <ReadLink article={article} mode={mode} />
            </div>
          </CardBody>
        </div>
      </div>
      {mode === "edit" && (
        <CardFooter className="mt-2">
          <Badge variant="dark">{article.id}</Badge>
        </CardFooter>
      )}
    </Card>
  );
}
