import { execFileSync } from "node:child_process";
import { cpSync, readFileSync, writeFileSync, rmSync } from "node:fs";
export default function config(phase: string) {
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
    execFileSync("zip", ["-q", "-r", "-1", "../public/toolbox-dist.zip", "."], {
      cwd: "dist",
    });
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
