/**
 * Main-thread codec layer: lazy-loads the embedded jSquash codecs (workers get
 * theirs from the pool) and encodes a sized bitmap to a raster `Blob`. The
 * thread-agnostic encode steps it builds on live in `raster-ops.ts`.
 */
import type {
	Codecs,
	EncodedRaster,
	LogFn,
	RasterFormat,
} from "../types/squash";
import { encodePngBuffer } from "./raster-ops";
import { ALL_WASM, loadWasm } from "./wasm";

export async function defaultCodecs(log?: LogFn): Promise<Codecs> {
	log?.("Loading WASM codecs...");
	const [jsquash, modules] = await Promise.all([import("./jsquash"), loadWasm(ALL_WASM)]);
	await jsquash.initCodecs(modules);
	log?.("Codecs loaded: MozJPEG, libpng, OxiPNG, AVIF, Resize");
	return jsquash.codecs;
}

export async function encodeRaster(
	codecs: Codecs,
	imageData: ImageData,
	quality: number,
	targetFormat: RasterFormat,
	log?: LogFn,
): Promise<EncodedRaster> {
	if (targetFormat === "png") {
		log?.(
			`Encoding ${imageData.width}x${imageData.height} as PNG (quality: ${quality}%, posterize+OxiPNG)`,
		);
		const buf = await encodePngBuffer(
			codecs.pngEncode,
			codecs.oxipngOptimize,
			imageData,
			quality,
		);
		return {
			blob: new Blob([buf], { type: "image/png" }),
			width: imageData.width,
			height: imageData.height,
			mimeType: "image/png",
		};
	}

	log?.(
		`Encoding ${imageData.width}x${imageData.height} as JPEG/MozJPEG (quality: ${quality}%)`,
	);
	const encoded = await codecs.jpegEncode(imageData, { quality });
	return {
		blob: new Blob([encoded], { type: "image/jpeg" }),
		width: imageData.width,
		height: imageData.height,
		mimeType: "image/jpeg",
	};
}
