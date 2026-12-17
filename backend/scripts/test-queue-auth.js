import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';

const queueKey = `ntu:test-queue-auth-${process.pid}`;
process.env.STORE_QUEUE_KEY = queueKey;
process.env.QUEUE_TOKEN = '';
process.env.QUEUE_ID = '';
process.env.UPSTASH_REDIS_REST_URL = '';
process.env.UPSTASH_REDIS_REST_TOKEN = '';
process.env.KV_REST_API_URL = '';
process.env.KV_REST_API_TOKEN = '';
delete process.env.VERCEL;
process.env.NODE_ENV = 'development';

const requests = [];
const server = http.createServer((req, res) => {
  let raw = '';
  req.on('data', (chunk) => {
    raw += chunk;
  });
  req.on('end', () => {
    let body = null;
    try {
      body = JSON.parse(raw);
    } catch {
      body = null;
    }
    requests.push({ method: req.method, url: req.url, headers: req.headers, body });
    res.writeHead(200, { 'content-type': 'application/json' });
    if (body?.d?.act === 'join') {
      res.end(JSON.stringify({ ok: true, qID: 'qid-test-1', queue: '0/1/100' }));
    } else {
      res.end(JSON.stringify({ queue: '0/0/100' }));
    }
  });
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
process.env.QUEUE_API_URL = `http://127.0.0.1:${server.address().port}/api/web/access/queue`;

const { parseQueueRequest, findQueueLink } = await import('../queue-capture.js');
const { config } = await import('../config.js');
const store = await import('../store.js');
const queue = await import('../queue.js');

const safeKey = queueKey.replace(/[^a-z0-9._-]/gi, '_');
const localFile = path.join(config.root, '.cache', 'store', `${safeKey}.json`);

try {
  assert.deepEqual(
    parseQueueRequest(
      JSON.stringify({
        d: { act: 'join', q: '902768ad7bed34f8b67fe812b3e38836' },
        e: {},
      }),
      'Bearer test-token-not-real',
    ),
    {
      queueId: '902768ad7bed34f8b67fe812b3e38836',
      token: 'test-token-not-real',
      action: 'join',
    },
  );
  assert.equal(parseQueueRequest('not-json', 'Bearer abc'), null);
  assert.equal(
    parseQueueRequest(
      JSON.stringify({ d: { act: 'join', q: '902768ad7bed34f8b67fe812b3e38836' } }),
      '',
    ),
    null,
  );

  const feed = {
    items: [
      { detail: {} },
      {
        detail: {
          checkinUrl: 'https://qr-ntu.connections.com.vn/?hdnk=hdnkaW43NDcxMzcx',
        },
      },
    ],
  };
  assert.equal(
    findQueueLink(feed),
    'https://qr-ntu.connections.com.vn/?hdnk=hdnkaW43NDcxMzcx',
  );
  assert.equal(
    findQueueLink({
      items: [{ detail: { checkinUrl: 'https://evil.example/?hdnk=hdnkaW43NDcxMzcx' } }],
    }),
    null,
  );

  await fs.rm(localFile, { force: true });
  const queueId = '902768ad7bed34f8b67fe812b3e38836';
  const token = 'test-token-not-real';
  await store.writeQueueAuth(
    { queueId, token, action: 'join', capturedAt: new Date().toISOString() },
    3600,
  );
  assert.equal((await store.readQueueAuth()).token, token);

  const status = await queue.refreshQueue();
  assert.equal(status.ok, true);
  assert.equal(status.hidden, false);
  assert.equal(status.queue, '0/0/100');
  assert.equal(requests.length, 2);
  assert.equal(requests[0].url, '/api/web/access/queue');
  assert.equal(requests[0].headers.authorization, `Bearer ${token}`);
  assert.equal(requests[1].headers.authorization, `Bearer ${token}`);
  assert.equal(requests[0].headers['sec-fetch-mode'], 'cors');
  assert.match(requests[0].headers['user-agent'], /Chrome\/160\.0\.0\.0/);
  assert.deepEqual(requests[0].body, { d: { act: 'join', q: queueId }, e: {} });
  assert.deepEqual(requests[1].body, {
    d: { act: 'leave', q: queueId, qID: 'qid-test-1' },
    e: {},
  });
  assert.ok(!JSON.stringify(queue.getQueueStatus()).includes(token));
  console.log('PASS: queue đọc token/queue ID từ store, gọi join/leave đúng body và không lộ token.');
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await fs.rm(localFile, { force: true }).catch(() => {});
  await new Promise((resolve) => server.close(resolve));
}
