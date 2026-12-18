// What the Module Federation remote exposes as "./index": the library itself
// plus its compiled Tailwind stylesheet, injected into the host page on first
// load. Hosts therefore need no copy of the library's CSS (or of Tailwind) to
// render its components correctly.
import "../styles/standalone.css";

export * from "../index";
