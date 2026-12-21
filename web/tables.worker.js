import { parseCSV, sheets, analyze, csv, workbook } from "./tables.mjs";
import { text, json, check } from "./common.mjs";
async function processTable(id, f, sheet) {
  if (id === "csv-to-json") return text(json(await parseCSV(f, true)), "json");
  let rows,
    names = [];
  if (id.startsWith("excel-")) {
    const book = await sheets(f);
    names = book.map((s) => s.name);
    rows = (book.find((s) => s.name === sheet) || book[0]).rows;
  } else rows = await parseCSV(f);
  if (!rows.length)
    return { names, rows, note: "Empty worksheet. Select another sheet." };
  const { duplicates, blanks, clean, ...summary } = analyze(rows);
  let note = `${rows.length} rows · ${summary.columns} columns`;
  if (id === "csv-analyzer")
    return text(
      json({ ...summary, blankRows: blanks, duplicateRows: duplicates.length }),
      "json",
    );
  if (id === "csv-cleaner") {
    note = `Removed ${blanks} blank rows and ${rows.length - clean.length - blanks} duplicate rows.`;
    rows = clean;
  }
  if (id === "duplicate-row-finder") {
    note = duplicates.length + " repeated records (first occurrence excluded).";
    rows = duplicates;
  }
  if (id === "csv-to-excel")
    return { rows, note, outputs: [await workbook(rows)] };
  return {
    names,
    note,
    rows,
    hide: true,
    ...(rows.length ? text(await csv(rows), "csv") : {}),
  };
}
self.onmessage = async ({ data }) => {
  try {
    postMessage({ value: await processTable(...data) });
  } catch (e) {
    postMessage({ error: e.message || "Could not read this table." });
  }
};
