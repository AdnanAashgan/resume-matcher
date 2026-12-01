// transformers.js runs ONNX models in the browser (WebAssembly / WebGPU).
// Loaded lazily so the app starts instantly; the model itself downloads from the Hugging Face Hub on first use.
export async function loadTransformers() {
  const lib = await import('@huggingface/transformers');
  lib.env.allowLocalModels = false;
  return lib;
}
