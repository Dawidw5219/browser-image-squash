/** The embedded .wasm files: each is its own lazy chunk, compiled once and shared with every worker. */
import type { WasmModules, WasmName } from "./jsquash";

const sources: Record<WasmName, () => Promise<{ default: string }>> = {
	avifEncode: () => import("embedded-wasm:@jsquash/avif/codec/enc/avif_enc.wasm"),
	jpegDecode: () => import("embedded-wasm:@jsquash/jpeg/codec/dec/mozjpeg_dec.wasm"),
	jpegEncode: () => import("embedded-wasm:@jsquash/jpeg/codec/enc/mozjpeg_enc.wasm"),
	oxipng: () => import("embedded-wasm:@jsquash/oxipng/codec/pkg/squoosh_oxipng_bg.wasm"),
	png: () => import("embedded-wasm:@jsquash/png/codec/pkg/squoosh_png_bg.wasm"),
	resize: () => import("embedded-wasm:@jsquash/resize/lib/resize/pkg/squoosh_resize_bg.wasm"),
};

export const ALL_WASM = Object.keys(sources) as WasmName[];

async function compile(name: WasmName): Promise<WebAssembly.Module> {
	const { default: base64 } = await sources[name]();
	const gzipped = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
	const stream = new Blob([gzipped]).stream().pipeThrough(new DecompressionStream("gzip"));
	return WebAssembly.compile(await new Response(stream).arrayBuffer());
}

const compiled = new Map<WasmName, Promise<WebAssembly.Module>>();

function compileOnce(name: WasmName): Promise<WebAssembly.Module> {
	let module = compiled.get(name);
	if (!module) {
		module = compile(name);
		compiled.set(name, module);
		// A failed chunk download must stay retryable.
		module.catch(() => compiled.delete(name));
	}
	return module;
}

export async function loadWasm(names: readonly WasmName[]): Promise<WasmModules> {
	const modules: WasmModules = {};
	await Promise.all(
		names.map(async (name) => {
			modules[name] = await compileOnce(name);
		}),
	);
	return modules;
}
