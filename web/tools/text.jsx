import { lazy, Suspense } from "react";
import { Shell, useTool } from "../Workspace";
import { json, text, check, diffView, canvas, encode } from "../common.mjs";
import {
  convertCase,
  stats,
  lorem,
  toBase64,
  decode,
  digest,
  formatCode,
  jsonTool,
} from "../strings.mjs";
const Markdown = lazy(() => import("react-markdown"));
const cases = [
    "UPPERCASE",
    "lowercase",
    "Title Case",
    "Sentence case",
    "tOGGLE cASE",
  ],
  reverse = ["Characters", "Words", "Lines"];
function Tree({ value, label = "Root", level = 0 }) {
  const [max, M] = React.useState(100);
  if (!value || typeof value !== "object")
    return (
      <div>
        {label}: {JSON.stringify(value)}
      </div>
    );
  const keys = Object.keys(value);
  return (
    <details open={!level}>
      <summary>
        {label} · {Array.isArray(value) ? "Array" : "Object"} ({keys.length})
      </summary>
      {keys.slice(0, max).map((k) => (
        <Tree key={k} value={value[k]} label={k} level={level + 1} />
      ))}
      {keys.length > max && (
        <button onClick={() => M(max + 100)}>Show more</button>
      )}
    </details>
  );
}
import React from "react";
function regex(v) {
  return new Promise((resolve, reject) => {
    const w = new Worker(new URL("../regex.worker.js", import.meta.url));
    const done = () => {
      clearTimeout(timeout);
      w.terminate();
    };
    const timeout = setTimeout(() => {
      done();
      reject(Error("Pattern exceeded the 2 second limit."));
    }, 2000);
    w.onmessage = ({ data }) => {
      done();
      if (data.error) return reject(Error(data.error));
      const changes = [];
      let start = 0;
      for (const [i, m] of data.matches) {
        changes.push(
          { value: v.a.slice(start, i) },
          { value: m || "∅", added: true },
        );
        start = i + m.length;
      }
      changes.push({ value: v.a.slice(start) });
      resolve({
        changes,
        note: data.matches.length + " matches",
        ...text(data.matches.map((x) => x[0] + ": " + x[1]).join("\n")),
      });
    };
    w.postMessage(v);
  });
}
async function screenshot(v) {
  const hl = (await import("highlight.js/lib/common")).default;
  const html = hl.highlight(v.a, { language: v.language }).value,
    dom = new DOMParser().parseFromString(html, "text/html");
  const dark = v.theme === "Dark",
    tokens = [],
    palette = {
      keyword: "#c58bfa",
      string: "#68d69d",
      number: "#ff9d66",
      title: "#63baff",
      comment: "#8d97ac",
      attr: "#ffb757",
      literal: "#ff8c98",
      tag: "#75c4ff",
      name: "#fe839c",
      built_in: "#61c5f6",
    };
  function walk(n, ink) {
    if (n.nodeType === 3) tokens.push([n.nodeValue, ink]);
    else
      n.childNodes.forEach((c) =>
        walk(
          c,
          palette[n.className?.split(" ")[0]?.replace("hljs-", "")] || ink,
        ),
      );
  }
  walk(dom.body, dark ? "#eff1f8" : "#171925");
  const lines = v.a.split("\n"),
    c = canvas(
      Math.max(420, Math.max(...lines.map((l) => l.length)) * 11 + 120),
      lines.length * 26 + 110,
    ),
    ctx = c.getContext("2d");
  ctx.fillStyle = v.background;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = dark ? "#1e2231" : "white";
  ctx.beginPath();
  ctx.roundRect(24, 24, c.width - 48, c.height - 48, 16);
  ctx.fill();
  ctx.font = "17px monospace";
  let x = 50,
    y = 72;
  for (const [token, ink] of tokens) {
    ctx.fillStyle = ink;
    if (!dark && ink !== "#171925") ctx.filter = "brightness(55%)";
    else ctx.filter = "none";
    token.split("\n").forEach((line, i) => {
      if (i) {
        y += 26;
        x = 50;
      }
      ctx.fillText(line, x, y);
      x += ctx.measureText(line).width;
    });
  }
  return encode(c, "PNG", 100, "code");
}
export default function TextTool({ id, reset }) {
  const s = useTool({
      a: "",
      b: "",
      mode: "Encode",
      scope: "Component",
      indent: 2,
      flags: "gi",
      count: 3,
      units: "Paragraphs",
      style: cases[0],
      reverse: reverse[0],
      sort: "Ascending",
      algorithm: "SHA-256",
      language: "javascript",
      theme: "Dark",
      background: "#fb8249",
      replace: "",
    }),
    { v, files, out } = s,
    { a, b } = v,
    lines = a.split("\n"),
    is = (x) => id === x,
    csv = is("csv-to-json"),
    diff = is("json-diff") || is("text-diff-checker"),
    uuid = is("uuid-generator"),
    loremTool = is("lorem-ipsum-generator"),
    url = is("url-encoder-and-decoder"),
    match = is("regex-tester"),
    find = is("find-and-replace"),
    sort = is("text-sorter"),
    md = is("markdown-editor"),
    code = is("code-screenshot-generator"),
    html = is("html-previewer");
  async function run() {
    if (uuid)
      return text(
        Array.from({ length: v.count }, () => crypto.randomUUID()).join("\n"),
      );
    if (loremTool) return text(lorem(v.count, v.units));
    if (csv) {
      const { tableJob } = await import("../job.mjs");
      return tableJob(id, files[0] || a);
    }
    if (id.startsWith("json-")) return jsonTool(id, a, b, v.indent);
    if (id.endsWith("-formatter")) return formatCode(id, a, v.indent);
    if (match) return regex(v);
    if (code) return screenshot(v);
    if (html) return { ...text(a, "html"), hide: true };
    if (md) return text(a, "md");
    if (diff) return diffView(a, b);
    if (sort) {
      const rows = [...lines].sort((x, y) => x.localeCompare(y));
      if (v.sort === "Descending") rows.reverse();
      return text((v.unique ? [...new Set(rows)] : rows).join("\n"));
    }
    switch (id) {
      case "word-counter":
      case "text-statistics":
        return text(stats(a, is("text-statistics")));
      case "case-converter":
        return text(convertCase(a, cases.indexOf(v.style)));
      case "remove-duplicate-lines":
        return text([...new Set(lines)].join("\n"));
      case "find-and-replace":
        return text(
          a.replace(
            new RegExp(
              v.find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
              v.sensitive ? "g" : "gi",
            ),
            () => v.replace,
          ),
        );
      case "remove-extra-spaces":
        return text(
          v.single
            ? a.trim().replace(/\s+/g, " ")
            : lines.map((s) => s.trim().replace(/\s+/g, " ")).join("\n"),
        );
      case "text-reverser":
        return text(
          v.reverse === "Lines"
            ? lines.reverse().join("\n")
            : v.reverse === "Words"
              ? a.trim().split(/\s+/).reverse().join(" ")
              : [...a].reverse().join(""),
        );
      case "text-to-slug":
        return text(
          a
            .normalize("NFKD")
            .replace(/\p{M}/gu, "")
            .toLowerCase()
            .replace(/[^\p{L}\p{N}]+/gu, "-")
            .replace(/^-|-$/g, ""),
        );
      case "url-encoder-and-decoder":
        return text(
          (v.mode === "Encode"
            ? v.scope === "Component"
              ? encodeURIComponent
              : encodeURI
            : v.scope === "Component"
              ? decodeURIComponent
              : decodeURI)(a),
        );
      case "base64-encoder-and-decoder":
        return text(v.mode === "Encode" ? toBase64(a) : decode(a));
      case "hash-generator":
        return text(await digest(new TextEncoder().encode(a), v.algorithm));
      case "jwt-decoder": {
        const parts = a.trim().split(".");
        check(parts.length === 3, "Expected a three-part token.");
        return text(
          json({
            header: JSON.parse(decode(parts[0])),
            payload: JSON.parse(decode(parts[1])),
          }),
          "json",
        );
      }
      case "color-converter": {
        const c = (await import("tinycolor2")).default(a);
        check(
          c.isValid(),
          "Use a valid color such as #ff6021 or rgb(10, 40, 20).",
        );
        return {
          ...text(
            [c.toHexString(), c.toRgbString(), c.toHslString()].join("\n"),
          ),
          color: c.toHexString(),
        };
      }
    }
  }
  const fields = {
    pattern: match && "Regular expression (without slashes)",
    flags: match && ["Flags", "text", { required: false }],
    a: !uuid &&
      !loremTool &&
      !(csv && files.length) && [
        csv
          ? "Or paste CSV"
          : diff
            ? "Original"
            : md
              ? "Markdown"
              : match
                ? "Sample text"
                : id.startsWith("json")
                  ? "JSON input"
                  : code
                    ? "Source code"
                    : "Input",
        "area",
        { maxLength: 1000000, placeholder: "Type or paste here…" },
      ],
    b: diff && ["Revised", "area"],
    count: (uuid || loremTool) && ["Count", "number", { min: 1, max: 1000 }],
    units: loremTool && ["Units", ["Paragraphs", "Sentences", "Words"]],
    style: is("case-converter") && ["Case", cases],
    reverse: is("text-reverser") && ["Reverse", reverse],
    find: find && "Find",
    replace: find && ["Replace with", "text", { required: false }],
    sensitive: find && ["Case sensitive", "checkbox"],
    single: is("remove-extra-spaces") && ["Normalize to one line", "checkbox"],
    sort: sort && ["Order", ["Ascending", "Descending"]],
    unique: sort && ["Remove duplicates", "checkbox"],
    mode: (url || id.startsWith("base64")) && ["Mode", ["Encode", "Decode"]],
    scope: url && ["Scope", ["Component", "Full URL"]],
    indent: id.endsWith("-formatter") && [
      "Indent spaces",
      "number",
      { min: 1, max: 8 },
    ],
    algorithm: is("hash-generator") && [
      "Algorithm",
      ["SHA-256", "SHA-384", "SHA-512"],
    ],
    language: code && [
      "Language",
      [
        "javascript",
        "typescript",
        "html",
        "css",
        "python",
        "json",
        "sql",
        "java",
      ],
    ],
    theme: code && ["Theme", ["Dark", "Light"]],
    background: code && ["Background", "color"],
  };
  const help = is("jwt-decoder")
    ? "Decoding does not verify signatures or prove the claims are authentic."
    : is("json-to-csv")
      ? "Use an array of objects. Nested values become JSON strings. Formula-like cells are escaped."
      : html
        ? "Static markup only. Scripts and remote resources are disabled in the preview. Do not open untrusted downloaded HTML."
        : md
          ? "Remote images and raw HTML are disabled."
          : csv
            ? "The first row supplies the field names."
            : match
              ? "All matches are highlighted. Empty matches appear as ∅."
              : null;
  return (
    <Shell
      {...{ id, reset, fields, run, help }}
      state={s}
      accept={csv ? ".csv" : null}
      optional
      action={
        uuid || loremTool
          ? "Generate"
          : id.endsWith("formatter")
            ? "Format"
            : html
              ? "Preview"
              : md
                ? "Export Markdown"
                : is("word-counter")
                  ? "Count words"
                  : "Process"
      }
      extra={
        <>
          {out && "tree" in out && (
            <div className="preview">
              <Tree value={out.tree} />
            </div>
          )}
          {out?.color && <div style={{ height: 75, background: out.color }} />}
          {html && out && (
            <iframe
              title="Static HTML preview"
              sandbox=""
              referrerPolicy="no-referrer"
              srcDoc={`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">${out.text.replace(/<meta\b[^>]*>/gi, "")}`}
            />
          )}
        </>
      }
    >
      {md && a && (
        <div className="preview">
          <Suspense fallback="Rendering…">
            <Markdown
              skipHtml
              components={{
                img: () => null,
                a: ({ children }) => <span>{children}</span>,
              }}
            >
              {a}
            </Markdown>
          </Suspense>
        </div>
      )}
    </Shell>
  );
}
