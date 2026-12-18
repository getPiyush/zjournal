import React from "react";
import { AlertDialog as AlertDialogPrimitive, Dialog, DropdownMenu as Menu, Tooltip as TooltipPrimitive } from "radix-ui";
import { ChevronDown } from "lucide-react";

import { cn } from "./cn";
import { CloseButton } from "./elements";
import { buttonClasses, ButtonSize, ButtonVariant } from "./button";

/* ---------- Sheet: a panel that slides in from the right (Radix Dialog) ---------- */

export const Sheet = Dialog.Root;
export const SheetTrigger = Dialog.Trigger;
export const SheetClose = Dialog.Close;

type SheetContentProps = React.ComponentPropsWithoutRef<typeof Dialog.Content> & {
  /** Names the panel for screen readers, and shows as its heading with a close button unless
   * `hideTitle` (then the content brings its own heading and buttons). */
  title: React.ReactNode;
  hideTitle?: boolean;
};

export const SheetContent = React.forwardRef<HTMLDivElement, SheetContentProps>(
  ({ title, hideTitle = false, className, children, ...props }, ref) => (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50 data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out motion-reduce:animate-none print:hidden" />
      <Dialog.Content
        ref={ref}
        aria-describedby={undefined}
        className={cn(
          "fixed inset-y-0 right-0 z-50 flex w-[400px] max-w-full flex-col bg-surface bg-clip-padding text-body shadow-xl outline-none",
          "data-[state=open]:animate-sheet-in data-[state=closed]:animate-sheet-out motion-reduce:animate-none print:hidden",
          className
        )}
        {...props}
      >
        {hideTitle ? (
          <Dialog.Title className="sr-only">{title}</Dialog.Title>
        ) : (
          <div className="flex items-center justify-between p-4">
            <Dialog.Title className="mb-0 text-xl leading-normal">{title}</Dialog.Title>
            <Dialog.Close asChild>
              <CloseButton />
            </Dialog.Close>
          </div>
        )}
        <div className={cn("grow overflow-y-auto p-4", !hideTitle && "pt-0")}>{children}</div>
      </Dialog.Content>
    </Dialog.Portal>
  )
);
SheetContent.displayName = "SheetContent";

/* ---------- Confirmation dialog (Radix AlertDialog) ---------- */

export const AlertDialog = AlertDialogPrimitive.Root;
export const AlertDialogTrigger = AlertDialogPrimitive.Trigger;
export const AlertDialogCancel = AlertDialogPrimitive.Cancel;
export const AlertDialogAction = AlertDialogPrimitive.Action;

export const AlertDialogContent = ({
  title,
  description,
  children,
}: {
  title: React.ReactNode;
  description: React.ReactNode;
  /** The buttons. */
  children: React.ReactNode;
}) => (
  <AlertDialogPrimitive.Portal>
    <AlertDialogPrimitive.Overlay className="fixed inset-0 z-40 bg-black/50 data-[state=open]:animate-fade-in motion-reduce:animate-none" />
    <AlertDialogPrimitive.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-1rem)] max-w-[300px] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-surface text-body shadow-[0_12px_40px_rgba(0,0,0,0.25)] outline-none data-[state=open]:animate-pop-in motion-reduce:animate-none">
      <div className="p-4">
        <AlertDialogPrimitive.Title className="mb-0 text-xl leading-normal">{title}</AlertDialogPrimitive.Title>
      </div>
      <AlertDialogPrimitive.Description className="mb-0 px-4">{description}</AlertDialogPrimitive.Description>
      <div className="flex flex-wrap items-center justify-end gap-2 p-3">{children}</div>
    </AlertDialogPrimitive.Content>
  </AlertDialogPrimitive.Portal>
);

/* ---------- Dropdown menu (Radix DropdownMenu) ---------- */

export const DropdownMenu = Menu.Root;

export const DropdownMenuTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ComponentPropsWithoutRef<typeof Menu.Trigger> & { variant?: ButtonVariant; size?: ButtonSize }
>(({ variant = "outline-dark", size = "sm", className, children, ...props }, ref) => (
  <Menu.Trigger ref={ref} className={buttonClasses({ variant, size, className })} {...props}>
    {children}
    <ChevronDown aria-hidden="true" className="size-3.5" />
  </Menu.Trigger>
));
DropdownMenuTrigger.displayName = "DropdownMenuTrigger";

export const DropdownMenuContent = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof Menu.Content>
>(({ className, sideOffset = 2, align = "start", ...props }, ref) => (
  <Menu.Portal>
    <Menu.Content
      ref={ref}
      sideOffset={sideOffset}
      align={align}
      className={cn(
        "z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-40 overflow-y-auto rounded-md border border-border bg-surface py-2 text-body shadow-lg",
        className
      )}
      {...props}
    />
  </Menu.Portal>
));
DropdownMenuContent.displayName = "DropdownMenuContent";

export const DropdownMenuItem = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof Menu.Item> & { active?: boolean }
>(({ className, active = false, ...props }, ref) => (
  <Menu.Item
    ref={ref}
    aria-current={active ? "true" : undefined}
    className={cn(
      "block w-full cursor-pointer px-4 py-1 whitespace-nowrap outline-none select-none",
      active ? "bg-primary text-white" : "data-[highlighted]:bg-subtle",
      className
    )}
    {...props}
  />
));
DropdownMenuItem.displayName = "DropdownMenuItem";

/* ---------- Tooltip (Radix Tooltip) ---------- */

export const Tooltip = ({
  content,
  side = "top",
  children,
}: {
  content: React.ReactNode;
  side?: "top" | "right" | "bottom" | "left";
  /** The element the tooltip describes. */
  children: React.ReactElement;
}) => (
  <TooltipPrimitive.Provider delayDuration={300}>
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side={side}
          sideOffset={4}
          className="z-50 max-w-[200px] rounded-md bg-black px-2 py-1 text-center text-sm text-white data-[state=delayed-open]:animate-fade-in motion-reduce:animate-none"
        >
          {content}
          <TooltipPrimitive.Arrow className="fill-black" />
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  </TooltipPrimitive.Provider>
);
