import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from './config.js';
import { isStoreConfigured, readJson, writeJson } from './store.js';

const LABELS_FILE = path.join(config.root, 'backend', 'data', 'audience-labels.json');
const LABELS_KEY = 'ntu:audience-labels:v1';

const DEFAULT_LABELS = {
  cohorts: {
    78452: 'Khóa 68',
    78453: 'Khóa 67',
    51159: 'Khóa 66',
    41770: 'Khóa 65',
    39921: 'Khóa 64',
    19034: 'Khóa 63',
  },
  faculties: {
    82065: 'Khoa Động lực và Ô tô',
    82070: 'Khoa Khoa học Thủy sản',
    82071: 'Khoa Nuôi trồng Thủy sản',
    82072: 'Khoa Công nghệ Sinh học',
    82073: 'Khoa Công nghệ Thực phẩm',
    82074: 'Khoa Kỹ thuật Hóa học và Môi trường',
  },
  majors: {},
};

const labels = {
  cohorts: { ...DEFAULT_LABELS.cohorts },
  faculties: { ...DEFAULT_LABELS.faculties },
  majors: { ...DEFAULT_LABELS.majors },
};

let loaded = false;
let saveTimer = null;

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

async function loadLabels() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = isStoreConfigured()
      ? await readJson(LABELS_KEY)
      : JSON.parse(await fs.readFile(LABELS_FILE, 'utf8'));
    for (const kind of Object.keys(labels)) {
      if (!isObject(raw?.[kind])) continue;
      for (const [id, label] of Object.entries(raw[kind])) {
        const key = String(id).trim();
        const value = String(label || '').trim();
        if (key && value) labels[kind][key] = value;
      }
    }
  } catch {
    // File chưa có: dùng bảng mặc định và ghi file ở lần học đầu tiên.
  }
}

function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    saveLabels().catch(() => {});
  }, 250);
}

async function saveLabels() {
  const payload = {};
  for (const kind of Object.keys(labels)) {
    payload[kind] = Object.fromEntries(
      Object.entries(labels[kind]).sort(([a], [b]) => a.localeCompare(b)),
    );
  }
  if (isStoreConfigured()) {
    await writeJson(LABELS_KEY, payload);
    return;
  }
  await fs.mkdir(path.dirname(LABELS_FILE), { recursive: true });
  await fs.writeFile(LABELS_FILE, JSON.stringify(payload, null, 2) + '\n', 'utf8');
}

export async function flushAudienceLabels() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  await saveLabels();
}

export async function initAudienceLabels() {
  await loadLabels();
  return labels;
}

export function getAudienceLabel(kind, id) {
  const key = String(id ?? '').trim();
  if (!key) return null;
  return labels[kind]?.[key] || null;
}

export function mapAudienceIds(ids, kind) {
  const seen = new Set();
  const result = [];
  for (const id of ids || []) {
    const label = getAudienceLabel(kind, id);
    if (label && !seen.has(label)) {
      seen.add(label);
      result.push(label);
    }
  }
  return result;
}

export function learnAudienceLabel(kind, id, label) {
  const key = String(id ?? '').trim();
  const value = String(label ?? '').replace(/\s+/g, ' ').trim();
  if (!key || !value || !labels[kind]) return;
  if (labels[kind][key] === value) return;
  labels[kind][key] = value;
  scheduleSave();
}

function normalizeList(value, kind, learn = false) {
  const seen = new Set();
  const result = [];
  for (const item of value || []) {
    const id = item && typeof item === 'object' ? item.id : null;
    const label = String(
      item && typeof item === 'object' ? item.label : item ?? '',
    ).replace(/\s+/g, ' ').trim();
    if (!label) continue;
    if (learn && id) learnAudienceLabel(kind, id, label);
    if (seen.has(label)) continue;
    seen.add(label);
    result.push(label);
  }
  return result;
}

export function normalizeAudience(audience) {
  if (!audience) return null;
  if (typeof audience === 'string') return audience.trim() || null;
  const normalized = {
    cohorts: normalizeList(audience.cohorts, 'cohorts', true),
    faculties: normalizeList(audience.faculties, 'faculties', true),
    majors: normalizeList(audience.majors, 'majors', true),
  };
  return normalized.cohorts.length ||
    normalized.faculties.length ||
    normalized.majors.length
    ? normalized
    : null;
}
