require("@testing-library/jest-dom");

// React Router 7 uses TextEncoder/TextDecoder, which Jest's jsdom environment doesn't
// provide; Node's implementations are drop-in.
const { TextDecoder, TextEncoder } = require("util");
Object.assign(global, { TextDecoder, TextEncoder });

// jsdom lacks a few browser APIs that Radix UI's menus, tooltips and dialogs use.
global.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
Object.assign(Element.prototype, {
  hasPointerCapture: Element.prototype.hasPointerCapture ?? (() => false),
  setPointerCapture: Element.prototype.setPointerCapture ?? (() => {}),
  releasePointerCapture: Element.prototype.releasePointerCapture ?? (() => {}),
  scrollIntoView: Element.prototype.scrollIntoView ?? (() => {}),
});
