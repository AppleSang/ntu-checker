import { chromium } from 'playwright-core';
import { config } from './config.js';

const QUEUE_API_RE = /queue\.connections\.vn\/api\/web\/access\/queue/i;
const QR_HOST_RE = /^qr-ntu\.connections\.com\.vn$/i;

export function findQueueLink(feed) {
  const items = Array.isArray(feed && feed.items) ? feed.items : [];
  for (const item of items) {
    const candidates = [item?.detail?.checkinUrl, item?.detail?.checkoutUrl];
    for (const raw of candidates) {
      const value = String(raw || '').trim();
      if (!value) continue;
      try {
        const url = new URL(value);
        if (!/^https?:$/i.test(url.protocol)) continue;
        if (!QR_HOST_RE.test(url.hostname)) continue;
        if (!url.searchParams.get('hdnk')) continue;
        return url.toString();
      } catch {
        // ignore invalid link
      }
    }
  }
  return null;
}

export function parseQueueRequest(body, authorization) {
  const token = String(authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;
  let data;
  try {
    data = JSON.parse(String(body || ''));
  } catch {
    return null;
  }
  const queueId = String(data?.d?.q || '').trim().toLowerCase();
  if (!/^[a-f0-9]{32}$/.test(queueId)) return null;
  return {
    queueId,
    token,
    action: String(data?.d?.act || '').trim(),
  };
}

async function clickConfirm(page) {
  const clicked = await page.evaluate(() => {
    const target = 'Xác nhận';
    const elements = [...document.querySelectorAll('.bấmĐc, button, [role=button]')];
    const el = elements.find((node) => {
      const visible = node.offsetWidth || node.offsetHeight || node.getClientRects().length;
      return visible && (node.innerText || node.textContent || '').trim() === target;
    });
    if (!el) return false;
    el.click();
    return true;
  });
  if (!clicked) throw new Error('không tìm thấy nút Xác nhận MSSV');
}

export async function captureQueueAuth(feed, { timeoutMs = 45000 } = {}) {
  const link = findQueueLink(feed);
  if (!link) throw new Error('feed không có link QR check-in/out');
  const mssv = String(config.queueMssv || '').trim();
  if (!mssv) throw new Error('thiếu QUEUE_MSSV');

  const context = await chromium.launchPersistentContext(config.profileDir, {
    channel: config.channel,
    headless: true,
    viewport: { width: 1280, height: 900 },
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    userAgent: config.userAgent,
    args: ['--disable-blink-features=AutomationControlled'],
  });

  let queueSeen = false;
  let captured = null;
  let timer;
  let resolveCapture;
  let rejectCapture;
  const capturedPromise = new Promise((resolve, reject) => {
    resolveCapture = resolve;
    rejectCapture = reject;
  });
  capturedPromise.catch(() => {});
  timer = setTimeout(() => rejectCapture(new Error('hết thời gian chờ request queue')), timeoutMs);

  try {
    // Sau khi request queue đầu tiên được gửi, chặn mọi request khác để trang QR
    // không kịp gọi API check-in/check-out thật.
    await context.route('**/*', (route) => {
      const url = route.request().url();
      if (queueSeen && !QUEUE_API_RE.test(url)) return route.abort();
      return route.continue();
    });

    const page = await context.newPage();
    page.on('request', (req) => {
      if (!QUEUE_API_RE.test(req.url()) || req.method() !== 'POST') return;
      queueSeen = true;
    });
    page.on('response', (res) => {
      if (!QUEUE_API_RE.test(res.url())) return;
      const req = res.request();
      if (req.method() !== 'POST' || res.status() !== 200) return;
      const parsed = parseQueueRequest(req.postData(), req.headers().authorization);
      if (!parsed || captured) return;
      captured = parsed;
      resolveCapture(parsed);
    });

    await page.goto(link, { waitUntil: 'domcontentloaded', timeout: config.navTimeoutMs });
    if (!captured) {
      // Trang QR tải bất đồng bộ: chờ hoặc hộp chọn trường hoặc ô MSSV xuất hiện.
      const school = page.locator('#ko');
      const input = page.locator('input.iInput, input[placeholder]').first();
      await Promise.race([
        school.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {}),
        input.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {}),
      ]);
      if (!captured && (await school.isVisible().catch(() => false))) {
        const text = await school.innerText().catch(() => '');
        if (text.includes('Nha Trang')) await school.click();
      }
      await input.waitFor({ state: 'visible', timeout: 15000 });
      await input.fill(mssv);
      await page.waitForTimeout(300);
      await clickConfirm(page);
    }

    const result = await capturedPromise;
    return {
      queueId: result.queueId,
      token: result.token,
      action: result.action,
      capturedAt: new Date().toISOString(),
    };
  } finally {
    clearTimeout(timer);
    await context.close().catch(() => {});
  }
}
