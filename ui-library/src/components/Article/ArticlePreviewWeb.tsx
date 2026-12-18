import React from "react";
import { Card, CardBody, CardTitle } from "../../ui/elements";

import { parsex } from "../../utils/parserUtil";

import { ArticleT } from "../../Types";
import { getDate, removeHTML } from "../../utils/componentUtil";
import { highlightHtml } from "../../utils/highlight";
import { ArticleHighlight, highlightWordsFor } from "./articleFilters";
import { Cover } from "../Home/Cover";

type ArticleProps = {
  data: ArticleT;
  // Marks the searched words in the title, author and snippet.
  highlight?: ArticleHighlight;
  basePath?: string;
};

// The start of the text, cut at the first space after `length` characters.
const snippet = (text: string, length: number) => {
  const end = text.indexOf(" ", length);
  return end === -1 ? text : text.slice(0, end);
};

export default function ArticlePreviewWeb({ data, highlight, basePath = "/web" }: ArticleProps) {
  const contentArray: Array<string | null> = [null, null];
  return (
    <Card className="mb-4" key={`key_${data.title.replace(/[^A-Z0-9]/gi, "_")}`}>
      <CardBody>
        <CardTitle>
          <a href={`article/${data.id}`}>{parsex(highlightHtml(data.title, highlightWordsFor(highlight, "title")))}</a>
        </CardTitle>
        <div data-slot="card-text">
          {data.author && (
            <div className="article-author">
              By{" "}
              <a href={`${basePath}/articles?authorId=${encodeURIComponent(data.author)}`}>
                {parsex(highlightHtml(data.author, highlightWordsFor(highlight, "author")))}
              </a>
            </div>
          )}
          <div>
            Created:<b>{getDate(data.createdAt)}</b>{" "}
          </div>
          {data.createdAt !== data.updatedAt && (
            <div>
              Last Updated:
              <b>{getDate(data.updatedAt)}</b>
            </div>
          )}
          {data.content.map((item, index) => {
            if (item.componenType === "Image" && !contentArray[0]) {
              contentArray[0] = typeof item.data === "string" ? item.data : item.data[0] || "";
              return (
                <Cover
                  key={`articlecomp_${index}_${data.id}`}
                  className="my-2 rounded"
                  image={contentArray[0]}
                  category={data.categryId}
                  shape="card"
                  lazy
                />
              );
            }

            if (item.componenType === "Paragraph" && !contentArray[1]) {
              contentArray[1] = snippet(removeHTML(item.data), 200);
              return (
                <div key={`articlecomp_${index}_${data.id}`} data-slot="snippet">
                  {parsex(highlightHtml(contentArray[1], highlightWordsFor(highlight, "content")))}...{" "}
                  <a href={`article/${data.id}`}>read more</a>
                </div>
              );
            }
          })}
        </div>
      </CardBody>
    </Card>
  );
}
