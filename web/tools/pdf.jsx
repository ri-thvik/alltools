import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Shell, useTool, swap, Preview } from "../Workspace";
import {
  size,
  images,
  canvas,
  check,
  encode,
  picture,
  languages,
  ocrNote,
  recognize,
  json,
  text,
} from "../common.mjs";
import { combine, pdfFile, ranges } from "../pdf.mjs";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
export default function PDF({ id, reset }) {
  const s = useTool({
      pages: "",
      angle: "90",
      format: "PNG",
      quality: 90,
      lang: "English",
      paper: "Fit image",
      orientation: "Portrait",
      method: "Compact objects",
    }),
    { v, files, B, update } = s,
    [order, set] = useState([]),
    f = files[0],
    kind = id.replace(/^pdf-/, "");
  const split = kind === "splitter",
    merge = kind === "merger",
    imgs = kind === "images-to-pdf",
    rotate = kind === "rotator",
    reorder = kind === "page-reorder",
    render = kind === "to-images",
    ocr = kind === "ocr",
    compress = kind === "compressor",
    password = kind === "password-utility";
  async function run() {
    const { PDFDocument, degrees } = await import("pdf-lib");
    if (imgs) {
      const doc = await PDFDocument.create();
      for (const [i, src] of files.entries()) {
        B(`Adding image ${i + 1}/${files.length}`);
        const im = await picture(src),
          c = canvas(im.width, im.height);
        c.getContext("2d").drawImage(im, 0, 0);
        im.close();
        const image = await doc.embedPng(
          await (await encode(c)).blob.arrayBuffer(),
        );
        let [w, h] =
          v.paper === "Fit image"
            ? [c.width, c.height]
            : v.paper === "A4"
              ? [595, 842]
              : [612, 792];
        if (v.paper !== "Fit image" && v.orientation === "Landscape")
          [w, h] = [h, w];
        const k = Math.min(w / c.width, h / c.height);
        doc
          .addPage([w, h])
          .drawImage(image, {
            x: (w - c.width * k) / 2,
            y: (h - c.height * k) / 2,
            width: c.width * k,
            height: c.height * k,
          });
      }
      return pdfFile(doc, "images");
    }
    const data = await f.arrayBuffer();
    if (ocr || render || reorder || kind === "text-extractor") {
      const pdf = await import("pdfjs-dist");
      pdf.GlobalWorkerOptions.workerSrc = worker;
      const task = pdf.getDocument({ data, isEvalSupported: false });
      try {
        const doc = await task.promise,
          n = doc.numPages;
        check(
          n <= (reorder ? 150 : render || ocr ? 50 : 1000),
          "Process fewer pages: 50 for images/OCR, 150 for thumbnails or 1,000 for text.",
        );
        const result = [];
        async function* pages() {
          for (let i = 1; i <= n; i++) {
            B(`Reading page ${i} of ${n}`);
            const p = await doc.getPage(i);
            if (kind === "text-extractor") {
              result.push(
                (await p.getTextContent()).items
                  .map((x) => (x.str || "") + (x.hasEOL ? "\n" : " "))
                  .join(""),
              );
              continue;
            }
            const base = p.getViewport({ scale: 1 }),
              viewport = p.getViewport({
                scale: reorder
                  ? 140 / base.width
                  : Math.min(2, 3000 / Math.max(base.width, base.height)),
              }),
              c = canvas(viewport.width, viewport.height);
            await p.render({ canvas: c, viewport }).promise;
            yield c;
            p.cleanup();
          }
        }
        if (ocr) return await recognize(pages(), v.lang, B);
        let total = 0;
        for await (const c of pages()) {
          const o = await encode(
            c,
            v.format,
            v.quality,
            "page-" + (result.length + 1),
          );
          total += o.blob.size;
          check(
            total < 150 * 1024 ** 2,
            "Output over 150 MB. Try JPG or fewer pages.",
          );
          result.push(o);
        }
        if (reorder) {
          set(result.map((_, i) => i));
          return {
            thumbs: result,
            note: "Use the arrows to change the page order, then export.",
          };
        }
        if (render) return result;
        check(
          result.join("").trim(),
          "No selectable text. Try PDF OCR for scanned pages.",
        );
        return text(result.join("\n\n"));
      } finally {
        await task.destroy();
      }
    }
    const doc = await PDFDocument.load(data, {
      updateMetadata: false,
      ignoreEncryption: password,
    });
    if (password)
      return text(
        doc.isEncrypted
          ? "Encryption detected. Use your authorized PDF reader and the correct password to open this document."
          : "No PDF encryption detected.",
      );
    const n = doc.getPageCount(),
      groups = ranges(v.pages, n),
      pages = groups.flat();
    check(pages.length <= 5000, "Select up to 5,000 pages.");
    if (merge) {
      const parts = [[doc]];
      for (const src of files.slice(1))
        parts.push([await PDFDocument.load(await src.arrayBuffer())]);
      return combine(parts, "merged");
    }
    if (split) {
      const chunks = v.pages.trim() ? groups : pages.map((i) => [i]);
      check(chunks.length <= 100, "Split into up to 100 files at once.");
      const result = [];
      for (const [i, g] of chunks.entries()) {
        B(`Creating ${i + 1} of ${chunks.length}`);
        result.push(await combine([[doc, g]], "part-" + (i + 1)));
      }
      return result;
    }
    if (rotate) {
      for (const i of new Set(pages)) {
        const p = doc.getPage(i);
        p.setRotation(degrees((p.getRotation().angle + Number(v.angle)) % 360));
      }
      return pdfFile(doc, "rotated");
    }
    if (kind === "page-extractor") return combine([[doc, pages]], "extracted");
    if (compress) {
      const output =
        v.method === "Compact objects"
          ? await pdfFile(doc, "optimized")
          : await combine([[doc]], "rebuilt");
      return {
        note: `Original: ${size(f.size)} → ${size(output.blob.size)}. ${output.blob.size >= f.size ? "No reduction. Keep the original." : Math.round((1 - output.blob.size / f.size) * 100) + "% smaller."}`,
        outputs: [output],
      };
    }
    return text(
      json({
        pages: n,
        title: doc.getTitle(),
        author: doc.getAuthor(),
        subject: doc.getSubject(),
        keywords: doc.getKeywords(),
        creator: doc.getCreator(),
        producer: doc.getProducer(),
        created: doc.getCreationDate(),
        modified: doc.getModificationDate(),
        firstPagePoints: doc.getPage(0).getSize(),
      }),
      "json",
    );
  }
  const fields = {
    pages: (split || rotate || kind === "page-extractor") && [
      "Pages (e.g. 1-3, 5)",
      "text",
      {
        required: false,
        placeholder: split ? "Blank = one file per page" : "Blank = all pages",
      },
    ],
    angle: rotate && ["Clockwise degrees", ["90", "180", "270"]],
    format: render && ["Image format", ["PNG", "JPG"]],
    quality: render &&
      v.format === "JPG" && ["JPEG quality", "range", { min: 1, max: 100 }],
    paper: imgs && ["Page size", ["Fit image", "A4", "Letter"]],
    orientation: imgs &&
      v.paper !== "Fit image" && ["Orientation", ["Portrait", "Landscape"]],
    lang: ocr && ["Language", languages],
    method: compress && [
      "Optimization",
      ["Compact objects", "Rebuild from pages"],
    ],
  };
  async function exportPages() {
    s.B("Exporting…");
    try {
      const { PDFDocument } = await import("pdf-lib");
      const doc = await PDFDocument.load(await f.arrayBuffer());
      s.O({ ...s.out, outputs: [await combine([[doc, order]], "reordered")] });
    } catch (e) {
      s.E(e.message);
    } finally {
      s.B("");
    }
  }
  return (
    <Shell
      {...{ id, reset, fields, run }}
      state={s}
      accept={imgs ? images : ".pdf"}
      multiple={merge || imgs}
      min={merge ? 2 : 1}
      action={
        reorder
          ? "Preview pages"
          : merge
            ? "Merge PDFs"
            : split
              ? "Split PDF"
              : ocr
                ? "Recognize text"
                : password
                  ? "Check encryption"
                  : "Process"
      }
      help={
        password
          ? "Status check only. This tool cannot unlock, remove or recover passwords."
          : ocr
            ? ocrNote
            : compress
              ? "Lossless structural optimization may not reduce size. Rebuilding discards document-level data like bookmarks and forms."
              : split
                ? "Each comma-separated group creates a separate PDF. Use unencrypted files."
                : imgs
                  ? "Choose images in page order. Fit image preserves the original proportions."
                  : "Use unencrypted PDFs. Page copying may discard bookmarks, interactive forms or signatures."
      }
      extra={
        s.out?.thumbs && (
          <>
            <div className="toolsGrid">
              {order.map((i, j) => (
                <div key={i}>
                  <Preview blob={s.out.thumbs[i].blob} />
                  <div className="row">
                    {[-1, 1].map((d) => (
                      <button
                        aria-label={d < 0 ? "Earlier" : "Later"}
                        disabled={s.busy || order[j + d] === undefined}
                        key={d}
                        onClick={() => {
                          set(swap(order, j, d));
                          s.O({ ...s.out, outputs: [] });
                        }}
                      >
                        {d < 0 ? <ArrowLeft /> : <ArrowRight />}
                      </button>
                    ))}
                    {i + 1}
                  </div>
                </div>
              ))}
            </div>
            <button
              disabled={!!s.busy}
              className="primary"
              onClick={exportPages}
            >
              Export PDF
            </button>
          </>
        )
      }
    />
  );
}
