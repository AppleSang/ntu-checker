# QR Code Event Lookup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make redirect QR links carry only the event code, decode check-in/check-out locally, look up the event title from the backend, remove the loading-screen snake, restore the logo aura, and make the redirect snake wrap at walls.

**Architecture:** A small shared event-code codec lives in `backend/event-code.js`; the backend exposes `GET /api/event?code=...` and searches the cached feed by deriving codes from each item's `checkinUrl`/`checkoutUrl`. The frontend generates `redirect.html?code=<base64>` links, the redirect page decodes `in`/`out`, reconstructs the QR target URL, and fetches only the title from the backend. The loading screen loses its snake; the redirect snake wraps at edges while self-collision still ends the game.

**Tech Stack:** Node.js 26, vanilla HTML/CSS/JS, Playwright for browser verification, PowerShell for zip/commit.

**Spec:** `docs/superpowers/specs/2026-12-04-ntu-dashboard-api-ui-design.md` plus the approved conversation design.

## Global Constraints

- Backend `/api/event?code=...` returns only the event title (JSON `{ "title": string | null }`).
- New QR links use `redirect.html?code=<base64>` and do not include `to`, `kind`, or `title`.
- Decode rule: base64 decodes to `in<id>` or `out<id>`; `in` means check-in, `out` means check-out.
- Target URL rule: `https://qr-ntu.connections.com.vn/?hdnk=hdnk<code>`.
- Loading screen must not contain a snake game.
- Loading logo aura must be visible in the default `ui-off` mode.
- Redirect snake wraps at walls; self-collision still ends the game.
- Do not commit `.profile`, `.env`, tokens, or storage state.

## Review Focus

- A code with missing base64 padding such as `aW43MzU1MDUy` must decode correctly.
- A code with `hdnk` prefix or a full QR URL must normalize to the same code.
- An unknown/expired event code must still redirect, with fallback title `Hoạt động NTU`.
- The backend title lookup must not trigger a background feed scrape or queue poll.
- Mobile redirect page must remain usable with a long event title.

---

### Task 1: Backend event-code lookup

**Files:**
- Create: `backend/event-code.js`
- Modify: `backend/server.js`
- Test: `research/debug/_event_code_test.mjs`

**Interfaces:**
- Produces: `normalizeEventCode(value) -> { code, padded, kind, eventId } | null`
- Produces: `findEventByCode(feed, code) -> { title, kind, target, eventId } | null`
- Produces: `targetForCode(code) -> string`
- Consumes: `getCachedFeed()` from `backend/feed.js`

- [ ] **Step 1: Write the failing test**

```js
import assert from 'node:assert/strict';
import { normalizeEventCode, findEventByCode, targetForCode } from '../../backend/event-code.js';

assert.equal(normalizeEventCode('b3V0NzMxNzU0Nw==').kind, 'checkout');
assert.equal(normalizeEventCode('b3V0NzMxNzU0Nw==').eventId, '7317547');
assert.equal(normalizeEventCode('aW43MzU1MDUy').kind, 'checkin');
assert.equal(normalizeEventCode('hdnkb3V0NzMxNzU0Nw==').code, 'b3V0NzMxNzU0Nw==');
assert.equal(
  normalizeEventCode('https://qr-ntu.connections.com.vn/?hdnk=hdnkb3V0NzMxNzU0Nw==').code,
  'b3V0NzMxNzU0Nw==',
);
const feed = {
  items: [{
    id: 'w5s4I3I',
    title: 'Tân Sinh viên CNOT đi tham quan doanh nghiệp',
    detail: { checkoutUrl: 'https://qr-ntu.connections.com.vn/?hdnk=hdnkb3V0NzMxNzU0Nw==' },
  }],
};
assert.equal(findEventByCode(feed, normalizeEventCode('b3V0NzMxNzU0Nw==')).title, 'Tân Sinh viên CNOT đi tham quan doanh nghiệp');
assert.equal(targetForCode('b3V0NzMxNzU0Nw=='), 'https://qr-ntu.connections.com.vn/?hdnk=hdnkb3V0NzMxNzU0Nw==');
console.log('event-code ok');
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node research/debug/_event_code_test.mjs`
Expected: FAIL because `backend/event-code.js` does not exist.

- [ ] **Step 3: Implement `backend/event-code.js`**

Implement base64 normalization, full-URL/`hdnk` prefix stripping, `in`/`out` decoding, target construction, and feed indexing over `detail.checkinUrl`/`detail.checkoutUrl`.

- [ ] **Step 4: Add `GET /api/event`**

In `backend/server.js`, parse `code`, call `normalizeEventCode`, return `202 {title:null}` while the feed is not cached, `200 {title}` when found, `404 {title:null}` when not found, and `400 {title:null}` for invalid codes. Add `/api/event` to the protected API list.

- [ ] **Step 5: Run test and syntax check**

Run: `node research/debug/_event_code_test.mjs`
Expected: `event-code ok`
Run: `node --check backend/event-code.js; node --check backend/server.js`
Expected: no output, exit 0.

- [ ] **Step 6: Commit backend**

Do not commit here; backend is zipped in Task 5.

### Task 2: Frontend QR generation uses code only

**Files:**
- Modify: `frontend/site/assets/app.js`
- Test: `research/debug/_qr_code_ui_test.mjs`

**Interfaces:**
- Produces: `redirectCodeFor(value) -> string`
- Produces: `redirectUrlFor(code) -> string`
- Consumes: `detail.checkinUrl`, `detail.checkoutUrl`

- [ ] **Step 1: Write the failing browser test**

Mock `/api/feed` with one item whose `detail.checkinUrl` is `https://qr-ntu.connections.com.vn/?hdnk=hdnkaW43MzU1MDUy` and `detail.checkoutUrl` is `https://qr-ntu.connections.com.vn/?hdnk=hdnkb3V0NzMxNzU0Nw==`. Assert each `.qr-tile` has `data-qr-link` matching `redirect.html?code=` and does not contain `to=`, `kind=`, or `title=`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node research/debug/_qr_code_ui_test.mjs`
Expected: FAIL because the link still contains `to=`.

- [ ] **Step 3: Implement code extraction and short link**

Add `redirectCodeFor` to read the `hdnk` query parameter and strip the `hdnk` prefix. Change `redirectUrlFor(code)` to set only the `code` query parameter. Update both call sites in `renderDetail` and `cardHtml`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node research/debug/_qr_code_ui_test.mjs`
Expected: PASS.

### Task 3: Redirect page decodes code and fetches title

**Files:**
- Modify: `frontend/site/assets/redirect.js`
- Test: `research/debug/_redirect_code_test.mjs`

**Interfaces:**
- Consumes: `GET /api/event?code=... -> { title }`
- Produces: `parseEventCode(value) -> { code, kind, eventId } | null`

- [ ] **Step 1: Write the failing browser test**

Mock `/api/event` to return `{ title: 'Tân Sinh viên CNOT đi tham quan doanh nghiệp' }` and `/api/queue` to return `{ ok: true, queue: '0/5/100' }`. Open `redirect.html?code=b3V0NzMxNzU0Nw==`. Assert the eyebrow is `Check-out`, the event title becomes the mocked title, and the page navigates to `https://qr-ntu.connections.com.vn/?hdnk=hdnkb3V0NzMxNzU0Nw==` once the queue reaches zero.

- [ ] **Step 2: Run test to verify it fails**

Run: `node research/debug/_redirect_code_test.mjs`
Expected: FAIL because the page currently requires `to=`.

- [ ] **Step 3: Implement decode + title fetch**

Remove the `to`/`title`/`kind` URL contract. Parse `code`, decode base64 with padding normalization, set `kind` from `in`/`out`, set `target` to the reconstructed QR URL, and fetch `/api/event?code=...` for the title. Retry on `202`; keep `Hoạt động NTU` as fallback. Update the event label and `document.title` when the title arrives.

- [ ] **Step 4: Run test to verify it passes**

Run: `node research/debug/_redirect_code_test.mjs`
Expected: PASS.

### Task 4: Loading screen cleanup, aura, and snake wrap

**Files:**
- Modify: `frontend/site/index.html`
- Modify: `frontend/site/assets/styles.css`
- Modify: `frontend/site/assets/app.js`
- Modify: `frontend/site/assets/redirect.js`
- Delete: `frontend/site/assets/loading-snake.js`
- Test: `research/debug/_loading_aura_test.mjs`

**Interfaces:**
- Consumes: existing `.loading-logo::before` aura.
- Produces: redirect snake wrap behavior.

- [ ] **Step 1: Write the failing browser test**

Open `index.html` and assert there is no `#loadingSnakeCanvas`, no `loading-snake` element, and `getComputedStyle(document.querySelector('.loading-logo'), '::before').display !== 'none'` in the default `ui-off` mode. Open `redirect.html?code=b3V0NzMxNzU0Nw==`, start the snake, drive it upward, and assert the game does not end at the wall and the head appears at the opposite edge.

- [ ] **Step 2: Run test to verify it fails**

Run: `node research/debug/_loading_aura_test.mjs`
Expected: FAIL because the loading snake exists and the aura is hidden by `html.ui-off`.

- [ ] **Step 3: Implement cleanup and wrap**

Remove the loading-snake markup, script tag, `window.NTULoadingSnake.stop()` call, loading-snake CSS, and `loading-snake.js`. Remove `.loading-logo::before` from the `html.ui-off` hide list. Change the redirect snake tick to wrap coordinates with modulo while keeping self-collision `endGame()`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node research/debug/_loading_aura_test.mjs`
Expected: PASS.

### Task 5: Package, verify, commit frontend

**Files:**
- Create: `dist/ntu-backend.zip`
- Modify: `README.md`
- Commit: `frontend/site`

- [ ] **Step 1: Update README**

Document `/api/event?code=...`, the `redirect.html?code=` QR format, the loading-screen removal, and the snake wrap behavior.

- [ ] **Step 2: Run full checks**

Run: `node --check` on all backend and frontend JS; run the three debug tests; verify no conflict markers.

- [ ] **Step 3: Zip backend**

Create `dist/ntu-backend.zip` containing `package.json`, `package-lock.json`, `.env.example`, `README.md`, and the full `backend/` source including `event-code.js`, excluding `.env`, `.profile`, `node_modules`, `.cache`, and nested zips.

- [ ] **Step 4: Commit and push frontend**

Run `git -C frontend/site status`, `git add`, `git commit -m "Use event code in redirect QR"`, and `git push origin main`. Verify `git ls-remote` and the Pages asset.
