export const images = ".png,.jpg,.jpeg,.webp";
export const languages = ["English", "Spanish", "French", "German"];
export const ocrNote =
  "OCR downloads a worker and language data (roughly 5–20 MB) on demand. Requires WebAssembly. Printed text works best; verify recognition before use.";
export const size = (n) =>
  n < 1024
    ? n + " B"
    : n < 1048576
      ? (n / 1024).toFixed(1) + " KB"
      : (n / 1048576).toFixed(2) + " MB";
export function check(condition, message = "Check your input values.") {
  if (!condition) throw Error(message);
}
export function file(blob, name) {
  return {
    blob: blob instanceof Blob ? blob : new Blob([blob]),
    name: name.replace(/[\\/:*?"<>|\x00-\x1f]/g, "_").slice(-180),
  };
}
export function text(value, ext = "txt") {
  return { text: String(value), ext };
}
export const json = (x) => JSON.stringify(x, null, 2);
export const format = ["PNG", "JPG", "WebP"];
export function canvas(w, h) {
  check(
    w >= 1 && h >= 1 && w * h <= 24000000 && Math.max(w, h) <= 16000,
    "Use dimensions between 1 and 16,000 px and under 24 megapixels.",
  );
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
export async function picture(f) {
  const img = await createImageBitmap(f);
  check(img.width * img.height <= 40000000, "Input exceeds 40 megapixels.");
  return img;
}
export async function encode(c, fmt = "PNG", quality = 92, name = "image") {
  const mime = "image/" + (fmt === "JPG" ? "jpeg" : fmt.toLowerCase());
  const blob = await new Promise((r) => c.toBlob(r, mime, quality / 100));
  check(blob?.type === mime, "Your browser cannot export that format or size.");
  return file(blob, name + "." + fmt.toLowerCase());
}
export async function recognize(inputs, lang, progress) {
  progress("Loading OCR engine…");
  const { createWorker } = await import("tesseract.js");
  let index = 0;
  const worker = await createWorker(
    ["eng", "spa", "fra", "deu"][languages.indexOf(lang)],
    1,
    {
      workerPath: location.origin + "/ocr/worker.min.js",
      corePath: location.origin + "/ocr",
      langPath: location.origin + "/ocr",
      logger: (m) =>
        progress(
          `Page ${index + 1} · ${m.status} ${Math.round(m.progress * 100)}%`,
        ),
    },
  );
  try {
    const rows = [];
    for await (const input of inputs) {
      rows.push((await worker.recognize(input)).data.text);
      index++;
    }
    check(
      rows.join("").trim(),
      "No text recognized. Try a clearer scan or a different language.",
    );
    return text(rows.join("\n\n"));
  } finally {
    await worker.terminate();
  }
}
export async function zipped(outputs, progress) {
  const { default: Zip } = await import("jszip"),
    z = new Zip();
  outputs.forEach(({ blob, name }, i) =>
    z.file(z.file(name) ? `${i + 1}-${name}` : name, blob),
  );
  return file(
    await z.generateAsync({ type: "blob", compression: "DEFLATE" }, (m) =>
      progress("Archiving " + Math.round(m.percent) + "%"),
    ),
    "toolbox.zip",
  );
}
export function diffView(a, b) {
  return import("diff").then(({ diffWordsWithSpace }) => {
    check(a.length + b.length < 150000, "Compare up to 150,000 characters.");
    const changes = diffWordsWithSpace(a, b, { timeout: 1500 });
    check(changes, "Too many differences to compare.");
    return {
      changes,
      ...text(
        changes
          .map((c) => (c.added ? "[+]" : c.removed ? "[-]" : "") + c.value)
          .join(""),
      ),
    };
  });
}
