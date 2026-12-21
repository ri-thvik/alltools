# TOOLBOX

A static React application with 89 browser utilities in seven categories. There are no accounts, upload endpoints, API keys, analytics, database connections or server-side tool jobs. The deployed application consists of HTML, CSS, JavaScript, fonts, artwork, WASM and data files. Node is needed for building and local testing only.

## Features

- Search names, categories, descriptions and keywords. Press `/`, Ctrl K or ⌘ K. Favorites, the last four tool IDs, and theme preferences are saved in local storage. Light, dark and system themes are available.
- 12 PDF tools: combine, split, optimize, rotate, reorder, convert, extract pages or text, inspect metadata or encryption, and OCR.
- 15 image tools: compression, resizing, conversion, cropping, transforms, watermarks, Base64, sampling, metadata, background removal, enhancement, annotation and OCR.
- 13 text and 19 developer tools: analysis, transformations, Markdown, JSON, formatters, encoders, generators, comparison, color and preview tools.
- 8 data tools for CSV/XLSX and synthetic records, 13 productivity tools for calculation, conversion, codes and time, and 9 local file utilities.
- Inputs stay in the tab. Downloads are new files, not edits to the originals. The browser may cache site assets or remember form history. Reset clears the active workspace; it is not secure erasure of clipboard contents, RAM or downloads.

## Install and run

Extract the **Source ZIP** to its own directory. Use Node.js 22.13 or newer (Node 22 LTS recommended) and npm. Run from the directory containing `index.html`:

```sh
npm install
npm run dev
```

Open the URL printed by Vite. Use the root of a domain or subdomain, not `file://`. For production use HTTPS. All processing, including model inference and OCR, runs locally. Files in `static/` are runtime resources; preserve them when committing to Git. Commit your generated package lock as well. Do not commit `node_modules` or `dist`.

## Build and test

```sh
npm test
npm run build
npm run preview
```

The output directory is **dist**. Deploy its contents together. The release plugin also creates `dist/toolbox.zip` from an allowlist of frontend source, tests, configuration, notices and static assets, with exact direct dependency versions. It does not include build caches, secret files or `node_modules`. Keep the source download accessible to users. Never put secrets or user data in the public source directories. The ready-built static ZIP, if supplied, can instead be extracted directly to a static host.

For the browser regression suite, stop preview, then run:

```sh
npx playwright install --with-deps chromium
npm run test:browser
```

The tests start temporary Vite preview servers on ports 4321 and 4322 and close them at exit. They expect a current production build. For a compatible existing Chromium set `BROWSER_PATH`. Set `ONLY` to a regular expression to filter processing cases in `node tests/all.mjs`.

`tests/core.mjs` checks PDF page order, ranges, Unicode, JSON, case conversion, data cleanup, workbook and archive round trips, units, arithmetic and password length. `tests/browser.mjs` checks discovery, preferences, validation, responsive layout, navigation and a real download. `tests/all.mjs` navigates to every registered tool, processes a sample, checks for a result, and resets it. It also verifies selected output contents and generated file structures. Smoke coverage is not exhaustive verification of every option, file variant, browser or model prediction.

## Hosting

**Vercel:** Push the extracted source directory to a Git repository. Import the repository in Vercel; use the Vite framework preset, build command `npm run build`, output `dist`, and Node 22. `vercel.json` supplies history fallback. No secrets or database setup. Test a fresh reload of `/tools/pdf-merger` after deployment.

**Netlify:** Import the same repository. `netlify.toml` specifies the command and publish directory. `static/_redirects` is copied into `dist` for SPA fallback. Alternatively upload the built output directory. Double-check that `.mjs`, `.wasm`, `.gz`, extensionless segmentation chunks and the source ZIP are served as files, not rewritten to HTML.

**Other hosts:** Serve existing assets first, then fall back to `/index.html` for navigation requests. GitHub Pages at a domain root can use a copy of `index.html` as `404.html` but returns HTTP 404 on direct nested paths. Project-subdirectory URLs require additional base-path work and are not a recommended target.

The build derives absolute sitemap URLs from `SITE_URL`, Vercel’s `VERCEL_PROJECT_PRODUCTION_URL`, or Netlify’s `URL`. For a custom domain use the optional public value `SITE_URL=https://your-domain.example` at build time. Local builds without a domain write root-relative sitemap paths for review; rebuild with a domain before search-engine submission. Page titles and descriptions update client-side. Static crawlers that do not execute JavaScript see the shared HTML metadata.

## Architecture

- React 19, Vite, JavaScript ES modules, React Router, Tailwind CSS, Lucide and local Inter. `web/catalog.mjs` is the source of truth for IDs, category and search metadata. `web/main.jsx` renders navigation and discovery. `web/Workspace.jsx` provides the common file list, validation, fields, result, copy and download lifecycle. The category components in `web/tools` are lazy-loaded; text and developer tools share a workspace.
- PDF.js uses a local worker, pdf-lib creates documents, Canvas handles raster edits, Tesseract.js performs OCR, and IMG.LY uses an ONNX CPU model. `web/tables.worker.js` handles CSV and workbook jobs with PapaParse and ExcelJS. Regex runs in a disposable, time-limited worker. Other utilities use JSZip, Web Crypto, date-fns, Prettier, SQL Formatter, Highlight.js and browser APIs. See `NOTICE.md` and `static/licenses`.
- Add a tool by registering its unique route and description, implementing a category-specific flow, and adding input fixtures and result assertions. Run both suites after rebuilding. Never use user-provided HTML as main-document markup. The HTML preview uses a sandbox with scripts and external resources disabled; Markdown omits raw HTML and remote images.

## Browser requirements and limits

Use current desktop Chrome, Edge, Firefox or Safari with Blob URLs, workers, WebAssembly, Canvas and Web Crypto. Chromium is the tested engine. On mobile the OS may restrict downloads, memory and clipboard access. Secure random IDs, clipboard and some hash features need secure contexts. Browser support for WebP output, canvas filters and some codecs varies. No service worker is installed: local processing does not guarantee a fully offline site.

- The common upload limit is 75 MB total and typically 50 files. Very large decoded inputs can still exhaust memory. ZIP extraction accepts at most 200 files and 100 MB expanded; only supported, unencrypted archives are readable. Folder paths are flattened. File signatures are indicative, not malware checks. Use trusted files. Text comparison is bounded and not a binary diff.
- PDF merging/extraction may discard bookmarks, form behavior or signatures. Encryption status inspection cannot remove, recover or validate passwords. Other PDF tools expect unencrypted documents. Structural optimization can increase size. Rendering/OCR is limited to 50 pages; reorder previews to 150. Text extraction does not preserve complex layout.
- PNG, JPEG and WebP are static raster inputs. Output canvases are limited to 24 megapixels, 16,000 pixels per side; input decoding and memory limits vary. Re-encoding can remove metadata or transparency. JPG output uses a white background. Threshold-based text isolation is intended for simple backgrounds. Segmentation downloads about 56 MB of local model/runtime data when used; quality depends on the subject and memory available. English, Spanish, French and German OCR load a local worker, WASM and language assets (about 5–20 MB); printed text works best. Check OCR results manually.
- CSV is UTF-8, up to 15 MB and 100,000 records. The first row supplies field names in CSV-to-JSON. Spreadsheet import supports XLSX, not legacy XLS, macros or live formula calculation. Workbook inputs are limited to 12 MB and 70 MB declared expansion. Conversion preserves values rather than workbook formatting. Preview shows 50 rows per page and at most 150 columns. Formula-like CSV values may receive a leading apostrophe. Nested JSON values export as JSON strings.
- JWT decoding is not signature verification. Password strength is a heuristic. Hash output is not proof of file safety. No untrusted HTML should be opened outside the sandbox. Stopwatch/timer displays can pause when tabs sleep. Basic arithmetic uses JavaScript floating point and evaluates sequentially.
- Audit dependencies before deployment and track upstream releases. During development, npm reported advisories in the ExcelJS Node archive dependency tree (not the browser filesystem path) and IMG.LY’s Zod dependency (used with app-defined settings). These are not a clean audit or a security assessment. Do not force incompatible downgrades. See `LICENSE.md` for AGPLv3 terms and preserve required source access and third-party notices.
