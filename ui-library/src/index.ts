export { default as Button } from "./components/Button/Button";

// Primitives for building screens in the library's style: Tailwind-styled elements, and Radix UI
// for panels, menus, dialogs and tooltips.
export {
  cn,
  buttonClasses,
  Card,
  CardBody,
  CardTitle,
  CardFooter,
  Badge,
  Alert,
  alertClasses,
  Input,
  Textarea,
  Select,
  Label,
  Check,
  SpinnerIcon,
  CloseButton,
  controlClasses,
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogCancel,
  AlertDialogAction,
  AlertDialogContent,
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  Tooltip,
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
  ToastProvider,
  ToastViewport,
  Toast,
  ToastTitle,
  ToastDescription,
  ToastClose,
  ThemeMenu,
  useTheme,
  applyTheme,
  readThemePreference,
  resolveTheme,
  setThemePreference,
  themeInitScript,
  THEME_STORAGE_KEY,
} from "./ui";
export type {
  ButtonProps,
  ButtonVariant,
  ButtonSize,
  BadgeProps,
  AlertVariant,
  ToastVariant,
  ThemePreference,
} from "./ui";

export { Logo } from './components/Logo';
export { Spinner } from './components/Spinner';
export { ArticleScroller } from './components/ArticleScroller';
export { default as Article } from './components/Article/Article';
export { default as ArticleContainer } from './components/Article/ArticleContainer';
export { default as Articles } from './components/Article/Articles';
export { default as ArticlePreviewWeb } from './components/Article/ArticlePreviewWeb';
export { default as ArticlesToolbar } from './components/Article/ArticlesToolbar';
export {
  emptyArticleFilters,
  filterArticles,
  sortArticles,
  hasActiveFilters,
  searchWords,
  readSearchParams,
  writeSearchParams,
  SEARCH_PARAMS,
  TILE_SIZES,
} from './components/Article/articleFilters';
export { highlightHtml } from './utils/highlight';
export type {
  ArticleSortOption,
  ArticleFilters,
  ArticleSearchField,
  ArticleStatusFilter,
  ArticleHighlight,
  ArticleSearchState,
  ArticleTileSize,
} from './components/Article/articleFilters';
export { Table } from './components/Table';
export { List } from './components/List';
export { TemplateRenderer, parseTemplateArticleIds, getTemplateHeading } from './components/Templates/TemplateRenderer';
export { default as ArticleCard } from './components/Home/ArticleCard';
export { default as HeroArticle } from './components/Home/HeroArticle';
export { CategoryIcon, categoryHue } from './components/Home/categoryIcons';
export { default as LoadingPage } from './components/Loader/LoadingPage';
export { default as SidePanel } from './components/Panel/SidePanel';
export { default as Blogs } from './components/Panel/Blogs';
export { default as Categories } from './components/Panel/Categories';

// Admin/editor components
export { default as ConfirmationButton } from './components/editor/ConfirmationButton';
export { default as EditPrompt } from './components/editor/EditPrompt';
export { default as EditWrapper } from './components/editor/EditWrapper';
export { default as SidePanelContainer } from './components/editor/SidePanelContainer';
export { TableEditor } from './components/editor/TableEditor';
export { default as ArticleContainerEditor } from './components/editor/ArticleContainerEditor';
export { default as SaveButton } from './components/editor/SaveButton';
export { default as ArticlePreview } from './components/editor/ArticlePreview';
export { default as ArticleEditor } from './components/editor/ArticleEditor';
export { ListEditor } from './components/editor/ListEditor';
export { PageTitle } from './components/PageTitle';
export { PageNotFound } from './components/PageNotFound';
export { Pagination } from './components/Pagination';

// Shared types — the prop-type contract this library's components are built against.
export type { ComponentObject, ArticleT, Journal, Contact, QnA } from './Types';

// Pure utils — no data-fetching, no app state. Everything here is safe for any
// consumer to call with data it owns.
export { parsex } from './utils/parserUtil';
export {
  getUid,
  updateWithId,
  getComponentFromId,
  getArticleFromId,
  setComponentById,
  deleteComponent,
  moveComponent,
  populateComponentFromCode,
  populateContentFromJsonArray,
  getDate,
  getMonths,
  months,
  sliceWords,
  removeHTML,
} from './utils/componentUtil';
export type { DropPosition, ComponentReorderHandler } from './utils/componentUtil';
