import { cp, mkdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const at = (path) => fileURLToPath(new URL(path, root));
const copy = (a, b) => cp(at(a), at(b), { recursive: true });
await rm(at("dist/"), { recursive: true, force: true });
await mkdir(at("dist/pdfjs/"), { recursive: true });
await Promise.all([
  copy("index.html", "dist/index.html"),
  copy("src/viewer.js", "dist/viewer.js"),
  copy("src/styles.css", "dist/styles.css"),
  ...["pdf.mjs", "pdf.worker.mjs"].map((f) =>
    copy(`node_modules/pdfjs-dist/build/${f}`, `dist/pdfjs/${f}`)),
  ...["cmaps", "standard_fonts", "wasm", "iccs", "LICENSE"].map((f) =>
    copy(`node_modules/pdfjs-dist/${f}`, `dist/pdfjs/${f}`)),
]);
console.log("Built the static viewer in dist/.");
