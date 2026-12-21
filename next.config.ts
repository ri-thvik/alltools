import { execFileSync } from "node:child_process";
import {
  cpSync,
  createReadStream,
  createWriteStream,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { relative, sep } from "node:path";
import { pipeline } from "node:stream/promises";
import JSZip from "jszip";

function addDirectoryToZip(zip: JSZip, directory: string, root = directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = `${directory}/${entry.name}`;
    if (entry.isDirectory()) {
      addDirectoryToZip(zip, path, root);
    } else {
      zip.file(relative(root, path).split(sep).join("/"), createReadStream(path));
    }
  }
}

export default async function config(phase: string) {
  if (
    ["phase-production-build", "phase-development-server"].includes(phase) &&
    !process.env.TOOLBOX_BUILT
  ) {
    process.env.TOOLBOX_BUILT = "true";
    execFileSync(process.execPath, ["node_modules/vite/bin/vite.js", "build"], {
      stdio: "inherit",
    });
    rmSync("public/assets", { recursive: true, force: true });
    cpSync("dist", "public", { recursive: true });
    rmSync("public/toolbox-dist.zip", { force: true });
    const zip = new JSZip();
    addDirectoryToZip(zip, "dist");
    await pipeline(
      zip.generateNodeStream({
        type: "nodebuffer",
        compression: "DEFLATE",
        compressionOptions: { level: 1 },
        streamFiles: true,
      }),
      createWriteStream("public/toolbox-dist.zip"),
    );
    writeFileSync(
      "public/index.html",
      readFileSync("dist/index.html", "utf8").replace(
        "</head>",
        '<meta name="static-archive" content="/toolbox-dist.zip"></head>',
      ),
    );
  }
  return {
    async rewrites() {
      return {
        beforeFiles: [{ source: "/", destination: "/index.html" }],
        afterFiles: [],
        fallback: [{ source: "/:path*", destination: "/index.html" }],
      };
    },
  };
}
