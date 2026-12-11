import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'screenshots');
const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:8090/';
const channel = process.env.CHROME_CHANNEL || 'chrome';

async function main() {
  await fs.mkdir(outDir, { recursive: true });

  const browser = await chromium.launch({ channel, headless: true });
  try {
    const desktop = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
      deviceScaleFactor: 1,
    });
    await desktop.goto(baseUrl, { waitUntil: 'networkidle' });
    await desktop.evaluate(() => document.fonts.ready);
    await desktop.screenshot({ path: path.join(outDir, 'website-desktop.png') });

    await desktop.locator('#bang-tin').scrollIntoViewIfNeeded();
    await desktop.waitForTimeout(300);
    await desktop.locator('#bang-tin').screenshot({ path: path.join(outDir, 'website-tool.png') });

    await desktop.locator('#eventGrid [data-qr]').first().click();
    await desktop.locator('#qrModal').waitFor({ state: 'visible' });
    await desktop.locator('.qr-dialog').screenshot({ path: path.join(outDir, 'website-result.png') });
    await desktop.keyboard.press('Escape');

    await desktop.locator('section.proof').scrollIntoViewIfNeeded();
    await desktop.waitForTimeout(300);
    await desktop.locator('section.proof').screenshot({ path: path.join(outDir, 'website-proof.png') });

    const mobile = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true,
    });
    await mobile.goto(baseUrl, { waitUntil: 'networkidle' });
    await mobile.evaluate(() => document.fonts.ready);
    await mobile.screenshot({ path: path.join(outDir, 'website-mobile.png') });

    await mobile.locator('#bang-tin').scrollIntoViewIfNeeded();
    await mobile.waitForTimeout(300);
    await mobile.locator('#bang-tin').screenshot({ path: path.join(outDir, 'website-tool-mobile.png') });

    await mobile.locator('#eventGrid [data-qr]').first().click();
    await mobile.locator('#qrModal').waitFor({ state: 'visible' });
    await mobile.locator('.qr-dialog').screenshot({ path: path.join(outDir, 'website-result-mobile.png') });

    console.log('Đã chụp lại 7 ảnh minh chứng trong do_an/screenshots.');
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error('Lỗi chụp ảnh:', error.message);
  process.exitCode = 1;
});
