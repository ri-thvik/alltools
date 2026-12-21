import {
  readFileSync,
  writeFileSync,
  statSync,
  readdirSync,
  createWriteStream,
  existsSync,
} from "node:fs";
import { pipeline } from "node:stream/promises";
import JSZip from "jszip";
import { tools, categories } from "./web/catalog.mjs";
const dependencies =
  "@fontsource-variable/inter @imgly/background-removal date-fns diff exceljs exifr highlight.js jszip lucide-react onnxruntime-web papaparse pdf-lib pdfjs-dist prettier qrcode react react-dom react-markdown react-router sql-formatter tesseract.js tinycolor2";
const dev = "@tailwindcss/vite tailwindcss vite playwright";
const versions = (list) =>
  Object.fromEntries(
    list
      .split(" ")
      .map((n) => [
        n,
        JSON.parse(readFileSync("node_modules/" + n + "/package.json")).version,
      ]),
  );
function add(z, path) {
  if (statSync(path).isDirectory()) {
    for (const child of readdirSync(path)) add(z, path + "/" + child);
  } else z.file(path, readFileSync(path));
}
export async function release() {
  const origin = (
    process.env.SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL
      : process.env.URL || "")
  ).replace(/\/$/, "");
  const paths = [
    "/",
    "/tools",
    "/categories",
    "/about",
    "/privacy",
    ...Object.keys(categories).map((k) => "/categories/" + k),
    ...tools.map((t) => t.url),
  ];
  const urls = paths
    .map((p) => `<url><loc>${origin + p}</loc></url>`)
    .join("\n");
  writeFileSync(
    "dist/sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`,
  );
  writeFileSync(
    "dist/robots.txt",
    `User-agent: *\nAllow: /\nDisallow: /favorites\n${origin ? "Sitemap: " + origin + "/sitemap.xml" : ""}\n`,
  );
  const z = new JSZip();
  for (const name of [
    "web",
    "static",
    "tests",
    "index.html",
    "vite.config.mjs",
    "release.mjs",
    "vercel.json",
    "netlify.toml",
    "README.md",
    "LICENSE.md",
    "NOTICE.md",
  ])
    add(z, name);
  z.file(".gitignore", "node_modules/\ndist/\n.env*\n*.log\n");
  const manifest = {
    name: "toolbox",
    version: "1.0.0",
    private: true,
    type: "module",
    license: "AGPL-3.0-only",
    engines: { node: ">=22.13.0" },
    scripts: {
      dev: "vite",
      build: "vite build",
      preview: "vite preview",
      test: "node tests/core.mjs",
      "test:browser": "node tests/browser.mjs && node tests/all.mjs",
    },
    dependencies: versions(dependencies),
    devDependencies: versions(dev),
  };
  z.file("package.json", JSON.stringify(manifest, null, 2));
  if (
    existsSync("package-lock.json") &&
    JSON.parse(readFileSync("package.json")).name === "toolbox"
  )
    z.file("package-lock.json", readFileSync("package-lock.json"));
  await pipeline(
    z.generateNodeStream({
      type: "nodebuffer",
      compression: "DEFLATE",
      compressionOptions: { level: 3 },
      streamFiles: true,
    }),
    createWriteStream("dist/toolbox.zip"),
  );
}
