import React from "react";

import { cn } from "../ui/cn";

type PaginationProps = {
  /** Current page, 1-based. */
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  /** How many page numbers to show on each side of the current page. */
  siblings?: number;
};

type PageItem = number | "ellipsis-start" | "ellipsis-end";

// First, last, and a window around the current page, with gaps collapsed into ellipses.
export const getPageItems = (page: number, pageCount: number, siblings = 1): PageItem[] => {
  const start = Math.max(2, page - siblings);
  const end = Math.min(pageCount - 1, page + siblings);
  const items: PageItem[] = [1];

  if (start > 2) items.push("ellipsis-start");
  for (let i = start; i <= end; i++) items.push(i);
  if (end < pageCount - 1) items.push("ellipsis-end");
  if (pageCount > 1) items.push(pageCount);

  return items;
};

export function Pagination({ page, pageCount, onPageChange, siblings = 1 }: PaginationProps) {
  if (pageCount <= 1) return null;

  const goTo = (target: number) => {
    if (target >= 1 && target <= pageCount && target !== page) onPageChange(target);
  };

  const link = (state: "default" | "active" | "disabled") =>
    cn(
      "-ml-px m-0 block border border-border px-3 py-1.5 leading-normal no-underline transition-colors",
      "group-first:ml-0 group-first:rounded-l-md group-last:rounded-r-md",
      "focus-visible:relative focus-visible:z-[3] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25",
      state === "active" && "relative z-[2] border-primary bg-primary text-white",
      state === "disabled" && "pointer-events-none bg-surface text-muted",
      state === "default" && "bg-surface text-link hover:bg-subtle hover:text-link-hover"
    );

  return (
    <nav aria-label="Pagination">
      <ul className="mb-4 flex list-none justify-center p-0">
        <li className="group">
          <button type="button" className={link(page === 1 ? "disabled" : "default")} onClick={() => goTo(page - 1)} disabled={page === 1}>
            Previous
          </button>
        </li>
        {getPageItems(page, pageCount, siblings).map((item) =>
          typeof item === "number" ? (
            <li key={item} className="group">
              <button
                type="button"
                className={link(item === page ? "active" : "default")}
                aria-label={`Page ${item}`}
                aria-current={item === page ? "page" : undefined}
                onClick={() => goTo(item)}
              >
                {item}
              </button>
            </li>
          ) : (
            <li key={item} className="group" aria-hidden="true">
              <span className={link("disabled")}>&hellip;</span>
            </li>
          )
        )}
        <li className="group">
          <button type="button" className={link(page === pageCount ? "disabled" : "default")} onClick={() => goTo(page + 1)} disabled={page === pageCount}>
            Next
          </button>
        </li>
      </ul>
    </nav>
  );
}
