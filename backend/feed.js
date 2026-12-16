import { chromium } from 'playwright-core';
import { config } from './config.js';
import { casLoginUrl } from './cas.js';
import {
  initAudienceLabels,
  mapAudienceIds,
  normalizeAudience,
} from './audience-labels.js';

export class FeedError extends Error {
  constructor(code, message, status = 502) {
    super(message);
    this.name = 'FeedError';
    this.code = code;
    this.status = status;
  }
}

const CARD_SELECTOR = 'a[href^="/s/"] div.fwb.fs12';
const BOARD_SELECTOR = '#khungBảng';
const BOARD_CARD_SELECTOR = `${BOARD_SELECTOR} a[href^="/s/"]`;
const LOGIN_SELECTOR = 'input[type="password"]';
const BOARD_TABLE_HASH = 'dae87a436c205e1faa24d8040f096cce';
const DETAIL_CONCURRENCY = Math.max(
  1,
  Math.min(4, Number(process.env.DETAIL_CONCURRENCY) || 3),
);

let _context = null;
let _launching = null;

async function getContext() {
  if (_context) return _context;
  if (_launching) return _launching;

  _launching = (async () => {
    const context = await chromium.launchPersistentContext(config.profileDir, {
      channel: config.channel,
      headless: config.headless,
      viewport: { width: 1280, height: 900 },
      locale: 'vi-VN',
      timezoneId: 'Asia/Ho_Chi_Minh',
      userAgent: config.userAgent,
      args: ['--disable-blink-features=AutomationControlled'],
    });
    _context = context;
    context.on('close', () => {
      _context = null;
      _launching = null;
    });
    return context;
  })();

  try {
    return await _launching;
  } catch (error) {
    _launching = null;
    throw new FeedError(
      'BROWSER_LAUNCH',
      `Không mở được Chrome: ${error.message}`,
    );
  }
}

export async function closeBrowser() {
  if (_context) {
    const context = _context;
    _context = null;
    _launching = null;
    await context.close().catch(() => {});
  }
}

function normalizeUrl(href, base) {
  try {
    return new URL(href, base).toString();
  } catch {
    return null;
  }
}

function classifyStatus(badge) {
  if (/Đang diễn ra/i.test(badge)) return 'live';
  if (/Còn\s+\d+\s+ngày/i.test(badge)) return 'upcoming';
  if (/Hết hạn|Đã kết thúc|Đã diễn ra/i.test(badge)) return 'ended';
  return 'unknown';
}

function daysLeft(badge) {
  const match = /Còn\s+(\d+)\s+ngày/i.exec(badge);
  if (!match) return null;
  return Number(match[1]);
}

async function isLoggedIn(page) {
  return page
    .evaluate(() => {
      try {
        return (
          typeof tôi !== 'undefined' &&
          typeof tôi.đãĐăngNhập === 'function' &&
          Boolean(tôi.đãĐăngNhập())
        );
      } catch {
        return false;
      }
    })
    .catch(() => false);
}

async function injectTgc(context) {
  if (!config.tgc) return false;
  let domain = 'sso.ntu.edu.vn';
  try {
    domain = new URL(config.casBase).hostname;
  } catch {}
  await context.addCookies([
    {
      name: 'TGC',
      value: config.tgc,
      domain,
      path: '/cas',
      httpOnly: true,
      secure: true,
      sameSite: 'None',
    },
  ]);
  return true;
}

async function waitForLoggedIn(page, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const state = await page
      .evaluate(() => {
        let loggedIn = false;
        try {
          loggedIn =
            typeof tôi !== 'undefined' &&
            typeof tôi.đãĐăngNhập === 'function' &&
            Boolean(tôi.đãĐăngNhập());
        } catch {}
        return {
          loggedIn,
          password: Boolean(document.querySelector('input[type="password"]')),
          host: location.host,
        };
      })
      .catch(() => null);

    if (state && state.loggedIn) return true;
    if (state && state.password && state.host === new URL(config.casBase).hostname) {
      return false;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return false;
}

async function silentSso(context, page) {
  if (!(await injectTgc(context))) return false;

  const startedAt = Date.now();
  await page
    .goto(casLoginUrl(), {
      waitUntil: 'domcontentloaded',
      timeout: config.navTimeoutMs,
    })
    .catch((error) => {
      if (process.env.FEED_TIMING === '1') {
        const message = String(error.message || error).replace(/ticket=[^&\s]+/gi, 'ticket=<redacted>');
        console.error(`[feed] CAS navigation: ${message}`);
      }
    });

  const ok = await waitForLoggedIn(page, 60000);
  if (process.env.FEED_TIMING === '1') {
    console.error(`[feed] silent-sso ${Date.now() - startedAt}ms ok=${ok}`);
  }
  return ok;
}

async function assertLoggedIn(page) {
  if (await isLoggedIn(page)) return;
  throw new FeedError(
    'NO_FEED',
    config.tgc
      ? 'Phiên đăng nhập SSO đã hết hạn. Cập nhật TGC hoặc chạy `npm run login` rồi thử lại.'
      : 'Chưa đăng nhập hoặc phiên đã hết hạn. Chạy `npm run login` rồi thử lại.',
    409,
  );
}

async function scrapeCards(page, scope = BOARD_CARD_SELECTOR) {
  return page.evaluate((scopeSel) => {
    const anchors = Array.from(document.querySelectorAll(scopeSel));
    const seen = new Set();
    const cards = [];

    for (const anchor of anchors) {
      const href = anchor.getAttribute('href') || '';
      const titleEl = anchor.querySelector('div.fwb.fs12');
      if (!titleEl) continue;
      const clone = titleEl.cloneNode(true);
      clone.querySelectorAll('o.iIcon').forEach((node) => node.remove());
      const title = (clone.textContent || '').replace(/\s+/g, ' ').trim();
      if (!title) continue;
      if (seen.has(href)) continue;
      seen.add(href);

      const badge = (
        anchor.querySelector('div.w40')?.textContent || ''
      ).trim();

      let thumb = '';
      const bgEl = anchor.querySelector('div[style*="background-image"]');
      if (bgEl) {
        const style = bgEl.getAttribute('style') || '';
        const match = /background-image\s*:\s*url\((['"]?)(.*?)\1\)/.exec(style);
        if (match) thumb = match[2];
      }

      const registered = Array.from(anchor.querySelectorAll('o.iIcon')).some(
        (icon) => (icon.textContent || '').trim() === 'check_circle',
      );

      cards.push({ href, title, badge, thumb, registered });
    }
    return cards;
  }, scope);
}

function parseTimeRange(text) {
  if (!text) return null;
  const match = /(\d{1,2}:\d{2}),\s*(\d{2}\/\d{2}\/\d{4})\s*(?:→|->|–|-)\s*(\d{1,2}:\d{2}),\s*(\d{2}\/\d{2}\/\d{4})/.exec(
    text,
  );
  if (!match) return null;
  return {
    start: `${match[1]}, ${match[2]}`,
    end: `${match[3]}, ${match[4]}`,
    startTime: match[1],
    endTime: match[3],
  };
}

function parseVietnamTime(value) {
  const match =
    /(\d{1,2}):(\d{2})(?::(\d{2}))?,?\s*(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(
      String(value || ''),
    );
  if (!match) return null;
  const [hour, minute, second = 0, day, month, year] = match
    .slice(1)
    .map((part) => Number(part || 0));
  if (
    hour > 23 ||
    minute > 59 ||
    second > 59 ||
    day < 1 ||
    day > 31 ||
    month < 1 ||
    month > 12
  ) {
    return null;
  }
  const pad = (part) => String(part).padStart(2, '0');
  const timestamp = Date.parse(
    `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}:${pad(second)}+07:00`,
  );
  return Number.isFinite(timestamp) ? timestamp : null;
}

const EVENT_END_GRACE_MS = 20 * 60 * 1000;

export function hasEnded(item, now = Date.now()) {
  if (!item) return true;
  const end = parseVietnamTime(item.detail?.timeRange?.end);
  if (end === null) return item.status === 'ended';
  if (item.status === 'ended' && end > now) return true;
  return end + EVENT_END_GRACE_MS <= now;
}

function decodeHtml(value) {
  const entities = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: ' ',
  };
  return String(value || '')
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity) => {
      if (entity[0] === '#') {
        const code =
          entity[1].toLowerCase() === 'x'
            ? Number.parseInt(entity.slice(2), 16)
            : Number.parseInt(entity.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : match;
      }
      return entities[entity.toLowerCase()] ?? match;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function decodeEntities(value) {
  const entities = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: ' ',
  };
  return String(value || '').replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity) => {
    if (entity[0] === '#') {
      const code =
        entity[1].toLowerCase() === 'x'
          ? Number.parseInt(entity.slice(2), 16)
          : Number.parseInt(entity.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    return entities[entity.toLowerCase()] ?? match;
  });
}

function htmlToText(value) {
  if (value == null) return null;
  const raw = String(value);
  if (!/[<>&]/.test(raw)) return raw.trim() || null;
  const text = decodeEntities(
    raw
      .replace(/<\s*br\s*\/?>/gi, '\n')
      .replace(/<\s*\/\s*(?:p|div|li|ul|ol|h[1-6]|tr)\s*>/gi, '\n')
      .replace(/<\s*li[^>]*>/gi, '- ')
      .replace(/<[^>]*>/g, ''),
  )
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return text || null;
}

function parseJsonField(value) {
  if (value == null || value === '') return null;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(String(value));
  } catch {
    return null;
  }
}

function teacherFromBoard(row) {
  const raw = parseJsonField(row['4776199']);
  const entries = Array.isArray(raw) ? raw : raw ? [raw] : [];
  let phone = null;
  let email = null;
  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') continue;
    if (!phone && entry['sốDT']) phone = String(entry['sốDT']).trim() || null;
    if (!email && entry['emailPhụTrách']) {
      email = String(entry['emailPhụTrách']).trim() || null;
    }
  }
  return phone || email ? { name: null, phone, email } : null;
}

function audienceFromBoard(row) {
  const raw = parseJsonField(row['4758434']);
  const entry = Array.isArray(raw) ? raw[0] : raw;
  if (!entry || typeof entry !== 'object') return null;
  const ids = (value) => {
    if (Array.isArray(value)) return value;
    if (value && Array.isArray(value['ị'])) return value['ị'];
    return [];
  };
  const cohorts = mapAudienceIds(ids(entry['khóa']), 'cohorts');
  const faculties = mapAudienceIds(ids(entry['khoaNè']), 'faculties');
  const majors = mapAudienceIds(ids(entry['ngành']), 'majors');
  return cohorts.length || faculties.length || majors.length
    ? { cohorts, faculties, majors }
    : null;
}

function toTeacherList(value) {
  if (!value) return [];
  const list = Array.isArray(value) ? value : [value];
  return list
    .map((item) => {
      if (typeof item === 'string') {
        const name = item.trim();
        return name ? { name, phone: null, email: null } : null;
      }
      if (!item || typeof item !== 'object') return null;
      const teacher = {
        name: String(item.name || '').trim() || null,
        phone: String(item.phone || '').trim() || null,
        email: String(item.email || '').trim() || null,
      };
      return teacher.name || teacher.phone || teacher.email ? teacher : null;
    })
    .filter(Boolean);
}

function mergeTeachers(primary, fallback) {
  const first = toTeacherList(primary);
  const second = toTeacherList(fallback);
  if (!first.length) return second.length ? second : null;
  const merged = first.map((teacher, index) => ({
    name: teacher.name || second[index]?.name || null,
    phone: teacher.phone || second[index]?.phone || null,
    email: teacher.email || second[index]?.email || null,
  }));
  for (let index = first.length; index < second.length; index += 1) {
    merged.push(second[index]);
  }
  return merged;
}

function mergeAudience(primary, fallback) {
  const pick = (key) =>
    primary?.[key]?.length ? primary[key] : fallback?.[key] || [];
  const audience = {
    cohorts: pick('cohorts'),
    faculties: pick('faculties'),
    majors: pick('majors'),
  };
  return audience.cohorts.length ||
    audience.faculties.length ||
    audience.majors.length
    ? audience
    : null;
}

function mergeDetail(pageDetail, boardDetail) {
  if (!pageDetail) return boardDetail;
  if (!boardDetail) return pageDetail;
  const unlimited =
    pageDetail.unlimitedParticipants ||
    pageDetail.participants === '∞' ||
    boardDetail.unlimitedParticipants;
  const participants = unlimited
    ? '∞'
    : pageDetail.participants || boardDetail.participants || null;
  const maxParticipants = unlimited
    ? null
    : pageDetail.maxParticipants || boardDetail.maxParticipants || null;
  const teachers = mergeTeachers(
    pageDetail.teachers || pageDetail.teacher,
    boardDetail.teachers || boardDetail.teacher,
  );
  return {
    ...boardDetail,
    ...pageDetail,
    title: pageDetail.title || boardDetail.title,
    category: pageDetail.category || boardDetail.category,
    eligibility: pageDetail.eligibility || boardDetail.eligibility,
    format: pageDetail.format || boardDetail.format,
    timeRange: pageDetail.timeRange || boardDetail.timeRange,
    registrationWindow:
      pageDetail.registrationWindow || boardDetail.registrationWindow,
    registrationDeadline:
      pageDetail.registrationDeadline || boardDetail.registrationDeadline,
    participants,
    maxParticipants,
    location: pageDetail.location || boardDetail.location,
    unit: pageDetail.unit || boardDetail.unit,
    description: pageDetail.description || boardDetail.description,
    teachers,
    teacher: teachers?.[0] || null,
    audience: mergeAudience(pageDetail.audience, boardDetail.audience),
    points: pageDetail.points || boardDetail.points,
    mandatory: pageDetail.mandatory || boardDetail.mandatory,
    unlimitedParticipants: Boolean(unlimited),
    checkinUrl: boardDetail.checkinUrl || pageDetail.checkinUrl || null,
    checkoutUrl: boardDetail.checkoutUrl || pageDetail.checkoutUrl || null,
  };
}

function dateParts(seconds) {
  const value = Number(seconds);
  if (!Number.isFinite(value) || value <= 0) return null;
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(value * 1000));
  const get = (type) => parts.find((part) => part.type === type)?.value;
  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour'),
    minute: get('minute'),
    second: get('second'),
  };
}

function formatClock(seconds) {
  const parts = dateParts(seconds);
  return parts ? `${parts.hour}:${parts.minute}` : null;
}

function formatDateTime(seconds) {
  const parts = dateParts(seconds);
  return parts
    ? `${parts.hour}:${parts.minute}, ${parts.day}/${parts.month}/${parts.year}`
    : null;
}

function formatDeadline(seconds) {
  const parts = dateParts(seconds);
  return parts
    ? `${parts.hour}:${parts.minute}:${parts.second} ${parts.day}/${parts.month}/${parts.year}`
    : null;
}

function detailFromBoard(row, card) {
  const start = row['3841079'];
  const end = row['3841080'];
  const registrationStart = row['3855493'];
  const registrationEnd = row['3841089'];
  const maxParticipants = row['3841077']
    ? String(row['3841077']).trim()
    : null;
  const pointsValue = row['3841078'] ? String(row['3841078']).trim() : '';
  const startLabel = formatDateTime(start);
  const endLabel = formatDateTime(end);
  const teacher = teacherFromBoard(row);

  return {
    title: decodeHtml(row['3841073']) || card.title || null,
    category: null,
    eligibility: null,
    format: null,
    timeRange:
      startLabel && endLabel
        ? {
            start: startLabel,
            end: endLabel,
            startTime: formatClock(start),
            endTime: formatClock(end),
          }
        : null,
    registrationWindow:
      registrationStart && registrationEnd
        ? `${formatDateTime(registrationStart)} → ${formatDateTime(registrationEnd)}`
        : null,
    registrationDeadline: registrationEnd
      ? formatDeadline(registrationEnd)
      : null,
    participants: maxParticipants ? null : '∞',
    maxParticipants,
    location: row['3841087'] ? String(row['3841087']).trim() : null,
    unit: null,
    description:
      htmlToText(row['3858182']) || htmlToText(row['3858181']) || null,
    teachers: teacher ? [teacher] : null,
    teacher,
    audience: audienceFromBoard(row),
    points: pointsValue ? `${pointsValue} điểm` : null,
    mandatory: row['3841076'] ? 'Bắt buộc' : 'Không bắt buộc',
    unlimitedParticipants: !maxParticipants,
    checkinUrl: row['3841085'] || null,
    checkoutUrl: row['3841086'] || null,
  };
}

function parseDetail({
  title,
  rows = {},
  benefits = {},
  chips = [],
  deadlineText = '',
  teachers = null,
  teacher = null,
  audience = null,
  description = null,
}) {
  const clean = (value) => {
    const trimmed = (value || '').trim();
    return trimmed || null;
  };
  const row = (label) => clean(rows[label]);
  const teacherList = toTeacherList(teachers || teacher);

  const chipList = chips.map((chip) => clean(chip)).filter(Boolean);
  const eligibility =
    chipList.find((chip) => /thuộc đối tượng tham gia/i.test(chip)) || null;
  const category =
    chipList.find(
      (chip) =>
        !/thuộc đối tượng tham gia|quan tâm|đăng ký$/i.test(chip) &&
        !/^[•\s]*chat$/i.test(chip),
    ) || null;

  const deadline = /trước\s+(\d{1,2}:\d{2}(?::\d{2})?)\s+(\d{2}\/\d{2}\/\d{4})/.exec(
    deadlineText,
  );

  const participants = row('Số lượng tham gia:');
  const maxParticipants = row('Số lượng tối đa:');

  return {
    title: clean(title),
    category,
    eligibility,
    format: row('Hình thức:'),
    timeRange: parseTimeRange(row('Thời gian diễn ra:')),
    registrationWindow: row('Thời gian đăng ký:'),
    registrationDeadline: deadline
      ? `${deadline[1]} ${deadline[2]}`
      : null,
    participants,
    maxParticipants,
    location: row('Địa điểm:'),
    unit: row('Đơn vị tổ chức:'),
    teachers: teacherList.length ? teacherList : null,
    teacher: teacherList[0] || null,
    audience: normalizeAudience(audience),
    description:
      typeof description === 'string' ? description.trim() || null : null,
    points: clean(benefits['Điểm tích lũy']),
    mandatory: clean(benefits['Tính chất']),
    unlimitedParticipants: participants === '∞',
  };
}

async function closeTips(page) {
  await page.keyboard.press('Escape').catch(() => {});
  await page
    .evaluate(() => {
      document.querySelectorAll('.iTip .iTip-close').forEach((node) => node.click());
    })
    .catch(() => {});
  await page.waitForTimeout(150);
}

async function readTeacher(page) {
  const debug = (...args) => {
    if (process.env.FEED_TIMING === '1') console.error('[feed] teacher', ...args);
  };
  const triggerSelector = '[y="GV phụ trách:"] .bấmĐc';
  let trigger = page.locator(triggerSelector).first();
  if ((await trigger.count()) === 0) {
    await page.waitForSelector(triggerSelector, { timeout: 7000 }).catch(() => {});
    trigger = page.locator(triggerSelector).first();
  }
  if ((await trigger.count()) === 0) {
    debug('no trigger');
    return null;
  }
  try {
    await trigger.click({ timeout: 5000 });
    debug('clicked');
    await page
      .waitForFunction(
        () => {
          const tips = Array.from(document.querySelectorAll('.iTip'));
          const isVisible = (node) =>
            Boolean(node.offsetWidth || node.offsetHeight || node.getClientRects().length);
          const tip = tips.find(
            (node) => isVisible(node) && node.querySelector('#gvPhụTrách'),
          );
          return Boolean(
            tip && (tip.querySelector('#gvPhụTrách')?.textContent || '').trim(),
          );
        },
        { timeout: 5000 },
      )
      .catch(() => {});
    const teachers = await page.evaluate(() => {
      const tips = Array.from(document.querySelectorAll('.iTip'));
      const isVisible = (node) => Boolean(node.offsetWidth || node.offsetHeight || node.getClientRects().length);
      const tip =
        tips.find((node) => node.querySelector('[id="gvPhụTrách"]') && isVisible(node)) ||
        tips.find((node) => node.querySelector('[id="gvPhụTrách"]'));
      if (!tip) return [];
      const clean = (value) =>
        (value || '').replace(/\s+/g, ' ').trim() || null;
      const values = (id) =>
        Array.from(tip.querySelectorAll(`[id="${id}"]`)).map((node) =>
          clean(node.textContent),
        );
      const names = values('gvPhụTrách');
      const phones = values('sốDT');
      const emails = values('emailPhụTrách');
      if (names.length) {
        return names.map((name, index) => ({
          name,
          phone: phones[index] || null,
          email: emails[index] || null,
        }));
      }
      if (phones.length || emails.length) {
        return [{ name: null, phone: phones[0] || null, email: emails[0] || null }];
      }
      return [];
    });
    debug('read', JSON.stringify(teachers));
    return Array.isArray(teachers) && teachers.length ? teachers : null;
  } catch (error) {
    debug('error', error.message);
    return null;
  } finally {
    await closeTips(page);
  }
}

async function readAudience(page) {
  const triggerSelector = '[y="Đối tượng tham gia:"] .bấmĐc';
  let trigger = page.locator(triggerSelector).first();
  if ((await trigger.count()) === 0) {
    await page.waitForSelector(triggerSelector, { timeout: 7000 }).catch(() => {});
    trigger = page.locator(triggerSelector).first();
  }
  if ((await trigger.count()) === 0) return null;
  try {
    await trigger.click({ timeout: 5000 });
    await page
      .waitForFunction(
        () => {
          const tips = Array.from(document.querySelectorAll('.iTip'));
          const isVisible = (node) =>
            Boolean(node.offsetWidth || node.offsetHeight || node.getClientRects().length);
          const hasAudience = (node) => node.querySelector('#khóa, #khoaNè, #ngành');
          const tip = tips.find((node) => isVisible(node) && hasAudience(node));
          return Boolean(tip && tip.querySelectorAll('n').length);
        },
        { timeout: 5000 },
      )
      .catch(() => {});
    const audience = await page.evaluate(() => {
      const tips = Array.from(document.querySelectorAll('.iTip'));
      const isVisible = (node) => Boolean(node.offsetWidth || node.offsetHeight || node.getClientRects().length);
      const hasAudience = (node) => node.querySelector('#khóa, #khoaNè, #ngành');
      const tip = tips.find((node) => hasAudience(node) && isVisible(node)) || tips.find(hasAudience);
      if (!tip) return null;
      const collect = (containerId) => {
        const container = tip.querySelector(`[id="${containerId}"]`);
        if (!container) return [];
        const seen = new Set();
        const values = [];
        for (const node of container.querySelectorAll('n')) {
          const label = (node.textContent || '').replace(/\s+/g, ' ').trim();
          if (!label) continue;
          const id = (node.getAttribute('id') || '').trim() || null;
          const key = id || label;
          if (seen.has(key)) continue;
          seen.add(key);
          values.push({ id, label });
        }
        return values;
      };
      const cohorts = collect('khóa');
      const faculties = collect('khoaNè');
      const majors = collect('ngành');
      return cohorts.length || faculties.length || majors.length
        ? { cohorts, faculties, majors }
        : null;
    });
    return audience;
  } catch {
    return null;
  } finally {
    await closeTips(page);
  }
}

async function scrapeDetail(context, href) {
  const page = await context.newPage();
  if (process.env.FEED_TIMING === '1') {
    page.on('response', (res) => {
      const target = res.url();
      if (!target.includes('/api/')) return;
      console.error(`[feed] detail-net ${res.status()} ${target}`);
    });
  }
  try {
    await page.goto(config.listUrl, {
      waitUntil: 'domcontentloaded',
      timeout: config.navTimeoutMs,
    });
    await page
      .waitForFunction(() => typeof tôi !== 'undefined', {
        timeout: config.navTimeoutMs,
      })
      .catch(() => {});

    const selector = `a[href="${href.replace(/"/g, '\\"')}"]`;
    let anchor = page.locator(selector).first();
    if ((await anchor.count()) === 0) {
      await page
        .waitForSelector('[id="hđnk"]', { timeout: config.navTimeoutMs })
        .catch(() => {});
      await page.locator('[id="hđnk"]').click({ timeout: 10000 }).catch(() => {});
      await page
        .waitForSelector(BOARD_SELECTOR, { timeout: config.navTimeoutMs })
        .catch(() => {});
      await page
        .waitForSelector(BOARD_CARD_SELECTOR, { timeout: config.navTimeoutMs })
        .catch(() => {});
      anchor = page.locator(selector).first();
    }
    if ((await anchor.count()) === 0) return null;
    await anchor.click({ timeout: 15000 });

    await page
      .waitForSelector('[y="GV phụ trách:"]', { timeout: config.navTimeoutMs })
      .catch(() => {});
    await page
      .waitForFunction(
        () => {
          const title = document.querySelector('span.fwb.fs15');
          const rows = document.querySelectorAll('[y]');
          return Boolean(
            title && title.textContent.trim() && rows.length >= 4,
          );
        },
        { timeout: config.navTimeoutMs },
      )
      .catch(() => {});
    await page.waitForTimeout(600);

    const info = await page.evaluate(() => {
      const stripIcons = (node) => {
        const clone = node.cloneNode(true);
        clone.querySelectorAll('o.iIcon').forEach((icon) => icon.remove());
        return (clone.textContent || '').replace(/\s+/g, ' ').trim();
      };

      const rows = {};
      for (const el of document.querySelectorAll('[y]')) {
        const label = (el.getAttribute('y') || '').trim();
        if (!label) continue;
        rows[label] = stripIcons(el);
      }

      const maxEl = document.querySelector('[y="Số lượng tham gia:"] c[z]');
      if (maxEl) {
        rows['Số lượng tối đa:'] = (maxEl.getAttribute('z') || '')
          .replace(/^\//, '')
          .trim();
      }

      const benefits = {};
      for (const el of document.querySelectorAll('div.fwb')) {
        const key = (el.textContent || '').trim();
        if (key === 'Tính chất' || key === 'Điểm tích lũy') {
          benefits[key] = (el.nextElementSibling?.textContent || '').trim();
        }
      }

      const chips = Array.from(document.querySelectorAll('div.bóng'))
        .map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim())
        .filter((text) => text && text.length <= 60 && !text.includes('\n'));

      const text = document.body.innerText || '';
      const deadlineLine =
        (text.split(/\r?\n/).find((line) =>
          /Sinh viên cần đăng ký tham gia/i.test(line),
        ) || '');

      const panel = Array.from(document.querySelectorAll('div.col-md-7')).find(
        (el) => {
          const head = el.querySelector('div.fs15');
          return head && /Thông tin Hoạt động/i.test(head.textContent || '');
        },
      );
      const descriptionBox = panel?.querySelector(
        'div[class*="cuộnĐc"], div[class*="cuộnNày"], div.h300',
      );
      const description = (descriptionBox?.innerText || '')
        .replace(/\r\n?/g, '\n')
        .trim();

      return {
        title:
          (document.querySelector('span.fwb.fs15')?.textContent || '').trim(),
        rows,
        benefits,
        chips,
        deadlineText: deadlineLine,
        description,
      };
    });

    const teachers = await readTeacher(page);
    const audience = await readAudience(page);
    return parseDetail({ ...info, teachers, audience });
  } catch {
    return null;
  } finally {
    await page.close().catch(() => {});
  }
}

async function mapLimit(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await worker(items[index], index);
    }
  });
  await Promise.all(runners);
  return results;
}

async function scrapeAll() {
  const timing = process.env.FEED_TIMING === '1';
  const startedAt = Date.now();
  await initAudienceLabels();
  const context = await getContext();
  const page = await context.newPage();
  let cards;
  const qrById = new Map();
  const boardRows = new Map();
  let resolveBoardRows;
  let boardRowsSettled = false;
  const boardRowsReady = new Promise((resolve) => {
    resolveBoardRows = resolve;
  });
  const settleBoardRows = () => {
    if (boardRowsSettled) return;
    boardRowsSettled = true;
    resolveBoardRows();
  };

  page.on('response', async (res) => {
    try {
      if (!res.url().includes('/api/v1/33/')) return;
      const text = await res.text();
      if (!text.includes(BOARD_TABLE_HASH)) return;
      const data = JSON.parse(text);
      if (!data || typeof data !== 'object') return;
      for (const key of Object.keys(data)) {
        if (!key.startsWith(`${BOARD_TABLE_HASH}.`)) continue;
        const val = data[key];
        if (!val || typeof val !== 'object') continue;
        const id = val._id || key.slice(BOARD_TABLE_HASH.length + 1);
        if (!id) continue;
        boardRows.set(id, val);
        const entry = {};
        if (val['3841085']) entry.checkin = val['3841085'];
        if (val['3841086']) entry.checkout = val['3841086'];
        if (entry.checkin || entry.checkout) qrById.set(id, entry);
      }
      if (boardRows.size > 0) settleBoardRows();
    } catch {}
  });

  try {
    await page.goto(config.listUrl, {
      waitUntil: 'domcontentloaded',
      timeout: config.navTimeoutMs,
    });
    if (timing) console.error(`[feed] goto ${Date.now() - startedAt}ms`);

    await page
      .waitForFunction(() => typeof tôi !== 'undefined', {
        timeout: config.navTimeoutMs,
      })
      .catch(() => {});
    if (timing) console.error(`[feed] app-ready ${Date.now() - startedAt}ms`);

    let loggedIn = await isLoggedIn(page);
    if (!loggedIn && timing) console.error(`[feed] guest ${Date.now() - startedAt}ms`);

    if (!loggedIn && config.tgc) {
      loggedIn = await silentSso(context, page);
      if (timing) console.error(`[feed] auth ${Date.now() - startedAt}ms (${loggedIn})`);
      if (loggedIn) {
        // CAS trả về URL sạch không có ?tab=khonggian; mở lại đúng trang bảng tin.
        await page.goto(config.listUrl, {
          waitUntil: 'domcontentloaded',
          timeout: config.navTimeoutMs,
        });
        await page
          .waitForFunction(() => typeof tôi !== 'undefined', {
            timeout: config.navTimeoutMs,
          })
          .catch(() => {});
        // Sau khi mở lại trang sạch, xác nhận phiên vẫn đăng nhập trước khi scrape.
        loggedIn = await waitForLoggedIn(page, 15000);
      }
    }

    if (!loggedIn) await assertLoggedIn(page);
    if (timing) console.error(`[feed] auth ${Date.now() - startedAt}ms`);

    const boardCardCount = () =>
      page.evaluate(() => document.querySelectorAll('#khungBảng a[href^="/s/"]').length);

    let inBoard = await boardCardCount();
    if (timing) console.error(`[feed] board-count ${Date.now() - startedAt}ms (${inBoard})`);
    if (inBoard === 0) {
      await page.waitForSelector('[id="hđnk"]', { timeout: config.navTimeoutMs }).catch(() => {});
      if (timing) console.error(`[feed] board-tab ${Date.now() - startedAt}ms`);
      await page.locator('[id="hđnk"]').click({ timeout: 10000 }).catch(() => {});
      await page.waitForSelector(BOARD_SELECTOR, { timeout: config.navTimeoutMs }).catch(() => {});
      if (timing) console.error(`[feed] board-open ${Date.now() - startedAt}ms`);
      await page.waitForSelector(BOARD_CARD_SELECTOR, { timeout: config.navTimeoutMs }).catch(() => {});
      if (timing) console.error(`[feed] board-cards ${Date.now() - startedAt}ms`);
      inBoard = await boardCardCount();
    }

    if (inBoard > 0) {
      const boardWaitMs = Math.min(15000, config.navTimeoutMs);
      await Promise.race([
        boardRowsReady,
        new Promise((resolve) => setTimeout(resolve, boardWaitMs)),
      ]);
      if (timing) {
        console.error(
          `[feed] board-rows ${Date.now() - startedAt}ms (${boardRows.size})`,
        );
      }
      if (boardRows.size === 0) {
        console.error('[feed] board API rows chưa sẵn sàng, dùng dữ liệu DOM.');
      }
    }

    const emptyFeed = await page.evaluate(() =>
      /Hoạt động phù hợp/.test(document.body.innerText || ''),
    );

    if (inBoard > 0) {
      cards = await scrapeCards(page, BOARD_CARD_SELECTOR);
    } else {
      cards = await scrapeCards(page, 'a[href^="/s/"]');
      if (cards.length === 0 && !emptyFeed) {
        throw new FeedError(
          'NO_FEED',
          'Không mở được danh sách hoạt động (phiên đăng nhập có thể đã hết hạn).',
          409,
        );
      }
    }
  } catch (error) {
    if (error instanceof FeedError) throw error;
    throw new FeedError('SCRAPE_FAILED', `Không đọc được danh sách: ${error.message}`);
  } finally {
    await page.close().catch(() => {});
  }

  if (timing) console.error(`[feed] list ${Date.now() - startedAt}ms, cards ${cards.length}`);

  const base = config.listUrl;
  const sourceCounts = { merge: 0, detail: 0, board: 0, miss: 0 };
  const details = await mapLimit(cards, DETAIL_CONCURRENCY, async (card, index) => {
    const detailStartedAt = Date.now();
    const url = normalizeUrl(card.href, base);
    const idMatch = /\/s\/([^/]+)/.exec(card.href);
    const id = idMatch ? idMatch[1] : card.href;
    const row = boardRows.get(id);
    const boardDetail = row ? detailFromBoard(row, card) : null;
    let pageDetail = null;
    for (let attempt = 0; attempt < 2 && !pageDetail; attempt += 1) {
      pageDetail = await scrapeDetail(context, card.href);
    }
    const detail = mergeDetail(pageDetail, boardDetail);
    let source = 'miss';
    if (pageDetail && boardDetail) source = 'merge';
    else if (pageDetail) source = 'detail';
    else if (boardDetail) source = 'board';
    sourceCounts[source] += 1;
    if (detail) {
      const qr = qrById.get(id);
      if (qr) {
        if (qr.checkin && !detail.checkinUrl) detail.checkinUrl = qr.checkin;
        if (qr.checkout && !detail.checkoutUrl) detail.checkoutUrl = qr.checkout;
      }
    }
    if (timing) {
      console.error(
        `[feed] detail ${index} ${Date.now() - detailStartedAt}ms ${source} ${card.href}`,
      );
    }
    return { url, detail };
  });
  if (timing) {
    console.error(
      `[feed] details done ${Date.now() - startedAt}ms (merge ${sourceCounts.merge}, detail ${sourceCounts.detail}, board ${sourceCounts.board}, miss ${sourceCounts.miss})`,
    );
  }

  const allItems = cards.map((card, index) => {
    const { url, detail } = details[index];
    const idMatch = /\/s\/([^/]+)/.exec(card.href);
    return {
      id: idMatch ? idMatch[1] : card.href,
      title: card.title,
      url,
      thumbnail: card.thumb || null,
      badge: card.badge || null,
      status: classifyStatus(card.badge),
      daysLeft: daysLeft(card.badge),
      registered: card.registered,
      detail,
    };
  });
  const filteredAt = Date.now();
  const items = allItems.filter((item) => !hasEnded(item, filteredAt));
  if (timing && items.length !== allItems.length) {
    console.error(
      `[feed] removed ${allItems.length - items.length}/${allItems.length} expired events`,
    );
  }

  return {
    updatedAt: new Date().toISOString(),
    source: config.listUrl,
    count: items.length,
    items,
  };
}

let _cache = { data: null, at: 0 };
let _inflight = null;
let _lastForceAt = 0;
const FORCE_THROTTLE_MS = 20000;

export function getCachedFeed() {
  return _cache.data || null;
}

export function isFeedWarming() {
  return Boolean(_inflight);
}

export function isCacheFresh() {
  return Boolean(_cache.data && Date.now() - _cache.at < config.cacheTtlMs);
}

export function warmUpFeed() {
  if (_cache.data) return Promise.resolve({ ..._cache.data, cached: true });
  return getFeed();
}

export async function getFeed({ force = false, ignoreThrottle = false } = {}) {
  const now = Date.now();

  if (force) {
    if (!ignoreThrottle && now - _lastForceAt < FORCE_THROTTLE_MS) {
      throw new FeedError(
        'RATE_LIMIT',
        'Vui lòng đợi vài giây trước khi làm mới lại.',
        429,
      );
    }
    _lastForceAt = now;
  } else if (_cache.data && now - _cache.at < config.cacheTtlMs) {
    return { ..._cache.data, cached: true };
  }

  if (_inflight) return _inflight;

  _inflight = (async () => {
    try {
      const data = await scrapeAll();
      _cache = { data, at: Date.now() };
      return { ...data, cached: false };
    } finally {
      _inflight = null;
    }
  })();

  return _inflight;
}
