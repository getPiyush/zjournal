import { parsex } from "../../utils/parserUtil";
import { ArticleT } from "../../Types";
import { Badge, Card, CardBody, CardFooter, CardTitle } from "../../ui";
import { cn } from "../../ui/cn";
import { Byline, ReadLink, getArticleSummary, liftOnHover } from "./articleCardParts";
import { Cover } from "./Cover";

type ArticleCardProps = {
  article: ArticleT;
  mode?: "view" | "edit";
  // Image beside the text instead of above it, for an article that has a row to itself.
  horizontal?: boolean;
};

export default function ArticleCard({ article, mode = "view", horizontal = false }: ArticleCardProps) {
  const { image, excerpt } = getArticleSummary(article, 200);

  const cover = (
    <Cover
      className={horizontal ? "h-full rounded-l-[calc(0.375rem-1px)] max-md:rounded-l-none max-md:rounded-t-[calc(0.375rem-1px)]" : "rounded-t-[calc(0.375rem-1px)]"}
      image={image}
      category={article.categryId}
      lazy
    />
  );

  const body = (
    <CardBody className="flex h-full flex-col" data-slot="card-text">
      <CardTitle>{parsex(article.title)}</CardTitle>
      {excerpt && <div className="line-clamp-3">{parsex(excerpt)}</div>}
      <div className="mt-auto pt-4">
        <div className="article-author mb-1 text-sm text-muted">
          <Byline article={article} mode={mode} />
        </div>
        <ReadLink article={article} mode={mode} />
      </div>
    </CardBody>
  );

  return (
    <Card className={cn("article-card mb-4", liftOnHover)}>
      {horizontal ? (
        <div className="flex h-full flex-wrap">
          <div className="w-full md:w-1/3" data-slot="card-media">
            {cover}
          </div>
          <div className="w-full md:w-2/3">{body}</div>
        </div>
      ) : (
        <>
          {cover}
          {body}
        </>
      )}
      {mode === "edit" && (
        <CardFooter>
          <Badge variant="dark">{article.id}</Badge>
        </CardFooter>
      )}
    </Card>
  );
}
