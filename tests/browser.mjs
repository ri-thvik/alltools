import { chromium } from "playwright";
import { preview } from "vite";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { tools } from "../web/catalog.mjs";
const server = await preview({ preview: { port: 4321 } }),
  browser = await chromium.launch({
    executablePath: process.env.BROWSER_PATH || undefined,
  }),
  p = await browser.newPage({
    viewport: { width: 1440, height: 980 },
    baseURL: "http://localhost:4321",
  });
p.setDefaultTimeout(4000);
p.on("pageerror", (e) => console.error(e.message));
const goto = (id) => p.goto("/tools/" + id),
  field = (n) => p.getByLabel(n, { exact: true }),
  upload = (f) => p.locator("input[type=file]").setInputFiles(f),
  processTool = async () => {
    await p.locator("form .primary").click();
    await p.locator(".result,.error").first().waitFor({ timeout: 12000 });
    if (await p.locator(".error").count())
      throw Error(await p.locator(".error").innerText());
  },
  download = async () => {
    const d = p.waitForEvent("download");
    await p.locator(".download").first().click();
    return readFile(await (await d).path());
  };
try {
  await p.goto("/");
  await p.waitForSelector("article");
  await p.evaluate(() => document.fonts.ready);
  if (process.env.SHOT) await p.screenshot({ path: "home.jpg" });
  await field("Search tools").fill("compress");
  assert.equal(await p.locator("article").count(), 2);
  await p.locator("article .star").first().click();
  await p.getByText("Favorites", { exact: true }).click();
  await p.waitForSelector('h1:text("Favorites")');
  assert.equal(await p.locator("article").count(), 1);
  console.log("Search and favorites passed");
  await goto("image-converter");
  await upload("static/1.webp");
  await processTool();
  const png = await download();
  assert.equal(png.toString("ascii", 1, 4), "PNG");
  console.log("WebP → PNG passed");
  await p.goto("/");
  await p.getByText("Recently used").waitFor();
  await p.getByRole("button", { name: "Theme" }).click();
  await p.getByRole("button", { name: "Dark" }).click();
  await p.reload();
  await p.locator("html.dark").waitFor();
  await p.getByRole("button", { name: "Theme" }).click();
  await p.getByRole("button", { name: "Light" }).click();
  await p.getByRole("button", { name: "Categories" }).click();
  await p.getByText("PDF tools", { exact: true }).first().click();
  await p.locator('h1:text("PDF Tools")').waitFor();
  assert.equal(await p.locator("article").count(), 12);
  await field("Search tools").fill("rotate");
  await p.locator('article:has-text("PDF Rotator")').waitFor();
  assert.equal(await p.locator("article").count(), 1);
  await p.goto("/tools/pdf-merger");
  await upload({
    name: "bad.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("bad"),
  });
  await p.locator(".error").waitFor();
  await p.getByText("Reset", { exact: true }).click();
  await p.locator(".error").waitFor({ state: "detached" });
  await p.reload();
  await p.locator("form").waitFor();
  console.log(
    "Recent history, theme, filtered category, validation and refresh passed",
  );
  for (const width of [375, 768, 1024]) {
    await p.setViewportSize({ width, height: 844 });
    for (const path of [
      "/",
      "/tools",
      "/tools/image-compressor",
      "/tools/pdf-page-reorder",
      "/tools/password-generator",
      "/categories",
      "/missing",
    ]) {
      await p.goto(path);
      await p.waitForSelector(path.includes("/tools/") ? "form" : "h1");
      if (width === 375 && process.env.SHOT && path === "/")
        await p.screenshot({ path: "mobile.jpg" });
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        width + " overflow " + path,
      );
    }
    if (width === 375) {
      await p.getByRole("button", { name: "Menu" }).click();
      await p.locator('nav a[href="/favorites"]').click();
      await p.locator('h1:text("Favorites")').waitFor();
    }
  }
  console.log("Responsive, mobile menu and not-found tests passed");
} finally {
  await browser.close();
  server.httpServer.close();
}
