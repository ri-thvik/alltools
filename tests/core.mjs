import { PDFDocument } from "pdf-lib";
import assert from "node:assert/strict";
import { combine, ranges } from "../web/pdf.mjs";
const a = await PDFDocument.create();
a.addPage([100, 200]);
a.addPage([300, 400]);
const b = await combine([
  [a, ranges("2,1", 2).flat()],
  [a, [0]],
]);
const result = await PDFDocument.load(await b.blob.arrayBuffer());
assert.deepEqual(
  result.getPages().map((x) => x.getWidth()),
  [300, 100, 100],
);
assert.throws(() => ranges("5-8", 2));
console.log("PDF range validation, extraction, merge and order passed");
import {
  jsonTool,
  stats,
  decode,
  toBase64,
  convertCase,
} from "../web/strings.mjs";
assert.equal(decode(toBase64("café 🌙")), "café 🌙");
assert.match(stats("two words.", true), /Words: 2/);
assert.equal(convertCase("hello WORLD", 2), "Hello World");
assert.deepEqual(
  JSON.parse((await jsonTool("json-formatter", '{"n":2}', "", 3)).text),
  { n: 2 },
);
await assert.rejects(() => jsonTool("json-validator", "{"));
console.log("Unicode, word, case and JSON checks passed");
import { analyze, parseCSV, csv, workbook, sheets } from "../web/tables.mjs";
const rows = await parseCSV('city,note\nYork,"a,b"\nYork,"a,b"\n,');
assert.equal(analyze(rows).clean.length, 2);
assert.deepEqual(await parseCSV(await csv(rows)), rows);
assert.deepEqual((await sheets((await workbook(rows)).blob))[0].rows, rows);
console.log("CSV, duplicate cleanup and XLSX round trip passed");
import { convert, calculate, password } from "../web/math.mjs";
assert.equal(convert(32, "Temperature", "°F", "°C"), 0);
assert.equal(convert(2, "Storage", "MB", "bytes"), 2000000);
assert.equal(calculate(2, "×", 3), 6);
assert.equal(
  password({ length: 30, upper: true, numbers: true })[0].length,
  30,
);
console.log("Math and password length passed");
import { extract, signature } from "../web/archive.mjs";
import { zipped } from "../web/common.mjs";
const zip = await zipped(
  [
    { name: "one.txt", blob: Buffer.from("One") },
    { name: "two.txt", blob: Buffer.from("Two") },
  ],
  () => {},
);
assert.match(await signature(zip.blob), /ZIP/);
const entries = await extract(zip.blob);
assert.equal(await entries[1].blob.text(), "Two");
console.log("Archive round trip passed");
