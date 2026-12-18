import React, { useState } from "react";

import { Button } from "../../ui/button";
import { Badge, Input, Select } from "../../ui/elements";
import {
  ArticleFilters,
  ArticleSearchField,
  ArticleSortOption,
  ArticleStatusFilter,
  ArticleTileSize,
  TILE_SIZES,
  activeFilterCount,
  emptyArticleFilters,
  hasActiveFilters,
} from "./articleFilters";

export type { ArticleSortOption } from "./articleFilters";

type ArticlesToolbarProps = {
  filters: ArticleFilters;
  onFiltersChange: (filters: ArticleFilters) => void;
  sortBy: ArticleSortOption;
  onSortChange: (value: ArticleSortOption) => void;
  // Once anything is narrowing the list: "Showing N of M articles", or "N articles found" when
  // only the match count is known (server-side search).
  shownCount?: number;
  totalCount?: number;
  // Published/draft filter, for the admin.
  showStatusFilter?: boolean;
  // From/To dates; off where the page already fixes the dates (e.g. a month's archive).
  showDateFilter?: boolean;
  // Prefix for the inputs' ids, so two toolbars on one page don't clash.
  idPrefix?: string;
  // Articles per page; the select only shows when there are options and a handler.
  pageSize?: number;
  pageSizeOptions?: number[];
  onPageSizeChange?: (size: number) => void;
  // Tile size; the select only shows with a handler.
  tileSize?: ArticleTileSize;
  onTileSizeChange?: (size: ArticleTileSize) => void;
};

const TILE_SIZE_LABELS: Record<ArticleTileSize, string> = {
  small: "Small tiles",
  medium: "Medium tiles",
  large: "Large tiles",
};

const SEARCH_FIELDS: { value: ArticleSearchField; label: string }[] = [
  { value: "all", label: "All fields" },
  { value: "title", label: "Title" },
  { value: "author", label: "Author" },
  { value: "content", label: "Content" },
  { value: "id", label: "ID" },
];

const SEARCH_PLACEHOLDERS: Record<ArticleSearchField, string> = {
  all: "Search title, author, content or ID...",
  title: "Search titles...",
  author: "Search authors...",
  content: "Search article text...",
  id: "Article ID...",
};

export default function ArticlesToolbar({
  filters,
  onFiltersChange,
  sortBy,
  onSortChange,
  shownCount,
  totalCount,
  showStatusFilter = false,
  showDateFilter = true,
  idPrefix = "articles",
  pageSize,
  pageSizeOptions,
  onPageSizeChange,
  tileSize = "medium",
  onTileSizeChange,
}: ArticlesToolbarProps) {
  const extraFilters = activeFilterCount(filters);
  const hasFilterPanel = showDateFilter || showStatusFilter;
  // Start open when filters are already set, e.g. after coming back to the page.
  const [showFilters, setShowFilters] = useState(extraFilters > 0);
  const update = (change: Partial<ArticleFilters>) => onFiltersChange({ ...filters, ...change });
  const panelId = `${idPrefix}-filters`;

  return (
    <div className="articles-toolbar mb-4">
      <div className="grid grid-cols-2 gap-2 md:flex">
        <div className="col-span-2 md:flex-1">
          <Input
            type="search"
            placeholder={SEARCH_PLACEHOLDERS[filters.field]}
            aria-label="Search articles"
            value={filters.search}
            onChange={(event) => update({ search: event.target.value })}
          />
        </div>
        <div className="md:w-1/6">
          <Select
            aria-label="Search in"
            value={filters.field}
            onChange={(event) => update({ field: event.target.value as ArticleSearchField })}
          >
            {SEARCH_FIELDS.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>
        <div className="md:w-1/6">
          <Select
            aria-label="Sort articles"
            value={sortBy}
            onChange={(event) => onSortChange(event.target.value as ArticleSortOption)}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="title-asc">Title A-Z</option>
            <option value="title-desc">Title Z-A</option>
          </Select>
        </div>
        {pageSizeOptions && onPageSizeChange && (
          <div className="md:w-auto">
            <Select
              aria-label="Articles per page"
              value={pageSize}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size} per page
                </option>
              ))}
            </Select>
          </div>
        )}
        {onTileSizeChange && (
          <div className="md:w-auto">
            <Select
              aria-label="Tile size"
              value={tileSize}
              onChange={(event) => onTileSizeChange(event.target.value as ArticleTileSize)}
            >
              {TILE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {TILE_SIZE_LABELS[size]}
                </option>
              ))}
            </Select>
          </div>
        )}
        {hasFilterPanel && (
          <div className="col-span-2 grid md:w-auto">
            <Button
              variant={extraFilters > 0 ? "secondary" : "outline-secondary"}
              className="m-0 whitespace-nowrap"
              aria-expanded={showFilters}
              aria-controls={panelId}
              onClick={() => setShowFilters(!showFilters)}
            >
              Filters{extraFilters > 0 && <Badge variant="light" className="ml-1">{extraFilters}</Badge>}
            </Button>
          </div>
        )}
      </div>

      {showFilters && hasFilterPanel && (
        <div className="mt-1 grid grid-cols-2 items-end gap-2 md:grid-cols-4" id={panelId}>
          {showDateFilter && (
            <>
              <div>
                <label htmlFor={`${idPrefix}-from`} className="mb-1 text-sm">
                  From
                </label>
                <Input
                  type="date"
                  id={`${idPrefix}-from`}
                  value={filters.from}
                  max={filters.to || undefined}
                  onChange={(event) => update({ from: event.target.value })}
                />
              </div>
              <div>
                <label htmlFor={`${idPrefix}-to`} className="mb-1 text-sm">
                  To
                </label>
                <Input
                  type="date"
                  id={`${idPrefix}-to`}
                  value={filters.to}
                  min={filters.from || undefined}
                  onChange={(event) => update({ to: event.target.value })}
                />
              </div>
            </>
          )}
          {showStatusFilter && (
            <div>
              <label htmlFor={`${idPrefix}-status`} className="mb-1 text-sm">
                Status
              </label>
              <Select
                id={`${idPrefix}-status`}
                value={filters.status}
                onChange={(event) => update({ status: event.target.value as ArticleStatusFilter })}
              >
                <option value="any">Any</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </Select>
            </div>
          )}
        </div>
      )}

      {hasActiveFilters(filters) && (
        <div className="mt-2 flex items-center text-sm">
          {shownCount !== undefined && (
            <span className="text-muted" role="status">
              {totalCount !== undefined
                ? `Showing ${shownCount} of ${totalCount} articles`
                : `${shownCount} ${shownCount === 1 ? "article" : "articles"} found`}
            </span>
          )}
          <Button
            variant="link"
            size="sm"
            className="ml-auto"
            onClick={() => onFiltersChange({ ...emptyArticleFilters, field: filters.field })}
          >
            Clear filters
          </Button>
        </div>
      )}
    </div>
  );
}
