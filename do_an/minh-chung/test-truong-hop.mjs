import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, '..', 'screenshots');
const resultPath = path.join(here, 'ket-qua-truong-hop.json');
const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:8080/';
const apiPattern = /^http:\/\/127\.0\.0\.1:12345\/api\//;

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const pad = (value) => String(value).padStart(2, '0');

function vnParts(ms) {
  const date = new Date(ms + VN_OFFSET_MS);
  return {
    day: date.getUTCDate(),
    month: date.getUTCMonth() + 1,
    year: date.getUTCFullYear(),
    hour: date.getUTCHours(),
    minute: date.getUTCMinutes(),
  };
}

function vnTime(ms) {
  const part = vnParts(ms);
  return `${pad(part.hour)}:${pad(part.minute)}, ${pad(part.day)}/${pad(part.month)}/${part.year}`;
}

function vnDeadline(ms) {
  const part = vnParts(ms);
  return `${pad(part.hour)}:${pad(part.minute)}:00 ${pad(part.day)}/${pad(part.month)}/${part.year}`;
}

function makeEvent(now, index) {
  const starts = [
    { offset: 1.2, duration: 2, title: 'Ngày hội "Sinh viên NTU năng động" 2026', location: 'Hội trường 3, Trường Đại học Nha Trang', unit: 'Đoàn Thanh niên - Hội Sinh viên Trường Đại học Nha Trang', points: '3 điểm', id: 'DEMO001' },
    { offset: 2.4, duration: 3, title: 'Tọa đàm Kỹ năng học tập và nghiên cứu khoa học', location: 'Phòng học 203, Trường Kinh tế và Kinh doanh', unit: 'Trường Kinh tế và Kinh doanh', points: '2 điểm', id: 'DEMO002' },
    { offset: 4.1, duration: 2.5, title: 'Chiến dịch Tình nguyện Mùa đông 2026', location: 'Sân trường Trường Đại học Nha Trang', unit: 'Đoàn Thanh niên Trường Đại học Nha Trang', points: '4 điểm', id: 'DEMO003' },
  ];
  const spec = starts[index % starts.length];
  const start = now + spec.offset * DAY_MS;
  const end = start + spec.duration * 60 * 60 * 1000;
  const deadline = start - 6 * 60 * 60 * 1000;
  return {
    id: spec.id,
    title: spec.title,
    url: `https://ntu.connections.vn/s/${spec.id}/hoat-dong-mau-kiem-thu`,
    thumbnail: 'assets/cover-default.webp',
    badge: 'Sắp diễn ra',
    status: 'upcoming',
    daysLeft: Math.max(1, Math.ceil((start - now) / DAY_MS)),
    registered: false,
    detail: {
      title: spec.title,
      category: 'Hoạt động ngoại khóa',
      eligibility: 'Sinh viên Trường Đại học Nha Trang',
      format: 'Trực tiếp',
      timeRange: {
        start: vnTime(start),
        end: vnTime(end),
        startTime: `${pad(vnParts(start).hour)}:${pad(vnParts(start).minute)}`,
        endTime: `${pad(vnParts(end).hour)}:${pad(vnParts(end).minute)}`,
      },
      registrationWindow: `${vnTime(now)} → ${vnTime(deadline)}`,
      registrationDeadline: vnDeadline(deadline),
      participants: '200',
      maxParticipants: 200,
      location: spec.location,
      unit: spec.unit,
      points: spec.points,
      description: 'Hoạt động mẫu dùng cho kịch bản kiểm thử giao diện NTU-Event trên máy local.',
    },
  };
}

function makeFeed(now, { updatedAt = now, count = 3 } = {}) {
  const items = Array.from({ length: count }, (_, index) => makeEvent(now, index));
  return {
    updatedAt: new Date(updatedAt).toISOString(),
    source: 'local-simulation',
    count: items.length,
    items,
  };
}

function makeStatus(refresh) {
  return { ok: true, feed: 'ready', store: 'mock', refresh };
}

function okRefresh(updatedAt) {
  return {
    ok: true,
    message: null,
    startedAt: new Date(updatedAt - 15000).toISOString(),
    finishedAt: new Date(updatedAt).toISOString(),
    updatedAt: new Date(updatedAt).toISOString(),
    lastSuccessAt: new Date(updatedAt).toISOString(),
    needsLogin: false,
    autoLogin: 'ok',
  };
}

function json(route, status, body) {
  return route.fulfill({
    status,
    contentType: 'application/json; charset=utf-8',
    body: JSON.stringify(body),
  });
}

const checks = {};
const failures = [];
const screenshots = [];

function check(name, condition, detail) {
  const pass = Boolean(condition);
  checks[name] = detail === undefined ? pass : { pass, detail };
  if (!pass) failures.push(name);
}

async function openApp(browser, viewport, handler) {
  const context = await browser.newContext({
    viewport,
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    deviceScaleFactor: 1,
  });
  await context.route(apiPattern, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    await handler({ route, pathname: url.pathname, search: url.search, request });
  });
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text().slice(0, 300));
  });
  page.on('pageerror', (error) => pageErrors.push(error.message.slice(0, 300)));
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
  return { context, page, consoleErrors, pageErrors };
}

async function waitForCards(page, count) {
  await page.waitForFunction(
    (expected) =>
      document.getElementById('loadingScreen')?.classList.contains('is-hidden') &&
      document.querySelectorAll('#grid .card').length === expected,
    count,
    { timeout: 10000 },
  );
  await page.waitForTimeout(250);
}

async function shoot(page, filename) {
  const target = path.join(outDir, filename);
  await page.screenshot({ path: target, fullPage: false });
  screenshots.push(filename);
}

await fs.mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const now = Date.now();
const recent = now - 10 * 60 * 1000;
const old = now - 3 * DAY_MS;
const staleMessage = 'Không mở được danh sách hoạt động (phiên đăng nhập có thể đã hết hạn).';

try {
  // 1. Không có sự kiện nào
  {
    const feed = makeFeed(now, { updatedAt: recent, count: 0 });
    const { context, page, consoleErrors, pageErrors } = await openApp(browser, { width: 1440, height: 900 }, async ({ route, pathname }) => {
      if (pathname === '/api/feed') return json(route, 200, feed);
      if (pathname === '/api/status') return json(route, 200, makeStatus(okRefresh(recent)));
      return json(route, 404, { ok: false, error: 'Not found' });
    });
    await page.waitForSelector('#grid .state h2', { timeout: 10000 });
    await page.waitForFunction(() => document.getElementById('loadingScreen')?.classList.contains('is-hidden'));
    await page.waitForTimeout(250);
    const state = await page.evaluate(() => ({
      title: document.querySelector('#grid .state h2')?.textContent || '',
      message: document.querySelector('#grid .state p')?.textContent || '',
      cards: document.querySelectorAll('#grid .card').length,
      feedToolsHidden: document.getElementById('feedTools')?.hidden === true,
      feedToolsDisplay: getComputedStyle(document.getElementById('feedTools')).display,
      footerUpdated: document.getElementById('footerUpdated')?.textContent || '',
      syncWarningHidden: document.getElementById('syncWarning')?.hidden === true,
    }));
    check('empty.title', state.title === 'Không có sự kiện nào', state.title);
    check('empty.message', state.message.includes('Hiện chưa có sự kiện nào đang diễn ra'), state.message);
    check('empty.noCards', state.cards === 0, state.cards);
    check('empty.toolsHidden', state.feedToolsHidden && state.feedToolsDisplay === 'none', state.feedToolsDisplay);
    check('empty.footerUpdated', state.footerUpdated.startsWith('Cập nhật lần cuối: '), state.footerUpdated);
    check('empty.noSyncWarning', state.syncWarningHidden);
    check('empty.noPageErrors', pageErrors.length === 0, pageErrors);
    check('empty.noConsoleErrors', consoleErrors.length === 0, consoleErrors);
    await shoot(page, 'truong-hop-khong-co-su-kien.png');
    await context.close();
  }

  // 2. Dữ liệu sự kiện đã hết hạn hoặc chưa được cập nhật
  {
    const feed = makeFeed(now, { updatedAt: old, count: 2 });
    const refresh = {
      ...okRefresh(old),
      ok: false,
      message: staleMessage,
      needsLogin: true,
      autoLogin: 'failed',
    };
    const { context, page, consoleErrors, pageErrors } = await openApp(browser, { width: 1440, height: 900 }, async ({ route, pathname }) => {
      if (pathname === '/api/feed') return json(route, 200, feed);
      if (pathname === '/api/status') return json(route, 200, makeStatus(refresh));
      return json(route, 404, { ok: false, error: 'Not found' });
    });
    await waitForCards(page, 2);
    await page.waitForFunction(() => {
      const brand = document.getElementById('brandMark');
      return brand && brand.classList.contains('is-sync-warning');
    }, { timeout: 10000 });
    const state = await page.evaluate(() => ({
      warningHidden: document.getElementById('syncWarning')?.hidden === true,
      brandWarning: document.getElementById('brandMark')?.classList.contains('is-sync-warning'),
      brandAnimation: getComputedStyle(document.getElementById('brandMark')).animationName,
      brandLabel: document.getElementById('brandMark')?.getAttribute('aria-label') || '',
      footerUpdated: document.getElementById('footerUpdated')?.textContent || '',
      cards: document.querySelectorAll('#grid .card').length,
    }));
    check('stale.warningHidden', state.warningHidden);
    check('stale.brandAura', state.brandWarning && state.brandAnimation.includes('brand-sync-pulse'), state.brandAnimation);
    check('stale.brandLabel', state.brandLabel.includes('Cảnh báo đồng bộ'), state.brandLabel);
    check('stale.oldFooter', state.footerUpdated === `Cập nhật lần cuối: ${(() => { const p = vnParts(old); return `${pad(p.day)}/${pad(p.month)}-${pad(p.hour)}:${pad(p.minute)}`; })()}`, state.footerUpdated);
    check('stale.cardsStillVisible', state.cards === 2, state.cards);
    await page.click('#brandMark');
    await page.waitForSelector('.toast.warning .toast-text', { timeout: 3000 });
    const toastText = await page.evaluate(() => document.querySelector('.toast.warning .toast-text')?.textContent || '');
    check('stale.toastMessage', toastText.includes(staleMessage) && toastText.includes('Dữ liệu hiển thị có thể chưa được cập nhật'), toastText);
    await shoot(page, 'truong-hop-du-lieu-het-han.png');
    await page.waitForTimeout(5200);
    check('stale.toastStays', await page.locator('.toast.warning').count() === 1);
    await page.waitForTimeout(5200);
    check('stale.toastGone', await page.locator('.toast.warning').count() === 0);
    check('stale.noPageErrors', pageErrors.length === 0, pageErrors);
    check('stale.noConsoleErrors', consoleErrors.length === 0, consoleErrors);
    await context.close();
  }

  // 3. Máy chủ hoặc API gặp lỗi
  {
    let feedFails = false;
    const feed = makeFeed(now, { updatedAt: recent, count: 2 });
    const errorMessage = 'Máy chủ tạm thời gặp sự cố. Vui lòng thử lại sau.';
    const { context, page, consoleErrors, pageErrors } = await openApp(browser, { width: 1440, height: 900 }, async ({ route, pathname }) => {
      if (pathname === '/api/feed') {
        if (feedFails) return json(route, 500, { ok: false, error: errorMessage });
        return json(route, 200, feed);
      }
      if (pathname === '/api/status') return json(route, 200, makeStatus(okRefresh(recent)));
      return json(route, 404, { ok: false, error: 'Not found' });
    });
    await waitForCards(page, 2);
    feedFails = true;
    await page.click('#refresh');
    await page.waitForSelector('.toast.error .toast-text', { timeout: 10000 });
    await page.waitForTimeout(150);
    const state = await page.evaluate(() => ({
      toast: document.querySelector('.toast.error .toast-text')?.textContent || '',
      cards: document.querySelectorAll('#grid .card').length,
      loadingHidden: document.getElementById('loadingScreen')?.classList.contains('is-hidden'),
      refreshDisabled: document.getElementById('refresh')?.disabled,
    }));
    check('apiError.toastShown', state.toast === errorMessage, state.toast);
    check('apiError.keepsCards', state.cards === 2, state.cards);
    check('apiError.loadingHidden', state.loadingHidden === true);
    check('apiError.refreshReenabled', state.refreshDisabled === false);
    check('apiError.noPageErrors', pageErrors.length === 0, pageErrors);
    // Expected 500 resource is reported by Chrome as a console error; record it instead of failing.
    check('apiError.consoleErrorsExpectedOnly', consoleErrors.every((text) => /500/.test(text)), consoleErrors);
    await shoot(page, 'truong-hop-may-chu-api-loi.png');
    await context.close();

    // Initial feed failure keeps the loading screen with retry status.
    const first = await openApp(browser, { width: 1440, height: 900 }, async ({ route, pathname }) => {
      if (pathname === '/api/feed') return json(route, 500, { ok: false, error: errorMessage });
      if (pathname === '/api/status') return json(route, 200, makeStatus(okRefresh(recent)));
      return json(route, 404, { ok: false, error: 'Not found' });
    });
    await first.page.waitForFunction(() => document.getElementById('loadingStatus')?.textContent?.includes('Chờ chút'), null, { timeout: 10000 });
    const initialError = await first.page.evaluate(() => ({
      loadingHidden: document.getElementById('loadingScreen')?.classList.contains('is-hidden'),
      status: document.getElementById('loadingStatus')?.textContent || '',
      toast: document.querySelector('.toast.error .toast-text')?.textContent || '',
    }));
    check('apiError.initialLoadingVisible', initialError.loadingHidden === false, initialError);
    check('apiError.initialRetryStatus', initialError.status === 'Chờ chút, đang xử lý lỗi…', initialError.status);
    check('apiError.initialToastText', initialError.toast === errorMessage, initialError.toast);
    check('apiError.initialNoPageErrors', first.pageErrors.length === 0, first.pageErrors);
    await first.context.close();
  }

  // 4. Chatbot không tìm được thông tin (response mô phỏng, không phải Gemini thật)
  {
    const feed = makeFeed(now, { updatedAt: recent, count: 2 });
    const question = 'Sự kiện nào có điểm rèn luyện 100 điểm?';
    const answer = 'Bảng tin hiện chưa có thông tin về hoạt động nào có điểm rèn luyện 100 điểm. Bạn có thể tham khảo các hoạt động đang có trong bảng tin hoặc quay lại sau nhé.';
    let askRequest = null;
    const { context, page, consoleErrors, pageErrors } = await openApp(browser, { width: 1440, height: 900 }, async ({ route, pathname, request }) => {
      if (pathname === '/api/feed') return json(route, 200, feed);
      if (pathname === '/api/status') return json(route, 200, makeStatus(okRefresh(recent)));
      if (pathname === '/api/ask' && request.method() === 'POST') {
        askRequest = JSON.parse(request.postData() || '{}');
        return json(route, 200, { answer, sources: [] });
      }
      return json(route, 404, { ok: false, error: 'Not found' });
    });
    await waitForCards(page, 2);
    await page.click('#askFab');
    await page.waitForSelector('#askModal:not([hidden])');
    await page.fill('#askInput', question);
    await page.click('#askSend');
    await page.waitForFunction((expected) => {
      const messages = Array.from(document.querySelectorAll('#askLog .ask-bot'));
      return messages.some((node) => node.textContent.includes(expected));
    }, 'Bảng tin hiện chưa có thông tin', { timeout: 10000 });
    await page.waitForTimeout(250);
    const state = await page.evaluate(() => ({
      dialogOpen: !document.getElementById('askModal')?.hidden,
      userText: document.querySelector('#askLog .ask-user')?.textContent || '',
      botTexts: Array.from(document.querySelectorAll('#askLog .ask-bot')).map((node) => node.textContent),
      sources: document.querySelectorAll('#askLog .ask-source-link').length,
      errors: document.querySelectorAll('#askLog .ask-error').length,
      modalRect: (() => { const rect = document.querySelector('#askModal .ask-dialog')?.getBoundingClientRect(); return rect ? { width: Math.round(rect.width), height: Math.round(rect.height), x: Math.round(rect.x), y: Math.round(rect.y) } : null; })(),
      viewport: { width: innerWidth, height: innerHeight },
    }));
    check('ask.noInfo.requestQuestion', askRequest && askRequest.question === question, askRequest);
    check('ask.noInfo.requestHistoryArray', askRequest && Array.isArray(askRequest.history), askRequest && askRequest.history);
    check('ask.noInfo.dialogOpen', state.dialogOpen);
    check('ask.noInfo.userMessage', state.userText === question, state.userText);
    check('ask.noInfo.botAnswer', state.botTexts.some((text) => text.includes('chưa có thông tin')), state.botTexts);
    check('ask.noInfo.noSources', state.sources === 0, state.sources);
    check('ask.noInfo.noError', state.errors === 0, state.errors);
    check('ask.noInfo.modalFitsViewport', Boolean(state.modalRect && state.modalRect.x >= 0 && state.modalRect.y >= 0 && state.modalRect.x + state.modalRect.width <= state.viewport.width && state.modalRect.y + state.modalRect.height <= state.viewport.height), state.modalRect);
    check('ask.noInfo.noPageErrors', pageErrors.length === 0, pageErrors);
    check('ask.noInfo.noConsoleErrors', consoleErrors.length === 0, consoleErrors);
    await shoot(page, 'truong-hop-chatbot-khong-tim-thay.png');
    await context.close();
  }

  // 5. Website hoạt động trên máy tính và điện thoại
  {
    const feed = makeFeed(now, { updatedAt: recent, count: 3 });
    for (const device of [
      { name: 'desktop', viewport: { width: 1440, height: 900 }, file: 'website-hoat-dong-desktop.png' },
      { name: 'mobile', viewport: { width: 390, height: 844 }, file: 'website-hoat-dong-mobile.png' },
    ]) {
      const { context, page, consoleErrors, pageErrors } = await openApp(browser, device.viewport, async ({ route, pathname }) => {
        if (pathname === '/api/feed') return json(route, 200, feed);
        if (pathname === '/api/status') return json(route, 200, makeStatus(okRefresh(recent)));
        return json(route, 404, { ok: false, error: 'Not found' });
      });
      await waitForCards(page, 3);
      const state = await page.evaluate(() => ({
        cards: document.querySelectorAll('#grid .card').length,
        overflow: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
        feedToolsVisible: !document.getElementById('feedTools')?.hidden && getComputedStyle(document.getElementById('feedTools')).display !== 'none',
        syncWarningHidden: document.getElementById('syncWarning')?.hidden === true,
        qrTiles: document.querySelectorAll('.qr-tile, .qr-group').length,
        askFabVisible: (() => { const el = document.getElementById('askFab'); if (!el) return false; const rect = el.getBoundingClientRect(); const style = getComputedStyle(el); return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none'; })(),
        brandSub: document.querySelector('.brand-sub')?.textContent || '',
        footerUpdated: document.getElementById('footerUpdated')?.textContent || '',
        countText: document.getElementById('filterCount')?.textContent || '',
      }));
      check(`${device.name}.cardsVisible`, state.cards === 3, state.cards);
      check(`${device.name}.noHorizontalOverflow`, state.overflow === 0, state.overflow);
      check(`${device.name}.feedToolsVisible`, state.feedToolsVisible);
      check(`${device.name}.noSyncWarning`, state.syncWarningHidden);
      check(`${device.name}.qrQueueHidden`, state.qrTiles === 0, state.qrTiles);
      check(`${device.name}.askFabVisible`, state.askFabVisible);
      check(`${device.name}.brandSub`, state.brandSub.length > 0, state.brandSub);
      check(`${device.name}.footerUpdated`, state.footerUpdated.startsWith('Cập nhật lần cuối: '), state.footerUpdated);
      check(`${device.name}.countText`, state.countText === 'Hiển thị 3/3 sự kiện', state.countText);
      check(`${device.name}.noPageErrors`, pageErrors.length === 0, pageErrors);
      check(`${device.name}.noConsoleErrors`, consoleErrors.length === 0, consoleErrors);
      await shoot(page, device.file);
      await context.close();
    }
  }
} finally {
  await browser.close();
}

const passed = Object.values(checks).filter((entry) => (typeof entry === 'boolean' ? entry : entry.pass)).length;
const result = {
  title: 'Kiểm thử bổ sung các trường hợp NTU-Event',
  checkedAt: new Date().toISOString(),
  baseUrl,
  simulation: true,
  note: 'Dùng frontend thật tại local, mock API /api/feed, /api/status và /api/ask bằng Playwright route. Không phải kiểm thử production hay Gemini thật.',
  pass: failures.length === 0,
  summary: {
    total: Object.keys(checks).length,
    passed,
    failed: failures.length,
    failures,
  },
  screenshots,
  checks,
};

await fs.writeFile(resultPath, JSON.stringify(result, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ pass: result.pass, summary: result.summary, screenshots }, null, 2));
if (!result.pass) process.exitCode = 1;
