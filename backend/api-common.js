import { config } from './config.js';

export const API_NOT_FOUND_URL = 'https://youtube.com/watch?v=cE0wfjsybIQ';
export const KNOWN_API_ROUTES = new Set([
  '/api/feed',
  '/api/event',
  '/api/queue',
  '/api/status',
  '/api/health',
  '/api/thumb',
  '/api/ask',
]);
export const ALLOWED_API_ORIGINS = new Set(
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
export const ALLOWED_API_HOSTS = new Set(
  [...ALLOWED_API_ORIGINS].map((value) => new URL(value).hostname.toLowerCase()),
);

const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i;

export function hostOf(req) {
  return String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost');
}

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

export function isAllowedRequest(req, host) {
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

export function isApiRequest(pathname) {
  return pathname === '/api' || pathname.startsWith('/api/');
}

export function requestSourceOrigin(req) {
  const candidate = req.headers.origin || req.headers.referer;
  if (!candidate) return '';
  try {
    return new URL(candidate).origin;
  } catch {
    return '';
  }
}

export function applyCors(req, res, { allowPrivateNetwork = false } = {}) {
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
  if (
    allowPrivateNetwork &&
    req.headers['access-control-request-private-network'] === 'true'
  ) {
    res.setHeader('Access-Control-Allow-Private-Network', 'true');
  }
}

export function sendJson(res, status, body, cacheControl = 'no-store') {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': cacheControl,
    'content-length': Buffer.byteLength(payload),
  });
  res.end(payload);
}

export function sendRedirect(res, location) {
  res.writeHead(302, {
    location,
    'cache-control': 'no-store',
    'content-length': 0,
  });
  res.end();
}
