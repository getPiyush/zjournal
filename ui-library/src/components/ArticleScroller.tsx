import { useState } from "react";
import { ArticleT } from "../Types";
import { Button } from "../ui/button";
import ArticlePreviewWeb from "./Article/ArticlePreviewWeb";

type ArticleScrollerProps = {
  articles: ArticleT[];
};

export const ArticleScroller = ({ articles }: ArticleScrollerProps) => {
  const [sarticles, setSArticles] = useState<ArticleT[]>([]);

  const addArticles = () => {
    setSArticles([...sarticles, ...articles]);
  };
  return (
    <div className="container">
      {sarticles.map((article) => (
        <ArticlePreviewWeb data={article} />
      ))}
      <div className="grid gap-2">
        <Button variant="link" onClick={addArticles}>
          Show More
        </Button>
      </div>
    </div>
  );
};
