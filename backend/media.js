import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const THUMB_MAX_BYTES = 12 * 1024 * 1024;
const THUMB_TIMEOUT_MS = 15000;
const THUMB_REFERER = 'https://ntu.connections.vn/';
const THUMB_CACHE_CONTROL =
  'public, max-age=31536000, s-maxage=31536000, stale-while-revalidate=86400, immutable';
const THUMB_FALLBACK_CACHE_CONTROL =
  'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400';
const THUMB_REDIRECT_CACHE_CONTROL = 'public, max-age=300, s-maxage=300';

export function sniffImageType(buffer) {
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'image/webp';
  }
  if (buffer.length >= 8 && buffer[0] === 0x89 && buffer.toString('ascii', 1, 4) === 'PNG') {
    return 'image/png';
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  if (buffer.length >= 6 && buffer.toString('ascii', 0, 3) === 'GIF') return 'image/gif';
  return '';
}

export function allowedThumbUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    const host = url.hostname.toLowerCase();
    if (host !== 'connections.vn' && !host.endsWith('.connections.vn')) return null;
    return url.href;
  } catch {
    return null;
  }
}

export function thumbFetchUrl(value) {
  try {
    const url = new URL(value);
    // NTU's board cards use a signed `q` token for a tiny 50px preview.
    // Drop it and request a card-sized image from the same CDN instead.
    url.searchParams.delete('q');
    if (!url.searchParams.has('w')) url.searchParams.set('w', '800');
    return url.href;
  } catch {
    return value;
  }
}

export function proxyThumbUrl(value) {
  if (!value || !allowedThumbUrl(value)) return value;
  return '/api/thumb?v=2&src=' + encodeURIComponent(value);
}

export function withThumbProxy(data) {
  if (!data || !Array.isArray(data.items)) return data;
  return {
    ...data,
    items: data.items.map((item) => {
      const thumbnail = proxyThumbUrl(item && item.thumbnail);
      return thumbnail === (item && item.thumbnail) ? item : { ...item, thumbnail };
    }),
  };
}

export function isCurrentFeedThumb(feed, value) {
  const target = allowedThumbUrl(value);
  if (!target || !feed || !Array.isArray(feed.items)) return false;
  return feed.items.some((item) => {
    const source = allowedThumbUrl(item && item.thumbnail);
    return source && source === target;
  });
}

export async function fetchThumb(src) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), THUMB_TIMEOUT_MS);
  try {
    const response = await fetch(src, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        referer: THUMB_REFERER,
        'user-agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
      },
    });
    if (!response.ok || !allowedThumbUrl(response.url)) return null;
    const declared = Number(response.headers.get('content-length') || 0);
    if (declared > THUMB_MAX_BYTES) return null;
    const buffer = Buffer.from(await response.arrayBuffer());
    if (!buffer.length || buffer.length > THUMB_MAX_BYTES) return null;
    const headerType = (response.headers.get('content-type') || '')
      .split(';')[0]
      .trim()
      .toLowerCase();
    const type = sniffImageType(buffer) || (headerType.startsWith('image/') ? headerType : '');
    if (!type) return null;
    return { buffer, type };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function createThumbServer({ cacheDir = null, fallbackFile = null, fallbackUrl = null } = {}) {
  return async function serveThumb(res, srcParam) {
    const src = thumbFetchUrl(allowedThumbUrl(srcParam || '') || '');

    const sendFallback = async () => {
      if (fallbackFile) {
        try {
          const data = await fs.readFile(fallbackFile);
          res.writeHead(200, {
            'content-type': 'image/webp',
            'content-length': data.length,
            'cache-control': THUMB_FALLBACK_CACHE_CONTROL,
          });
          res.end(data);
          return;
        } catch {}
      }
      if (fallbackUrl) {
        res.writeHead(302, { location: fallbackUrl, 'cache-control': THUMB_REDIRECT_CACHE_CONTROL });
        res.end();
        return;
      }
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Not found');
    };

    if (!src) {
      await sendFallback();
      return;
    }

    if (cacheDir) {
      const key = crypto.createHash('sha256').update(src).digest('hex');
      const file = path.join(cacheDir, key);
      try {
        const cached = await fs.readFile(file);
        res.writeHead(200, {
          'content-type': sniffImageType(cached) || 'image/webp',
          'content-length': cached.length,
          'cache-control': THUMB_CACHE_CONTROL,
        });
        res.end(cached);
        return;
      } catch {}
    }

    const fetched = await fetchThumb(src);
    if (!fetched) {
      await sendFallback();
      return;
    }

    if (cacheDir) {
      try {
        await fs.mkdir(cacheDir, { recursive: true });
        await fs.writeFile(path.join(cacheDir, crypto.createHash('sha256').update(src).digest('hex')), fetched.buffer);
      } catch {}
    }

    res.writeHead(200, {
      'content-type': fetched.type,
      'content-length': fetched.buffer.length,
      'cache-control': THUMB_CACHE_CONTROL,
    });
    res.end(fetched.buffer);
  };
}
