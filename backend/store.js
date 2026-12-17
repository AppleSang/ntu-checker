import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { config } from './config.js';

const VALUE_PREFIX = 'gz1:';
const FEED_KEY = process.env.STORE_FEED_KEY || 'ntu:feed';
const STATUS_KEY = process.env.STORE_STATUS_KEY || 'ntu:status';
const QUEUE_AUTH_KEY = process.env.STORE_QUEUE_KEY || 'ntu:queue-auth';
const REQUEST_TIMEOUT_MS = 10000;

function restUrl() {
  return String(
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '',
  ).replace(/\/+$/, '');
}

function restToken() {
  return String(
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '',
  ).trim();
}

export function isStoreConfigured() {
  return Boolean(restUrl() && restToken());
}

async function command(args) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(restUrl(), {
      method: 'POST',
      signal: controller.signal,
      headers: {
        authorization: `Bearer ${restToken()}`,
        'content-type': 'application/json',
        'cache-control': 'no-cache',
      },
      body: JSON.stringify(args),
    });
    if (!response.ok) {
      throw new Error(`KV HTTP ${response.status}`);
    }
    const data = await response.json();
    if (data && data.error) throw new Error(`KV ${data.error}`);
    return data ? data.result : null;
  } finally {
    clearTimeout(timer);
  }
}

function encode(value) {
  const json = Buffer.from(JSON.stringify(value), 'utf8');
  return VALUE_PREFIX + zlib.gzipSync(json).toString('base64');
}

function decode(raw) {
  if (typeof raw !== 'string') return raw;
  if (!raw.startsWith(VALUE_PREFIX)) return JSON.parse(raw);
  const buffer = Buffer.from(raw.slice(VALUE_PREFIX.length), 'base64');
  return JSON.parse(zlib.gunzipSync(buffer).toString('utf8'));
}

function localFile(key) {
  const safe = key.replace(/[^a-z0-9._-]/gi, '_');
  return path.join(config.root, '.cache', 'store', `${safe}.json`);
}

const localCounters = new Map();

export async function incr(key, ttlSeconds) {
  if (isStoreConfigured()) {
    const count = Number(await command(['INCR', key]));
    await command(['EXPIRE', key, Math.max(1, Math.floor(ttlSeconds))]);
    return count;
  }

  const now = Date.now();
  const entry = localCounters.get(key);
  if (!entry || entry.expires <= now) {
    localCounters.set(key, { count: 1, expires: now + ttlSeconds * 1000 });
    return 1;
  }
  entry.count += 1;
  return entry.count;
}

export async function readJson(key) {
  if (isStoreConfigured()) {
    const raw = await command(['GET', key]);
    return raw == null ? null : decode(raw);
  }

  try {
    return JSON.parse(await fs.readFile(localFile(key), 'utf8'));
  } catch {
    return null;
  }
}

export async function writeJson(key, value, ttlSeconds) {
  if (isStoreConfigured()) {
    const args = ['SET', key, encode(value)];
    if (ttlSeconds) args.push('EX', Math.max(1, Math.floor(ttlSeconds)));
    await command(args);
    return;
  }

  const file = localFile(key);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(value, null, 2), 'utf8');
}

export function readFeed() {
  return readJson(FEED_KEY);
}

export function writeFeed(feed) {
  return writeJson(FEED_KEY, feed);
}

export function readStatus() {
  return readJson(STATUS_KEY);
}

export function writeStatus(status) {
  return writeJson(STATUS_KEY, status);
}

export function readQueueAuth() {
  return readJson(QUEUE_AUTH_KEY);
}

export function writeQueueAuth(auth, ttlSeconds) {
  return writeJson(QUEUE_AUTH_KEY, auth, ttlSeconds);
}
