import { chromium } from 'playwright-core';

const base = process.env.BASE_URL || 'http://127.0.0.1:8090/';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(base).origin });
const page = await context.newPage();

const consoleErrors = [];
const failedRequests = [];
const dialogs = [];
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text());
});
page.on('requestfailed', (request) => {
  failedRequests.push(`${request.url()} — ${request.failure()?.errorText || 'failed'}`);
});
page.on('dialog', async (dialog) => {
  dialogs.push(dialog.message());
  await dialog.accept();
});

const results = {};

await page.goto(base, { waitUntil: 'networkidle' });
await page.waitForTimeout(600);

results.title = await page.title();
results.h1 = (await page.locator('h1').innerText()).replace(/\s+/g, ' ').trim();
results.sections = await page.locator('main section').count();
results.hero = await page.locator('.ai-figure img').evaluate((img) => ({
  naturalWidth: img.naturalWidth,
  naturalHeight: img.naturalHeight,
  complete: img.complete,
}));
results.desktopOverflow = await page.evaluate(
  () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
);
results.loadedFontWeights = await page.evaluate(() =>
  [...document.fonts]
    .filter((font) => font.family.includes('Be Vietnam Pro') && font.status === 'loaded')
    .map((font) => font.weight)
    .sort(),
);

await page.locator('#checkForm').scrollIntoViewIfNeeded();
await page.locator('#checkForm button[type="submit"]').click();
results.emptySubmitErrorVisible = await page.locator('#formError').isVisible();
results.emptySubmitMissing = await page.locator('.question.is-missing').count();
results.emptySubmitErrorText = (await page.locator('#formError').innerText()).trim();

await page.locator('#eventName').fill('Sự kiện chưa trả lời câu hỏi');
await page.locator('#checkForm button[type="submit"]').click();
results.questionsMissingAfterName = await page.locator('.question.is-missing').count();
results.questionErrorText = (await page.locator('#formError').innerText()).trim();
results.questionErrorVisible = await page.locator('#formError').isVisible();
results.errorFocus = await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName);
const errorBox = await page.locator('#formError').boundingBox();
const tabsBox = await page.locator('.tabs').boundingBox();
results.errorAboveTabs = Boolean(errorBox && tabsBox && errorBox.y < tabsBox.y);
results.footerDocLabels = await page
  .locator('.footer-docs span')
  .evaluateAll((items) => items.map((item) => item.textContent.trim()));
results.footerDocLabelCount = results.footerDocLabels.length;
results.footerDocLinkCount = await page.locator('.footer-links a[href^="https://github.com/AppleSang/ntu-checker/blob/main/do_an/"]').count();
const exampleBox = await page.locator('[data-example="official"]').boundingBox();
results.exampleButtonSize = exampleBox
  ? { width: Math.round(exampleBox.width), height: Math.round(exampleBox.height) }
  : null;

await page.locator('[data-example="official"]').click();
await page.locator('#eventName').fill('Workshop Kỹ năng số cho tân sinh viên');
await page.locator('#checkForm button[type="submit"]').click();
await page.locator('#result').waitFor({ state: 'visible' });
results.resultFocus = await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName);
results.officialScore = (await page.locator('#resultScoreValue').innerText()).trim();
results.officialLevel = (await page.locator('#resultLevel').innerText()).trim();
results.officialMeta = (await page.locator('#resultMeta').innerText()).replace(/\s+/g, ' ').trim();

await page.locator('#copyResult').click();
await page.waitForTimeout(300);
results.copyStatus = (await page.locator('#copyStatus').innerText()).trim();

const [download] = await Promise.all([
  page.waitForEvent('download'),
  page.locator('#downloadResult').click(),
]);
results.downloadName = download.suggestedFilename();

await page.locator('.tab').first().focus();
await page.keyboard.press('ArrowRight');
results.activeTabAfterArrow = (await page.locator('.tab.is-active').innerText()).replace(/\s+/g, ' ').trim();

await page.locator('.tab').first().click();
await page.locator('[data-question="q1"] .segmented label').nth(2).click();
results.staleResultHidden = await page.locator('#result').isHidden();
await page.locator('[data-example="official"]').click();
await page.locator('#checkForm button[type="submit"]').click();
await page.locator('#result').waitFor({ state: 'visible' });

for (const [example, key] of [
  ['suspicious', 'suspiciousScore'],
  ['unclear', 'unclearScore'],
]) {
  await page.locator(`[data-example="${example}"]`).click();
  await page.locator('#eventName').fill(example === 'suspicious' ? 'Học bổng chuyển khoản' : 'Cuộc thi mơ hồ');
  await page.locator('#checkForm button[type="submit"]').click();
  await page.locator('#result').waitFor({ state: 'visible' });
  results[key] = (await page.locator('#resultScoreValue').innerText()).trim();
}

for (let i = 0; i < 5; i += 1) {
  await page.locator('[data-example="unclear"]').click();
  await page.locator('#eventName').fill(`Sự kiện kiểm thử ${i + 2}`);
  await page.locator('#checkForm button[type="submit"]').click();
  await page.locator('#result').waitFor({ state: 'visible' });
}
results.historyCountAfterLimit = await page.locator('#historyList li').count();
results.historyScores = await page.locator('.history-score').allInnerTexts();

await page.setViewportSize({ width: 390, height: 844 });
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(500);
results.mobileOverflow = await page.evaluate(
  () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
);
await page.locator('.nav-toggle').click();
results.mobileMenuOpen = await page.locator('.nav-toggle').getAttribute('aria-expanded');
results.mobileMenuVisible = await page.locator('#site-nav').isVisible();
await page.locator('#site-nav a[href="#kiem-chung"]').first().click();
await page.waitForTimeout(300);
results.mobileMenuClosed = await page.locator('.nav-toggle').getAttribute('aria-expanded');

await page.locator('#checkForm').scrollIntoViewIfNeeded();
await page.locator('[data-example="unclear"]').click();
await page.locator('#eventName').fill('Sự kiện kiểm thử mobile');
await page.locator('#checkForm button[type="submit"]').click();
await page.locator('#result').waitFor({ state: 'visible' });
results.mobileResultOverflow = await page.locator('#result').evaluate(
  (element) => element.scrollWidth - element.clientWidth,
);

results.consoleErrors = consoleErrors;
results.failedRequests = failedRequests;
results.dialogs = dialogs;
console.log(JSON.stringify(results, null, 2));
await browser.close();
