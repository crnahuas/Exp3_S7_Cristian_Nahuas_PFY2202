/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: "jsdom",
  testEnvironmentOptions: {
    url: "http://localhost/",
    // MSW y Apollo usan su entrada Node en las pruebas, aunque el DOM sea jsdom.
    customExportConditions: ["node", "node-addons"],
  },
  testMatch: ["<rootDir>/tests/**/*.test.[jt]s?(x)"],
  setupFiles: ["<rootDir>/tests/polyfills.cjs"],
  setupFilesAfterEnv: ["<rootDir>/tests/setup.js"],
  transform: { "^.+\\.[cm]?[jt]sx?$": "babel-jest" },
  // Dependencias de MSW 2 distribuidas como ESM.
  transformIgnorePatterns: [
    "/node_modules/(?!(until-async|rettime|@open-draft)/)",
  ],
  moduleNameMapper: {
    "\\.module\\.css$": "identity-obj-proxy",
    "\\.css$": "<rootDir>/tests/styleMock.cjs",
  },
  clearMocks: true,
  restoreMocks: true,
  collectCoverageFrom: ["src/**/*.{js,jsx}"],
  coverageDirectory: "coverage",
  coverageReporters: ["text", "html", "lcov", "json-summary", "json"],
  // Mínimos globales verificados al ejecutar Jest con cobertura.
  coverageThreshold: {
    global: { statements: 90, functions: 90, lines: 90, branches: 90 },
  },
};
