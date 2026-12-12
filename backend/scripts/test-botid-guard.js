import assert from 'node:assert/strict';

process.env.QUEUE_TOKEN = '';
process.env.QUEUE_ID = '';
delete process.env.VERCEL;
process.env.NODE_ENV = 'development';

const { default: handler } = await import('../../api/[...path].js');

const contextSymbol = Symbol.for('@vercel/request-context');
const originalFetch = globalThis.fetch;
const originalContext = globalThis[contextSymbol];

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

function createReq(path = '/api/queue') {
  return {
    method: 'GET',
    url: path,
    headers: {
      host: 'ntu-checker-delta.vercel.app',
      origin: 'https://ntu-checker-delta.vercel.app',
      'sec-fetch-site': 'same-origin',
      accept: 'application/json',
    },
  };
}

function installVercelContext() {
  globalThis[contextSymbol] = {
    get: () => ({
      headers: {
        host: 'ntu-checker-delta.vercel.app',
        'x-is-human': JSON.stringify({ b: 0, v: 'test', e: 'test', d: 0 }),
        'x-vercel-oidc-token': 'test-oidc-token',
        'x-path': '/api/queue',
        'x-method': 'GET',
      },
      url: 'https://ntu-checker-delta.vercel.app/api/queue',
      mutateResponseHeadersBeforeFlush() {},
    }),
  };
}

async function run(label, setup) {
  const res = createRes();
  await handler(createReq(), res);
  return { label, status: res.statusCode, body: res.body ? JSON.parse(res.body) : null };
}

try {
  const local = await run('local');
  assert.equal(local.status, 200, 'local phải bỏ qua BotID và trả 200');
  assert.equal(local.body.ok, false, 'queue chưa cấu hình nên trả trạng thái rỗng');

  process.env.VERCEL = '1';
  process.env.NODE_ENV = 'production';
  installVercelContext();

  globalThis.fetch = async (url) => {
    if (String(url).startsWith('https://api.vercel.com/bot-protection')) {
      return new Response(
        JSON.stringify({ isBot: true, isVerifiedBot: false }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }
    throw new Error(`Unexpected fetch: ${url}`);
  };

  const blocked = await run('bot');
  assert.equal(blocked.status, 403, 'bot phải bị chặn');
  assert.equal(blocked.body.code, 'BOT_DETECTED');

  globalThis.fetch = async (url) => {
    if (String(url).startsWith('https://api.vercel.com/bot-protection')) {
      return new Response(
        JSON.stringify({ isBot: false, isVerifiedBot: false }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }
    throw new Error(`Unexpected fetch: ${url}`);
  };

  const human = await run('human');
  assert.equal(human.status, 200, 'người thật phải đi qua');
  assert.equal(human.body.ok, false, 'queue chưa cấu hình nên trả trạng thái rỗng');

  console.log('PASS: BotID chặn bot, cho người thật qua và bỏ qua khi chạy local.');
} finally {
  globalThis.fetch = originalFetch;
  if (originalContext === undefined) delete globalThis[contextSymbol];
  else globalThis[contextSymbol] = originalContext;
  delete process.env.VERCEL;
}
