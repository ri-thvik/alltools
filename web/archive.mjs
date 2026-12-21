import { check, file } from "./common.mjs";
export async function extract(blob, progress = () => {}) {
  const Zip = (await import("jszip")).default,
    z = await Zip.loadAsync(await blob.arrayBuffer()),
    items = Object.values(z.files).filter((f) => !f.dir),
    outputs = [];
  check(
    items.length && items.length <= 200,
    "Choose a ZIP containing 1–200 files.",
  );
  const limit = 100 * 1024 ** 2;
  check(
    items.reduce((n, f) => n + f._data.uncompressedSize, 0) <= limit,
    "Expanded archive exceeds 100 MB.",
  );
  let total = 0;
  for (const [i, f] of items.entries()) {
    progress(`Extracting ${i + 1}/${items.length}`);
    const parts = [];
    await new Promise((resolve, reject) => {
      const stream = f.internalStream("uint8array");
      stream
        .on("data", (data) => {
          total += data.length;
          if (total > limit) {
            stream.pause();
            reject(Error("Expanded archive exceeds 100 MB."));
          } else parts.push(data);
        })
        .on("end", resolve)
        .on("error", reject)
        .resume();
    });
    outputs.push(file(new Blob(parts), f.name.replaceAll("/", "_")));
  }
  return outputs;
}
export async function signature(f) {
  const bytes = new Uint8Array(await f.slice(0, 24).arrayBuffer()),
    hex = Array.from(bytes, (x) => x.toString(16).padStart(2, "0")).join("");
  const match = Object.entries({
    25504446: "PDF",
    "89504e470d0a1a0a": "PNG",
    ffd8ff: "JPEG",
    47494638: "GIF",
    "504b0304": "ZIP container (possibly Office)",
    "1f8b": "Gzip",
    "424d": "Bitmap",
    494433: "MP3 / ID3",
    "377abcaf271c": "7-Zip",
    52617221: "RAR",
    "4f676753": "Ogg",
  }).find(([prefix]) => hex.startsWith(prefix));
  return (
    match?.[1] ||
    (hex.startsWith("52494646") && hex.slice(16, 24) === "57454250"
      ? "WebP"
      : "Unknown — no recognized signature")
  );
}
