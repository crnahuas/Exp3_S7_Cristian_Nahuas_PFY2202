import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 45000,
  expect: { timeout: 10000 },
  reporter: [
    ["list"],
    ["html", { open: "never" }],
    ["json", { outputFile: "evidencias/playwright-resultados.json" }],
  ],
  use: {
    baseURL: "http://127.0.0.1:4180",
    viewport: { width: 1440, height: 1000 },
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { browserName: "chromium" },
      testIgnore: "**/development.spec.js",
    },
    {
      name: "firefox",
      use: { browserName: "firefox" },
      testIgnore: "**/development.spec.js",
    },
    {
      name: "webkit",
      use: { browserName: "webkit" },
      testIgnore: "**/development.spec.js",
    },
    {
      name: "desarrollo",
      testMatch: "**/development.spec.js",
      use: { browserName: "chromium", baseURL: "http://127.0.0.1:5177" },
    },
  ],
  webServer: [
    {
      command: "npm run dev -- --strictPort",
      url: "http://127.0.0.1:5177",
      reuseExistingServer: false,
    },
    {
      command: "npm run preview -- --port 4180 --strictPort",
      url: "http://127.0.0.1:4180",
      reuseExistingServer: false,
    },
    {
      command:
        "npm run preview -- --port 4181 --base /Exp3_S7_Cristian_Nahuas_PFY2202/ --strictPort",
      url: "http://127.0.0.1:4181/Exp3_S7_Cristian_Nahuas_PFY2202/",
      reuseExistingServer: false,
    },
  ],
});
