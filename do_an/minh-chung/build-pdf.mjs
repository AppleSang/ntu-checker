import { chromium } from 'playwright-core';
import path from 'node:path';
import fs from 'node:fs';

const root = path.resolve('do_an');
const htmlPath = path.join(root, 'BAO_CAO.html');
const pdfPath = path.join(root, 'BAO_CAO.pdf');

if (!fs.existsSync(htmlPath)) {
  throw new Error(`Không tìm thấy ${htmlPath}`);
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
await page.goto(`file:///${htmlPath.replaceAll('\\', '/')}`, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.emulateMedia({ media: 'print' });
await page.pdf({
  path: pdfPath,
  format: 'A4',
  printBackground: true,
  preferCSSPageSize: true,
  displayHeaderFooter: true,
  headerTemplate: '<span></span>',
  footerTemplate:
    '<div style="width:100%;font-size:7.5px;color:#777;padding:0 15mm;display:flex;justify-content:space-between;"><span>NTU-Event · Bảng tin hoạt động cho sinh viên NTU</span><span>Trang <span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
});
await browser.close();

const buffer = fs.readFileSync(pdfPath);
const pages = (buffer.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length;
console.log(`Đã tạo ${pdfPath} (${pages} trang, ${Math.round(buffer.length / 1024)} KB)`);
