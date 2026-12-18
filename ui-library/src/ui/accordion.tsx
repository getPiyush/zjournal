import React from "react";
import { Accordion as AccordionPrimitive } from "radix-ui";
import { ChevronDown } from "lucide-react";

import { cn } from "./cn";

/*
 * Expandable rows (Radix Accordion): arrow keys move between the rows' buttons, Home/End jump to
 * the first and last, and each panel is wired to its button for screen readers.
 *
 *   <Accordion type="multiple" value={open} onValueChange={setOpen}>
 *     <AccordionItem value="a">
 *       <AccordionTrigger>Question</AccordionTrigger>
 *       <AccordionContent>Answer</AccordionContent>
 *     </AccordionItem>
 *   </Accordion>
 */

type AccordionProps = React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Root> & {
  /** Drop the outer border and rounded corners, for a list that sits edge to edge in a page. */
  flush?: boolean;
};

export const Accordion = ({ flush = false, className, ...props }: AccordionProps) => (
  <AccordionPrimitive.Root
    className={cn(!flush && "overflow-hidden rounded-md border border-border", className)}
    // Rest props of a union type lose their single/multiple pairing in TypeScript; they still match.
    {...(props as React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Root>)}
  />
);

export const AccordionItem = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Item>
>(({ className, ...props }, ref) => (
  <AccordionPrimitive.Item ref={ref} className={cn("border-t border-border first:border-t-0", className)} {...props} />
));
AccordionItem.displayName = "AccordionItem";

type AccordionTriggerProps = React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Trigger> & {
  /** The heading element the button sits in; pick the level that fits the page's outline. */
  headingAs?: "h2" | "h3" | "h4" | "h5" | "h6";
  /** An id for the heading, e.g. to scroll to it from a link. */
  headingId?: string;
};

export const AccordionTrigger = React.forwardRef<HTMLButtonElement, AccordionTriggerProps>(
  ({ headingAs: Heading = "h3", headingId, className, children, ...props }, ref) => (
    <AccordionPrimitive.Header asChild>
      {/* scroll-mt keeps a heading reached by link clear of the fixed nav bar. */}
      <Heading id={headingId} className="m-0 scroll-mt-24 text-base font-normal">
        <AccordionPrimitive.Trigger
          ref={ref}
          className={cn(
            "group m-0 flex w-full items-center gap-2 rounded-none border-0 bg-surface px-5 py-4 text-left text-base font-normal text-body",
            "transition-colors hover:bg-surface-muted",
            "focus-visible:relative focus-visible:z-[3] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25",
            "data-[state=open]:bg-surface-muted data-[state=open]:shadow-[inset_0_-1px_0_rgb(13_110_253/0.25)]",
            className
          )}
          {...props}
        >
          {children}
          <ChevronDown
            aria-hidden="true"
            className="ml-auto size-5 flex-none transition-transform duration-200 group-data-[state=open]:rotate-180 motion-reduce:transition-none"
          />
        </AccordionPrimitive.Trigger>
      </Heading>
    </AccordionPrimitive.Header>
  )
);
AccordionTrigger.displayName = "AccordionTrigger";

type AccordionContentProps = Omit<React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Content>, "forceMount"> & {
  /** Keep closed panels in the page (hidden on screen) so that printing shows every panel. */
  printClosed?: boolean;
};

export const AccordionContent = React.forwardRef<HTMLDivElement, AccordionContentProps>(
  ({ printClosed = false, className, children, ...props }, ref) => (
    <AccordionPrimitive.Content
      ref={ref}
      forceMount={printClosed || undefined}
      className={cn(
        "overflow-hidden data-[state=open]:animate-accordion-down motion-reduce:animate-none",
        printClosed && "data-[state=closed]:hidden print:block!"
      )}
      {...props}
    >
      <div className={cn("px-5 py-4", className)}>{children}</div>
    </AccordionPrimitive.Content>
  )
);
AccordionContent.displayName = "AccordionContent";
