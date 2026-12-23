/**
 * Build plugin that makes the package self-contained: consumers get plain JavaScript,
 * with no worker or .wasm URLs for their bundler to resolve.
 *
 * - `embedded-wasm:<file>`: a .wasm file as a gzipped base64 string
 * - `embedded-worker`: the whole worker script as a string
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build, type Plugin } from "rolldown";

const require = createRequire(import.meta.url);
const workerEntry = fileURLToPath(new URL("./src/core/worker.ts", import.meta.url));

const bundleWorker = async (): Promise<string> => {
	const { output } = await build({
		input: workerEntry,
		plugins: [embedAssets()],
		output: { format: "iife", minify: true, codeSplitting: false },
		write: false,
	});
	return output[0].code;
};

export function embedAssets(): Plugin {
	return {
		name: "embed-assets",
		resolveId(id) {
			// Without the extension, or Vite's own .wasm handling claims the module.
			if (id.startsWith("embedded-")) return `\0${id.replace(/\.wasm$/, "")}`;
			// Multi-threaded codecs need extra worker files, so only the single-threaded ones ship.
			if (id === "wasm-feature-detect" || /_mt\.js$|pkg-parallel/.test(id)) return "\0single-thread";
			return null;
		},
		async load(id) {
			if (id === "\0single-thread") return "export const threads = async () => false; export default null;";
			if (id === "\0embedded-worker") return `export default ${JSON.stringify(await bundleWorker())}`;
			if (id.startsWith("\0embedded-wasm:")) {
				const wasm = readFileSync(require.resolve(`${id.slice("\0embedded-wasm:".length)}.wasm`));
				return `export default "${gzipSync(wasm, { level: 9 }).toString("base64")}"`;
			}
			return null;
		},
		transform(code, id) {
			if (!id.includes("@jsquash")) return null;
			// The .wasm is always handed over compiled, so its default URL is never read.
			return code
				.replace(/new URL\(\s*["'][^"']+\.wasm["']\s*,\s*import\.meta\.url\s*\)/g, '({ href: "" })')
				.replaceAll("import.meta", '({ url: "" })');
		},
	};
}
