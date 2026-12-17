import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envPath = path.join(root, '.env');

if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envPath);
}

const tgcFile = path.resolve(root, process.env.TGC_FILE || '.tgc');

function readTgcFile() {
  try {
    return fs.readFileSync(tgcFile, 'utf8').trim();
  } catch {
    return '';
  }
}

function bool(value, fallback) {
  if (value === undefined || value === '') return fallback;
  return String(value).toLowerCase() !== 'false';
}

export const config = {
  root,
  port: Number(process.env.PORT || 12345),
  host: process.env.HOST || '0.0.0.0',
  listUrl:
    process.env.LIST_URL ||
    'https://ntu.connections.vn/t/390/Bang-quan-tri-thong-tin-HDNK?tab=khonggian',
  casBase: process.env.CAS_BASE || 'https://sso.ntu.edu.vn',
  username: String(process.env.NTU_USERNAME || '').trim(),
  password: String(process.env.NTU_PASSWORD || ''),
  tgc: String(process.env.NTU_TGC || process.env.TGC || readTgcFile()).trim(),
  tgcFile,
  loginTimeoutMs: Number(process.env.LOGIN_TIMEOUT_MS || 10 * 60 * 1000),
  loginHeadless: bool(process.env.LOGIN_HEADLESS, bool(process.env.HEADLESS, false)),
  allowedOrigins: String(process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean),
  cacheTtlMs: Number(process.env.CACHE_TTL_MS || 5 * 60 * 1000),
  refreshIntervalMs: Number(process.env.REFRESH_INTERVAL_MS || 60 * 60 * 1000),
  headless: bool(process.env.HEADLESS, true),
  channel: process.env.CHROME_CHANNEL || 'chrome',
  userAgent:
    process.env.USER_AGENT ||
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',
  profileDir: path.resolve(root, process.env.PROFILE_DIR || '.profile'),
  navTimeoutMs: Number(process.env.NAV_TIMEOUT_MS || 45000),
  publicDir: path.join(root, 'frontend', 'site'),
  frontendPort: Number(process.env.FRONTEND_PORT || 8080),
  queueApiUrl:
    process.env.QUEUE_API_URL ||
    'https://queue.connections.vn/api/web/access/queue',
  queueToken: String(process.env.QUEUE_TOKEN || '').trim(),
  queueId: String(process.env.QUEUE_ID || '').trim(),
  // MSSV dùng khi scraper vào trang QR để lấy token queue; có thể override bằng QUEUE_MSSV.
  queueMssv: String(process.env.QUEUE_MSSV || '68132819').trim(),
  queueAuthTtlSeconds: Number(process.env.QUEUE_AUTH_TTL_SECONDS || 6 * 60 * 60),
};
