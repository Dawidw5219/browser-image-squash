import { defineConfig } from "tsdown";
import { embedAssets } from "./embed-assets.ts";

export default defineConfig({
  // Separate files, so importing only <ResponsiveImage> never pulls in the codecs.
  entry: ["src/index.ts", "src/core/pipeline.ts", "src/components/responsive-image.tsx"],
  format: ["esm", "cjs"],
  dts: true,
  minify: true,
  clean: true,
  plugins: [embedAssets()],
});
