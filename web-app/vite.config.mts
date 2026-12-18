import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  // The app reads its settings as process.env.REACT_APP_* (see .env.example and
  // src/properties.js), as it did under Create React App. Substitute them at build
  // time so the source, .env files and deployment docs stay unchanged.
  const env = loadEnv(mode, process.cwd(), "REACT_APP_");
  return {
    plugins: [react(), tailwindcss()],
    envPrefix: "REACT_APP_",
    define: {
      "process.env": JSON.stringify({
        ...env,
        NODE_ENV: mode === "production" ? "production" : "development",
      }),
    },
    // Same output folder as Create React App: `npm run prodrun` serves build/
    // with public/server.js, which Vite copies there like CRA did.
    build: { outDir: "build" },
  };
});
