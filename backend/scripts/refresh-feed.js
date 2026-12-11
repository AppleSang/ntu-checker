import { config } from '../config.js';
import { getFeed, closeBrowser, FeedError } from '../feed.js';
import { runLogin } from '../login.js';
import {
  isStoreConfigured,
  readStatus,
  writeFeed,
  writeStatus,
} from '../store.js';

const startedAt = Date.now();
const AUTO_LOGIN_COOLDOWN_MS = 6 * 60 * 60 * 1000;
const LOGIN_CODES = new Set([
  'NO_FEED',
  'NO_CREDENTIALS',
  'BAD_CREDENTIALS',
  'OTP_REQUIRED',
  'LOGIN_TIMEOUT',
  'NO_TGC',
  'LOGIN_FAILED',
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

function isAuthFailure(error) {
  if (!(error instanceof FeedError)) return false;
  if (error.code === 'NO_FEED') return true;
  return /Phiên đăng nhập|đăng nhập|TGC|SSO/i.test(String(error.message || ''));
}

function failureStatus(error, previous, extra = {}) {
  const code = errorCode(error);
  const failedAt =
    extra.autoLogin === 'failed'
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

    try {
      feed = await getFeed({ force: true });
    } catch (error) {
      if (!isAuthFailure(error)) throw error;

      if (!hasCredentials()) {
        console.log('[refresh] auto-login skipped: NTU_USERNAME/NTU_PASSWORD chưa được cấu hình');
        autoLogin = 'skipped';
        throw error;
      }

      if (cooldownActive(previous)) {
        autoLogin = 'skipped';
        throw error;
      }

      console.log('[refresh] Phiên TGC hết hạn; thử đăng nhập tự động...');
      await closeBrowser();

      try {
        const result = await runLogin({
          headless: true,
          allowManual: false,
          timeoutMs: Math.min(config.loginTimeoutMs, 180000),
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

      feed = await getFeed({ force: true, ignoreThrottle: true });
    }

    await writeFeed(feed);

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
