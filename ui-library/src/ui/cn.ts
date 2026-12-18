import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// Joins class names, letting a later Tailwind class override an earlier one (`p-4` then `p-0`).
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
