# NTU Dashboard API/UI Implementation Plan

> **For agentic workers:** Use `executing-plans` (native) for this plan. Steps use checkbox syntax.

**Goal:** Tách backend API-only khỏi frontend static; thêm warm-up/loading, CORS allow-list, queue footer, multi-teacher, audience-label tự học, và các chỉnh UI đã chốt.

**Architecture:** `backend` chỉ trả JSON, proxy ảnh, poll queue phía server. `frontend` là static site, gọi API qua `frontend/config.js`. Queue join/leave mỗi 10 giây, luôn leave trong `finally`; lỗi thì frontend ẩn.

**Tech Stack:** Node 26, `node:http`, Playwright, vanilla JS/CSS.

**Spec:** `docs/superpowers/specs/2026-12-04-ntu-dashboard-api-ui-design.md`

## Global Constraints
- Không hardcode token; dùng `.env`.
- Allow-list: localhost/127.0.0.1 mọi port + `https://applesang.github.io`; origin khác trả đúng `Tại sao bạn lại lại làm thế với tôi?`.
- UI mặc định `ui-off`; giữ nguyên warning trước khi bật hiệu ứng.
- Mobile 360/390 không tràn ngang.

## Tasks
- [ ] **Task 1: Audience labels + multi-teacher**
  - Tạo `backend/audience-labels.js`, `backend/data/audience-labels.json`.
  - `readAudience` trả `{id,label}`; `readTeacher` trả mảng GV.
  - `detail.teachers` + giữ `detail.teacher` tương thích.
  - Test: `node --check backend/feed.js`; warm-up thấy file labels.
- [ ] **Task 2: Queue module**
  - Tạo `backend/queue.js`; `getQueueStatus`, `startQueuePolling`, `stopQueuePolling`.
  - Join → lấy qID → leave; serialize; lỗi ẩn.
  - `.env.example` + `.env` local.
- [ ] **Task 3: API-only server**
  - `backend/server.js`: CORS, request logs, `/api/queue`, `/api/status`, warm-up, bỏ static.
  - `/api/feed` trả 202 loading khi chưa có cache.
  - Tạo `backend/scripts/serve-frontend.js`; cập nhật scripts/README.
- [ ] **Task 4: Frontend API + loading + queue**
  - Tạo `frontend/config.js`; đổi asset/fetch sang relative; `apiUrl`/`imageUrl`.
  - `load()` poll 202; queue footer 10 giây, lỗi ẩn; mobile.
- [ ] **Task 5: UI chỉnh sửa**
  - Bỏ card “Đối tượng”, detail “Danh mục”, note eligibility.
  - Icon arrow-in/out; QR modal title = event; teacher cùng hàng, nhiều GV.
- [ ] **Task 6: Verify**
  - `node --check`; chạy backend + frontend; API CORS tests; UI desktop/mobile screenshots; queue hide on bad token.

## Review Focus
- Queue join succeeds but leave fails → không join chồng; thử leave lại trước chu kỳ sau.
- Fetch từ GitHub Pages tới localhost → CORS + preflight; ảnh thumb phải prefix API base.
- Cache cũ chỉ có `teacher` object/string → UI vẫn render.
- 202 loading không bị `finally` ẩn màn hình chờ.
- Mobile footer dài “Hàng chờ: 0/10/100” không đè “Made with”.
