# NTU Dashboard: API-first UI refresh, queue footer, audience labels

## Intent
Make the dashboard feel like a clean personal tool: frontend owns all presentation,
backend only serves JSON and image proxy. Add a live queue footer, make teacher and
audience data complete, and keep mobile usable.

## Goals
- Remove card audience row, popup "Danh mục" row, and "Không thuộc đối tượng tham gia" note.
- Check-in arrow-in green, check-out arrow-out red.
- QR modal title is the event name; kind remains a small eyebrow.
- Teacher rows show name + phone/email on one line; multiple teachers supported.
- Backend auto-learns audience labels by DOM id and persists them; no manual full-list paste.
- Backend is API-only: `/api/feed`, `/api/queue`, `/api/thumb`, `/api/health`.
- Allow only localhost/127.0.0.1 and `https://applesang.github.io`; other origins get
  the exact text `Tại sao bạn lại lại làm thế với tôi?`.
- Warm feed on startup; `202 {status:"loading"}` until ready, detailed request/feed logs.
- Queue footer polls join+leave every 10s; display returned queue value; hide on any error.
- Mobile footer and controls fit without horizontal overflow.

## Non-goals
- No admin/queue status endpoint; no attempt to bypass NTU permissions.
- No permanent queue membership; join is immediately followed by leave.
- No full faculty enumeration from an admin source; labels are learned from visible events.

## Approaches considered
1. **API-only backend + static frontend (chosen).** Clean separation, GitHub Pages-ready,
   CORS configurable. Requires a tiny static dev server and API base config.
2. Keep backend serving frontend HTML. Less work, but couples deployment and violates
   “frontend owns UI”.
3. Client-side scraping from browser. Rejected: credentials and session would live in
   the browser, CORS/security worse.

## Design
### Frontend
- `frontend/config.js` exposes `window.NTU_CONFIG.apiBase`, default
  `http://127.0.0.1:12345`; user edits one line for public deployment.
- Use relative asset paths (`assets/...`, `vendor/...`, `tip.txt`, `feed.json`) so
  GitHub Pages project paths work. API/thumbnail URLs go through `apiBase`.
- `fetchFeed` loop: if `202 loading`, keep loading screen and retry every 1.5s; on success
  render; on error show error/fallback.
- Queue poll every 10s via `/api/queue`; render `Hàng chờ: <value>` in footer left;
  `hidden` on `ok:false`/network failure.
- Detail teacher block: heading once, then a `.teacher-row` per teacher; contacts inline.
- QR card/detail buttons use arrow-in/arrow-out icons with green/red classes.
- Remove card audience row, detail category row, eligibility note.
- Keep popup audience chips unchanged.
- Mobile: footer grid wraps safely; queue text truncates, controls remain one line.

### Backend
- `backend/server.js`: API router only; remove static serving. Add CORS, request logging,
  `/api/queue`, health without profile path.
- Allowlist: no Origin (curl/health) allowed; localhost/127.0.0.1 any port; exact
  `https://applesang.github.io`. Denied origins: 403 text exact phrase.
- `backend/feed.js`: export warmup/status functions; normalize `teachers` array while
  keeping `teacher` compatibility; persist audience id→label map to
  `backend/data/audience-labels.json`; log label additions.
- `backend/queue.js`: serialized poller (join then leave in `finally`), 10s interval,
  8s timeout, token/id from env. `GET /api/queue` returns latest `{ok,queue,updatedAt}`
  or `{ok:false}`. Never log token. Any failure hides UI.
- `backend/scripts/serve-frontend.js`: static server for `frontend/` on port 5500 (no deps).
- `.env.example` documents `QUEUE_ID`, `QUEUE_TOKEN`, `QUEUE_POLL_MS`, `API_PORT`.

## Failure behavior
- Feed not ready: 202 loading; frontend keeps overlay and polls.
- Scrape/detail error: existing board/static fallback remains.
- Queue error/401/timeout: `ok:false`; footer hidden, no toast spam.
- Thumb proxy failure: existing fallback image.

## Security
- Queue bearer token only in `.env` (ignored by git), never bundled in frontend.
- CORS allowlist enforced on JSON APIs; no wildcard.
- Request logs omit authorization and token values.
