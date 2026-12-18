// Bootstrap and Bootstrap Icons, from npm rather than a CDN, so they're bundled and versioned
// with the app (pinned in package.json). Imported first in index.tsx, so the app's own styles
// load after Bootstrap's and can override them.
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import * as bootstrap from "bootstrap";

// Some components call Bootstrap's JS through the global `bootstrap`, as the CDN script provided
// (web/Header.tsx, and ArticleEditor in ui-library via globalThis.bootstrap).
declare global {
  interface Window {
    bootstrap: typeof bootstrap;
  }
}
window.bootstrap = bootstrap;
