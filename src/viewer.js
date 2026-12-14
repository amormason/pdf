import { getDocument, GlobalWorkerOptions } from "./pdfjs/pdf.mjs";

const asset = (path) => new URL(path, import.meta.url).href;
GlobalWorkerOptions.workerSrc = asset("./pdfjs/pdf.worker.mjs");
const pick = (id) => document.getElementById(id);
const status = pick("status"), pages = pick("pages");
const prev = pick("prev"), next = pick("next"), minus = pick("minus"), plus = pick("plus");
const LIMIT_BYTES = 100_000_000;
const MAX_CANVAS_PIXELS = 12_000_000;
const MAX_DIMENSION = 8192;
const levels = [50, 75, 100, 125, 150, 200];
let loadingTask, renderTask, pdf, name;
let pageNumber = 1, zoomLevel = 2, openVersion = 0, renderVersion = 0;

function syncControls() {
  prev.disabled = !pdf || pageNumber === 1;
  next.disabled = !pdf || pageNumber === pdf.numPages;
  plus.disabled = !pdf || zoomLevel === levels.length - 1;
  minus.disabled = !pdf || zoomLevel === 0;
  pick("page-number").textContent = pdf ? `${pageNumber} / ${pdf.numPages}` : "— / —";
  pick("zoom").textContent = `${levels[zoomLevel]}%`;
}

async function draw() {
  renderTask?.cancel();
  const version = ++renderVersion;
  const doc = pdf;
  const number = pageNumber;
  syncControls();
  status.textContent = "正在渲染页面…";
  try {
    const page = await doc.getPage(number);
    if (version !== renderVersion) return;
    const unit = page.getViewport({ scale: 1 });
    const fit = Math.min(1, Math.max(pages.clientWidth, 160) / unit.width);
    const view = page.getViewport({ scale: fit * levels[zoomLevel] / 100 });
    const dpr = Math.min(devicePixelRatio || 1,
      Math.sqrt(MAX_CANVAS_PIXELS / (view.width * view.height)),
      MAX_DIMENSION / Math.max(view.height, view.width));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.floor(view.width * dpr));
    canvas.height = Math.max(1, Math.floor(view.height * dpr));
    canvas.style.width = `${Math.min(view.width, MAX_DIMENSION)}px`;
    canvas.style.height = `${Math.min(view.height, MAX_DIMENSION)}px`;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", `PDF 第 ${number} 页`);
    const transform = [dpr, 0, 0, dpr, 0, 0];
    renderTask = page.render({ canvas, viewport: view, transform });
    await renderTask.promise;
    if (version !== renderVersion) return;
    pages.replaceChildren(canvas);
    status.textContent = `${name}：第 ${number} 页，共 ${doc.numPages} 页。`;
  } catch (error) {
    if (version !== renderVersion || error?.name === "RenderingCancelledException") return;
    pages.replaceChildren();
    status.textContent = "无法渲染这一页。可以换一页或选择其他文件。";
  }
}

async function open(file) {
  const version = ++openVersion;
  ++renderVersion;
  renderTask?.cancel();
  const previous = loadingTask;
  loadingTask = undefined;
  pdf = undefined;
  pages.replaceChildren();
  syncControls();
  if (previous) await previous.destroy().catch(() => {});
  if (version !== openVersion) return;
  if (file.size > LIMIT_BYTES) {
    status.textContent = "文件超过 100 MB，请选择较小的 PDF。";
    return;
  }
  name = file.name;
  pageNumber = 1; zoomLevel = 2;
  syncControls();
  status.textContent = "正在打开 PDF…";
  try {
    const data = new Uint8Array(await file.arrayBuffer());
    if (version !== openVersion) return;
    const task = getDocument({
      data, isEvalSupported: false, enableXfa: false,
      cMapUrl: asset("./pdfjs/cmaps/"), cMapPacked: true,
      standardFontDataUrl: asset("./pdfjs/standard_fonts/"),
      wasmUrl: asset("./pdfjs/wasm/"),
      iccUrl: asset("./pdfjs/iccs/"),
    });
    loadingTask = task;
    const document = await task.promise;
    if (version !== openVersion) return;
    pdf = document;
    await draw();
  } catch (error) {
    if (version !== openVersion) return;
    status.textContent = error?.name === "PasswordException"
      ? "暂不支持需要密码的 PDF。"
      : "无法打开文件，请选择有效的 PDF。";
  }
}
pick("file").addEventListener("change", ({ currentTarget }) => {
  const file = currentTarget.files[0];
  currentTarget.value = "";
  if (file) void open(file);
});
prev.addEventListener("click", () => { if (pdf && pageNumber > 1) { --pageNumber; void draw(); } });
next.addEventListener("click", () => { if (pdf && pageNumber < pdf.numPages) { ++pageNumber; void draw(); } });
minus.addEventListener("click", () => { if (pdf && zoomLevel > 0) { --zoomLevel; void draw(); } });
plus.addEventListener("click", () => { if (pdf && zoomLevel < levels.length - 1) { ++zoomLevel; void draw(); } });
