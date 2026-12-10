import { chromium } from 'playwright-core';

const base = process.env.BASE_URL || 'http://127.0.0.1:8090/';
const out = 'do_an/screenshots/';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });

await page.goto(base, { waitUntil: 'networkidle' });
await page.waitForTimeout(500);
await page.screenshot({ path: `${out}website-desktop.png` });

await page.setViewportSize({ width: 390, height: 844 });
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}website-mobile.png` });

await page.setViewportSize({ width: 1440, height: 1000 });
await page.reload({ waitUntil: 'networkidle' });
await page.locator('#kiem-chung').scrollIntoViewIfNeeded();
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}website-tool.png` });

await page.locator('[data-example="official"]').click();
await page.locator('#eventName').fill('Workshop Kỹ năng số cho tân sinh viên');
await page.locator('#checkForm button[type="submit"]').click();
await page.locator('#result').waitFor({ state: 'visible' });
await page.locator('#result').scrollIntoViewIfNeeded();
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}website-result.png` });

await page.locator('.proof').scrollIntoViewIfNeeded();
await page.waitForTimeout(300);
await page.screenshot({ path: `${out}website-proof.png` });

await page.setViewportSize({ width: 390, height: 844 });
await page.reload({ waitUntil: 'networkidle' });
await page.locator('#kiem-chung').scrollIntoViewIfNeeded();
await page.locator('[data-example="unclear"]').click();
await page.locator('#eventName').fill('Cuộc thi Ý tưởng sáng tạo 2026');
await page.locator('#checkForm button[type="submit"]').click();
await page.locator('#result').waitFor({ state: 'visible' });
await page.locator('#result').scrollIntoViewIfNeeded();
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}website-tool-mobile.png` });

console.log('Captured website-desktop.png, website-mobile.png, website-tool.png, website-result.png, website-proof.png, website-tool-mobile.png');
await browser.close();
