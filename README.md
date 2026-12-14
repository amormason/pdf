# 本地 PDF 查看器 / Local PDF Viewer

一个轻量的静态 PDF 查看器。可以打开本地 PDF、翻页和缩放，不需要账号或后端。文件内容只交给浏览器里的 PDF.js Worker，不会上传。生产构建包含渲染器、Worker 和字体等资源，不依赖外部 CDN，也没有统计脚本。

## 本地运行

需要 Node.js 22.13+ 或较新的受支持版本。

```sh
npm ci
npm start
```

在浏览器打开 <http://127.0.0.1:4173/>，然后选择一个本地 PDF。可以用 `PORT=4174 npm start` 更改预览端口。

`npm run build` 生成独立的 `dist/` 静态目录，可部署到任意静态服务器。不应直接双击 HTML，浏览器需要通过 HTTP 或 HTTPS 加载模块和 Worker。

目前最多打开 100 MB 的 PDF。暂不支持密码 PDF、编辑、表单填写、文本选择或朗读；页面以画布呈现。

## 测试

```sh
npx playwright install chromium
npm test
```

测试覆盖本地渲染、翻页、缩放、损坏文件后的恢复，并检查加载 PDF 时不发出外部请求。

## 许可

本项目沿用 [MIT License](LICENSE)。依赖 [Mozilla PDF.js](https://github.com/mozilla/pdf.js) 采用 Apache-2.0；构建中的 `dist/pdfjs/LICENSE` 保留上游许可。
