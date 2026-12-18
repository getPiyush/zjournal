import React, { useMemo, useState } from "react";
import { articleViewerClasses } from "./Article.styles";
import { cn } from "../../ui/cn";

import { ArticleT } from "../../Types";

import { PageNotFound } from "../PageNotFound";
import LoadingPage from "../Loader/LoadingPage";
import { Pagination } from "../Pagination";
import ArticlePreviewWeb from "./ArticlePreviewWeb";
import ArticlesToolbar from "./ArticlesToolbar";
import {
  ArticleSearchState,
  ArticleSortOption,
  ArticleTileSize,
  emptyArticleFilters,
  filterArticles,
  hasActiveFilters,
  searchWords,
  sortArticles,
} from "./articleFilters";

// Server-side search: the caller owns the filters, sort and page (e.g. in the URL), runs the
// search, and passes in one page of results plus the total number of matches.
export type ServerSearchProps = {
  state: ArticleSearchState;
  onChange: (state: ArticleSearchState) => void;
  total: number;
  pageSize: number;
  showDateFilter?: boolean;
  // Offer a choice of page size; the caller starts again from the first page.
  pageSizeOptions?: number[];
  onPageSizeChange?: (size: number) => void;
};

type ArticlesProps = {
  title: string;
  status: string;
  articles: ArticleT[];
  disableTextSelect?: boolean;
  onBrowseCategories?: () => void;
  basePath?: string;
  // Without this, the list filters, sorts and searches `articles` in the browser.
  search?: ServerSearchProps;
  // Medium (two to a row) unless given; the toolbar offers a choice when there is a handler.
  tileSize?: ArticleTileSize;
  onTileSizeChange?: (size: ArticleTileSize) => void;
};

// Articles per row: one on phones, then as many as the tile size allows.
const TILE_COLUMNS: Record<ArticleTileSize, string> = {
  small: "md:grid-cols-2 lg:grid-cols-3",
  medium: "md:grid-cols-2",
  large: "",
};

export default function Articles({
  title,
  status,
  articles,
  disableTextSelect,
  onBrowseCategories,
  basePath,
  search,
  tileSize = "medium",
  onTileSizeChange,
}: ArticlesProps) {
  const [localFilters, setLocalFilters] = useState(emptyArticleFilters);
  const [localSort, setLocalSort] = useState<ArticleSortOption>("newest");

  const filters = search ? search.state.filters : localFilters;
  const sortBy = search ? search.state.sortBy : localSort;
  const loading = status === "loading";

  const visibleArticles = useMemo(
    () => (search ? articles : sortArticles(filterArticles(articles, localFilters), localSort)),
    [search, articles, localFilters, localSort]
  );
  const highlight = { words: searchWords(filters.search), field: filters.field };
  const filtering = hasActiveFilters(filters);
  // Whether there is anything at all to list, before searching.
  const hasArticles = search ? search.total > 0 || filtering : articles.length > 0;

  const setFilters = search
    ? (next: typeof filters) => search.onChange({ filters: next, sortBy, page: 1 })
    : setLocalFilters;
  const setSort = search
    ? (next: ArticleSortOption) => search.onChange({ filters, sortBy: next, page: 1 })
    : setLocalSort;

  const notFound = <PageNotFound onBrowseCategories={onBrowseCategories} basePath={basePath} />;

  // Server mode keeps the list (and the search box being typed in) on screen while a new search
  // loads; only the very first load shows the full loader.
  if (status === "error") return <div className={articleViewerClasses()}>{notFound}</div>;
  if (loading && (!search || (articles.length === 0 && !filtering))) {
    return (
      <div className={articleViewerClasses()}>
        <LoadingPage />
      </div>
    );
  }

  return (
    <div className={articleViewerClasses()}>
      <div className={articleViewerClasses(disableTextSelect)}>
        <h2>
          {title} <i>Articles</i>
        </h2>
        <hr />

        {hasArticles && (
          <ArticlesToolbar
            filters={filters}
            onFiltersChange={setFilters}
            sortBy={sortBy}
            onSortChange={setSort}
            shownCount={search ? search.total : visibleArticles.length}
            totalCount={search ? undefined : articles.length}
            showDateFilter={search?.showDateFilter ?? true}
            pageSize={search?.pageSize}
            pageSizeOptions={search?.pageSizeOptions}
            onPageSizeChange={search?.onPageSizeChange}
            tileSize={tileSize}
            onTileSizeChange={onTileSizeChange}
          />
        )}

        <div
          className={cn("grid grid-cols-1 gap-x-6", TILE_COLUMNS[tileSize], loading && "opacity-50")}
          data-tile-size={tileSize}
          aria-busy={loading}
        >
          {visibleArticles.map((article, index) => (
            <ArticlePreviewWeb key={`article_${index}_${article.id}`} data={article} highlight={highlight} basePath={basePath} />
          ))}
        </div>

        {!hasArticles && !loading && notFound}

        {hasArticles && visibleArticles.length === 0 && !loading && (
          <div>No articles match your search or filters.</div>
        )}

        {search && (
          <Pagination
            page={search.state.page}
            pageCount={Math.ceil(search.total / search.pageSize)}
            onPageChange={(page) => search.onChange({ ...search.state, page })}
          />
        )}
      </div>
    </div>
  );
}
