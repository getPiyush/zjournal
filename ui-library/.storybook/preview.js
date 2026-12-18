import React from "react";
import { MemoryRouter } from "react-router-dom";
// The library's Tailwind styles (theme, base styles and every class its components use), built by
// the Tailwind Vite plugin set up in main.js: the same stylesheet the host apps get.
import "../src/styles/standalone.css";

export const parameters = {};
export const tags = ["autodocs"];

// A toolbar switch to see every story in the light or the dark theme.
export const globalTypes = {
  theme: {
    description: "Light or dark theme",
    toolbar: {
      title: "Theme",
      icon: "mirror",
      items: [
        { value: "light", title: "Light", icon: "sun" },
        { value: "dark", title: "Dark", icon: "moon" },
      ],
      dynamicTitle: true,
    },
  },
};
export const initialGlobals = { theme: "light" };

// Several components (e.g. PageNotFound) render react-router-dom's <Link>,
// which throws outside of a Router. Wrapping every story keeps that concern
// out of individual story files.
export const decorators = [
  (Story) =>
    React.createElement(MemoryRouter, null, React.createElement(Story)),
  // The theme's dark tokens apply under <html class="dark">, as in the apps.
  (Story, context) => {
    document.documentElement.classList.toggle("dark", context.globals.theme === "dark");
    return React.createElement(Story);
  },
];
