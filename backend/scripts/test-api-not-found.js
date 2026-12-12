import assert from 'node:assert/strict';

process.env.QUEUE_TOKEN = '';
process.env.QUEUE_ID = '';
delete process.env.VERCEL;
process.env.NODE_ENV = 'development';

const { default: handler } = await import('../../api/[...path].js');

const NOT_FOUND_URL = 'https://youtube.com/watch?v=cE0wfjsybIQ';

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

async function run(path) {
  const res = createRes();
  await handler(
    {
      method: 'GET',
      url: path,
      headers: {
        host: 'ntu-checker-delta.vercel.app',
        'sec-fetch-mode': 'navigate',
        'sec-fetch-dest': 'document',
      },
    },
    res,
  );
  return res;
}

for (const path of ['/api', '/api/', '/api/khong-ton-tai']) {
  const res = await run(path);
  assert.equal(res.statusCode, 302, `${path} phải redirect 302`);
  assert.equal(res.headers.location, NOT_FOUND_URL, `${path} phải redirect đúng video`);
  assert.equal(res.headers['cache-control'], 'no-store');
}

console.log('PASS: API không tồn tại redirect về YouTube, kể cả khi mở trực tiếp trên trình duyệt.');
