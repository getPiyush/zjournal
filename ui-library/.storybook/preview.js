import React from "react";
import { MemoryRouter } from "react-router-dom";
// ui-library components rely on Bootstrap 5 / Bootstrap Icons classes and Bootstrap's JS (e.g.
// ArticleEditor's offcanvas via globalThis.bootstrap), which the host apps load. Load the same
// npm packages here so stories render the same way. Keep versions in sync with web-app.
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import * as bootstrap from "bootstrap";

globalThis.bootstrap = bootstrap;

export const parameters = {};
export const tags = ["autodocs"];

// Several components (e.g. PageNotFound) render react-router-dom's <Link>,
// which throws outside of a Router. Wrapping every story keeps that concern
// out of individual story files.
export const decorators = [
  (Story) =>
    React.createElement(MemoryRouter, null, React.createElement(Story)),
];
