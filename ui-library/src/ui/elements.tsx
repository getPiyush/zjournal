import React from "react";
import { X } from "lucide-react";

import { cn } from "./cn";

type DivProps = React.HTMLAttributes<HTMLDivElement>;

/* ---------- Card ---------- */

export const Card = React.forwardRef<HTMLDivElement, DivProps>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "relative flex min-w-0 flex-col break-words rounded-md border border-border bg-surface",
      className
    )}
    {...props}
  />
));
Card.displayName = "Card";

export const CardBody = ({ className, ...props }: DivProps) => (
  <div className={cn("flex-auto p-4", className)} {...props} />
);

export const CardTitle = ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
  <h5 className={cn("mb-2", className)} {...props} />
);

export const CardFooter = ({ className, ...props }: DivProps) => (
  <div className={cn("border-t border-border bg-surface-muted px-4 py-2", className)} {...props} />
);

/* ---------- Badge ---------- */

const badgeVariants = {
  primary: "bg-primary text-white",
  secondary: "bg-secondary text-white",
  success: "bg-success text-white",
  danger: "bg-danger text-white",
  warning: "bg-warning text-dark",
  info: "bg-info text-dark",
  light: "bg-light text-body",
  dark: "bg-dark text-white",
} as const;

export type BadgeProps = React.HTMLAttributes<HTMLSpanElement> & {
  variant?: keyof typeof badgeVariants;
  pill?: boolean;
};

export const Badge = ({ variant = "secondary", pill = false, className, ...props }: BadgeProps) => (
  <span
    className={cn(
      "inline-block px-[0.65em] py-[0.35em] text-center align-baseline text-[0.75em] font-bold leading-none whitespace-nowrap",
      pill ? "rounded-full" : "rounded-md",
      badgeVariants[variant],
      className
    )}
    {...props}
  />
);

/* ---------- Alert ---------- */

const alertVariants = {
  primary: "bg-primary-soft border-primary-soft-border text-primary-emphasis",
  secondary: "bg-secondary-soft border-secondary-soft-border text-secondary-emphasis",
  success: "bg-success-soft border-success-soft-border text-success-emphasis",
  danger: "bg-danger-soft border-danger-soft-border text-danger-emphasis",
  warning: "bg-warning-soft border-warning-soft-border text-warning-emphasis",
  info: "bg-info-soft border-info-soft-border text-info-emphasis",
  light: "bg-light-soft border-light-soft-border text-light-emphasis",
} as const;

export type AlertVariant = keyof typeof alertVariants;

export const alertClasses = (variant: AlertVariant = "primary", className?: string) =>
  cn("relative mb-4 rounded-md border p-4", alertVariants[variant], className);

export const Alert = ({
  variant = "primary",
  className,
  ...props
}: DivProps & { variant?: AlertVariant }) => (
  <div className={alertClasses(variant, className)} {...props} />
);

/* ---------- Form controls ---------- */

const controlBase =
  "block w-full rounded-md border border-border bg-surface px-3 py-1.5 text-base leading-normal text-body " +
  "transition-[border-color,box-shadow] duration-150 placeholder:text-muted " +
  "focus:border-focus focus:outline-none focus:ring-4 focus:ring-primary/25 " +
  "disabled:bg-subtle disabled:opacity-100";

export const controlClasses = (className?: string) => cn(controlBase, className);

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => <input ref={ref} className={controlClasses(className)} {...props} />
);
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => <textarea ref={ref} className={controlClasses(className)} {...props} />);
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, ...props }, ref) => (
    <select ref={ref} className={controlClasses(cn("select-chevron pr-9", className))} {...props} />
  )
);
Select.displayName = "Select";

export const Label = ({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) => (
  <label className={cn("mb-2", className)} {...props} />
);

type CheckProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label: React.ReactNode;
  /** Draw the checkbox as an on/off switch. */
  switch?: boolean;
  wrapperClassName?: string;
};

// A checkbox and its label, side by side.
export const Check = ({ label, switch: asSwitch = false, id, className, wrapperClassName, ...props }: CheckProps) => (
  <div className={cn("flex items-center gap-2", wrapperClassName)}>
    <input
      type="checkbox"
      id={id}
      className={cn(asSwitch ? "switch" : "size-4 accent-primary", className)}
      {...props}
    />
    <label htmlFor={id} className="mb-0">
      {label}
    </label>
  </div>
);

/* ---------- Spinner (a spinning ring) ---------- */

export const SpinnerIcon = ({
  size = "md",
  label = "Loading...",
  className,
}: {
  size?: "sm" | "md";
  label?: string;
  className?: string;
}) => (
  <span
    role="status"
    className={cn(
      "inline-block animate-spin rounded-full border-current border-r-transparent align-[-0.125em]",
      size === "sm" ? "size-4 border-2" : "size-8 border-4",
      className
    )}
  >
    <span className="sr-only">{label}</span>
  </span>
);

/* ---------- Close button ---------- */

export const CloseButton = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  ({ className, ...props }, ref) => (
    <button
      ref={ref}
      type="button"
      aria-label="Close"
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-md border-0 bg-transparent p-1 text-body opacity-50",
        "hover:opacity-75 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25",
        className
      )}
      {...props}
    >
      <X aria-hidden="true" className="size-5" />
    </button>
  )
);
CloseButton.displayName = "CloseButton";
