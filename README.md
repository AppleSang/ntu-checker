# NTU Event

Trang xem hoạt động ngoại khóa (HDNK) NTU theo dạng chỉ đọc, lấy dữ liệu từ cổng trường bằng Playwright.

## Kiến trúc

Bản production dùng **Vercel + GitHub Actions + Upstash Redis**:

```
GitHub Actions (cron 1 giờ)
  └─ Playwright + NTU_USERNAME/NTU_PASSWORD → CAS login → scrape feed
       └─ ghi JSON vào Upstash Redis

Vercel
  ├─ frontend tĩnh (frontend/site)
  └─ /api/* serverless, đọc feed/status từ Upstash
```

- Vercel **không chạy Chromium**. API chỉ đọc dữ liệu đã được GitHub Actions ghi vào Redis.
- GitHub Actions là nơi duy nhất scrape dữ liệu, đăng nhập tài khoản mỗi giờ bằng secrets `NTU_USERNAME`/`NTU_PASSWORD`.
- Local vẫn chạy được bằng Node server + Playwright; có thể dùng tài khoản hoặc TGC có sẵn.

Luồng đăng nhập đã kiểm chứng:

1. Mở trang HDNK để tạo phiên khách (`sID`).
2. Mở `/cas/login?service=...`: tự điền `NTU_USERNAME`/`NTU_PASSWORD`, hoặc inject cookie `TGC` có sẵn.
3. CAS trả ticket, app đổi ticket lấy phiên đăng nhập mới.
4. Chờ `tôi.đãĐăngNhập()` trả `true`, sau đó mở tab `hđnk` và scrape.

Không dùng `sID`/`aID` để kiểm tra đăng nhập: khách cũng có hai giá trị này. API HDNK còn yêu cầu header `Authorization: Bearer` do SPA tự sinh, nên không thể thay Playwright bằng HTTP thuần.

## Cấu trúc

```
backend/
  server.js             HTTP API local + warm-up + CORS + proxy ảnh
  feed.js               Scraper, silent SSO, cache feed
  store.js              Upstash/Vercel KV REST + file fallback
  media.js              Proxy/thumbnail dùng chung local và Vercel
  event-code.js         Giải mã code QR, tra tên sự kiện
  queue.js              Join/leave hàng chờ theo request /api/queue
  audience-labels.js    Tự học ID khoá/khoa từ popup đối tượng
  data/                 audience-labels.json (có thể sửa tay)
  config.js             Cấu hình từ biến môi trường
  scripts/login.js      Đăng nhập SSO, ghi TGC vào .tgc
  scripts/refresh-feed.js  Scrape một lần, ghi feed/status vào store
  scripts/serve-frontend.js  Static server khi dev
api/[...path].js        Vercel serverless API
.github/workflows/      Cron refresh feed
frontend/site/          Frontend tĩnh
research/debug/         Script probe/debug (không cần cho chạy thật)
```

## Chạy local

```powershell
npm install
# Tự điền form CAS nếu .env có NTU_USERNAME/NTU_PASSWORD;
# nếu không, lệnh mở Chrome để đăng nhập thủ công.
npm run login
npm start            # API + warm-up tại http://127.0.0.1:12345
npm run frontend     # static frontend tại http://127.0.0.1:8080
```

`npm run login` ghi cookie TGC vào `.tgc` (đã gitignore) rồi đóng trình duyệt. Không thể dựa vào `.profile/` sau khi đóng Chrome vì TGC và sID là session cookie và bị xoá. Backend tự đọc `.tgc` nếu chưa có `NTU_TGC`. Khi phiên hết hạn, chạy lại `npm run login`.

Để tự động đăng nhập, thêm vào `.env` (không commit):

```dotenv
NTU_USERNAME=...
NTU_PASSWORD=...
```

Nếu tài khoản có OTP/2FA, script sẽ dừng ở bước nhập mã và chờ bạn nhập trong cửa sổ Chrome. Headless không thể nhập OTP; khi đó dùng đăng nhập thủ công.

Khi chạy `npm run refresh` với `NTU_USERNAME`/`NTU_PASSWORD`, script luôn đăng nhập tài khoản trước rồi mới lấy feed đúng một lần; không thử TGC trước.

Có thể đặt thẳng TGC vào `.env` nếu muốn:

```powershell
npm run login
# copy nội dung .tgc vào NTU_TGC trong .env (không commit)
```

Nếu đã điền `NTU_TGC` trong `.env`, mỗi lần đăng nhập lại nhớ cập nhật giá trị mới hoặc xoá dòng đó để backend dùng `.tgc`. `NTU_TGC` được ưu tiên hơn file.

`npm run login` chỉ in đường dẫn và độ dài, không in giá trị cookie. Dừng `npm start` trước khi chạy để tránh khoá profile. `npm run login` là bước `prestart` của `npm start`; dùng `npm run start:api` nếu muốn bỏ qua đăng nhập tự động.

Cấu hình local nằm trong `.env` (xem `.env.example`): `PORT`, `LIST_URL`, `PROFILE_DIR`, `HEADLESS`, `LOGIN_HEADLESS`, `LOGIN_TIMEOUT_MS`, `NTU_TGC`, `NTU_USERNAME`, `NTU_PASSWORD`, `QUEUE_TOKEN`, `QUEUE_ID`, `GEMINI_API_KEY`... Backend tự làm mới feed mỗi 1 giờ (`REFRESH_INTERVAL_MS`, mặc định `3600000`) và xoá sự kiện đã hết hạn quá 20 phút; frontend cũng giữ sự kiện thêm 20 phút sau giờ kết thúc rồi mới bỏ theo thời gian thực.

> **Bảo mật:** không dán mật khẩu, TGC, cookie hoặc token vào chat, issue, commit hay log. `.env`, `.tgc` và `.profile*` đã nằm trong `.gitignore`.

Frontend đọc API từ `frontend/site/assets/config.js`:

- Local/file → `http://127.0.0.1:12345`.
- Vercel hoặc domain riêng → cùng origin (`''`), gọi `/api/...`.
- GitHub Pages → backend công khai cũ (có thể đổi bằng `?api=` trên URL).

## Triển khai Vercel + GitHub Actions

### 0. Chuẩn bị một repo GitHub duy nhất

Root của dự án hiện chưa phải Git repo, còn `frontend/site` là một Git repo riêng. Nếu `git init` ở root ngay, Git sẽ coi `frontend/site` là submodule và Vercel sẽ không có file frontend. Cần gộp trước:

```powershell
# Giữ lại repo frontend cũ để backup, không xoá
Move-Item frontend/site/.git "$env:USERPROFILE\NTU-Event-frontend-git-backup"

git init
git add .
git commit -m "NTU Event: Vercel + GitHub Actions"
git branch -M main
git remote add origin https://github.com/<tài-khoản>/<repo>.git
git push -u origin main
```

Kiểm tra `git status` trước khi commit: không được thấy `.env`, `.tgc`, `.profile/`, `.cache/` hay `node_modules/`. Nếu vẫn muốn cập nhật GitHub Pages cũ, push thay đổi frontend lên repo `NTU-Event` trước khi move `.git`, hoặc restore backup sau.

Nếu không muốn move `.git`, có thể tạo một thư mục root mới, copy toàn bộ file (trừ `frontend/site/.git`) rồi `git init` ở đó.

### 1. Tạo Upstash Redis

Tạo database Upstash (hoặc Vercel KV) và lấy:

- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`

Hai giá trị này phải giống nhau ở **GitHub Actions** và **Vercel**. Mặc định dùng key `ntu:feed` và `ntu:status`; có thể đổi bằng `STORE_FEED_KEY`, `STORE_STATUS_KEY`.

### 2. Tạo GitHub secrets cho tài khoản

Trong GitHub repo → **Settings → Secrets and variables → Actions**, thêm:

- `NTU_USERNAME`
- `NTU_PASSWORD`
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`

Workflow hiện tại không đọc `NTU_TGC`; secret này chỉ còn dùng cho local/backend khi không cấu hình tài khoản. Không commit `.env`, `.tgc`, `.profile/` hay bất kỳ token nào.

### 3. Cấu hình Vercel

Import repo vào Vercel. Cấu hình đã có trong `vercel.json`:

- Output directory: `frontend/site`
- API: `api/[...path].js`
- Region: `sin1`

Thêm Environment Variables cho Vercel:

- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`
- `QUEUE_TOKEN`, `QUEUE_ID` — nếu muốn footer hàng chờ hoạt động
- `ALLOWED_ORIGINS` — thêm origin phụ nếu dùng custom domain/Cloudflare (cách nhau bằng dấu phẩy). Mặc định đã cho GitHub Pages và `ntu-checker-delta.vercel.app`.
- `GEMINI_API_KEY` — bật trợ lý hỏi đáp ở góc dưới phải. Chỉ đặt trên Vercel; đổi model chính bằng `GEMINI_MODEL` (mặc định `gemini-3.5-flash-lite`), tự chuyển sang `gemini-3.8-flash` rồi `gemini-3.6-flash` khi lỗi hoặc hết quota.

Không cần đặt `NTU_TGC` trên Vercel vì Vercel không scrape. Không cần đặt `GEMINI_API_KEY` trên GitHub Actions.

### 4. Chạy cron lần đầu

Workflow `.github/workflows/refresh-feed.yml` chạy mỗi 1 giờ và có nút **Run workflow**. Sau lần chạy đầu:

- `GET https://<domain>/api/status` trả `feed: "ready"`, `refresh.ok: true`.
- Mở chính trang Vercel: frontend gọi `/api/feed` cùng origin và nhận danh sách hoạt động. Gọi `/api/feed` trực tiếp bằng trình duyệt/curl không có Origin/Referer hợp lệ sẽ bị chuyển hướng sang YouTube theo thiết kế.
- Nếu chưa có dữ liệu, `/api/feed` trả `202 { loading: true }` và frontend tự thử lại.

GitHub Actions dùng profile mới `.profile-ci` mỗi lần chạy. Mỗi lần chạy, workflow đăng nhập tài khoản NTU bằng `NTU_USERNAME`/`NTU_PASSWORD` rồi lấy feed đúng một lần; không dùng cache `.tgc` và không kiểm tra `NTU_TGC`.

### 5. Đăng nhập tài khoản mỗi giờ

Thêm hai **Actions secrets** (Settings → Secrets and variables → Actions):

- `NTU_USERNAME`
- `NTU_PASSWORD`

Workflow chạy theo cron `0 * * * *` (mỗi giờ). Trong mỗi lần chạy:

1. Đăng nhập CAS bằng `NTU_USERNAME`/`NTU_PASSWORD` (headless Chromium).
2. Lưu TGC mới vào `.tgc` tạm trên runner (không commit, không cache).
3. Gọi `getFeed` đúng một lần để lấy feed mới.
4. Ghi feed/status lên Upstash.

Không cần secret `NTU_TGC` và không cần cache `.tgc`. Nếu vẫn còn `NTU_TGC` trong repo secrets, có thể xoá; workflow hiện tại không đọc secret này.

Trạng thái refresh có thêm `autoLogin` (`ok` / `failed` / `skipped` / `not-needed`), `autoLoginError` và `autoLoginFailedAt`. Sau lỗi đăng nhập do sai mật khẩu/OTP, workflow tạm nghỉ 6 giờ trước khi thử lại để tránh khoá tài khoản; lỗi mạng/timeout sẽ thử lại ở lần chạy kế tiếp.

Nếu tài khoản bắt buộc OTP/2FA, headless không thể nhập mã:

- Workflow sẽ báo `OTP_REQUIRED` và không lấy được feed.
- `npm run login` trên máy có cửa sổ Chrome chỉ tạo phiên local; workflow không đọc `.tgc` nên không giúp vượt OTP.
- Cần dùng tài khoản dịch vụ không bật OTP (nếu chính sách cho phép), hoặc chấp nhận refresh thủ công trên máy local.
- Có thể xoá `NTU_USERNAME`/`NTU_PASSWORD` để tắt đăng nhập tự động.

Lưu ý: GitHub Actions có thể trễ vài phút, và workflow schedule có thể bị tạm dừng nếu repo không hoạt động lâu. Có thể bấm **Run workflow** thủ công bất cứ lúc nào.

Để giữ miễn phí, nên để repo **public**: GitHub Actions miễn phí không giới hạn phút cho repo public. Repo private chỉ có 2.000 phút/tháng, cron 1 giờ sẽ tốn khoảng 720 phút/tháng nếu mỗi lần chạy 1 phút — vẫn trong hạn mức, nhưng nên theo dõi. Nếu muốn tiết kiệm hơn, có thể giảm tần suất cron và tăng `CACHE_TTL_MS` tương ứng.

### 6. Gắn custom domain qua Cloudflare (tuỳ chọn)

Nếu domain dùng Cloudflare làm DNS:

1. Vercel → Project → Settings → Domains → Add domain.
2. Cloudflare → DNS → thêm bản ghi đúng như Vercel hiển thị:
   - Subdomain: `CNAME`, ví dụ `ntu` → target Vercel cung cấp.
   - Apex: `A`, ví dụ `@` → IP Vercel cung cấp.
3. Để **Proxy status: DNS only** (đám mây xám) cho bản ghi đó. Vercel cần thấy DNS trỏ trực tiếp để cấp SSL; bật proxy Cloudflare có thể gây lỗi xác thực/redirect loop.
4. Chờ Vercel báo hợp lệ. Sau đó thêm domain vào `ALLOWED_ORIGINS` trên Vercel, nếu không API sẽ chuyển hướng sang YouTube.

Cloudflare chỉ làm DNS; website vẫn chạy trên Vercel.

## API

- `GET /api/feed` — feed đã scrape; `202` nếu chưa có. Được bảo vệ bởi BotID (trừ GET từ GitHub Pages cũ).
- `GET /api/event?code=...` — tên sự kiện từ code QR.
- `GET /api/queue` — join/leave hàng chờ một lượt. Được bảo vệ bởi BotID (trừ GET từ GitHub Pages cũ).
- `GET /api/status`, `GET /api/health` — trạng thái feed/store/queue.
- `GET /api/thumb?src=...` — proxy ảnh connections.vn.

Các API `/api/*` chỉ cho phép các origin sau:

- `https://applesang.github.io`
- `https://ntu-checker-delta.vercel.app`
- `https://ntu-event.anhsang.qzz.io`
- Origin phụ khai báo trong `ALLOWED_ORIGINS`.
- Local dev: `localhost`/`127.0.0.1` mọi cổng khi backend cũng chạy trên máy local.

Request từ origin khác, hoặc mở trực tiếp API trên thanh địa chỉ, sẽ nhận `302` chuyển sang `https://youtube.com/watch?v=cE0wfjsybIQ`. Web UI vẫn giữ nguyên và chỉ hiện lỗi nếu API không cho phép, không bị chuyển hướng.

Backend không tự poll hàng chờ. Mỗi lần frontend gọi `/api/queue`, backend mới join rồi leave đúng một lượt; nhiều request trùng lúc sẽ dùng chung một lượt đang chạy. Log join/leave thành công ở mức `warning`; lỗi join/leave hoặc poll ở mức `error`.

## Cache ảnh

- `GET /api/thumb` cache ảnh đã tải trên đĩa (nếu có) và trả `Cache-Control: public, max-age=31536000, s-maxage=31536000, stale-while-revalidate=86400, immutable` để Vercel CDN cache. Ảnh fallback dùng cache ngắn hơn để không giữ ảnh lỗi quá lâu.
- Vercel Web Analytics và Speed Insights đã được bỏ khỏi HTML để không còn request `/_vercel/*` dưới Attack Mode. Nếu bật lại, checker/curl có thể nhận `429` challenge; trình duyệt thật vẫn qua được.

## Trang 404

- Request tới đường dẫn tĩnh không tồn tại sẽ nhận `404.html`; trang này tự chuyển về `/` bằng meta refresh và JavaScript.
- Request GET tới `/api`, `/api/` hoặc một API path không tồn tại sẽ redirect `302` về `https://youtube.com/watch?v=cE0wfjsybIQ`.
- Các API hợp lệ như `/api/event` vẫn trả JSON `404` khi mã sự kiện không tồn tại, để client xử lý đúng.
- `backend/scripts/serve-frontend.js` cũng trả `404.html` khi chạy local để hành vi giống Vercel.

## BotID

Các route được bảo vệ bằng **Vercel BotID**:

- `GET /api/feed`
- `GET /api/queue`
- `POST /api/ask`

Cách hoạt động:

- Client: `frontend/site/assets/botid-client.js` là bản bundle của `botid/client/core`; `frontend/site/assets/botid-init.js` khởi tạo trước `app.js` và `redirect.js`, đăng ký các route trên.
- Server: `api/[...path].js` gọi `checkBotId()` trước khi xử lý các route này. Bot bị trả `403` với mã `BOT_DETECTED`; nếu không xác minh được, API trả `503` với mã `BOTID_UNAVAILABLE`.
- Local: `botid-init.js` bỏ qua vì API chạy khác origin; server tự bypass bằng `developmentOptions` để không cần OIDC khi phát triển.
- GitHub Pages: bản cũ gọi API cross-origin nên không gắn được header BotID. Server miễn BotID cho request `GET` có Origin/Referer từ `https://applesang.github.io`, nhờ đó feed và hàng chờ vẫn hoạt động mà không cần sửa web cũ; các origin khác vẫn phải qua BotID.
- Vercel cấp `VERCEL_OIDC_TOKEN` cho Functions. Không cần thêm token này vào `.env` hay GitHub Secrets. Nếu project tắt OIDC, bật lại trong Project Settings.
- Không cần rewrite BotID trong `vercel.json`; Vercel tự định tuyến challenge.
- Nếu dùng **Deep Analysis** (Pro/Enterprise), bật trong Vercel → Project → Firewall → Rules, sau đó thêm `advancedOptions: { checkLevel: 'deepAnalysis' }` cho cả client và server.

Cập nhật client bundle sau khi nâng cấp package:

```bash
npm run build:botid
```

Kiểm tra guard mà không cần gọi Vercel:

```bash
npm run test:botid
# PASS: BotID chặn bot, cho người thật qua, bỏ qua khi chạy local và miễn GET cho GitHub Pages cũ.
```

Nếu `/api/feed` trả `503 BOTID_UNAVAILABLE`, kiểm tra OIDC của project và log `[botid] verification failed` trong Vercel Functions.

## Màn hình tải

Không còn dữ liệu mẫu dự phòng. Khi backend chưa sẵn sàng hoặc mất kết nối, trang giữ màn hình tải, hiện trạng thái “Đang khởi động máy chủ…” hoặc “Chờ chút, đang xử lý lỗi…” và tự thử lại. Logo có aura màu, kể cả khi đang dùng giao diện nhẹ. Bảng tin chỉ hiện khi API trả dữ liệu hợp lệ.

## GitHub Pages (legacy)

Trang cũ: `https://applesang.github.io/NTU-Event/`.

Chỉ upload **nội dung bên trong `frontend/site/`** lên thư mục GitHub Pages đang phát hành. Không upload `backend/`, `.env`, `node_modules/`, `research/`, `docs/` hay `package.json`.

GitHub Pages không có API cùng origin. Mặc định `assets/config.js` trỏ về backend công khai cũ; có thể đổi bằng `?api=https://...` hoặc sửa `pagesBase` trong `config.js`. Khi đã có domain Vercel, nên chuyển hẳn sang Vercel.

## Trang chờ điểm danh

Mã QR check-in/check-out trên trang Hoạt động mặc định mở trực tiếp `https://qr-ntu.connections.com.vn/?hdnk=...`, không proxy qua `redirect.html`.

- Bấm vào ô QR để mở modal: QR và nút “Mở liên kết” đều trỏ thẳng tới URL check-in/check-out.
- Nhấn giữ QR trong 5 giây: hiện aura xanh lá (check-in) hoặc đỏ (check-out); đủ 5 giây thì QR đổi sang `redirect.html?code=<base64>` như cũ. Thả sớm hoặc đóng modal sẽ giữ/reset về QR trực tiếp.
- Trang redirect decode base64: `in...` là check-in, `out...` là check-out.
- URL đích được dựng lại thành `https://qr-ntu.connections.com.vn/?hdnk=hdnk<code>`.
- Tên sự kiện lấy từ `GET /api/event?code=...`; API chỉ trả `{ "title": "..." }`.
- Nếu chưa có feed, API trả `202` và trang thử lại; nếu không tìm thấy, tiêu đề tạm là “Hoạt động NTU”.
- Hiện thông báo cảm ơn trong 5 giây.
- Poll `/api/queue` mỗi 5 giây.
- Nếu phần đầu của chuỗi hàng chờ (ví dụ `0/23/100`) lớn hơn `1`, hiện popup cảnh báo hàng chờ đang đầy.
- Khi phần đầu về `0`, tự chuyển sang URL check-in/check-out đã dựng.
- Có game rắn kiểu Nokia, chơi bằng vuốt hoặc phím mũi tên trong lúc chờ; chạm tường sẽ chui sang cạnh đối diện, tự cắn thân mới thua.

## Backend zip (legacy)

Bản đóng gói cũ nằm ở `dist/ntu-backend.zip`. Cách chạy trên server:

1. Giải nén, vào thư mục `ntu-backend`.
2. `npm install`.
3. Copy `.env.example` thành `.env`, điền `QUEUE_TOKEN`, `QUEUE_ID` và cấu hình cần thiết.
4. Copy `.tgc` đã tạo từ máy local sang server, hoặc chạy `npm run login` trên máy có giao diện. `.profile/` chỉ là profile trình duyệt; không chứa TGC sau khi đóng Chrome.
5. `npm run start:api` (bỏ qua bước login tự động của `npm start`).

Máy chủ cần cài Google Chrome vì backend dùng `playwright-core` với `CHROME_CHANNEL=chrome`. Với cách Vercel + GitHub Actions, không cần bước này.

## Ủng hộ

Trang **Ủng hộ** tạo QR từ chuỗi VietQR trong `frontend/site/assets/app.js` và đọc bảng xếp hạng từ `frontend/site/assets/ungho.json`:

```json
{
  "donors": [
    { "name": "Tên người ủng hộ", "amount": 50000, "message": "Lời nhắn (không bắt buộc)" }
  ]
}
```

Có thể dùng `entries` thay cho `donors`, hoặc `soTien`/`ten`/`loiNhan`. Mục có `"hidden": true` hoặc số tiền `<= 0` sẽ bị bỏ qua. Bảng xếp hạng sắp xếp theo số tiền giảm dần.

## Giao diện

- Mặc định vào trang là **giao diện nhẹ**: nền trắng, không đổ bóng, blur, animation hay hiệu ứng nền.
- Nút **Giao diện đẹp** bật lại hiệu ứng đầy đủ; trước khi bật sẽ hiện cảnh báo về tài nguyên GPU/CPU.
- Lựa chọn được lưu trong `localStorage` với khoá `ntu-ui-effects`.
- Topbar luôn căn giữa; tab đang chọn có hiệu ứng chuyển động khi đổi trang.
