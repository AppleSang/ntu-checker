import fs from 'node:fs/promises';
import { chromium } from 'playwright-core';

const base = process.env.BASE_URL || 'http://127.0.0.1:8090/';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();

const consoleErrors = [];
const failedRequests = [];
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text());
});
page.on('requestfailed', (request) => {
  failedRequests.push(`${request.url()} — ${request.failure()?.errorText || 'failed'}`);
});

const results = {};
const failures = [];

function check(name, condition, detail = null) {
  results[name] = detail === null ? Boolean(condition) : detail;
  if (!condition) failures.push(name);
}

function visibleCards() {
  return page.locator('.event-card:not([hidden])');
}

await page.goto(base, { waitUntil: 'networkidle' });
await page.waitForTimeout(500);

results.title = await page.title();
results.h1 = (await page.locator('h1').innerText()).replace(/\s+/g, ' ').trim();
results.sections = await page.locator('main section').count();
results.sampleCards = await page.locator('.event-card').count();
check('sectionsAtLeastFour', results.sections >= 4, results.sections);
check('sampleCardsSix', results.sampleCards === 6, results.sampleCards);
check(
  'titleMatches',
  results.title === 'NTU-Event · Một bảng tin, một mã QR',
  results.title,
);
check(
  'heroMatches',
  results.h1 === 'Mọi hoạt động NTU, trong một bảng tin.',
  results.h1,
);

results.heroQr = await page.locator('#heroQr').evaluate((img) => ({
  hidden: img.hidden,
  complete: img.complete,
  naturalWidth: img.naturalWidth,
  naturalHeight: img.naturalHeight,
}));
check('heroQrRendered', !results.heroQr.hidden && results.heroQr.naturalWidth > 0, results.heroQr);

results.initialCountText = (await page.locator('#eventCount').innerText()).trim();
results.initialVisible = await visibleCards().count();
check('initialSixVisible', results.initialVisible === 6, results.initialVisible);

results.footerDocLabels = await page
  .locator('.footer-docs span')
  .evaluateAll((items) => items.map((item) => item.textContent.trim()));
results.footerDocLabelCount = results.footerDocLabels.length;
results.footerDocLinkCount = await page
  .locator('.footer-links a[href^="https://github.com/AppleSang/ntu-checker/blob/main/do_an/"]')
  .count();
check('footerFourLabels', results.footerDocLabelCount === 4, results.footerDocLabels);
check('footerNoPrivateDocLinks', results.footerDocLinkCount === 0, results.footerDocLinkCount);

/* Search and filters */
await page.locator('#eventSearch').fill('Git');
results.searchGitVisible = await visibleCards().count();
results.searchGitCountText = (await page.locator('#eventCount').innerText()).trim();
check('searchGitOneCard', results.searchGitVisible === 1, results.searchGitVisible);

await page.locator('#eventSearch').fill('khong-co-su-kien-nao');
results.emptyStateVisible = await page.locator('#emptyState').isVisible();
results.emptyVisibleCards = await visibleCards().count();
check('emptyStateVisible', results.emptyStateVisible, results.emptyStateVisible);
check('emptyStateNoCards', results.emptyVisibleCards === 0, results.emptyVisibleCards);

await page.locator('#clearFilters').click();
results.afterClearCount = (await page.locator('#eventCount').innerText()).trim();
results.afterClearVisible = await visibleCards().count();
results.allChipPressed = await page.locator('.chip[data-filter="all"]').getAttribute('aria-pressed');
check('clearRestoresSix', results.afterClearVisible === 6, results.afterClearVisible);
check('allChipActiveAfterClear', results.allChipPressed === 'true', results.allChipPressed);

await page.locator('.chip[data-filter="club"]').click();
results.clubVisible = await visibleCards().count();
results.clubChipPressed = await page.locator('.chip[data-filter="club"]').getAttribute('aria-pressed');
check('clubFilterTwoCards', results.clubVisible === 2, results.clubVisible);

await page.locator('.chip[data-filter="past"]').click();
results.pastVisible = await visibleCards().count();
check('pastFilterOneCard', results.pastVisible === 1, results.pastVisible);

await page.locator('.chip[data-filter="all"]').click();
results.backToAllVisible = await visibleCards().count();
check('backToAllSix', results.backToAllVisible === 6, results.backToAllVisible);

/* Event details */
const firstDetailButton = page.locator('[data-detail]').first();
await firstDetailButton.click();
results.detailOpenVisible = await page.locator('#detail-DEMO-GIT').isVisible();
results.detailOpenExpanded = await firstDetailButton.getAttribute('aria-expanded');
results.detailOpenLabel = (await firstDetailButton.innerText()).trim();
check('detailOpens', results.detailOpenVisible, results.detailOpenVisible);
check('detailExpanded', results.detailOpenExpanded === 'true', results.detailOpenExpanded);
check('detailLabelCollapse', results.detailOpenLabel === 'Thu gọn', results.detailOpenLabel);

await firstDetailButton.click();
results.detailClosedHidden = await page.locator('#detail-DEMO-GIT').isHidden();
results.detailClosedExpanded = await firstDetailButton.getAttribute('aria-expanded');
check('detailCloses', results.detailClosedHidden, results.detailClosedHidden);
check('detailCollapsed', results.detailClosedExpanded === 'false', results.detailClosedExpanded);

/* QR modal, checkout switch, simulated scan */
const firstQrButton = page.locator('[data-qr]').first();
await firstQrButton.click();
await page.locator('#qrModal').waitFor({ state: 'visible' });
results.modalFocus = await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName);
results.qrKindInitial = (await page.locator('#qrKindLabel').textContent()).trim();
results.qrImage = await page.locator('#qrImage').evaluate((img) => ({
  complete: img.complete,
  naturalWidth: img.naturalWidth,
  naturalHeight: img.naturalHeight,
  isDataUrl: img.src.startsWith('data:image/'),
}));
results.qrTitle = (await page.locator('#qrTitle').innerText()).trim();
results.qrMeta = (await page.locator('#qrMeta').innerText()).replace(/\s+/g, ' ').trim();
check('modalFocusClose', results.modalFocus === 'qrClose', results.modalFocus);
check('qrKindCheckin', results.qrKindInitial === 'Check-in', results.qrKindInitial);
check('qrImageRendered', results.qrImage.complete && results.qrImage.naturalWidth > 0 && results.qrImage.isDataUrl, results.qrImage);
check('qrTitleFirstEvent', results.qrTitle === 'Workshop Git & GitHub cơ bản', results.qrTitle);

const checkinSrc = await page.locator('#qrImage').getAttribute('src');
await page.locator('.qr-kind[data-kind="checkout"]').click();
results.qrKindAfterSwitch = (await page.locator('#qrKindLabel').textContent()).trim();
const checkoutSrc = await page.locator('#qrImage').getAttribute('src');
results.qrSrcChanged = checkinSrc !== checkoutSrc;
check('qrKindCheckout', results.qrKindAfterSwitch === 'Check-out', results.qrKindAfterSwitch);
check('qrImageChanges', results.qrSrcChanged, results.qrSrcChanged);

await page.locator('#qrSimulate').click();
await page.waitForTimeout(300);
results.modalHiddenAfterSimulate = await page.locator('#qrModal').isHidden();
results.bannerVisibleAfterSimulate = await page.locator('#demoBanner').isVisible();
results.bannerTitleAfterSimulate = (await page.locator('#demoBannerTitle').innerText()).trim();
results.bannerTextAfterSimulate = (await page.locator('#demoBannerText').innerText()).replace(/\s+/g, ' ').trim();
results.hashAfterSimulate = await page.evaluate(() => location.hash);
check('modalClosesAfterSimulate', results.modalHiddenAfterSimulate, results.modalHiddenAfterSimulate);
check('bannerAfterSimulate', results.bannerVisibleAfterSimulate, results.bannerVisibleAfterSimulate);
check('hashAfterSimulate', results.hashAfterSimulate === '#checkout-DEMO-GIT', results.hashAfterSimulate);

/* Deep link */
await page.goto(`${base}#checkin-DEMO-CLB`, { waitUntil: 'networkidle' });
await page.waitForTimeout(300);
results.deepLinkBannerVisible = await page.locator('#demoBanner').isVisible();
results.deepLinkTitle = (await page.locator('#demoBannerTitle').innerText()).trim();
results.deepLinkText = (await page.locator('#demoBannerText').innerText()).replace(/\s+/g, ' ').trim();
results.deepLinkCardHighlighted = await page.locator('.event-card.is-highlighted').getAttribute('data-code');
check('deepLinkBanner', results.deepLinkBannerVisible, results.deepLinkBannerVisible);
check(
  'deepLinkContent',
  results.deepLinkText.includes('Ngày hội Câu lạc bộ') && results.deepLinkTitle.includes('check-in'),
  results.deepLinkText,
);
check('deepLinkHighlight', results.deepLinkCardHighlighted === 'DEMO-CLB', results.deepLinkCardHighlighted);

await page.locator('#demoBannerClose').click();
await page.waitForTimeout(150);
results.bannerHiddenAfterClose = await page.locator('#demoBanner').isHidden();
results.hashAfterBannerClose = await page.evaluate(() => location.hash);
check('bannerCloseHidden', results.bannerHiddenAfterClose, results.bannerHiddenAfterClose);
check('hashClearedAfterClose', results.hashAfterBannerClose === '', results.hashAfterBannerClose);

/* Escape closes and restores focus */
const secondQrButton = page.locator('[data-qr]').nth(1);
await secondQrButton.click();
await page.locator('#qrModal').waitFor({ state: 'visible' });
await page.keyboard.press('Escape');
await page.waitForTimeout(150);
results.modalHiddenAfterEscape = await page.locator('#qrModal').isHidden();
results.focusRestoredToQr = await page.evaluate(() => {
  const active = document.activeElement;
  return Boolean(active && active.matches('[data-qr]'));
});
results.focusRestoredCode = await page.evaluate(() => {
  const active = document.activeElement;
  return active?.closest('.event-card')?.getAttribute('data-code') || null;
});
check('modalClosesEscape', results.modalHiddenAfterEscape, results.modalHiddenAfterEscape);
check('focusRestoredToQr', results.focusRestoredToQr, results.focusRestoredToQr);
check('focusRestoredSecondCard', results.focusRestoredCode === 'DEMO-CLB', results.focusRestoredCode);

/* Desktop overflow */
results.desktopOverflow = await page.evaluate(
  () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
);
check('desktopNoOverflow', results.desktopOverflow === 0, results.desktopOverflow);

/* Mobile checks */
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(base, { waitUntil: 'networkidle' });
await page.waitForTimeout(400);
results.mobileOverflow = await page.evaluate(
  () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
);
check('mobileNoOverflow', results.mobileOverflow === 0, results.mobileOverflow);

await page.locator('.nav-toggle').click();
results.mobileMenuOpen = await page.locator('.nav-toggle').getAttribute('aria-expanded');
results.mobileMenuVisible = await page.locator('#site-nav').isVisible();
await page.locator('#site-nav a[href="#bang-tin"]:not(.nav-cta)').click();
await page.waitForTimeout(250);
results.mobileMenuClosed = await page.locator('.nav-toggle').getAttribute('aria-expanded');
check('mobileMenuOpens', results.mobileMenuOpen === 'true' && results.mobileMenuVisible, results.mobileMenuOpen);
check('mobileMenuCloses', results.mobileMenuClosed === 'false', results.mobileMenuClosed);

results.mobileGridColumns = await page.locator('#eventGrid').evaluate(
  (grid) => getComputedStyle(grid).gridTemplateColumns,
);
check('mobileGridOneColumn', results.mobileGridColumns.split(' ').length === 1, results.mobileGridColumns);

const mobileQrButton = page.locator('[data-qr]').first();
await mobileQrButton.click();
await page.locator('#qrModal').waitFor({ state: 'visible' });
results.mobileQrDialog = await page.locator('.qr-dialog').evaluate((dialog) => {
  const rect = dialog.getBoundingClientRect();
  return {
    left: Math.round(rect.left),
    right: Math.round(rect.right),
    top: Math.round(rect.top),
    bottom: Math.round(rect.bottom),
    width: Math.round(rect.width),
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
  };
});
results.mobileModalOverflow = await page.evaluate(
  () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
);
check(
  'mobileQrFits',
  results.mobileQrDialog.left >= 0 &&
    results.mobileQrDialog.right <= results.mobileQrDialog.viewportWidth &&
    results.mobileQrDialog.width <= results.mobileQrDialog.viewportWidth,
  results.mobileQrDialog,
);
check('mobileModalNoOverflow', results.mobileModalOverflow === 0, results.mobileModalOverflow);
await page.locator('#qrCancel').click();

results.loadedFontWeights = await page.evaluate(() =>
  [...document.fonts]
    .filter((font) => font.family.includes('Be Vietnam Pro') && font.status === 'loaded')
    .map((font) => font.weight)
    .sort(),
);
results.consoleErrors = consoleErrors;
results.failedRequests = failedRequests;
results.pass = failures.length === 0;
results.failures = failures;

const output = `${JSON.stringify(results, null, 2)}\n`;
await fs.writeFile(new URL('./ket-qua-kiem-tra.json', import.meta.url), output, 'utf8');
console.log(output);
await browser.close();

if (failures.length) {
  console.error(`FAIL: ${failures.join(', ')}`);
  process.exitCode = 1;
}
