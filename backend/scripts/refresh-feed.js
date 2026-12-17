import { config } from '../config.js';
import { flushAudienceLabels } from '../audience-labels.js';
import { getFeed, closeBrowser } from '../feed.js';
import { runLogin, LoginError } from '../login.js';
import { captureQueueAuth } from '../queue-capture.js';
import {
  isStoreConfigured,
  readStatus,
  writeFeed,
  writeQueueAuth,
  writeStatus,
} from '../store.js';

const startedAt = Date.now();
const AUTO_LOGIN_COOLDOWN_MS = 6 * 60 * 60 * 1000;
const COOLDOWN_CODES = new Set([
  'BAD_CREDENTIALS',
  'OTP_REQUIRED',
  'NO_CREDENTIALS',
]);
const LOGIN_CODES = new Set([
  'NO_FEED',
  'NO_CREDENTIALS',
  'BAD_CREDENTIALS',
  'OTP_REQUIRED',
  'LOGIN_TIMEOUT',
  'NO_TGC',
  'LOGIN_FAILED',
  'LOGIN_COOLDOWN',
]);

function errorCode(error) {
  if (error && typeof error.code === 'string') return error.code;
  return 'REFRESH_FAILED';
}

function needsLogin(code) {
  return LOGIN_CODES.has(code);
}

function hasCredentials() {
  return Boolean(config.username && config.password);
}

function cooldownActive(previous) {
  const at = Date.parse(previous && previous.autoLoginFailedAt ? previous.autoLoginFailedAt : '');
  return Number.isFinite(at) && Date.now() - at < AUTO_LOGIN_COOLDOWN_MS;
}

function failureStatus(error, previous, extra = {}) {
  const code = errorCode(error);
  const cooldownFailure =
    extra.autoLogin === 'failed' && COOLDOWN_CODES.has(code);
  const failedAt = cooldownFailure
    ? new Date().toISOString()
    : extra.autoLogin === 'ok'
      ? null
      : (previous && previous.autoLoginFailedAt) || null;

  return {
    ok: false,
    startedAt: new Date(startedAt).toISOString(),
    finishedAt: new Date().toISOString(),
    durationMs: Date.now() - startedAt,
    tgcConfigured: Boolean(config.tgc),
    store: isStoreConfigured() ? 'kv' : 'file',
    code,
    message: String(error && error.message ? error.message : error).slice(0, 500),
    needsLogin: needsLogin(code),
    autoLogin: extra.autoLogin || 'not-needed',
    autoLoginError: extra.autoLoginError
      ? String(extra.autoLoginError).slice(0, 300)
      : null,
    autoLoginFailedAt: failedAt,
    lastSuccessAt: previous && previous.lastSuccessAt ? previous.lastSuccessAt : null,
  };
}

async function main() {
  const previous = await readStatus().catch(() => null);
  let autoLogin = 'not-needed';
  let autoLoginError = null;

  try {
    let feed;

    // Ưu tiên đăng nhập bằng tài khoản. Không thử TGC trước để tránh phụ thuộc
    // vào cookie cũ; mỗi lần chạy chỉ lấy feed một lần sau khi đăng nhập.
    if (hasCredentials()) {
      if (cooldownActive(previous)) {
        autoLogin = 'skipped';
        throw new LoginError(
          'LOGIN_COOLDOWN',
          'Đăng nhập tự động đang tạm dừng 6 giờ sau lỗi gần nhất để tránh khóa tài khoản. Kiểm tra NTU_USERNAME/NTU_PASSWORD rồi chạy lại sau.',
        );
      }

      console.log('[refresh] Đăng nhập tài khoản NTU trước khi lấy feed...');
      await closeBrowser();

      try {
        const result = await runLogin({
          headless: true,
          allowManual: false,
          timeoutMs: Math.min(config.loginTimeoutMs, 180000),
          checkBoard: false,
        });
        config.tgc = result.tgc;
        autoLogin = 'ok';
      } catch (loginError) {
        autoLogin = 'failed';
        autoLoginError = String(
          loginError && loginError.message ? loginError.message : loginError,
        );
        throw loginError;
      }
    } else {
      // Tương thích ngược cho máy local đã có .tgc hoặc NTU_TGC.
      // Workflow GitHub Actions luôn có NTU_USERNAME/NTU_PASSWORD nên không đi nhánh này.
      console.log(
        '[refresh] NTU_USERNAME/NTU_PASSWORD chưa cấu hình; dùng TGC hiện có (nếu có).',
      );
    }

    feed = await getFeed({ force: true, ignoreThrottle: true });
    await flushAudienceLabels().catch((error) => {
      console.error('[refresh] label save failed:', error.message);
    });

    await writeFeed(feed);

    try {
      // Đóng context feed trước khi mở lại profile cho trang QR.
      await closeBrowser();
      const queueAuth = await captureQueueAuth(feed);
      await writeQueueAuth(queueAuth, config.queueAuthTtlSeconds);
      console.log(
        `[refresh] queue auth saved q=${queueAuth.queueId} tokenLen=${queueAuth.token.length}`,
      );
    } catch (queueError) {
      console.error(`[refresh] queue auth capture failed: ${queueError.message}`);
    }

    const status = {
      ok: true,
      startedAt: new Date(startedAt).toISOString(),
      finishedAt: new Date().toISOString(),
      durationMs: Date.now() - startedAt,
      tgcConfigured: Boolean(config.tgc),
      store: isStoreConfigured() ? 'kv' : 'file',
      count: feed.count,
      updatedAt: feed.updatedAt,
      lastSuccessAt: new Date().toISOString(),
      needsLogin: false,
      autoLogin,
      autoLoginError: null,
      autoLoginFailedAt: null,
    };
    await writeStatus(status);

    console.log(
      `[refresh] ok count=${feed.count} duration=${status.durationMs}ms store=${status.store} autoLogin=${autoLogin}`,
    );
  } catch (error) {
    const status = failureStatus(error, previous, { autoLogin, autoLoginError });
    await writeStatus(status).catch((writeError) => {
      console.error(`[refresh] status write failed: ${writeError.message}`);
    });
    console.error(
      `[refresh] failed code=${status.code} duration=${status.durationMs}ms autoLogin=${status.autoLogin}: ${status.message}`,
    );
    if (status.autoLoginError) {
      console.error(`[refresh] auto-login error: ${status.autoLoginError}`);
    }
    process.exitCode = 1;
  } finally {
    await closeBrowser();
  }
}

main().catch((error) => {
  console.error(`[refresh] fatal: ${error.message}`);
  process.exitCode = 1;
});
