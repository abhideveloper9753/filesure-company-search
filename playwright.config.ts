import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3110";
export default defineConfig({
  testDir: "./tests/e2e",
  use: { baseURL, channel: process.env.BROWSER_CHANNEL || undefined },
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3110",
    url: baseURL,
    reuseExistingServer: true,
  },
});
