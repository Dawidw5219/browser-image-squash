import { defineConfig } from "tsdown";
import { embedAssets } from "./embed-assets.ts";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  dts: true,
  minify: true,
  clean: true,
  plugins: [embedAssets()],
});
