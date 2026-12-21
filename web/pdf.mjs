import { check, file } from "./common.mjs";
export function ranges(s, n) {
  if (!s.trim()) return [Array.from({ length: n }, (_, i) => i)];
  return s.split(",").map((p) => {
    const m = p.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    check(m, "Use page ranges such as 1-3, 5.");
    const a = +m[1],
      b = +(m[2] || m[1]);
    check(
      a >= 1 && b >= a && b <= n,
      `Choose ascending page ranges within 1–${n}.`,
    );
    return Array.from({ length: b - a + 1 }, (_, i) => i + a - 1);
  });
}
export async function combine(parts, name = "document", compact = true) {
  const { PDFDocument } = await import("pdf-lib");
  const dest = await PDFDocument.create();
  for (const [src, pages] of parts) {
    const copies = await dest.copyPages(src, pages || src.getPageIndices());
    copies.forEach((p) => dest.addPage(p));
  }
  return pdfFile(dest, name, compact);
}
export async function pdfFile(doc, name, compact = true) {
  return file(
    new Blob([await doc.save({ useObjectStreams: compact })], {
      type: "application/pdf",
    }),
    name + ".pdf",
  );
}
