import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { config } from './config.js';
import { casLoginUrl } from './cas.js';

const POLL_MS = 500;
const CARD_SELECTOR = 'a[href^="/s/"] div.fwb.fs12';

export class LoginError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'LoginError';
    this.code = code;
  }
}

function hasCredentials() {
  return Boolean(config.username && config.password);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function readState(page) {
  return page
    .evaluate(() => {
      let loggedIn = false;
      try {
        loggedIn =
          typeof tôi !== 'undefined' &&
          typeof tôi.đãĐăngNhập === 'function' &&
          Boolean(tôi.đãĐăngNhập());
      } catch {
        loggedIn = false;
      }

      const text = String(document.body && document.body.innerText ? document.body.innerText : '')
        .replace(/\s+/g, ' ')
        .trim();
      const otpField = Boolean(
        document.querySelector(
          [
            'input[autocomplete="one-time-code"]',
            'input[name*="otp" i]',
            'input[id*="otp" i]',
            'input[name*="code" i]',
            'input[id*="code" i]',
            'input[name*="token" i]',
            'input[id*="token" i]',
            'input[name*="2fa" i]',
            'input[id*="2fa" i]',
          ].join(','),
        ),
      );
      const password = Boolean(document.querySelector('input[type="password"]'));
      const otpText = /(mã\s*otp|\botp\b|xác thực hai yếu tố|two[- ]factor|\b2fa\b)/i.test(text);
      const otp = otpField || (otpText && !password);

      const errorPattern =
        /(sai|không đúng|không hợp lệ|invalid|incorrect|failed|thất bại|bị khóa|locked|không tồn tại)/i;
      const strongError = ['.errors', '.alert-danger', '.cas-error']
        .map((selector) => {
          const node = document.querySelector(selector);
          return node ? node.innerText : '';
        })
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      const messageText = (() => {
        const node = document.querySelector('#msg');
        return node ? node.innerText.replace(/\s+/g, ' ').trim() : '';
      })();
      const messageError = errorPattern.test(messageText) ? messageText : '';
      const statusText = (() => {
        const node = document.querySelector('.status');
        return node ? node.innerText.replace(/\s+/g, ' ').trim() : '';
      })();
      const statusError = errorPattern.test(statusText) ? statusText : '';
      const errorText = strongError || messageError || statusError;

      return {
        loggedIn,
        otp,
        password,
        errorText,
        host: location.host,
        href: location.href,
      };
    })
    .catch(() => null);
}

async function waitForState(page, timeoutMs) {
  const deadline = Date.now() + Math.max(1000, timeoutMs);
  let last = null;

  while (Date.now() < deadline) {
    last = await readState(page);
    if (last) {
      if (last.loggedIn) return { ok: true, state: last };
      if (last.errorText) {
        return { ok: false, code: 'BAD_CREDENTIALS', state: last };
      }
      if (last.otp) return { ok: false, code: 'OTP_REQUIRED', state: last };
    }
    await sleep(POLL_MS);
  }

  return { ok: false, code: 'LOGIN_TIMEOUT', state: last };
}

async function waitForManual(page, timeoutMs) {
  const deadline = Date.now() + Math.max(1000, timeoutMs);
  let last = null;

  while (Date.now() < deadline) {
    if (page.isClosed()) return { ok: false, closed: true, state: last };
    last = await readState(page);
    if (last && last.loggedIn) return { ok: true, closed: false, state: last };
    await sleep(POLL_MS);
  }

  return { ok: false, closed: false, state: last };
}

async function fillAndSubmit(page) {
  await page.locator('#username').waitFor({ state: 'visible', timeout: config.navTimeoutMs });
  await page.locator('#password').waitFor({ state: 'visible', timeout: config.navTimeoutMs });
  await page.fill('#username', config.username);
  await page.fill('#password', config.password);
  await page
    .locator('button[name="submitBtn"], button[type="submit"]')
    .first()
    .click({ timeout: 15000 });
}

async function waitForApp(page, timeoutMs) {
  const deadline = Date.now() + Math.max(1000, timeoutMs);
  let last = null;

  while (Date.now() < deadline) {
    last = await readState(page);
    if (last && last.loggedIn) return last;
    if (last && last.password) {
      throw new LoginError(
        'NO_FEED',
        'CAS vẫn đang hiển thị trang đăng nhập. Kiểm tra lại phiên đăng nhập hoặc chạy `npm run login`.',
      );
    }
    await sleep(POLL_MS);
  }

  throw new LoginError(
    'NO_FEED',
    'Đã đăng nhập nhưng chưa thấy ứng dụng NTU Connections. Kiểm tra mạng rồi thử lại.',
  );
}

async function countBoardCards(page) {
  return page.evaluate((selector) => document.querySelectorAll(selector).length, CARD_SELECTOR).catch(() => 0);
}

async function verifyBoard(page) {
  await page
    .waitForFunction(
      (selector) =>
        Boolean(document.querySelector(selector)) ||
        /Hoạt động Ngoại khóa/i.test(document.body ? document.body.innerText : ''),
      CARD_SELECTOR,
      { timeout: config.navTimeoutMs },
    )
    .catch(() => {});

  let count = await countBoardCards(page);
  if (count > 0) return count;

  const tab = page.getByText('Hoạt động Ngoại khóa', { exact: true }).first();
  if ((await tab.count().catch(() => 0)) > 0) {
    await tab.click({ timeout: 10000 }).catch(() => {});
    await page.waitForSelector(CARD_SELECTOR, { timeout: config.navTimeoutMs }).catch(() => {});
    count = await countBoardCards(page);
  }
  return count;
}

/**
 * Đăng nhập CAS và lưu TGC.
 *
 * - Có NTU_USERNAME/NTU_PASSWORD: tự động điền form.
 * - Không có credentials: mở cửa sổ để đăng nhập thủ công (nếu allowManual).
 * - OTP/2FA: chờ người dùng nhập nếu đang mở cửa sổ; headless sẽ báo OTP_REQUIRED.
 * - checkBoard: kiểm tra bảng hoạt động sau khi lưu TGC (mặc định true).
 *
 * Không bao giờ in username, password hoặc giá trị TGC.
 */
export async function runLogin({
  headless = config.loginHeadless,
  allowManual = !headless,
  timeoutMs = config.loginTimeoutMs,
  checkBoard = true,
} = {}) {
  const credentials = hasCredentials();
  if (!credentials && headless) {
    throw new LoginError(
      'NO_CREDENTIALS',
      'Chưa có NTU_USERNAME/NTU_PASSWORD để đăng nhập headless. Thêm vào .env hoặc dùng đăng nhập thủ công.',
    );
  }

  let context = null;
  try {
    context = await chromium.launchPersistentContext(config.profileDir, {
      channel: config.channel,
      headless,
      viewport: { width: 1280, height: 900 },
      locale: 'vi-VN',
      timezoneId: 'Asia/Ho_Chi_Minh',
      userAgent: config.userAgent,
      args: ['--disable-blink-features=AutomationControlled'],
    });

    const page = context.pages()[0] || (await context.newPage());

    if (credentials) {
      console.log('Đang tự động đăng nhập CAS...');
      await page
        .goto(casLoginUrl(), {
          waitUntil: 'domcontentloaded',
          timeout: config.navTimeoutMs,
        })
        .catch(() => {});

      let state = await readState(page);
      if (!state || !state.loggedIn) {
        const hasForm = await page.locator('#username').count().catch(() => 0);
        if (hasForm > 0) {
          await fillAndSubmit(page);
        }

        const result = await waitForState(page, timeoutMs);
        if (!result.ok) {
          if (
            allowManual &&
            (result.code === 'OTP_REQUIRED' || result.code === 'BAD_CREDENTIALS')
          ) {
            console.log(
              result.code === 'OTP_REQUIRED'
                ? 'CAS yêu cầu OTP/2FA. Hãy nhập mã trong cửa sổ Chrome đang mở.'
                : 'CAS chưa chấp nhận thông tin đăng nhập. Hãy kiểm tra và đăng nhập thủ công trong cửa sổ Chrome.',
            );
            const manual = await waitForManual(page, timeoutMs);
            if (!manual.ok) {
              throw new LoginError(
                manual.state && manual.state.otp ? 'OTP_REQUIRED' : 'LOGIN_TIMEOUT',
                manual.closed
                  ? 'Cửa sổ đăng nhập đã bị đóng trước khi hoàn tất. Chạy lại `npm run login`.'
                  : manual.state && manual.state.otp
                    ? 'CAS vẫn yêu cầu OTP/2FA. Chạy `npm run login` trên máy có cửa sổ Chrome để nhập mã.'
                    : 'Không thể đăng nhập CAS. Kiểm tra tài khoản/mật khẩu hoặc đăng nhập thủ công.',
              );
            }
          } else {
            throw new LoginError(
              result.code,
              result.code === 'OTP_REQUIRED'
                ? 'CAS yêu cầu OTP/2FA. Headless không thể nhập mã; cần tài khoản không OTP hoặc refresh thủ công trên máy local.'
                : result.code === 'BAD_CREDENTIALS'
                  ? 'CAS từ chối thông tin đăng nhập. Kiểm tra NTU_USERNAME/NTU_PASSWORD; không thử lại liên tục để tránh khóa tài khoản.'
                  : 'Hết thời gian chờ đăng nhập CAS. Kiểm tra mạng hoặc đăng nhập thủ công.',
            );
          }
        }
      }
    } else {
      console.log('Chưa có NTU_USERNAME/NTU_PASSWORD. Hãy đăng nhập thủ công trong cửa sổ Chrome.');
      await page
        .goto(config.listUrl, {
          waitUntil: 'domcontentloaded',
          timeout: config.navTimeoutMs,
        })
        .catch(() => {});

      const result = await waitForManual(page, timeoutMs);
      if (!result.ok) {
        throw new LoginError(
          'LOGIN_TIMEOUT',
          result.closed
            ? 'Cửa sổ đăng nhập đã bị đóng trước khi hoàn tất. Chạy lại `npm run login`.'
            : 'Hết thời gian chờ đăng nhập thủ công. Chạy lại `npm run login` và đăng nhập trong cửa sổ Chrome.',
        );
      }
    }

    if (checkBoard) {
      await page
        .goto(config.listUrl, {
          waitUntil: 'domcontentloaded',
          timeout: config.navTimeoutMs,
        })
        .catch(() => {});
      await waitForApp(page, timeoutMs);
    }

    const cookies = await context.cookies();
    const tgc =
      cookies.find(
        (cookie) => cookie.name === 'TGC' && /(^|\.)sso\.ntu\.edu\.vn$/i.test(cookie.domain),
      )?.value || cookies.find((cookie) => cookie.name === 'TGC')?.value;

    if (!tgc) {
      throw new LoginError(
        'NO_TGC',
        'Đã đăng nhập nhưng không tìm thấy cookie TGC. Kiểm tra lại tài khoản hoặc đăng nhập thủ công.',
      );
    }

    await fs.mkdir(path.dirname(config.tgcFile), { recursive: true });
    await fs.writeFile(config.tgcFile, tgc, { encoding: 'utf8', mode: 0o600 });

    const cardCount = checkBoard ? await verifyBoard(page) : null;
    console.log(
      `Đã lưu TGC (${tgc.length} ký tự) vào ${path.relative(config.root, config.tgcFile)}.`,
    );
    if (checkBoard) console.log(`Bảng hoạt động: ${cardCount} thẻ.`);

    return { tgc, cardCount };
  } finally {
    if (context) await context.close().catch(() => {});
  }
}
