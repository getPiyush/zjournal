import React, { useEffect, useSyncExternalStore } from "react";
import { DropdownMenu as Menu } from "radix-ui";
import { Check, Monitor, Moon, Sun } from "lucide-react";

import { cn } from "./cn";

/*
 * Light and dark looks. The page is dark while <html> has the `dark` class; theme.css gives the
 * colour tokens their dark values under it. The reader's choice is kept in localStorage, and
 * "system" follows the operating system's setting, live.
 */

export type ThemePreference = "light" | "dark" | "system";

export const THEME_STORAGE_KEY = "zjournal-theme";

const PREFERENCES: ThemePreference[] = ["light", "dark", "system"];
const DARK_QUERY = "(prefers-color-scheme: dark)";

const isPreference = (value: unknown): value is ThemePreference =>
  PREFERENCES.includes(value as ThemePreference);

const systemPrefersDark = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(DARK_QUERY).matches;

export const readThemePreference = (): ThemePreference => {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isPreference(stored) ? stored : "system";
  } catch {
    // Storage can be blocked (private mode, sandboxed frames): fall back to the OS setting.
    return "system";
  }
};

export const resolveTheme = (preference: ThemePreference): "light" | "dark" =>
  preference === "system" ? (systemPrefersDark() ? "dark" : "light") : preference;

/** Puts the `dark` class on <html>, or takes it off, for this preference. */
export const applyTheme = (preference: ThemePreference) => {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", resolveTheme(preference) === "dark");
};

// One preference for the whole page, shared by every component that shows or changes it.
const listeners = new Set<() => void>();
let current: ThemePreference | undefined;

const getPreference = () => (current ??= readThemePreference());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const setThemePreference = (preference: ThemePreference) => {
  current = preference;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Not saved, but still applied for this visit.
  }
  applyTheme(preference);
  listeners.forEach((listener) => listener());
};

/** The reader's theme choice, and a setter that saves and applies it. */
export const useTheme = () => {
  const preference = useSyncExternalStore(subscribe, getPreference, () => "system" as ThemePreference);

  // Re-apply on mount (in case the page loaded without the inline script), and while following
  // the OS, whenever its setting changes.
  useEffect(() => {
    applyTheme(preference);
    if (preference !== "system" || typeof window.matchMedia !== "function") return;
    const media = window.matchMedia(DARK_QUERY);
    const onChange = () => applyTheme("system");
    media.addEventListener?.("change", onChange);
    return () => media.removeEventListener?.("change", onChange);
  }, [preference]);

  return { preference, theme: resolveTheme(preference), setPreference: setThemePreference };
};

/**
 * Run before the app renders (inline in <head>) so a dark page doesn't flash light first.
 * Kept as a string so hosts can drop it into a <script> tag; it mirrors readThemePreference and
 * applyTheme above.
 */
export const themeInitScript = `(function(){try{var p=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY
)});if(p!=="light"&&p!=="dark")p=matchMedia(${JSON.stringify(
  DARK_QUERY
)}).matches?"dark":"light";if(p==="dark")document.documentElement.classList.add("dark")}catch(e){}})();`;

const OPTIONS: { value: ThemePreference; label: string; Icon: typeof Sun }[] = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "system", label: "System", Icon: Monitor },
];

/** A small button that opens a Light / Dark / System menu. */
export const ThemeMenu = ({ className }: { className?: string }) => {
  const { preference, theme, setPreference } = useTheme();
  const TriggerIcon = theme === "dark" ? Moon : Sun;

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label="Theme"
        className={cn(
          "m-0 inline-flex size-9 items-center justify-center rounded-md border-0 bg-transparent text-body/60",
          "transition-colors hover:bg-subtle hover:text-body",
          "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25",
          className
        )}
      >
        <TriggerIcon aria-hidden="true" className="size-5" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={4}
          className="z-50 min-w-36 rounded-md border border-border bg-surface py-1 text-body shadow-lg data-[state=open]:animate-fade-in motion-reduce:animate-none"
        >
          <Menu.RadioGroup
            value={preference}
            onValueChange={(value) => isPreference(value) && setPreference(value)}
          >
            {OPTIONS.map(({ value, label, Icon }) => (
              <Menu.RadioItem
                key={value}
                value={value}
                className="flex cursor-pointer items-center gap-2 px-3 py-1.5 text-sm outline-none select-none data-[highlighted]:bg-subtle"
              >
                <Icon aria-hidden="true" className="size-4 text-muted" />
                <span className="flex-1">{label}</span>
                <Menu.ItemIndicator>
                  <Check aria-hidden="true" className="size-4 text-primary" />
                </Menu.ItemIndicator>
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
};
