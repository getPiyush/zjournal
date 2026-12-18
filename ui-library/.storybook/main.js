import { fileURLToPath } from "node:url";
import { dirname } from "node:path";
export default {
  stories: ["../src/**/*.stories.@(ts|tsx|js|jsx)"],
  addons: [getAbsolutePath("@chromatic-com/storybook"), getAbsolutePath("@storybook/addon-docs")],

  framework: {
    name: getAbsolutePath("@storybook/react-vite"),
    options: {}
  },

  // Tailwind CSS, for the styles preview.js imports.
  async viteFinal(config) {
    const { default: tailwindcss } = await import("@tailwindcss/vite");
    config.plugins = [...(config.plugins || []), tailwindcss()];
    return config;
  }
};

// Using Vite framework provides native TSX support; no custom webpack loader needed.

function getAbsolutePath(value) {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/package.json`)));
}
