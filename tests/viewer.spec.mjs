import { test, expect } from "@playwright/test";

function twoPagePdf() {
  const stream = (content) => `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}endstream`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R 5 0 R] /Count 2 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 220 220] /Contents 4 0 R >>",
    stream("0 0 0 rg 20 20 100 100 re f\n"),
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 220 220] /Contents 6 0 R >>",
    stream("0 0 1 rg 20 20 100 100 re f\n"),
  ];
  let doc = "%PDF-1.4\n";
  const offsets = [];
  for (const [i, obj] of objects.entries()) {
    offsets.push(Buffer.byteLength(doc));
    doc += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  }
  const start = Buffer.byteLength(doc);
  doc += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) doc += `${String(offset).padStart(10, "0")} 00000 n \n`;
  doc += `trailer\n<< /Root 1 0 R /Size ${objects.length + 1} >>\nstartxref\n${start}\n%%EOF\n`;
  return Buffer.from(doc);
}
const file = { name: "two-pages.pdf", mimeType: "application/pdf", buffer: twoPagePdf() };

test("renders and navigates a PDF without third-party traffic or uploads", async ({ page }) => {
  const disallowed = [];
  await page.route("**/*", (route) => {
    const req = route.request();
    if (new URL(req.url()).origin !== "http://127.0.0.1:4173" || req.method() !== "GET") {
      disallowed.push([req.method(), req.url()]);
      return route.abort();
    }
    return route.continue();
  });
  await page.goto("/");
  const input = page.getByLabel("选择 PDF（最多 100 MB）");
  await input.setInputFiles(file);
  await expect(page.getByRole("status")).toContainText("第 1 页，共 2 页");
  const first = page.getByRole("img", { name: "PDF 第 1 页" });
  await expect(first).toBeVisible();
  const hasInk = await first.evaluate((canvas) =>
    canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data.some((v, i) => i % 4 !== 3 && v === 0));
  expect(hasInk).toBe(true);
  await expect(page.getByRole("button", { name: "上一页" })).toBeDisabled();
  await page.getByRole("button", { name: "下一页" }).click();
  const next = page.getByRole("img", { name: "PDF 第 2 页" });
  await expect(next).toBeVisible();
  await expect(page.getByRole("button", { name: "下一页" })).toBeDisabled();
  const width = await next.evaluate((canvas) => canvas.width);
  await page.getByRole("button", { name: "放大" }).click();
  await expect.poll(() => next.evaluate((canvas) => canvas.width)).toBeGreaterThan(width);
  expect(disallowed).toEqual([]);
});

test("reports malformed PDF and can then open a valid one", async ({ page }) => {
  await page.goto("/");
  const input = page.getByLabel("选择 PDF（最多 100 MB）");
  await input.setInputFiles({ name: "bad.pdf", mimeType: "application/pdf", buffer: Buffer.from("not a pdf") });
  await expect(page.getByRole("status")).toContainText("无法打开文件");
  await expect(page.getByRole("button", { name: "下一页" })).toBeDisabled();
  await input.setInputFiles(file);
  await expect(page.getByRole("img", { name: "PDF 第 1 页" })).toBeVisible();
});
