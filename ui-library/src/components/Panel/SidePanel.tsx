import { Sheet, SheetContent } from "../../ui/overlays";
import Blogs from "./Blogs";
import Categories from "./Categories";

type SidePanelProps = {
  selectedPage?: string;
  categories: string[];
  startDate: string;
  basePath?: string;
  /** Whether the panel is showing. The host owns this, e.g. opening it from its nav bar. */
  open?: boolean;
  /** Called with false when the reader closes the panel (close button, Escape, a click outside, or
   * picking a category). */
  onOpenChange?: (open: boolean) => void;
};

const TITLES: Record<string, string> = { blogs: "Archive", categories: "Categories" };

// The panel that slides in from the right with the categories or the archive.
export default function SidePanel({
  selectedPage,
  categories,
  startDate,
  basePath,
  open = false,
  onOpenChange,
}: SidePanelProps) {
  const page = selectedPage === "blogs" ? "blogs" : "categories";

  return (
    <Sheet open={open && Boolean(selectedPage)} onOpenChange={onOpenChange}>
      <SheetContent title={TITLES[page]}>
        {page === "blogs" ? (
          <Blogs startDate={startDate} basePath={basePath} />
        ) : (
          <Categories categories={categories} basePath={basePath} onNavigate={() => onOpenChange?.(false)} />
        )}
      </SheetContent>
    </Sheet>
  );
}
