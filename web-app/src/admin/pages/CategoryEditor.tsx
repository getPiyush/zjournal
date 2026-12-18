import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import {
  ArticleT,
  Button,
  cn,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Select,
  ArticleSortOption,
  ArticlePreview,
  ArticlesToolbar,
  PageTitle,
  Pagination,
  emptyArticleFilters,
  filterArticles,
  sortArticles,
  searchWords,
} from "@zjournal/ui-library";
import { getArticlesBycategory } from "../../datastore/actions/ArticleActions";
import { useArticle } from "../../datastore/contexts/ArticleContext";
import { useJournal } from "../../datastore/contexts/JournalContext";
import { updateCurrentArticle } from "../../datastore/actions/JournalActions";
import { defaultArticle } from "../../ApplicationConstants";

export const PAGE_SIZE_OPTIONS = [5, 10, 20, 40, 50];
export const DEFAULT_PAGE_SIZE = 10;

type TileSize = "small" | "medium" | "large";

const TILE_SIZES: { value: TileSize; label: string }[] = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "large", label: "Large" },
];

// Grid columns per tile size: smaller tiles fit more per row.
const TILE_GRID_CLASSES: Record<TileSize, string> = {
  small: "sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4",
  medium: "md:grid-cols-2",
  large: "",
};

export default function CategoryEditor() {
  const { state: state, dispatch: journalDispatch } = useJournal();
  const navigate = useNavigate();

  const { dispatch, state: articleData } = useArticle();

  const editArticle = (article: ArticleT) => {
    updateCurrentArticle(article, journalDispatch);
    navigate(`/admin/editor?id=${encodeURIComponent(article.id)}`);
  };

  const newArticle = () => {
    const now = new Date();
    updateCurrentArticle({ ...defaultArticle, createdAt: now, updatedAt: now }, journalDispatch);
    navigate("/admin/editor");
  };

  const getArticlesBycategoryID = (categoryId) => {
    getArticlesBycategory(dispatch, categoryId);
  };

  const [selectedCategory, setSelectedcategory] = useState("");
  const [filters, setFilters] = useState(emptyArticleFilters);
  const [sortBy, setSortBy] = useState<ArticleSortOption>("newest");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [tileSize, setTileSize] = useState<TileSize>("small");

  useEffect(() => {
    getArticlesBycategoryID(selectedCategory);
  }, [selectedCategory]);

  // A new category, search, filter, sort or page size changes what's listed, so start again from page one.
  useEffect(() => {
    setPage(1);
  }, [selectedCategory, filters, sortBy, pageSize]);

  const allArticles = articleData?.articles ?? [];
  const visibleArticles = useMemo(
    () => sortArticles(filterArticles(allArticles, filters), sortBy),
    [allArticles, filters, sortBy]
  );

  const highlight = { words: searchWords(filters.search), field: filters.field };

  const pageCount = Math.max(1, Math.ceil(visibleArticles.length / pageSize));
  // Clamp in case the list shrank (e.g. a refetch) while we were on a later page.
  const currentPage = Math.min(page, pageCount);
  const pageArticles = visibleArticles.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const getCategoryDropdown = (currentCategory: string) => (
    <DropdownMenu>
      <DropdownMenuTrigger id="categoryButton" variant="light" size="lg" className="text-left whitespace-normal">
        <b>{currentCategory != "" ? currentCategory : "All"}</b>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {state.journal.categories.map((category) => (
          <DropdownMenuItem
            key={category}
            active={category === currentCategory}
            onSelect={() => setSelectedcategory(category !== "All" ? category : "")}
          >
            {category}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className="container">
      <PageTitle title="Categories" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        {getCategoryDropdown(selectedCategory)}
        <div className="flex items-center">
          <b>{visibleArticles.length} Articles</b>
          <Button size="sm" className="ml-4" onClick={newArticle}>
            <Plus aria-hidden="true" className="size-4" />
            New article
          </Button>
        </div>
      </div>
      <ArticlesToolbar
        filters={filters}
        onFiltersChange={setFilters}
        sortBy={sortBy}
        onSortChange={setSortBy}
        shownCount={visibleArticles.length}
        totalCount={allArticles.length}
        showStatusFilter
        idPrefix="admin-articles"
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="inline-flex" role="group" aria-label="Tile size">
          {TILE_SIZES.map(({ value, label }) => (
            <Button
              key={value}
              variant={tileSize === value ? "secondary" : "outline-secondary"}
              size="sm"
              className="m-0 -ml-px rounded-none first:ml-0 first:rounded-l last:rounded-r"
              aria-pressed={tileSize === value}
              onClick={() => setTileSize(value)}
            >
              {label}
            </Button>
          ))}
        </div>
        <div className="ml-auto flex items-center">
          <label htmlFor="pageSize" className="mr-2 mb-0 whitespace-nowrap">
            Per page
          </label>
          <Select
            id="pageSize"
            className="rounded py-1 pl-2 text-sm"
            value={pageSize}
            onChange={(event) => setPageSize(Number(event.target.value))}
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <hr />
      <div className={cn("grid grid-cols-1 gap-6", TILE_GRID_CLASSES[tileSize])} data-testid="article-grid">
        {visibleArticles.length > 0 ? (
          pageArticles.map((article) => (
            <div className="admin-preview min-w-0" key={article.id}>
              <ArticlePreview data={article} onEdit={editArticle} highlight={highlight} />
            </div>
          ))
        ) : (
          <div>
            {articleData?.articles?.length > 0
              ? "No articles match your search or filters."
              : "No article in this category"}
          </div>
        )}
      </div>
      <div className="mt-6">
        <Pagination page={currentPage} pageCount={pageCount} onPageChange={setPage} />
      </div>
    </div>
  );
}
