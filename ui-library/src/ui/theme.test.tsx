import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import {
  THEME_STORAGE_KEY,
  ThemeMenu,
  applyTheme,
  readThemePreference,
  resolveTheme,
  setThemePreference,
  themeInitScript,
} from "./theme";

// jsdom has no matchMedia; stand in for the OS setting.
const mockSystemDark = (dark: boolean) => {
  const listeners = new Set<() => void>();
  const media = {
    get matches() {
      return dark;
    },
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  };
  window.matchMedia = jest.fn().mockReturnValue(media);
  return (nowDark: boolean) => {
    dark = nowDark;
    listeners.forEach((listener) => listener());
  };
};

const isDark = () => document.documentElement.classList.contains("dark");

describe("theme", () => {
  beforeEach(() => {
    localStorage.clear();
    mockSystemDark(false);
    act(() => setThemePreference("system"));
    localStorage.clear();
  });

  test("reads the saved preference, and follows the system when there is none or it's unknown", () => {
    expect(readThemePreference()).toBe("system");
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    expect(readThemePreference()).toBe("dark");
    localStorage.setItem(THEME_STORAGE_KEY, "purple");
    expect(readThemePreference()).toBe("system");
  });

  test("resolves system to the OS setting", () => {
    mockSystemDark(true);
    expect(resolveTheme("system")).toBe("dark");
    expect(resolveTheme("light")).toBe("light");
  });

  test("applyTheme puts the dark class on <html> and takes it off", () => {
    applyTheme("dark");
    expect(isDark()).toBe(true);
    applyTheme("light");
    expect(isDark()).toBe(false);
  });

  test("the menu saves and applies the choice", async () => {
    render(<ThemeMenu />);

    await userEvent.click(screen.getByRole("button", { name: "Theme" }));
    expect(screen.getByRole("menuitemradio", { name: "System" })).toHaveAttribute("aria-checked", "true");
    await userEvent.click(screen.getByRole("menuitemradio", { name: "Dark" }));

    expect(isDark()).toBe(true);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");

    await userEvent.click(screen.getByRole("button", { name: "Theme" }));
    expect(screen.getByRole("menuitemradio", { name: "Dark" })).toHaveAttribute("aria-checked", "true");
    await userEvent.click(screen.getByRole("menuitemradio", { name: "Light" }));
    expect(isDark()).toBe(false);
  });

  test("on System, follows the OS setting as it changes", () => {
    const setSystemDark = mockSystemDark(false);
    render(<ThemeMenu />);
    act(() => setThemePreference("dark"));
    act(() => setThemePreference("system"));
    expect(isDark()).toBe(false);

    act(() => setSystemDark(true));
    expect(isDark()).toBe(true);
  });

  test("the inline script applies a saved dark theme before the app loads", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    new Function(themeInitScript)();
    expect(isDark()).toBe(true);

    document.documentElement.classList.remove("dark");
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    mockSystemDark(true);
    new Function(themeInitScript)();
    expect(isDark()).toBe(false);
  });
});
