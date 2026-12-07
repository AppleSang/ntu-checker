import http from 'node:http';
import path from 'node:path';
import { config } from './config.js';
import {
  getFeed,
  getCachedFeed,
  isFeedWarming,
  isCacheFresh,
  warmUpFeed,
  closeBrowser,
  FeedError,
} from './feed.js';
import {
  getQueueStatus,
  refreshQueue,
  stopQueue,
} from './queue.js';
import { findEventByCode, normalizeEventCode } from './event-code.js';
import { createThumbServer, withThumbProxy } from './media.js';

const DENY_TEXT = 'Tại sao bạn lại lại làm thế với tôi?';
const ALLOWED_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i;
const PAGES_ORIGIN = 'https://applesang.github.io';
const EXTRA_ORIGINS = new Set(config.allowedOrigins);
const serveThumb = createThumbServer({
  cacheDir: path.join(config.root, '.cache', 'thumbs'),
  fallbackFile: path.join(config.publicDir, 'assets', 'cover-default.webp'),
});

let lastWarmupFailureAt = 0;

function isAllowedOrigin(origin) {
  if (!origin) return false;
  return (
    origin === PAGES_ORIGIN ||
    ALLOWED_ORIGIN.test(origin) ||
    EXTRA_ORIGINS.has(origin)
  );
}

function isProtectedApi(pathname) {
  return pathname === '/api/feed' || pathname === '/api/queue' || pathname === '/api/event';
}

function applyCors(req, res) {
  const origin = req.headers.origin;
  if (!origin) return;
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    req.headers['access-control-request-headers'] || 'Content-Type',
  );
  res.setHeader('Access-Control-Max-Age', '600');
  if (req.headers['access-control-request-private-network'] === 'true') {
    res.setHeader('Access-Control-Allow-Private-Network', 'true');
  }
}

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(payload),
  });
  res.end(payload);
}

function sendText(res, status, text) {
  res.writeHead(status, {
    'content-type': 'text/plain; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(text),
  });
  res.end(text);
}

function ensureWarmup() {
  if (isFeedWarming()) return;
  if (lastWarmupFailureAt && Date.now() - lastWarmupFailureAt < 30000) return;
  const startedAt = Date.now();
  console.log('[warmup] start');
  warmUpFeed()
    .then((data) => {
      lastWarmupFailureAt = 0;
      console.log(
        `[warmup] ready ${Date.now() - startedAt}ms (${data?.count || 0} items)`,
      );
    })
    .catch((error) => {
      lastWarmupFailureAt = Date.now();
      console.error(`[warmup] failed ${Date.now() - startedAt}ms: ${error.message}`);
    });
}

let hourlyTimer = null;
let autoRefreshing = false;

async function autoRefreshFeed() {
  if (autoRefreshing || isFeedWarming()) return;
  autoRefreshing = true;
  const startedAt = Date.now();
  console.log('[refresh] auto start');
  try {
    const data = await getFeed({ force: true });
    console.log(
      `[refresh] auto ready ${Date.now() - startedAt}ms (${data?.count || 0} items)`,
    );
  } catch (error) {
    console.error(`[refresh] auto failed ${Date.now() - startedAt}ms: ${error.message}`);
  } finally {
    autoRefreshing = false;
  }
}

function startAutoRefresh() {
  if (hourlyTimer || !(config.refreshIntervalMs > 0)) return;
  hourlyTimer = setInterval(autoRefreshFeed, config.refreshIntervalMs);
  hourlyTimer.unref?.();
  const minutes = Math.round(config.refreshIntervalMs / 60000);
  console.log(
    `[refresh] auto every ${minutes >= 1 ? `${minutes} min` : `${Math.round(config.refreshIntervalMs / 1000)} s`}`,
  );
}

const server = http.createServer(async (req, res) => {
  const startedAt = Date.now();
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const origin = req.headers.origin || '-';

  res.on('finish', () => {
    console.log(
      `[http] ${req.method} ${url.pathname} ${res.statusCode} ${Date.now() - startedAt}ms origin=${origin}`,
    );
  });

  if (req.headers.origin && !isAllowedOrigin(req.headers.origin)) {
    sendText(res, 403, DENY_TEXT);
    return;
  }
  applyCors(req, res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // Chỉ cho phép trình duyệt đã được allow-list gọi API dữ liệu.
  // Mở trực tiếp /api/feed hoặc /api/queue sẽ nhận đúng câu từ chối.
  if (isProtectedApi(url.pathname) && !req.headers.origin) {
    sendText(res, 403, DENY_TEXT);
    return;
  }

  try {
    if (url.pathname === '/api/feed') {
      const force = url.searchParams.get('refresh') === '1';
      const cached = getCachedFeed();

      if (!cached) {
        ensureWarmup();
        sendJson(res, 202, {
          ok: true,
          loading: true,
          message: 'Đang tải dữ liệu lần đầu…',
          retryAfter: 2000,
        });
        return;
      }

      if (force) {
        const data = await getFeed({ force: true });
        sendJson(res, 200, withThumbProxy(data));
        return;
      }

      if (!isCacheFresh()) ensureWarmup();
      sendJson(res, 200, withThumbProxy({ ...cached, cached: true }));
      return;
    }

    if (url.pathname === '/api/event') {
      const info = normalizeEventCode(url.searchParams.get('code'));
      if (!info) {
        sendJson(res, 400, { title: null });
        return;
      }

      const cached = getCachedFeed();
      if (!cached) {
        ensureWarmup();
        sendJson(res, 202, { title: null });
        return;
      }

      const event = findEventByCode(cached, info);
      if (!event) {
        sendJson(res, 404, { title: null });
        return;
      }

      sendJson(res, 200, { title: event.title || null });
      return;
    }

    if (url.pathname === '/api/queue') {
      const status = await refreshQueue();
      sendJson(res, 200, status);
      return;
    }

    if (url.pathname === '/api/status') {
      sendJson(res, 200, {
        ok: true,
        feed: getCachedFeed() ? 'ready' : 'loading',
        warming: isFeedWarming(),
        queue: getQueueStatus(),
      });
      return;
    }

    if (url.pathname === '/api/thumb') {
      await serveThumb(res, url.searchParams.get('src'));
      return;
    }

    if (url.pathname === '/api/health') {
      sendJson(res, 200, {
        ok: true,
        feed: getCachedFeed() ? 'ready' : 'loading',
        warming: isFeedWarming(),
        queue: getQueueStatus(),
        uptime: Math.round(process.uptime()),
      });
      return;
    }

    if (url.pathname === '/favicon.ico') {
      res.writeHead(204).end();
      return;
    }

    if (req.method !== 'GET') {
      sendJson(res, 405, { error: 'Method not allowed' });
      return;
    }

    sendJson(res, 404, { error: 'Not found', code: 'NOT_FOUND' });
  } catch (error) {
    if (error instanceof FeedError) {
      sendJson(res, error.status, { error: error.message, code: error.code });
      return;
    }
    console.error(error);
    sendJson(res, 500, { error: 'Lỗi máy chủ', code: 'INTERNAL' });
  }
});

server.listen(config.port, config.host, () => {
  console.log(`NTU API: http://${config.host}:${config.port}`);
  if (!config.headless) console.log('Chế độ trình duyệt: hiển thị (HEADLESS=false)');
  ensureWarmup();
  startAutoRefresh();
});

let closing = false;
async function shutdown() {
  if (closing) return;
  closing = true;
  if (hourlyTimer) clearInterval(hourlyTimer);
  server.close();
  await stopQueue();
  await closeBrowser();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
