const QR_BASE = 'https://qr-ntu.connections.com.vn/';
const QR_PREFIX = 'hdnk';

function decodeComponent(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Accepts a raw base64 code, `hdnk<code>`, or a full qr-ntu URL.
 * Returns the original code plus its decoded kind/event id.
 */
export function normalizeEventCode(value) {
  let code = String(value || '').trim();
  if (!code) return null;

  if (/^https?:\/\//i.test(code)) {
    try {
      code = new URL(code).searchParams.get('hdnk') || '';
    } catch {
      return null;
    }
  } else if (code.includes('hdnk=')) {
    code = code.slice(code.indexOf('hdnk=') + 'hdnk='.length);
  }

  code = decodeComponent(code).replace(/\s+/g, '');
  if (code.startsWith(QR_PREFIX)) code = code.slice(QR_PREFIX.length);
  if (!code || !/^[A-Za-z0-9+/_-]+={0,2}$/.test(code)) return null;

  const padded = code
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(code.length / 4) * 4, '=');

  let decoded;
  try {
    decoded = Buffer.from(padded, 'base64').toString('utf8');
  } catch {
    return null;
  }

  const match = /^(in|out)(\d+)$/.exec(decoded);
  if (!match) return null;

  return {
    code,
    padded,
    kind: match[1] === 'out' ? 'checkout' : 'checkin',
    eventId: match[2],
    decoded,
  };
}

export function targetForCode(value) {
  const info = typeof value === 'string' ? normalizeEventCode(value) : value;
  if (!info) return '';
  return `${QR_BASE}?hdnk=${QR_PREFIX}${info.code}`;
}

/**
 * Finds an event title by matching the code encoded in its QR URLs.
 * The feed remains the source of truth; this does not trigger a scrape.
 */
export function findEventByCode(feed, value) {
  const info = typeof value === 'string' ? normalizeEventCode(value) : value;
  if (!info || !feed || !Array.isArray(feed.items)) return null;

  for (const item of feed.items) {
    const detail = item && item.detail ? item.detail : {};
    const candidates = [
      detail.checkinUrl,
      detail.checkoutUrl,
    ];
    for (const candidateUrl of candidates) {
      if (!candidateUrl) continue;
      const candidate = normalizeEventCode(candidateUrl);
      if (!candidate || candidate.padded !== info.padded) continue;
      return {
        title: item.title || detail.title || null,
        kind: candidate.kind,
        target: candidateUrl,
        eventId: candidate.eventId,
      };
    }
  }

  return null;
}
