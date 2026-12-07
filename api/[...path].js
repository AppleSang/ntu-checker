import { config } from '../backend/config.js';
import { isStoreConfigured, readFeed, readStatus } from '../backend/store.js';
import { getQueueStatus, refreshQueue } from '../backend/queue.js';
import { findEventByCode, normalizeEventCode } from '../backend/event-code.js';
import { createThumbServer, withThumbProxy } from '../backend/media.js';

const DENY_TEXT = 'Tại sao bạn lại lại làm thế với tôi?';
const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i;
const PAGES_ORIGIN = 'https://applesang.github.io';
const EXTRA_ORIGINS = new Set(config.allowedOrigins);
const serveThumb = createThumbServer({ fallbackUrl: '/assets/cover-default.webp' });

function isProtectedApi(pathname) {
  return pathname === '/api/feed' || pathname === '/api/queue' || pathname === '/api/event';
}

function hostOf(req) {
  return String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost');
}

function isAllowedOrigin(origin, host) {
  if (!origin) return false;
  if (origin === PAGES_ORIGIN || LOCAL_ORIGIN.test(origin) || EXTRA_ORIGINS.has(origin)) {
    return true;
  }
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function isSameOriginRequest(req, host) {
  const site = String(req.headers['sec-fetch-site'] || '').toLowerCase();
  if (site === 'same-origin') return true;
  const referer = req.headers.referer;
  if (referer) {
    try {
      return new URL(referer).host === host;
    } catch {}
  }
  return false;
}

function applyCors(req, res) {
  res.setHeader('Vary', 'Origin');
  const origin = req.headers.origin;
  if (!origin) return;
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    req.headers['access-control-request-headers'] || 'Content-Type',
  );
  res.setHeader('Access-Control-Max-Age', '600');
}

function sendJson(res, status, body, cacheControl = 'no-store') {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': cacheControl,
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

export default async function handler(req, res) {
  const startedAt = Date.now();
  const host = hostOf(req);
  const url = new URL(req.url, `https://${host}`);
  const origin = req.headers.origin || '-';

  res.on('finish', () => {
    console.log(
      `[api] ${req.method} ${url.pathname} ${res.statusCode} ${Date.now() - startedAt}ms origin=${origin}`,
    );
  });

  if (req.headers.origin && !isAllowedOrigin(req.headers.origin, host)) {
    sendText(res, 403, DENY_TEXT);
    return;
  }
  applyCors(req, res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (isProtectedApi(url.pathname) && !req.headers.origin) {
    if (!isSameOriginRequest(req, host)) {
      sendText(res, 403, DENY_TEXT);
      return;
    }
  }

  try {
    if (url.pathname === '/api/feed') {
      const feed = await readFeed();
      if (!feed) {
        const status = await readStatus().catch(() => null);
        sendJson(res, 202, {
          ok: true,
          loading: true,
          message: 'Đang chờ lượt cập nhật dữ liệu tiếp theo…',
          retryAfter: 5000,
          refresh: status || null,
        });
        return;
      }
      sendJson(
        res,
        200,
        withThumbProxy({ ...feed, cached: true, source: 'store' }),
        'public, s-maxage=60, stale-while-revalidate=300',
      );
      return;
    }

    if (url.pathname === '/api/event') {
      const info = normalizeEventCode(url.searchParams.get('code'));
      if (!info) {
        sendJson(res, 400, { title: null });
        return;
      }

      const feed = await readFeed();
      if (!feed) {
        sendJson(res, 202, { title: null });
        return;
      }

      const event = findEventByCode(feed, info);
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

    if (url.pathname === '/api/status' || url.pathname === '/api/health') {
      const feed = await readFeed();
      const status = await readStatus().catch(() => null);
      sendJson(res, 200, {
        ok: true,
        feed: feed ? 'ready' : 'loading',
        store: isStoreConfigured() ? 'kv' : 'file',
        refresh: status,
        queue: getQueueStatus(),
        uptime: url.pathname === '/api/health' ? Math.round(process.uptime()) : undefined,
      });
      return;
    }

    if (url.pathname === '/api/thumb') {
      await serveThumb(res, url.searchParams.get('src'));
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
    console.error(error);
    sendJson(res, 500, { error: 'Lỗi máy chủ', code: 'INTERNAL' });
  }
}
