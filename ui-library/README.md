# @zjournal/ui-library

UI component library for zJournal. Includes Storybook stories for local development.

Quick start:

```bash
cd ui-library
npm install
npm run storybook
```

Build:

```bash
cd ui-library
npm run build
```

## Styling

Components are styled with [Tailwind CSS v4](https://tailwindcss.com) utility classes, with
[Radix UI](https://www.radix-ui.com) primitives for the interactive pieces (side sheets, the
delete confirmation dialog, dropdown menus, tooltips, accordions, toasts) and [lucide-react](https://lucide.dev) for
icons. There is no Bootstrap, Popper or styled-components dependency.

- `src/ui/` holds the shared primitives (`Button`, `Card`, `Badge`, `Alert`, `Input`, `Select`,
  `Check`, `Sheet`, `AlertDialog`, `DropdownMenu`, `Tooltip`, `Accordion`, `Toast`, `ThemeMenu`,
  `cn`, …), all exported from the package root so host apps can reuse them.
- `src/styles/theme.css` is the design-token layer: Bootstrap-compatible breakpoints and colours,
  a light base reset, and a few custom utilities (`container`, `switch`, `select-chevron`). It
  also tells Tailwind to scan the library's sources (`@source`).

### Colour tokens and dark mode

Components use colours by role, never raw hex values: `bg-surface` (page, cards, inputs),
`bg-surface-muted` (a set-off band), `text-body`, `text-muted`, `border-border`, `bg-subtle`
(hover), `text-link`, `text-accent`, the solid action colours (`bg-primary`, `bg-danger`, …), and
for alerts a soft trio per colour (`bg-danger-soft`, `border-danger-soft-border`,
`text-danger-emphasis`).

The page is dark while `<html>` has the `dark` class: theme.css gives the same tokens dark
values there, so components need no `dark:` classes of their own (use `dark:` only for something
the tokens can't express, like inverting a logo). `ThemeMenu` is a Light / Dark / System switch;
`useTheme()` reads and sets the choice, which is kept in `localStorage` (`zjournal-theme`) and, on
System, follows the OS setting live. To avoid a light flash before React loads, put
`themeInitScript` in an inline `<script>` in the host page's `<head>` (web-app's `index.html` does,
and a test keeps the copy in step). In Storybook, the toolbar's Theme switch shows any story dark.

A host that runs Tailwind itself (like `web-app`) imports the theme after Tailwind, so its build
generates the classes the library's components use:

```css
@import "tailwindcss";
@import "@zjournal/ui-library/dist/styles/theme.css";
```

A host without Tailwind can link the precompiled `dist/ui-library.css` instead (built by
`npm run build:css`, part of `npm run build`). The Module Federation remote injects that
stylesheet itself (see below).

## Micro-frontend (Module Federation)

Besides the `npm run build` package output that `web-app` consumes at build time, `ui-library`
can also run as a standalone Module Federation **remote**, so a separate host app can load its
components at runtime without adding it as an npm dependency.

Serve it locally:

```bash
cd ui-library
npm run mfe:start   # webpack-dev-server on http://localhost:3001, remoteEntry.js at /remoteEntry.js
```

Build it for deployment:

```bash
cd ui-library
npm run mfe:build   # outputs dist-mfe/, including remoteEntry.js — host anywhere static files are served
```

Remote name: `zjournalUiLibrary`. Exposed module: `./index` (the same barrel export as
`src/index.ts` — every named export listed there, e.g. `Button`, `Article`, `Table`, is
available on it).

The remote also injects the library's compiled Tailwind stylesheet when it loads
(`src/mfe/remote.ts`), so a host needs no CSS from the library and no Tailwind of its own to render
its components.

`react`, `react-dom`, and `react-router-dom` are declared as shared
singletons, so the host app should declare the same libraries as shared too (same major
versions) to avoid duplicate copies mounting at runtime.

### Consuming from a webpack host app

In the host's `webpack.config.js`:

```js
const { ModuleFederationPlugin } = require("webpack").container;

new ModuleFederationPlugin({
  name: "host",
  remotes: {
    zjournalUiLibrary: "zjournalUiLibrary@http://localhost:3001/remoteEntry.js",
  },
  shared: {
    react: { singleton: true },
    "react-dom": { singleton: true },
    "react-router-dom": { singleton: true },
  },
});
```

Then, behind the host's own async bootstrap boundary:

```ts
const { Button } = await import("zjournalUiLibrary/index");
```

For TypeScript, add an ambient declaration in the host app (e.g. `src/types/federation.d.ts`):

```ts
declare module "zjournalUiLibrary/index" {
  export * from "@zjournal/ui-library";
}
```

This requires `@zjournal/ui-library` to also be installed as a (type-only) devDependency in the
host, purely so TypeScript can resolve the shape — no runtime code from it is bundled.
