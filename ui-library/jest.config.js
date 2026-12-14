module.exports = {
  rootDir: __dirname,
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.js"],
  transform: {
    "^.+\\.(t|j)sx?$": "babel-jest",
  },
  moduleNameMapper: {
    "\\.(css|less|scss)$": "identity-obj-proxy",
    // Jest 27 ignores package "exports", so point react-router-dom v7's
    // internal `react-router/dom` import at its CommonJS build.
    "^react-router/dom$": "react-router/dist/development/dom-export.js",
  },
  testMatch: ["<rootDir>/src/**/*.test.{ts,tsx}"],
};
