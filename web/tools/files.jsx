import { Shell, useTool } from "../Workspace";
import {
  text,
  file,
  zipped,
  check,
  images,
  canvas,
  picture,
  encode,
  json,
  size,
  diffView,
} from "../common.mjs";
import { digest } from "../strings.mjs";
import { extract, signature } from "../archive.mjs";
export default function Files({ id, reset }) {
  const s = useTool({ pattern: "file-{n}", start: 1, columns: 3 }),
    { v, files, B } = s,
    is = (x) => id === x,
    compare = is("file-comparison"),
    zip = is("zip-creator"),
    unzip = is("zip-extractor"),
    rename = is("bulk-file-renamer"),
    duplicate = is("duplicate-file-finder"),
    sheet = is("image-contact-sheet-generator"),
    type = is("file-type-detector"),
    info = is("file-information-viewer");
  async function run() {
    if (zip || rename) {
      const names = new Set(),
        outputs = files.map((src, i) => {
          const ext =
              src.name.lastIndexOf(".") > 0
                ? src.name.slice(src.name.lastIndexOf("."))
                : "",
            base = src.name.slice(0, src.name.length - ext.length),
            o = file(
              src,
              rename
                ? v.pattern
                    .replaceAll("{n}", String(v.start + i))
                    .replaceAll("{name}", () => base) + ext
                : src.name,
            );
          check(
            !names.has(o.name) && o.name !== "." && o.name !== "..",
            "Use unique file names. Add {n} to your pattern or remove duplicate names.",
          );
          names.add(o.name);
          return o;
        });
      if (rename)
        return {
          outputs,
          note: "Renamed copies only. Original files are unchanged.",
        };
      return {
        outputs: [await zipped(outputs, B)],
        note: outputs.map((x) => x.name).join(" · "),
      };
    }
    if (unzip) return extract(files[0], B);
    if (compare) {
      check(
        files.every((f) => f.size <= 150000),
        "Compare small UTF-8 text files up to 150 KB.",
      );
      return diffView(...(await Promise.all(files.map((f) => f.text()))));
    }
    if (sheet) {
      const cols = Math.min(files.length, v.columns),
        c = canvas(cols * 280, Math.ceil(files.length / cols) * 225),
        ctx = c.getContext("2d");
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = "#141620";
      ctx.font = "14px sans-serif";
      ctx.textAlign = "center";
      for (const [i, f] of files.entries()) {
        B(`Thumbnail ${i + 1}/${files.length}`);
        const im = await picture(f),
          k = Math.min(260 / im.width, 175 / im.height),
          w = k * im.width,
          h = k * im.height,
          x = (i % cols) * 280 + 140,
          y = Math.floor(i / cols) * 225;
        ctx.drawImage(im, x - w / 2, y + 98 - h / 2, w, h);
        im.close();
        ctx.fillText(f.name, x, y + 210, 250);
      }
      return encode(c, "PNG", 100, "contact-sheet");
    }
    const rows = [],
      groups = new Map();
    for (const [i, f] of files.entries()) {
      B(`Reading ${i + 1}/${files.length}`);
      const meta = {
        name: f.name,
        bytes: f.size,
        type: f.type || "Not reported",
        modified: new Date(f.lastModified).toISOString(),
      };
      if (info || type) {
        rows.push(type ? { ...meta, signature: await signature(f) } : meta);
        continue;
      }
      const hash = await digest(await f.arrayBuffer());
      rows.push({ name: f.name, sha256: hash });
      const key = f.size + ":" + hash;
      groups.set(key, [
        ...(groups.get(key) || []),
        `${i + 1}. ${f.name} (${size(f.size)})`,
      ]);
    }
    if (duplicate) {
      const matches = [...groups.values()].filter((g) => g.length > 1);
      return matches.length
        ? text(
            matches
              .map((g, i) => `Matching group ${i + 1}\n${g.join("\n")}`)
              .join("\n\n"),
          )
        : text("No identical file contents found.");
    }
    return text(json(rows), "json");
  }
  return (
    <Shell
      {...{ id, reset, run }}
      state={s}
      multiple={!unzip}
      max={compare ? 2 : 50}
      min={compare || duplicate ? 2 : 1}
      accept={
        sheet
          ? images
          : compare
            ? ".txt,.md,.csv,.json,.js,.html,.css,.xml,.ts,.log"
            : unzip
              ? ".zip"
              : "*"
      }
      fields={{
        pattern: rename && "Naming pattern",
        start: rename && ["Starting number", "number", { min: 0 }],
        columns: sheet && ["Columns", "number", { min: 1, max: 8 }],
      }}
      help={
        rename
          ? "Use {n} for a sequence and {name} for the original stem. Extensions are preserved."
          : type
            ? "Signatures are indicative only. Unknown or misleading formats are possible."
            : duplicate
              ? "Compare file sizes and SHA-256 content hashes, even when names differ."
              : unzip
                ? "Standard unencrypted ZIP archives only. Up to 200 files and 100 MB expanded. Folder paths are flattened. Only open trusted files."
                : compare
                  ? "Choose two UTF-8 text files. Added words are green, removed words are red."
                  : "Select up to 50 local files."
      }
      action={
        zip
          ? "Create ZIP"
          : unzip
            ? "Extract ZIP"
            : compare
              ? "Compare"
              : "Process"
      }
    />
  );
}
