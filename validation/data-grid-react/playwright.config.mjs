import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  workers: 1,
  timeout: 90_000,
  outputDir:
    process.env.DATA_GRID_REACT_RESULTS ??
    "/tmp/duskmoon-react-data-grid-results",
  use: {
    baseURL: process.env.DATA_GRID_REACT_URL ?? "http://localhost:8000/duskmoon-web/react/",
  },
  projects: [
    {
      name: "chromium",
      use: {
        browserName: "chromium",
        launchOptions: { executablePath: process.env.CHROME_BIN },
      },
    },
    { name: "firefox", use: { browserName: "firefox" } },
  ],
});
