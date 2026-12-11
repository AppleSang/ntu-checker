import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const profileDir = path.join(root, '.profile-login-test');
const tgcFile = path.join(root, '.tgc-login-test');

function page(body) {
  return `<!doctype html><html><head><meta charset="utf-8"><title>Mock CAS</title></head><body>${body}</body></html>`;
}

const form = page(`
  <form id="fm1" method="post" action="/cas/login">
    <input id="username" name="username" type="text" autocomplete="username" required>
    <input id="password" name="password" type="password" required>
    <button name="submitBtn" type="submit">LOGIN</button>
  </form>
`);

const app = page(`
  <script>window.tôi = { đãĐăngNhập: () => true };</script>
  <div id="khungBảng">
    <a href="/s/1"><div class="fwb fs12">Hoạt động kiểm thử</div></a>
  </div>
`);

const otpPage = page(`
  <p>Nhập mã OTP</p>
  <form method="post" action="/cas/login">
    <input id="otp" name="otp" autocomplete="one-time-code" required>
    <button type="submit">Xác nhận</button>
  </form>
`);

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');

  if (req.method === 'GET' && url.pathname === '/cas/login') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(form);
    return;
  }

  if (req.method === 'POST' && url.pathname === '/cas/login') {
    const body = new URLSearchParams(await readBody(req));
    const username = body.get('username') || '';
    const password = body.get('password') || '';

    if (username === 'otp-user' && password === 'test-pass') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(otpPage);
      return;
    }

    if (username === 'test-user' && password === 'test-pass') {
      res.writeHead(302, {
        'set-cookie': 'TGC=test-tgc-value; Path=/cas; HttpOnly; SameSite=Lax',
        location: '/app',
      });
      res.end();
      return;
    }

    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(
      form.replace(
        '<form id="fm1"',
        '<div class="errors">Sai thông tin đăng nhập</div><form id="fm1"',
      ),
    );
    return;
  }

  if (req.method === 'GET' && url.pathname === '/app') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(app);
    return;
  }

  res.writeHead(404);
  res.end('not found');
});

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function main() {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  process.env.CAS_BASE = base;
  process.env.LIST_URL = `${base}/app`;
  process.env.NTU_USERNAME = 'test-user';
  process.env.NTU_PASSWORD = 'test-pass';
  process.env.HEADLESS = 'true';
  process.env.LOGIN_HEADLESS = 'true';
  process.env.PROFILE_DIR = '.profile-login-test';
  process.env.TGC_FILE = '.tgc-login-test';
  process.env.CHROME_CHANNEL = process.env.CHROME_CHANNEL || 'chrome';
  process.env.NAV_TIMEOUT_MS = '15000';
  process.env.LOGIN_TIMEOUT_MS = '15000';

  await fs.rm(profileDir, { recursive: true, force: true });
  await fs.rm(tgcFile, { force: true });

  const { config } = await import('../config.js');
  const { runLogin } = await import('../login.js');

  assert(config.username === 'test-user', 'config.username không nhận biến môi trường test');
  assert(config.password === 'test-pass', 'config.password không nhận biến môi trường test');
  assert(config.tgcFile === tgcFile, 'config.tgcFile không nhận TGC_FILE');

  const logs = [];
  const originalLog = console.log;
  const originalError = console.error;
  console.log = (...args) => logs.push(args.join(' '));
  console.error = (...args) => logs.push(args.join(' '));

  try {
    console.log('--- test đăng nhập thành công ---');
    const result = await runLogin({ headless: true, allowManual: false, timeoutMs: 15000 });
    assert(result.tgc === 'test-tgc-value', 'TGC trả về không đúng');
    assert(result.cardCount === 1, `Số thẻ phải là 1, nhận ${result.cardCount}`);
    const saved = (await fs.readFile(tgcFile, 'utf8')).trim();
    assert(saved === 'test-tgc-value', 'File TGC không được ghi đúng');

    console.log('--- test sai mật khẩu ---');
    config.password = 'wrong-password';
    let badCode = '';
    try {
      await runLogin({ headless: true, allowManual: false, timeoutMs: 8000 });
    } catch (error) {
      badCode = String(error && error.code ? error.code : '');
    }
    assert(badCode === 'BAD_CREDENTIALS', `Mã lỗi sai mật khẩu phải là BAD_CREDENTIALS, nhận ${badCode || 'không có'}`);

    console.log('--- test OTP headless ---');
    config.username = 'otp-user';
    config.password = 'test-pass';
    let otpCode = '';
    try {
      await runLogin({ headless: true, allowManual: false, timeoutMs: 8000 });
    } catch (error) {
      otpCode = String(error && error.code ? error.code : '');
    }
    assert(otpCode === 'OTP_REQUIRED', `Mã lỗi OTP phải là OTP_REQUIRED, nhận ${otpCode || 'không có'}`);

    const joined = logs.join('\n');
    assert(!joined.includes('test-pass'), 'Log làm lộ mật khẩu test');
    assert(!joined.includes('test-tgc-value'), 'Log làm lộ giá trị TGC test');
    assert(!joined.includes('wrong-password'), 'Log làm lộ mật khẩu sai test');

    console.log = originalLog;
    console.error = originalError;
    console.log('PASS: tự động đăng nhập, lưu TGC, phát hiện sai mật khẩu và OTP.');
  } finally {
    console.log = originalLog;
    console.error = originalError;
  }
}

main()
  .catch((error) => {
    console.error('FAIL:', error && error.message ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await new Promise((resolve) => server.close(resolve));
    await fs.rm(profileDir, { recursive: true, force: true }).catch(() => {});
    await fs.rm(tgcFile, { force: true }).catch(() => {});
  });
