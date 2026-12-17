import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

const suffix = `${process.pid}-${Date.now()}`;
const feedKey = `ntu:test-error-feed-${suffix}`;
const statusKey = `ntu:test-error-status-${suffix}`;
const queueKey = `ntu:test-error-queue-${suffix}`;
process.env.STORE_FEED_KEY = feedKey;
process.env.STORE_STATUS_KEY = statusKey;
process.env.STORE_QUEUE_KEY = queueKey;
process.env.QUEUE_TOKEN = '';
process.env.QUEUE_ID = '';
process.env.UPSTASH_REDIS_REST_URL = '';
process.env.UPSTASH_REDIS_REST_TOKEN = '';
process.env.KV_REST_API_URL = '';
process.env.KV_REST_API_TOKEN = '';
delete process.env.VERCEL;
process.env.NODE_ENV = 'development';
delete process.env.GEMINI_API_KEY;
delete process.env.GEMINI_KEY;

const { config } = await import('../config.js');
const { default: handler } = await import('../../api/[...path].js');

const localFiles = [feedKey, statusKey, queueKey].map((key) =>
  path.join(
    config.root,
    '.cache',
    'store',
    `${key.replace(/[^a-z0-9._-]/gi, '_')}.json`,
  ),
);
for (const file of localFiles) await fs.rm(file, { force: true });

function createRes() {
  return {
    statusCode: 0,
    headers: {},
    body: '',
    setHeader(name, value) {
      this.headers[String(name).toLowerCase()] = value;
    },
    writeHead(status, headers) {
      this.statusCode = status;
      if (headers) Object.assign(this.headers, headers);
    },
    end(body) {
      this.body = body || '';
    },
    on() {},
  };
}

async function request(method, urlPath, body) {
  const res = createRes();
  await handler(
    {
      method,
      url: urlPath,
      headers: {
        host: 'ntu-checker-delta.vercel.app',
        origin: 'https://ntu-checker-delta.vercel.app',
        'content-type': 'application/json',
      },
      body,
    },
    res,
  );
  let json = null;
  try {
    json = JSON.parse(res.body);
  } catch {}
  return { status: res.statusCode, json };
}

try {
  const missingQuestion = await request('POST', '/api/ask', '{}');
  assert.equal(missingQuestion.status, 400);
  assert.equal(missingQuestion.json.code, 'BAD_QUESTION');

  const invalidJson = await request('POST', '/api/ask', '{');
  assert.equal(invalidJson.status, 400);
  assert.equal(invalidJson.json.code, 'BAD_QUESTION');

  const oversized = await request(
    'POST',
    '/api/ask',
    JSON.stringify({ question: 'x'.repeat(5000) }),
  );
  assert.equal(oversized.status, 400);
  assert.equal(oversized.json.code, 'BAD_QUESTION');

  const missingFeed = await request('GET', '/api/feed');
  assert.equal(missingFeed.status, 202);
  assert.equal(missingFeed.json.loading, true);
  assert.ok(missingFeed.json.retryAfter > 0);

  const invalidEvent = await request('GET', '/api/event?code=khong-hop-le');
  assert.equal(invalidEvent.status, 400);
  assert.deepEqual(invalidEvent.json, { title: null });

  const status = await request('GET', '/api/status');
  assert.equal(status.status, 200);
  assert.equal(status.json.ok, true);
  assert.equal(status.json.feed, 'loading');
  assert.equal(typeof status.json.store, 'string');
  assert.ok('refresh' in status.json);
  assert.ok(status.json.queue && typeof status.json.queue.ok === 'boolean');

  const queue = await request('GET', '/api/queue');
  assert.equal(queue.status, 200);
  assert.equal(queue.json.ok, false);
  assert.equal(queue.json.hidden, true);
  assert.equal(queue.json.queue, null);

  console.log(
    'PASS: các trạng thái lỗi API (body thiếu/sai/quá lớn, feed trống, event sai, status, queue tắt) trả đúng mã và không lộ chi tiết nội bộ.',
  );
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  for (const file of localFiles) {
    await fs.rm(file, { force: true }).catch(() => {});
  }
}
