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
import {
  createThumbServer,
  isCurrentFeedThumb,
  withThumbProxy,
} from './media.js';
import {
  API_NOT_FOUND_URL,
  KNOWN_API_ROUTES,
  applyCors,
  hostOf,
  isAllowedRequest,
  isApiRequest,
  sendJson,
  sendRedirect,
} from './api-common.js';
import {
  AskError,
  answerQuestion,
  clientIp,
  readJsonBody,
} from './ask.js';

const serveThumb = createThumbServer({
  cacheDir: path.join(config.root, '.cache', 'thumbs'),
  fallbackFile: path.join(config.publicDir, 'assets', 'cover-default.webp'),
});

let lastWarmupFailureAt = 0;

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
  const host = hostOf(req);
  const url = new URL(req.url, `http://${host}`);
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

  if (isApiRequest(url.pathname) && !isAllowedRequest(req, host)) {
    sendRedirect(res, API_NOT_FOUND_URL);
    return;
  }
  applyCors(req, res, { allowPrivateNetwork: true });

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
        history: body && body.history,
      });
      sendJson(res, 200, {
        ok: true,
        answer: result.answer,
        cached: result.cached,
        sources: Array.isArray(result.sources) ? result.sources : [],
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
      const cached = getCachedFeed();
      sendJson(res, 200, {
        ok: true,
        feed: cached ? 'ready' : 'loading',
        warming: isFeedWarming(),
        refresh: { updatedAt: cached ? cached.updatedAt : null },
        queue: getQueueStatus(),
      });
      return;
    }

    if (url.pathname === '/api/thumb') {
      const cached = getCachedFeed();
      const src = url.searchParams.get('src');
      await serveThumb(res, isCurrentFeedThumb(cached, src) ? src : '');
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
