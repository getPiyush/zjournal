import { cn } from "@zjournal/ui-library";

// Shared look for the Q&A page's and the admin Contacts page's expandable lists.

// The list: one bordered box (flush drops the outer border and corners).
export const accordionClasses = (flush = false) =>
  flush ? "" : "overflow-hidden rounded-md border border-border";

export const accordionItemClasses = "border-t border-border first:border-t-0";

// The row that opens and closes an item. The chevron after it turns while open.
export const accordionButtonClasses = (open: boolean) =>
  cn(
    "group m-0 flex w-full items-center rounded-none border-0 bg-white px-5 py-4 text-left text-base font-normal text-[#080808]",
    "focus-visible:relative focus-visible:z-[3] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25",
    open && "bg-[#f8f8f8] shadow-[inset_0_-1px_0_rgb(13_110_253/0.25)]"
  );

export const accordionChevronClasses = (open: boolean) =>
  cn("ml-auto size-5 flex-none transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180");

export const accordionBodyClasses = "px-5 py-4";
