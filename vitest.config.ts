import { defineConfig } from "vitest/config";
import { embedAssets } from "./embed-assets.ts";

export default defineConfig({
  plugins: [embedAssets()],
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    environment: "jsdom",
    globals: true,
    setupFiles: ["./tests/setup.ts"],
  },
});
