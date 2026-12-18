import { cn } from "../../ui/cn";

// The page column an article (or a list of them) sits in.
export const articleViewerClasses = (disableTextSelect?: boolean, className?: string) =>
  cn("container min-h-[85vh] [overflow-wrap:break-word]", disableTextSelect && "select-none [-webkit-touch-callout:none]", className);

// The byline and "last updated" lines.
export const subHeaderClasses = "my-4 flex flex-col items-start text-accent";
