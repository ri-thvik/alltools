import { check, json, text, diffView } from "./common.mjs";
export const words = (s) =>
  s.match(/[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*/gu) || [];
export function stats(a, frequency) {
  const w = words(a),
    count = new Map();
  for (const x of w) {
    const k = x.toLowerCase();
    count.set(k, (count.get(k) || 0) + 1);
  }
  return (
    `Words: ${w.length}\nCharacters: ${[...a].length}\nCharacters without spaces: ${[...a.replace(/\s/g, "")].length}\nSentences: ${a.split(/[.!?。！？]+/).filter((x) => x.trim()).length}\nParagraphs: ${a.split(/\n\s*\n/).filter((x) => x.trim()).length}\nReading time: ${Math.ceil(w.length / 220)} min` +
    (frequency
      ? "\n\nWord frequency\n" +
        [...count.entries()]
          .sort((a, b) => b[1] - a[1])
          .map((x) => x.join(": "))
          .join("\n")
      : "")
  );
}
export function lorem(n, mode) {
  const bank =
    "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt in culpa qui officia deserunt mollit anim id est laborum".split(
      " ",
    );
  let i = 0;
  const phrase = (len) =>
    Array.from({ length: len }, () => bank[i++ % bank.length])
      .join(" ")
      .replace(/^./, (s) => s.toUpperCase());
  const sentences = (m) =>
    Array.from(
      { length: m },
      () => phrase(8 + Math.floor(Math.random() * 10)) + ".",
    ).join(" ");
  return mode === "Words"
    ? phrase(n)
    : mode === "Sentences"
      ? sentences(n)
      : Array.from({ length: n }, () => sentences(4)).join("\n\n");
}
export const toBase64 = (s) => {
  const bytes = new TextEncoder().encode(s);
  let str = "";
  for (let i = 0; i < bytes.length; i += 8192)
    str += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(str);
};
export const decode = (s) =>
  new TextDecoder("utf8", { fatal: true }).decode(
    Uint8Array.from(atob(s.replaceAll("-", "+").replaceAll("_", "/")), (c) =>
      c.charCodeAt(0),
    ),
  );
export async function digest(data, algorithm = "SHA-256") {
  const hash = await crypto.subtle.digest(algorithm, data);
  return [...new Uint8Array(hash)]
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("");
}
export function convertCase(a, mode) {
  return [
    () => a.toUpperCase(),
    () => a.toLowerCase(),
    () =>
      a
        .toLowerCase()
        .replace(/(^|[^\p{L}\p{N}])\p{L}/gu, (s) => s.toUpperCase()),
    () =>
      a.toLowerCase().replace(/(^|[.!?]\s+)\p{L}/gu, (s) => s.toUpperCase()),
    () =>
      [...a]
        .map((c) => (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase()))
        .join(""),
  ][mode]();
}
export async function formatCode(id, a, indent) {
  if (id === "sql-formatter")
    return text(
      (await import("sql-formatter")).format(a, { tabWidth: indent }),
      "sql",
    );
  const html = id === "html-formatter",
    css = id === "css-formatter",
    p = await import("prettier/standalone");
  const plugins = html
    ? [await import("prettier/plugins/html")]
    : css
      ? [await import("prettier/plugins/postcss")]
      : [
          await import("prettier/plugins/babel"),
          await import("prettier/plugins/estree"),
        ];
  return text(
    await p.format(a, {
      parser: html ? "html" : css ? "css" : "babel",
      plugins,
      tabWidth: indent,
    }),
    html ? "html" : css ? "css" : "js",
  );
}
export async function jsonTool(id, a, b, indent) {
  const x = JSON.parse(a);
  switch (id) {
    case "json-validator":
      return text(
        "Valid JSON · " +
          (x === null ? "null" : Array.isArray(x) ? "array" : typeof x),
      );
    case "json-viewer":
      return { ...text(json(x), "json"), tree: x, hide: true };
    case "json-diff":
      return diffView(json(x), json(JSON.parse(b)));
    case "json-to-csv": {
      check(
        Array.isArray(x) &&
          x.length &&
          x.every((o) => o && typeof o === "object" && !Array.isArray(o)),
        "Expected a nonempty array of record objects.",
      );
      const keys = [...new Set(x.flatMap(Object.keys))];
      check(keys.length, "Records need at least one field.");
      const papa = (await import("papaparse")).default;
      return text(
        papa.unparse(
          [
            keys,
            ...x.map((o) =>
              keys.map((k) =>
                !Object.hasOwn(o, k)
                  ? ""
                  : typeof o[k] === "object"
                    ? JSON.stringify(o[k])
                    : o[k],
              ),
            ),
          ],
          { escapeFormulae: true },
        ),
        "csv",
      );
    }
    default:
      return text(
        JSON.stringify(x, null, id === "json-minifier" ? 0 : indent),
        "json",
      );
  }
}
