import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:4173";
export default defineConfig({
  testDir: "./tests",
  use: { baseURL, channel: process.env.PW_CHROME ? "chrome" : undefined },
  webServer: { command: "node scripts/serve.mjs", url: baseURL,
    reuseExistingServer: false },
});
