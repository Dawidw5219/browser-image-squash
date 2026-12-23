declare module "embedded-worker" {
	const source: string;
	export default source;
}

declare module "embedded-wasm:*" {
	const gzippedBase64: string;
	export default gzippedBase64;
}
