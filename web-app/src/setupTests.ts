import "@testing-library/jest-dom";
import { TextDecoder, TextEncoder } from "util";

// React Router 7 uses TextEncoder/TextDecoder, which Jest's jsdom environment
// doesn't provide; Node's implementations are drop-in.
Object.assign(global, { TextDecoder, TextEncoder });

// jsdom doesn't implement the legacy numeric-indexed access on HTMLFormElement
// (`form[0]`) that every real browser supports — only `form.elements[0]`.
// Several forms in this app read submitted fields via `e.target[0]` etc., so
// polyfill it here rather than change working, browser-correct source code.
for (let i = 0; i < 30; i++) {
  Object.defineProperty(HTMLFormElement.prototype, i, {
    configurable: true,
    get(this: HTMLFormElement) {
      return this.elements[i];
    },
  });
}

// Radix UI primitives (dropdowns, dialogs, tooltips) rely on browser APIs
// jsdom lacks.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
Object.assign(global, { ResizeObserver: global.ResizeObserver ?? ResizeObserverStub });
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.setPointerCapture ??= () => {};
Element.prototype.releasePointerCapture ??= () => {};
Element.prototype.scrollIntoView ??= () => {};
