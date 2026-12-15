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
import {
  AskError,
  answerQuestion,
  clientIp,
  readJsonBody,
} from './ask.js';

const API_NOT_FOUND_URL = 'https://youtube.com/watch?v=cE0wfjsybIQ';
const YOUTUBE_URL = API_NOT_FOUND_URL;
const KNOWN_API_ROUTES = new Set([
  '/api/feed',
  '/api/event',
  '/api/queue',
  '/api/status',
  '/api/health',
  '/api/thumb',
  '/api/ask',
]);
const ALLOWED_API_ORIGINS = new Set(
  [
    'https://applesang.github.io',
    'https://ntu-checker-delta.vercel.app',
    'https://ntu-event.anhsang.qzz.io',
    ...config.allowedOrigins,
  ]
    .map((value) => {
      try {
        return new URL(value).origin;
      } catch {
        return '';
      }
    })
    .filter(Boolean),
);
const ALLOWED_API_HOSTS = new Set(
  [...ALLOWED_API_ORIGINS].map((value) => new URL(value).hostname.toLowerCase()),
);
const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i;
const serveThumb = createThumbServer({
  cacheDir: path.join(config.root, '.cache', 'thumbs'),
  fallbackFile: path.join(config.publicDir, 'assets', 'cover-default.webp'),
});

let lastWarmupFailureAt = 0;

function hostnameOf(host) {
  try {
    return new URL(`http://${host}`).hostname.toLowerCase();
  } catch {
    return '';
  }
}

function isLocalHost(host) {
  const name = hostnameOf(host);
  return name === 'localhost' || name === '127.0.0.1' || name === '::1' || name === '[::1]';
}

function isAllowedOrigin(origin, host) {
  if (!origin) return false;
  let normalized;
  try {
    normalized = new URL(origin).origin;
  } catch {
    return false;
  }
  if (ALLOWED_API_ORIGINS.has(normalized)) return true;
  return isLocalHost(host) && LOCAL_ORIGIN.test(normalized);
}

function isAllowedRequest(req, host) {
  const mode = String(req.headers['sec-fetch-mode'] || '').toLowerCase();
  const dest = String(req.headers['sec-fetch-dest'] || '').toLowerCase();
  if (mode === 'navigate' || dest === 'document') return false;
  if (req.headers.origin) return isAllowedOrigin(req.headers.origin, host);
  const referer = req.headers.referer;
  if (referer) {
    try {
      return isAllowedOrigin(new URL(referer).origin, host);
    } catch {
      return false;
    }
  }
  const site = String(req.headers['sec-fetch-site'] || '').toLowerCase();
  return site === 'same-origin' && ALLOWED_API_HOSTS.has(hostnameOf(host));
}

function isApiRequest(pathname) {
  return pathname === '/api' || pathname.startsWith('/api/');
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

function sendRedirect(res, location) {
  res.writeHead(302, {
    location,
    'cache-control': 'no-store',
    'content-length': 0,
  });
  res.end();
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

  if (
    isApiRequest(url.pathname) &&
    req.method === 'GET' &&
    !KNOWN_API_ROUTES.has(url.pathname)
  ) {
    sendRedirect(res, API_NOT_FOUND_URL);
    return;
  }

  if (isApiRequest(url.pathname) && !isAllowedRequest(req, req.headers.host)) {
    sendRedirect(res, YOUTUBE_URL);
    return;
  }
  applyCors(req, res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const isAsk = url.pathname === '/api/ask';
  if (isAsk ? req.method !== 'POST' : req.method !== 'GET') {
    sendJson(res, 405, {
      ok: false,
      error: 'Phương thức không được hỗ trợ',
      code: 'METHOD_NOT_ALLOWED',
    });
    return;
  }

  try {
    if (url.pathname === '/api/ask') {
      const body = await readJsonBody(req);
      const result = await answerQuestion(body && body.question, {
        ip: clientIp(req),
        feed: getCachedFeed(),
      });
      sendJson(res, 200, {
        ok: true,
        answer: result.answer,
        cached: result.cached,
      });
      return;
    }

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

    sendRedirect(res, API_NOT_FOUND_URL);
  } catch (error) {
    if (error instanceof AskError) {
      sendJson(res, error.status, {
        ok: false,
        error: error.message,
        code: error.code,
      });
      return;
    }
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
