import { chromium } from "playwright";
import { preview } from "vite";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { tools } from "../web/catalog.mjs";
import { workbook, sheets } from "../web/tables.mjs";
import { zipped } from "../web/common.mjs";
import { extract } from "../web/archive.mjs";
const server = await preview({ preview: { port: 4322 } }),
  browser = await chromium.launch({
    executablePath: process.env.BROWSER_PATH || undefined,
  }),
  p = await browser.newPage({
    viewport: { width: 1280, height: 900 },
    baseURL: "http://localhost:4322",
  });
p.setDefaultTimeout(4000);
let errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("request", (r) => {
  if (/^https?:/.test(r.url()) && !r.url().startsWith("http://localhost:4322/"))
    errors.push("Unexpected request " + r.url());
});
const label = (n) => p.getByLabel(n, { exact: true }),
  upload = (f) => p.locator("input[type=file]").setInputFiles(f),
  download = async () => {
    const d = p.waitForEvent("download");
    await p.locator(".download").first().click();
    return readFile(await (await d).path());
  },
  btn = (name) => p.getByRole("button", { name, exact: true }),
  fill = async (n, s) => label(n).fill(s);
const a = await PDFDocument.create();
for (let i = 0; i < 2; i++) {
  const pg = a.addPage([440 + i * 20, 160]);
  pg.drawText("TOOLBOX TEST", { x: 20, y: 70, size: 45 });
}
const pdf = {
    name: "hello.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(await a.save()),
  },
  txt = (name, text) => ({
    name,
    mimeType: "text/plain",
    buffer: Buffer.from(text),
  }),
  pair = [txt("one.txt", "one file"), txt("two.txt", "two files")],
  csv = txt("hello.csv", "name,n\nSam,1\nSam,1\nAlex,2"),
  excel = {
    name: "hello.xlsx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    buffer: Buffer.from(
      await (await workbook([["Name"], ["Sam"]])).blob.arrayBuffer(),
    ),
  },
  zip = {
    name: "test.zip",
    mimeType: "application/zip",
    buffer: Buffer.from(
      await (
        await zipped(
          pair.map((f) => ({ name: f.name, blob: f.buffer })),
          () => {},
        )
      ).blob.arrayBuffer(),
    ),
  };
const image = {
  name: "sample.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    await p.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = 600;
      c.height = 200;
      const x = c.getContext("2d");
      x.fillStyle = "white";
      x.fillRect(0, 0, 600, 200);
      x.fillStyle = "black";
      x.font = "bold 56px Arial";
      x.fillText("TOOLBOX TEST", 30, 100);
      return c.toDataURL().split(",")[1];
    }),
    "base64",
  ),
};
const sample = {
  "json-to-csv": '[{"a":"test"}]',
  "html-formatter": "<p>Hello</p>",
  "css-formatter": "a{color:red}",
  "javascript-formatter": "const x=2;",
  "sql-formatter": "select * from data",
  "jwt-decoder": "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.signature",
  "color-converter": "#ff3300",
  "html-previewer": "<b>hello</b>",
  "base64-to-image": image.buffer.toString("base64"),
  "code-screenshot-generator": "const x = 2",
  "markdown-editor": "## Title",
  "csv-to-json": "a,b\n1,2",
};
let passed = 0,
  failed = [];
try {
  for (const { id, cat, url, name } of tools) {
    if (process.env.ONLY && !new RegExp(process.env.ONLY).test(id)) continue;
    errors = [];
    try {
      await p.goto(url);
      await p.locator("form").waitFor();
      assert.equal(await p.locator("h1").innerText(), name);
      if (cat === "pdf")
        await upload(
          id === "images-to-pdf"
            ? image
            : id === "pdf-merger"
              ? [pdf, { ...pdf, name: "second.pdf" }]
              : pdf,
        );
      if (cat === "image" && id !== "base64-to-image") {
        await upload(
          id === "image-background-remover" ? "static/1.webp" : image,
        );
        await p.getByText(/Original ·/).waitFor();
        if (
          ["image-cropper", "screenshot-editor", "image-color-picker"].includes(
            id,
          )
        ) {
          const r = await p.locator(".board img").boundingBox();
          await p.mouse.move(r.x + 2, r.y + 3);
          await p.mouse.down();
          await p.mouse.move(r.x + r.width * 0.7, r.y + r.height * 0.7);
          await p.mouse.up();
        }
      }
      if (cat === "data" && id !== "mock-data-generator")
        await upload(id.startsWith("excel-") ? excel : csv);
      if (cat === "files")
        await upload(
          id === "image-contact-sheet-generator"
            ? image
            : id === "zip-extractor"
              ? zip
              : id === "duplicate-file-finder"
                ? [pair[0], { ...pair[0], name: "copy.txt" }]
                : pair,
        );
      if (await p.locator("textarea").count()) {
        await p
          .locator("textarea")
          .first()
          .fill(
            sample[id] ||
              (id.startsWith("json") ? '{"b":1}' : "Hello hello\nworld\nworld"),
          );
        if ((await p.locator("textarea").count()) > 1)
          await p
            .locator("textarea")
            .nth(1)
            .fill(id === "json-diff" ? '{"b":2}' : "revised");
      }
      if (id === "regex-tester")
        await fill("Regular expression (without slashes)", "hello");
      if (id === "find-and-replace") await fill("Find", "world");
      if (id === "qr-generator") await fill("Text", "Hello");
      if (id === "image-resizer") await fill("Width (px)", "300");
      if (id === "calculator") {
        for (const n of ["2", "+", "3", "="]) await btn(n).click();
      } else if (["countdown-timer", "stopwatch"].includes(id)) {
        await btn("Start").click();
        await p.waitForTimeout(100);
        if (id === "stopwatch") await btn("Lap").click();
        await btn("Pause").click();
      } else if (id !== "image-color-picker")
        await p.locator("form .primary").click();
      await p
        .locator(".result,.error")
        .first()
        .waitFor({
          timeout:
            id.includes("background-remover") ||
            id.includes("ocr") ||
            id === "image-to-text"
              ? 60000
              : 8000,
        });
      if (await p.locator(".error").count())
        throw Error(await p.locator(".error").innerText());
      if (id === "pdf-page-reorder") {
        await btn("Later").first().click();
        await btn("Export PDF").click();
        await p.locator(".download").waitFor();
      }
      const result = await p.locator(".result").innerText();
      if (["pdf-ocr", "pdf-text-extractor", "image-to-text"].includes(id))
        assert.match(result, /TOOLBOX/i);
      if (id === "calculator") assert.match(result, /5/);
      if (id === "json-formatter")
        assert.deepEqual(
          JSON.parse(await p.locator(".result pre").innerText()),
          { b: 1 },
        );
      if (id === "csv-to-json")
        assert.deepEqual(
          JSON.parse(await p.locator(".result pre").innerText()),
          [{ a: "1", b: "2" }],
        );
      if (id === "html-previewer")
        assert.equal(
          await p.frameLocator("iframe").locator("b").innerText(),
          "hello",
        );
      if (id === "csv-analyzer") assert.match(result, /duplicateRows": 1/);
      if (id === "regex-tester") assert.match(result, /2 matches/);
      if (await p.locator(".result img").count()) {
        await p
          .locator(".result img")
          .first()
          .evaluate((i) => i.decode());
        if (id === "image-resizer")
          assert.equal(
            await p.locator(".result img").evaluate((i) => i.naturalWidth),
            300,
          );
      }
      if (/\.pdf ·/.test(result)) {
        const doc = await PDFDocument.load(await download());
        if (id === "pdf-merger") assert.equal(doc.getPageCount(), 4);
        if (id === "pdf-page-reorder")
          assert.equal(doc.getPage(0).getWidth(), 460);
        if (id === "pdf-splitter") assert.equal(doc.getPageCount(), 1);
        if (id === "pdf-rotator")
          assert.equal(doc.getPage(0).getRotation().angle, 90);
      }
      if (id === "zip-creator")
        assert.equal((await extract(new Blob([await download()]))).length, 2);
      if (id === "zip-extractor")
        assert.equal((await download()).toString(), "one file");
      if (id === "csv-to-excel")
        assert.equal(
          (await sheets(new Blob([await download()])))[0].rows[1][0],
          "Sam",
        );
      if (errors.length) throw Error(errors.join(", "));
      await btn("Reset").click();
      await p.locator(".result").waitFor({ state: "detached" });
      console.log("PASS", id);
      passed++;
    } catch (e) {
      failed.push(id);
      console.log("FAIL", id, e.message.slice(0, 300), errors);
    }
  }
} finally {
  console.log({ passed, failed });
  await browser.close();
  server.httpServer.close();
  process.exitCode = failed.length ? 1 : 0;
}
