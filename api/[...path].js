import { isStoreConfigured, readFeed, readStatus } from '../backend/store.js';
import { getQueueStatus, refreshQueue } from '../backend/queue.js';
import { findEventByCode, normalizeEventCode } from '../backend/event-code.js';
import {
  createThumbServer,
  isCurrentFeedThumb,
  withThumbProxy,
} from '../backend/media.js';
import {
  API_NOT_FOUND_URL,
  KNOWN_API_ROUTES,
  applyCors,
  hostOf,
  isAllowedRequest,
  isApiRequest,
  requestSourceOrigin,
  sendJson,
  sendRedirect,
} from '../backend/api-common.js';
import {
  AskError,
  answerQuestion,
  clientIp,
  readJsonBody,
} from '../backend/ask.js';
import { checkBotId } from 'botid/server';

const BOTID_PROTECTED_ROUTES = new Set(['/api/feed', '/api/queue', '/api/ask']);
const LEGACY_PAGES_ORIGIN = 'https://applesang.github.io';
const serveThumb = createThumbServer({ fallbackUrl: '/assets/cover-default.webp' });

async function verifyBotId(req) {
  try {
    const result = await checkBotId({
      developmentOptions: {
        bypass: 'HUMAN',
        isDevelopment: !process.env.VERCEL,
      },
      advancedOptions: {
        headers: req.headers,
      },
    });
    return { ok: true, ...result };
  } catch (error) {
    console.error('[botid] verification failed:', error.message);
    return { ok: false };
  }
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

  // GitHub Pages cũ gọi API cross-origin nên không thể gắn BotID; chỉ miễn GET.
  const legacyPagesRequest =
    req.method === 'GET' && requestSourceOrigin(req) === LEGACY_PAGES_ORIGIN;
  if (BOTID_PROTECTED_ROUTES.has(url.pathname) && !legacyPagesRequest) {
    const verification = await verifyBotId(req);
    if (!verification.ok) {
      sendJson(res, 503, {
        ok: false,
        error: 'Không xác minh được BotID',
        code: 'BOTID_UNAVAILABLE',
      });
      return;
    }
    if (verification.isBot) {
      sendJson(res, 403, {
        ok: false,
        error: 'Truy cập bị từ chối',
        code: 'BOT_DETECTED',
      });
      return;
    }
  }

  try {
    if (url.pathname === '/api/ask') {
      const body = await readJsonBody(req);
      const result = await answerQuestion(body && body.question, {
        ip: clientIp(req),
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
      sendJson(res, 200, withThumbProxy({ ...feed, cached: true, source: 'store' }));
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
      const feed = await readFeed();
      const src = url.searchParams.get('src');
      await serveThumb(res, isCurrentFeedThumb(feed, src) ? src : '');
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
    console.error(error);
    sendJson(res, 500, { error: 'Lỗi máy chủ', code: 'INTERNAL' });
  }
}
