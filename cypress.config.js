import { defineConfig } from "cypress";

export default defineConfig({
  viewportWidth: 1440,
  viewportHeight: 1000,
  video: false,
  screenshotOnRunFailure: true,
  screenshotsFolder: "evidencias/cypress/capturas",
  trashAssetsBeforeRuns: false,
  retries: 0,
  defaultCommandTimeout: 10000,
  e2e: {
    baseUrl: "http://127.0.0.1:5177",
    specPattern: "cypress/e2e/recorridos.cy.js",
    supportFile: "cypress/support/e2e.js",
    testIsolation: true,
    setupNodeEvents(on) {
      on("before:browser:launch", (browser, options) => {
        if (browser.family === "chromium") options.args.push("--window-size=1920,1200");
        return options;
      });
    },
  },
});
