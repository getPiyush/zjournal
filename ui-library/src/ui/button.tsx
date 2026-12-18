import React from "react";
import { Slot } from "radix-ui";

import { cn } from "./cn";

const variants = {
  primary: "bg-primary border-primary text-white hover:bg-primary-hover hover:border-primary-hover",
  secondary: "bg-secondary border-secondary text-white hover:bg-secondary-hover hover:border-secondary-hover",
  success: "bg-success border-success text-white hover:bg-success-hover hover:border-success-hover",
  danger: "bg-danger border-danger text-white hover:bg-danger-hover hover:border-danger-hover",
  light: "bg-light border-light text-body hover:bg-subtle hover:border-subtle",
  "outline-primary": "border-primary text-primary hover:bg-primary hover:text-white",
  "outline-secondary": "border-secondary text-secondary hover:bg-secondary hover:text-white",
  // Follows the text colour, so it reads on both the light and the dark page.
  "outline-dark": "border-body text-body hover:bg-body hover:text-surface",
  "outline-danger": "border-danger text-danger hover:bg-danger hover:text-white",
  link: "border-transparent text-link underline hover:text-link-hover",
  ghost: "border-transparent text-inherit hover:bg-subtle",
} as const;

const sizes = {
  sm: "px-2 py-1 text-sm rounded",
  md: "px-3 py-1.5 text-base rounded-md",
  lg: "px-4 py-2 text-xl rounded-lg",
} as const;

export type ButtonVariant = keyof typeof variants;
export type ButtonSize = keyof typeof sizes;

export const buttonClasses = ({
  variant = "primary",
  size = "md",
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) =>
  cn(
    "inline-flex items-center justify-center gap-1.5 border leading-normal text-center no-underline align-middle select-none",
    "transition-colors duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25",
    "disabled:pointer-events-none disabled:opacity-65 aria-disabled:pointer-events-none aria-disabled:opacity-65",
    variants[variant],
    sizes[size],
    className
  );

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Render the single child (e.g. a router <Link>) with the button's look instead of a <button>. */
  asChild?: boolean;
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant, size, asChild = false, className, type, ...props }, ref) => {
    if (asChild) {
      return <Slot.Root ref={ref} className={buttonClasses({ variant, size, className })} {...props} />;
    }
    return (
      <button
        ref={ref}
        type={type ?? "button"}
        className={buttonClasses({ variant, size, className })}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
