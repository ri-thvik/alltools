import { check, file } from "./common.mjs";
export async function parseCSV(input, header = false) {
  const papa = (await import("papaparse")).default;
  check((input.size || input.length) <= 15000000, "Use CSV files up to 15 MB.");
  const result = papa.parse(
    typeof input === "string" ? input : await input.text(),
    { header, skipEmptyLines: header, preview: 100002 },
  );
  const err = result.errors.find((e) => e.code !== "UndetectableDelimiter");
  check(!err, err?.message + " (row " + (err?.row + 1) + ")");
  check(
    result.data.length &&
      result.data.length <= 100001 &&
      !result.meta.truncated,
    "Use up to 100,000 records with a header row.",
  );
  return result.data;
}
export async function csv(rows) {
  return (await import("papaparse")).default.unparse(rows, {
    escapeFormulae: true,
  });
}
export async function workbook(rows) {
  const Excel = (await import("exceljs")).default,
    book = new Excel.Workbook();
  book.addWorksheet("Data").addRows(rows);
  return file(await book.xlsx.writeBuffer(), "spreadsheet.xlsx");
}
export async function sheets(blob) {
  check(blob.size <= 12000000, "XLSX limit: 12 MB.");
  const data = await blob.arrayBuffer();
  const zip = await (await import("jszip")).default.loadAsync(data);
  check(
    Object.values(zip.files).reduce(
      (a, f) => a + (f._data?.uncompressedSize || 0),
      0,
    ) < 70000000,
    "Workbook too large when expanded.",
  );
  const Excel = (await import("exceljs")).default,
    book = new Excel.Workbook();
  await book.xlsx.load(data);
  check(book.worksheets.length, "No sheets found.");
  return book.worksheets.map((ws) => {
    const rows = [];
    check(
      ws.rowCount * Math.max(ws.columnCount, 1) < 1500000,
      "Sheet exceeds the preview limit.",
    );
    ws.eachRow({ includeEmpty: true }, (row) => {
      rows.push(
        Array.from(
          { length: ws.columnCount },
          (_, i) => row.getCell(i + 1).text,
        ),
      );
    });
    return { name: ws.name, rows };
  });
}
export function analyze(rows) {
  const seen = new Set(),
    duplicates = [],
    clean = [],
    unique = new Set();
  let blanks = 0,
    empty = 0,
    cols = 0;
  for (const row of rows) {
    const key = JSON.stringify(row);
    if (seen.has(key)) duplicates.push(row);
    seen.add(key);
    const next = row.map((c) => String(c).trim()),
      k = JSON.stringify(next);
    if (!next.some(Boolean)) blanks++;
    else if (!unique.has(k)) {
      clean.push(next);
      unique.add(k);
    }
    cols = Math.max(cols, row.length);
    empty += next.filter((x) => !x).length;
  }
  return {
    duplicates,
    clean,
    blanks,
    columns: cols,
    empty: empty + rows.reduce((n, r) => n + cols - r.length, 0),
    rows: rows.length,
  };
}
