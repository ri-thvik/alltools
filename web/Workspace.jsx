import React, { useEffect, useState, useRef, lazy, Suspense } from "react";
import {
  UploadCloud,
  X,
  Download,
  ArrowUp,
  ArrowDown,
  Copy,
  RotateCcw,
  LoaderCircle,
} from "lucide-react";
import { size, zipped, check } from "./common.mjs";
import "./work.css";
const modules = import.meta.glob("./tools/*.jsx");
const cache = {};
export default function Workspace({ t }) {
  const [key, K] = useState(0),
    cat = t.cat === "developer" ? "text" : t.cat;
  const Tool = (cache[cat] ??= lazy(modules[`./tools/${cat}.jsx`]));
  return (
    <Suspense fallback="Loading controls…">
      <Tool id={t.id} key={key} reset={() => K(key + 1)} />
    </Suspense>
  );
}
export function useTool(defaults = {}) {
  const [values, set] = useState(defaults),
    [files, F] = useState([]),
    [out, O] = useState(null),
    [error, E] = useState(""),
    [busy, B] = useState("");
  function update(v) {
    O(null);
    E("");
    set((old) => ({ ...old, ...v }));
  }
  function change(f) {
    F(f);
    update({});
  }
  return { v: values, update, files, change, out, O, error, E, busy, B };
}
export function Preview({ blob, alt = "Preview", ...rest }) {
  const [url, U] = useState();
  useEffect(() => {
    const u = URL.createObjectURL(blob);
    U(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return <img src={url} alt={alt} {...rest} />;
}
function save({ blob, name }) {
  const u = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 30000);
}
export function swap(items, i, delta) {
  const a = [...items];
  a.splice(i + delta, 0, ...a.splice(i, 1));
  return a;
}
export function Shell({
  id,
  reset,
  state: s,
  run,
  fields = {},
  accept,
  multiple = false,
  min = 1,
  max = 50,
  help,
  children,
  action = "Process",
  extra,
  optional = false,
}) {
  const { v, update, files, change, out, O, error, E, busy, B } = s,
    [copied, C] = useState(false),
    [drag, D] = useState(false),
    input = useRef(),
    lock = useRef(false);
  useEffect(() => {
    if (out && !busy && id !== "image-color-picker" && !out.thumbs) {
      const result = document.querySelector(".result");
      if (result && result.getBoundingClientRect().top > innerHeight - 120)
        result.scrollIntoView({ block: "start" });
    }
  }, [out, busy]);
  function add(items) {
    if (lock.current) return;
    try {
      const list = [...(multiple ? files : []), ...items];
      check(
        list.length <= (multiple ? max : 1),
        "Select up to " + (multiple ? max : 1) + " files.",
      );
      check(
        list.reduce((n, f) => n + f.size, 0) <= 75 * 1024 ** 2,
        "Total size limit is 75 MB.",
      );
      for (const f of list) {
        check(f.size, "Empty file: " + f.name);
        check(
          accept === "*" ||
            accept.split(",").some((ext) => f.name.toLowerCase().endsWith(ext)),
          `Unsupported file. Use ${accept}`,
        );
      }
      change(list);
    } catch (e) {
      E(e.message);
    }
  }
  async function task(fn) {
    if (lock.current) return;
    lock.current = true;
    E("");
    B("Processing…");
    C(false);
    try {
      await new Promise((r) => setTimeout(r, 20));
      await fn();
    } catch (e) {
      E(e.message || String(e));
    } finally {
      lock.current = false;
      B("");
    }
  }
  function submit(e) {
    e.preventDefault();
    task(async () => {
      O(null);
      if (accept?.includes(".png")) {
        for (const f of files) {
          const bytes = Array.from(
            new Uint8Array(await f.slice(0, 12).arrayBuffer()),
            (x) => x.toString(16).padStart(2, "0"),
          ).join("");
          check(
            /^(89504e470d0a1a0a|ffd8ff|52494646.{8}57454250)/.test(bytes),
            "Invalid raster image. Choose a PNG, JPEG or WebP file.",
          );
        }
      }
      if (accept && !optional)
        check(
          files.length >= min,
          `Choose ${min === 1 ? "a file" : min + " or more files"} first.`,
        );
      const result = await run();
      if (result != null)
        O(
          Array.isArray(result)
            ? { outputs: result }
            : result.blob
              ? { outputs: [result] }
              : result,
        );
    });
  }
  const outputs = out?.outputs || [];
  return (
    <>
      <form className="panel" onSubmit={submit}>
        <fieldset disabled={!!busy}>
          {help && <p className="hint">{help}</p>}
          {accept && (
            <>
              <input
                type="file"
                hidden
                ref={input}
                multiple={multiple}
                accept={accept === "*" ? undefined : accept}
                onChange={(e) => {
                  add(e.target.files);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                className={"drop " + (drag ? "drag" : "")}
                onClick={() => input.current.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  D(true);
                }}
                onDragLeave={() => D(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  D(false);
                  add(e.dataTransfer.files);
                }}
              >
                <UploadCloud size={30} />
                <b>
                  Drop {multiple ? "files" : "a file"} here or{" "}
                  <span>browse files</span>
                </b>
                <small>
                  {accept === "*" ? "Any file" : accept.replaceAll(",", ", ")} ·
                  75 MB total{optional ? " · optional" : ""}
                </small>
              </button>
              {files.map((f, i) => (
                <div className="fileline row" key={i}>
                  <span>
                    {f.name} · {size(f.size)}
                  </span>
                  {multiple &&
                    [-1, 1].map((d) => (
                      <button
                        key={d}
                        type="button"
                        disabled={!files[i + d]}
                        aria-label={d < 0 ? "Move up" : "Move down"}
                        onClick={() => change(swap(files, i, d))}
                      >
                        {d < 0 ? <ArrowUp /> : <ArrowDown />}
                      </button>
                    ))}
                  <button
                    type="button"
                    aria-label="Remove file"
                    onClick={() => change(files.filter((_, j) => j !== i))}
                  >
                    <X />
                  </button>
                </div>
              ))}
            </>
          )}
          <div className="fields">
            {Object.entries(fields).map(([k, def]) => {
              if (!def) return null;
              const [label, type = "text", opts = {}] =
                  typeof def === "string" ? [def] : def,
                props = {
                  value: v[k] ?? "",
                  onChange: (e) =>
                    update({
                      [k]:
                        type === "number" || type === "range"
                          ? e.target.value === ""
                            ? ""
                            : +e.target.value
                          : e.target.value,
                    }),
                  required: true,
                  ...opts,
                };
              return (
                <label key={k} className={type === "area" ? "wide" : ""}>
                  {label}
                  {type === "range" ? " · " + v[k] : ""}
                  {Array.isArray(type) ? (
                    <select {...props}>
                      {type.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  ) : type === "area" ? (
                    <textarea rows={7} spellCheck="false" {...props} />
                  ) : type === "checkbox" ? (
                    <input
                      type="checkbox"
                      checked={!!v[k]}
                      onChange={(e) => update({ [k]: e.target.checked })}
                    />
                  ) : (
                    <input type={type} {...props} />
                  )}
                </label>
              );
            })}
          </div>
          {children}
          <div className="actions">
            {run && (
              <button className="primary" type="submit">
                {action}
              </button>
            )}
            <button type="button" onClick={reset}>
              <RotateCcw />
              Reset
            </button>
          </div>
        </fieldset>
        {busy && (
          <p className="row status" role="status">
            <LoaderCircle className="animate-spin" />
            {busy}
          </p>
        )}
        {error && (
          <p className="error" role="alert">
            {String(error).slice(0, 600)}
          </p>
        )}
      </form>
      {out && (
        <div className="panel result" aria-live="polite">
          <h2>Result</h2>
          {out.note && <p>{out.note}</p>}
          {extra}
          {out.changes && (
            <pre>
              {out.changes.map((c, i) => (
                <span
                  key={i}
                  className={c.added ? "added" : c.removed ? "removed" : ""}
                >
                  {c.value}
                </span>
              ))}
            </pre>
          )}
          {out.text != null && (
            <>
              {!out.changes && !out.hide && (
                <pre>
                  {out.text.slice(0, 300000) || "Empty result"}
                  {out.text.length > 300000 && "… (preview truncated)"}
                </pre>
              )}
              <div className="actions">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(out.text);
                      C(true);
                    } catch {
                      E("Copy unavailable. Select the result manually.");
                    }
                  }}
                >
                  <Copy />
                  {copied ? "Copied" : "Copy"}
                </button>
                <button
                  onClick={() =>
                    save({
                      blob: new Blob([out.text]),
                      name: id + "." + out.ext,
                    })
                  }
                >
                  <Download />
                  Download {out.ext.toUpperCase()}
                </button>
              </div>
            </>
          )}
          {outputs.map((o, i) => (
            <div key={i}>
              {/^image\/(png|jpeg|webp)$/.test(o.blob.type) && (
                <Preview blob={o.blob} />
              )}
              <button
                disabled={!!busy}
                className="download"
                onClick={() => save(o)}
              >
                <Download />
                {o.name} · {size(o.blob.size)}
              </button>
            </div>
          ))}
          {outputs.length > 1 && (
            <button
              className="primary"
              disabled={!!busy}
              onClick={() => task(async () => save(await zipped(outputs, B)))}
            >
              Download all as ZIP
            </button>
          )}
        </div>
      )}
      <details className="instructions">
        <summary>How to use this tool</summary>
        <p>
          {accept
            ? `Choose ${multiple ? "files" : "a file"} on your device${multiple ? " and use the arrows to set their order" : ""}. `
            : "Enter your values in the fields above. "}
          {run
            ? `Adjust any options, then select “${action}”. Review the result before saving a copy.`
            : "The display updates as you work."}{" "}
          Reset clears this workspace. {help}
        </p>
      </details>
    </>
  );
}
