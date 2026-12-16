import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createThumbServer, isCurrentFeedThumb, thumbFetchUrl } from '../media.js';

function createRes() {
  return {
    status: 0,
    headers: {},
    body: null,
    writeHead(status, headers) {
      this.status = status;
      this.headers = headers;
    },
    end(body) {
      this.body = body;
    },
  };
}

const source = 'https://ntu.connections.vn/photo.jpg?q=preview';
const image = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const cacheDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ntu-thumb-cache-'));
const originalFetch = globalThis.fetch;

globalThis.fetch = async (url) => ({
  ok: true,
  status: 200,
  url: String(url),
  headers: {
    get(name) {
      const key = String(name).toLowerCase();
      if (key === 'content-type') return 'image/jpeg';
      if (key === 'content-length') return String(image.length);
      return null;
    },
  },
  async arrayBuffer() {
    return image.buffer.slice(image.byteOffset, image.byteOffset + image.byteLength);
  },
});

try {
  const serveThumb = createThumbServer({ cacheDir, fallbackUrl: '/assets/cover-default.webp' });

  const fetched = createRes();
  await serveThumb(fetched, source);
  assert.equal(fetched.status, 200);
  assert.match(fetched.headers['cache-control'], /\bpublic\b/);
  assert.match(fetched.headers['cache-control'], /s-maxage=31536000/);
  assert.match(fetched.headers['cache-control'], /immutable/);

  const cacheFile = path.join(cacheDir, crypto.createHash('sha256').update(thumbFetchUrl(source)).digest('hex'));
  assert.equal((await fs.readFile(cacheFile)).equals(image), true);

  const cached = createRes();
  await serveThumb(cached, source);
  assert.equal(cached.status, 200);
  assert.equal(cached.headers['cache-control'], fetched.headers['cache-control']);

  const fallback = createRes();
  await serveThumb(fallback, '');
  assert.equal(fallback.status, 302);
  assert.match(fallback.headers['cache-control'], /\bpublic\b/);
  assert.match(fallback.headers['cache-control'], /s-maxage=300/);

  assert.equal(isCurrentFeedThumb({ items: [{ thumbnail: source }] }, source), true);
  assert.equal(
    isCurrentFeedThumb({ items: [{ thumbnail: 'https://ntu.connections.vn/other.jpg' }] }, source),
    false,
  );
  assert.equal(isCurrentFeedThumb(null, source), false);

  console.log('PASS: thumbnail cache công khai, có s-maxage, cache CDN và chỉ cho ảnh trong feed.');
} finally {
  globalThis.fetch = originalFetch;
  await fs.rm(cacheDir, { recursive: true, force: true });
}
