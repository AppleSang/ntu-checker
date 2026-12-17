import { config } from './config.js';
import { readQueueAuth } from './store.js';

const QUEUE_ORIGIN = 'https://qr-ntu.connections.com.vn';
const REQUEST_TIMEOUT_MS = 8000;
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/160.0.0.0 Safari/537.36';

let _status = {
  ok: false,
  hidden: true,
  queue: null,
  updatedAt: null,
};
let _inflight = null;
let _pendingQid = null;
let _disabledLogged = false;

function warn(...args) {
  console.warn('[queue]', ...args);
}

function error(...args) {
  console.error('[queue]', ...args);
}

function normalizeToken(value) {
  return String(value || '').replace(/^Bearer\s+/i, '').trim();
}

async function loadQueueAuth() {
  try {
    const stored = await readQueueAuth();
    const queueId = String(stored?.queueId || '').trim();
    const token = normalizeToken(stored?.token);
    if (queueId && token) return { queueId, token };
  } catch (error) {
    warn(`không đọc được queue auth từ store: ${error.message}`);
  }
  if (config.queueToken && config.queueId) {
    return {
      queueId: String(config.queueId).trim(),
      token: normalizeToken(config.queueToken),
    };
  }
  return null;
}

async function callQueue(payload, auth) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(config.queueApiUrl, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        accept: 'application/json',
        'accept-language': 'vi-VN,vi;q=0.9,en;q=0.8',
        authorization: `Bearer ${auth.token}`,
        'cache-control': 'no-cache',
        'content-type': 'text/plain;charset=UTF-8',
        origin: QUEUE_ORIGIN,
        pragma: 'no-cache',
        referer: `${QUEUE_ORIGIN}/`,
        priority: 'u=1, i',
        'sec-ch-ua': '"Chromium";v="160", "Google Chrome";v="160", "Not)A;Brand";v="99"',
        'sec-ch-ua-mobile': '?0',
        'sec-ch-ua-platform': '"Windows"',
        'sec-fetch-dest': 'empty',
        'sec-fetch-mode': 'cors',
        'sec-fetch-site': 'cross-site',
        'user-agent': USER_AGENT,
      },
      body: JSON.stringify({ d: payload, e: {} }),
    });
    const text = await response.text();
    let data = null;
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${text.slice(0, 120)}`);
    }
    if (!data || data.ok === false) {
      throw new Error(data?.error || 'queue request failed');
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

async function leaveQueue(qid, auth) {
  const data = await callQueue(
    {
      act: 'leave',
      q: auth.queueId,
      qID: qid,
    },
    auth,
  );
  return typeof data.queue === 'string' ? data.queue : null;
}

export async function refreshQueue() {
  const auth = await loadQueueAuth();
  if (!auth) {
    if (!_disabledLogged) {
      _disabledLogged = true;
      warn('disabled (chưa có queue token trong store hoặc QUEUE_TOKEN/QUEUE_ID)');
    }
    _status = { ok: false, hidden: true, queue: null, updatedAt: Date.now() };
    return _status;
  }
  _disabledLogged = false;
  if (_inflight) return _inflight;

  _inflight = (async () => {
    const startedAt = Date.now();
    try {
      if (_pendingQid) {
        try {
          const queue = await leaveQueue(_pendingQid, auth);
          _pendingQid = null;
          _status = { ok: true, hidden: false, queue, updatedAt: Date.now() };
          warn(`leave-retry ${Date.now() - startedAt}ms queue=${queue}`);
          return _status;
        } catch (error) {
          _status = { ok: false, hidden: true, queue: null, updatedAt: Date.now() };
          error(`leave-retry failed: ${error.message}`);
          return _status;
        }
      }

      const joined = await callQueue(
        {
          act: 'join',
          q: auth.queueId,
        },
        auth,
      );
      const qid = joined.qID;
      if (!qid) throw new Error('join không trả qID');
      _pendingQid = qid;
      warn(`join ${Date.now() - startedAt}ms qID=${qid} queue=${joined.queue || '?'}`);

      try {
        const queue = await leaveQueue(qid, auth);
        _pendingQid = null;
        _status = { ok: true, hidden: false, queue, updatedAt: Date.now() };
        warn(`leave ${Date.now() - startedAt}ms queue=${queue}`);
      } catch (error) {
        _status = { ok: false, hidden: true, queue: null, updatedAt: Date.now() };
        error(`leave failed: ${error.message} (sẽ thử lại)`);
      }
      return _status;
    } catch (error) {
      _status = { ok: false, hidden: true, queue: null, updatedAt: Date.now() };
      error(`poll failed ${Date.now() - startedAt}ms: ${error.message}`);
      return _status;
    } finally {
      _inflight = null;
    }
  })();

  return _inflight;
}

export function getQueueStatus() {
  return _status;
}

export async function stopQueue() {
  if (_inflight) {
    await _inflight.catch(() => {});
  }
  if (_pendingQid) {
    const auth = await loadQueueAuth();
    if (!auth) return;
    try {
      await leaveQueue(_pendingQid, auth);
      _pendingQid = null;
    } catch (error) {
      error(`shutdown leave failed: ${error.message}`);
    }
  }
}
