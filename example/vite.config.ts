import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { embedAssets } from "../embed-assets.ts";

export default defineConfig({
	plugins: [react(), embedAssets()],
	server: {
		allowedHosts: [".trycloudflare.com"],
	},
	optimizeDeps: {
		exclude: [
			"@jsquash/jpeg",
			"@jsquash/png",
			"@jsquash/oxipng",
			"@jsquash/avif",
			"@jsquash/resize",
		],
	},
});
