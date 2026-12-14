require("@testing-library/jest-dom");

// React Router 7 uses TextEncoder/TextDecoder, which Jest's jsdom environment doesn't
// provide; Node's implementations are drop-in.
const { TextDecoder, TextEncoder } = require("util");
Object.assign(global, { TextDecoder, TextEncoder });
