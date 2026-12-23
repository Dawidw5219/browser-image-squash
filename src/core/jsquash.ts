/** The jSquash codecs, shared by the worker and the main-thread fallback. */
import avifEncode, { init as initAvifEncode } from "@jsquash/avif/encode.js";
import jpegDecode, { init as initJpegDecode } from "@jsquash/jpeg/decode.js";
import jpegEncode, { init as initJpegEncode } from "@jsquash/jpeg/encode.js";
import oxipngOptimize, { init as initOxipng } from "@jsquash/oxipng/optimise.js";
import pngDecode, { init as initPngDecode } from "@jsquash/png/decode.js";
import pngEncode, { init as initPngEncode } from "@jsquash/png/encode.js";
import resize, { initResize } from "@jsquash/resize";
import type { Codecs } from "../types/squash";

export type WasmName =
	| "avifEncode"
	| "jpegDecode"
	| "jpegEncode"
	| "oxipng"
	| "png"
	| "resize";

export type WasmModules = Partial<Record<WasmName, WebAssembly.Module>>;

const initializers: Record<WasmName, (module: WebAssembly.Module) => unknown> = {
	avifEncode: initAvifEncode,
	jpegDecode: initJpegDecode,
	jpegEncode: initJpegEncode,
	oxipng: initOxipng,
	png: async (module) => {
		await initPngDecode(module);
		await initPngEncode(module);
	},
	resize: initResize,
};

const initialized = new Map<WasmName, Promise<unknown>>();

/** Must finish before a codec is called: codecs never look for their .wasm themselves. */
export async function initCodecs(modules: WasmModules): Promise<void> {
	for (const [name, module] of Object.entries(modules) as [WasmName, WebAssembly.Module][]) {
		if (!initialized.has(name)) {
			initialized.set(name, Promise.resolve(initializers[name](module)));
		}
	}
	await Promise.all(Object.keys(modules).map((name) => initialized.get(name as WasmName)));
}

export const codecs: Codecs = {
	avifEncode,
	jpegDecode,
	jpegEncode,
	oxipngOptimize,
	pngDecode,
	pngEncode,
	resize,
};
