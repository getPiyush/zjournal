import React from "react";
import { Button } from "../../ui/button";
import { Badge, Card, CardBody, CardTitle } from "../../ui/elements";
import { Tooltip } from "../../ui/overlays";

import { parsex } from "../../utils/parserUtil";
import { ArticleT } from "../../Types";
import { getDate } from "../../utils/componentUtil";
import { Cover } from "../Home/Cover";
import { highlightHtml } from "../../utils/highlight";
import { ArticleHighlight, highlightWordsFor } from "../Article/articleFilters";

type ArticlePreviewProps = {
  data: ArticleT;
  onEdit: (article: ArticleT) => void;
  // Marks the searched words in the title, author and id.
  highlight?: ArticleHighlight;
};

export default function ArticlePreview({ data, onEdit, highlight }: ArticlePreviewProps) {
  const editArticle = () => {
    onEdit(data);
  };

  const getPublishedComponent = (published) => {
    if (published) {
      return <Badge pill variant="success">Published</Badge>;
    }

    return <Badge pill variant="warning">Not Published</Badge>;
  };

  const getDeletedComponent = (deleted) => {
    return deleted?<Badge pill variant="danger">Deleted</Badge>:<span></span>;
  };

  let breaker = false;

  return (
    <React.Fragment>
      <Card className="mb-4" key={`key_${data.title.replace(/[^A-Z0-9]/gi, "_")}`}>
        <CardBody>
          <div className="flex items-center justify-between">
            <div>{getPublishedComponent(data.published)}</div>
            <div>{getDeletedComponent(data.deleteFlag)}</div>
            <Tooltip content="Click to copy to clipboard!" side="right">
              <Button
                variant="outline-secondary"
                size="sm"
                disabled={!navigator.clipboard}
                onClick={() => {
                  navigator.clipboard.writeText(data.id).then(
                    () => {
                      console.log("Copy to clipboard successful");
                    },
                    () => {
                      console.log("Error in copying to clipboard!");
                    }
                  );
                }}
              >
                id : {parsex(highlightHtml(data.id, highlightWordsFor(highlight, "id")))}
              </Button>
            </Tooltip>
          </div>
          <CardTitle>{parsex(highlightHtml(data.title, highlightWordsFor(highlight, "title")))}</CardTitle>
          {data.author && (
            <div className="article-author">
              By <b>{parsex(highlightHtml(data.author, highlightWordsFor(highlight, "author")))}</b>
            </div>
          )}
          <div>
            Created:<b>{getDate(data.createdAt)}</b> | Last Updated:
            <b>{getDate(data.updatedAt)}</b>
          </div>
          {data.content.map((item) => {
            if (item.componenType === "Image" && !breaker) {
              breaker = true;
              return (
                <Cover
                  key={`articlecomp_${item.componentId}`}
                  className="my-2 rounded"
                  image={typeof item.data === "string" ? item.data : item.data[0] || ""}
                  category={data.categryId}
                  shape="card"
                  lazy
                />
              );
            }
          })}

          <Button onClick={editArticle}>Edit</Button>
        </CardBody>
      </Card>
    </React.Fragment>
  );
}
