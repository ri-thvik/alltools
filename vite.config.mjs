import tailwind from "@tailwindcss/vite";
import { release } from "./release.mjs";
export default {
  publicDir: "static",
  plugins: [
    tailwind(),
    { name: "toolbox-release", apply: "build", writeBundle: release },
  ],
  worker: { format: "es" },
  esbuild: { jsx: "automatic" },
  build: { target: "es2022", chunkSizeWarningLimit: 1800 },
};
