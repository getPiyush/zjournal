import React from "react";
import { Toast as ToastPrimitive } from "radix-ui";
import { X } from "lucide-react";

import { cn } from "./cn";

/*
 * Short notices in the corner of the screen (Radix Toast). Radix times them out, pausing while the
 * pointer or focus is on one (or the window is in the background), lets them be swiped away, and
 * reads each one out to screen readers. F8 moves focus to them.
 *
 *   <ToastProvider>
 *     <Toast variant="success" open={open} onOpenChange={setOpen}>
 *       <ToastDescription>Saved</ToastDescription>
 *       <ToastClose />
 *     </Toast>
 *     <ToastViewport />
 *   </ToastProvider>
 */

export const ToastProvider = ToastPrimitive.Provider;

export const ToastViewport = React.forwardRef<
  HTMLOListElement,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Viewport>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Viewport
    ref={ref}
    className={cn(
      "fixed top-0 right-0 z-[1090] m-0 flex w-[382px] max-w-full list-none flex-col gap-3 p-4 outline-none",
      className
    )}
    {...props}
  />
));
ToastViewport.displayName = "ToastViewport";

const toastVariants = {
  success: "bg-success text-white",
  danger: "bg-danger text-white",
  info: "bg-dark text-white",
} as const;

export type ToastVariant = keyof typeof toastVariants;

export const Toast = React.forwardRef<
  HTMLLIElement,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Root> & { variant?: ToastVariant }
>(({ variant = "info", className, ...props }, ref) => (
  <ToastPrimitive.Root
    ref={ref}
    className={cn(
      "flex items-center rounded-md text-sm shadow-lg outline-none",
      "focus-visible:ring-4 focus-visible:ring-primary/40",
      "data-[state=open]:animate-toast-in data-[state=closed]:animate-toast-out",
      // Follow the finger while swiping, spring back if let go early, slide out if swiped away.
      "data-[swipe=move]:translate-x-(--radix-toast-swipe-move-x)",
      "data-[swipe=cancel]:translate-x-0 data-[swipe=cancel]:transition-transform",
      "data-[swipe=end]:animate-toast-swipe-out",
      "motion-reduce:animate-none",
      toastVariants[variant],
      className
    )}
    {...props}
  />
));
Toast.displayName = "Toast";

export const ToastTitle = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Title>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Title ref={ref} className={cn("font-semibold", className)} {...props} />
));
ToastTitle.displayName = "ToastTitle";

export const ToastDescription = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Description>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Description ref={ref} className={cn("flex-1 p-3", className)} {...props} />
));
ToastDescription.displayName = "ToastDescription";

export const ToastClose = React.forwardRef<
  HTMLButtonElement,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Close>
>(({ className, "aria-label": ariaLabel = "Dismiss", ...props }, ref) => (
  <ToastPrimitive.Close
    ref={ref}
    aria-label={ariaLabel}
    className={cn(
      "m-auto mr-2 inline-flex size-8 flex-none items-center justify-center rounded-md border-0 bg-transparent text-inherit opacity-75",
      "hover:opacity-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/40",
      className
    )}
    {...props}
  >
    <X aria-hidden="true" className="size-5" />
  </ToastPrimitive.Close>
));
ToastClose.displayName = "ToastClose";
