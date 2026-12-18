# Kiểm thử website NTU-Event

> Tài liệu gồm hai phần: **Phần A (mục 1–7)** là kết quả kiểm thử bản giới thiệu tĩnh `do_an/website/` (30 test case, dữ liệu mẫu, QR mô phỏng). **Phần B (mục 8–12)** là lần chạy lại và kiểm thử bổ sung ngày 18/12/2026 trên sản phẩm NTU-Event hiện tại; đây là kết quả dùng cho báo cáo.

## Phần A — Bản giới thiệu tĩnh (ghi nhận trước đây)

## 1. Phạm vi

Bản trong `do_an/website/` là website giới thiệu tĩnh cho NTU-Event:

- Tổng hợp các hoạt động được công khai trên NTU Connections.
- Chuẩn hóa tên, thời gian, địa điểm và đơn vị tổ chức.
- Thêm mã QR mẫu cho check-in/check-out để thao tác điểm danh nhanh.

Website dùng **6 sự kiện mẫu** và **mô phỏng quét QR**. Đây không phải lịch thật của NTU và không kết nối với hệ thống điểm danh thật.

## 2. Môi trường kiểm thử

| Thành phần | Giá trị |
|---|---|
| Trình duyệt | Chrome do Playwright điều khiển |
| Desktop | 1440 × 900 |
| Mobile | 390 × 844 |
| Server tĩnh | `http://127.0.0.1:8090/` |
| Công cụ | `node do_an/minh-chung/test-ui.mjs` |
| Kết quả | `do_an/minh-chung/ket-qua-kiem-tra.json` |

## 3. Kết quả tổng hợp

- `pass`: **true**
- `failures`: **[]**
- Số section trong `main`: **8**
- Số thẻ sự kiện mẫu: **6**
- Tràn ngang desktop: **0**
- Tràn ngang mobile: **0**
- Lỗi console: **[]**
- Request lỗi: **[]**

## 4. Các nhóm kiểm thử

### 4.1 Nội dung và cấu trúc

| # | Kiểm tra | Kết quả |
|---|---|---|
| 1 | Tiêu đề trang đúng `NTU-Event · Một bảng tin, một mã QR` | Đạt |
| 2 | H1 đúng `Mọi hoạt động NTU, trong một bảng tin.` | Đạt |
| 3 | Có ít nhất 4 phần; thực tế 8 section | Đạt |
| 4 | Có đủ Vấn đề, Cách hoạt động, Bảng tin mẫu, Tính năng, Nhóm/Liên hệ | Đạt |
| 5 | Ghi rõ dữ liệu mẫu, không phải lịch thật | Đạt |
| 6 | Footer có 4 nhãn hồ sơ, không có link tới kho riêng | Đạt |

### 4.2 Bảng tin và bộ lọc

| # | Kiểm tra | Kết quả |
|---|---|---|
| 7 | Hiển thị đủ 6 sự kiện mẫu | Đạt |
| 8 | Dòng đếm hiển thị `Hiển thị 6/6 sự kiện mẫu` | Đạt |
| 9 | Tìm `Git` còn đúng 1 sự kiện | Đạt |
| 10 | Tìm chuỗi không có dữ liệu hiện trạng thái rỗng | Đạt |
| 11 | Nút xóa bộ lọc trả lại đủ 6 sự kiện | Đạt |
| 12 | Lọc CLB còn 2 sự kiện | Đạt |
| 13 | Lọc sự kiện đã qua còn 1 sự kiện | Đạt |
| 14 | Tìm không dấu vẫn khớp nội dung có dấu | Đạt |

### 4.3 Chi tiết và QR

| # | Kiểm tra | Kết quả |
|---|---|---|
| 15 | Mở/đóng chi tiết sự kiện, `aria-expanded` đổi đúng | Đạt |
| 16 | Mở hộp thoại QR, focus vào nút đóng | Đạt |
| 17 | Ảnh QR là data URL, tải xong với kích thước 264 × 264 | Đạt |
| 18 | Chuyển Check-in/Check-out đổi nội dung QR | Đạt |
| 19 | Mô phỏng check-out hiện banner và đổi hash `#checkout-DEMO-GIT` | Đạt |
| 20 | Mở link `#checkin-DEMO-CLB` hiện đúng banner và highlight thẻ | Đạt |
| 21 | Đóng banner xóa hash | Đạt |
| 22 | Phím Escape đóng hộp thoại và trả focus về nút đã mở | Đạt |
| 23 | Nội dung QR chỉ chứa mã sự kiện và hành động mẫu | Đạt |

### 4.4 Responsive và khả dụng

| # | Kiểm tra | Kết quả |
|---|---|---|
| 24 | Mobile không tràn ngang | Đạt |
| 25 | Menu mobile mở/đóng được | Đạt |
| 26 | Lưới sự kiện còn 1 cột ở 390px | Đạt |
| 27 | Hộp thoại QR nằm trong viewport mobile | Đạt |
| 28 | Focus nhìn thấy rõ trên nền sáng và nền tối | Đạt |
| 29 | Tôn trọng `prefers-reduced-motion` | Đạt |
| 30 | Ảnh có alt text; nút có nhãn; trạng thái không chỉ dùng màu | Đạt |

## 5. Vấn đề giao diện/khả dụng đã sửa

1. **Lưới sự kiện bị chật trên mobile.** Ba cột desktop thu nhỏ thành một cột ở 390px, thẻ được đặt `min-width: 0` để nội dung dài không đẩy trang tràn ngang. Kết quả đo `mobileOverflow: 0`.
2. **Hộp thoại QR có nguy cơ vượt viewport.** Dialog được giới hạn `max-height`, cho phần thân cuộn và căn giữa; đo thực tế dialog 358 × 744 trong viewport 390 × 844.
3. **Mất focus sau khi đóng QR.** Khi đóng bằng nút, backdrop, nút Hủy hoặc Escape, focus được trả về đúng nút đã mở. Test xác nhận focus trở lại thẻ `DEMO-CLB`.
4. **Tìm kiếm không khớp khi gõ không dấu.** Bộ lọc chuẩn hóa dấu tiếng Việt và khoảng trắng, nên `ky nang` vẫn tìm được `Kỹ năng`.
5. **Nút chi tiết không thông báo trạng thái.** Nút đổi giữa `Chi tiết` và `Thu gọn`, cập nhật `aria-expanded`; vùng chi tiết có `id` liên kết bằng `aria-controls`.
6. **Banner mô phỏng dễ bị bỏ qua.** Banner có `role="status"`, được focus và cuộn tới sau khi mô phỏng quét; thẻ tương ứng được highlight.

## 6. Hạn chế đã biết

- QR trong website là **mô phỏng**, không gọi API điểm danh thật.
- 6 sự kiện là dữ liệu mẫu, không phải lịch thật của NTU Connections.
- Website không thu thập dữ liệu người dùng, không có đăng nhập và không lưu lịch sử.
- Bản giới thiệu không thay thế sản phẩm thật tại `https://ntu-event.anhsang.qzz.io/`.

## 7. Cách chạy lại

```powershell
cd do_an/website
node serve.mjs
# cửa sổ khác
node do_an/minh-chung/test-ui.mjs
```

Kết quả ghi đè vào `do_an/minh-chung/ket-qua-kiem-tra.json`.

## Phần B — Kiểm thử sản phẩm hiện tại (18/12/2026)

## 8. Chạy lại bộ kiểm thử hiện có

Môi trường: Windows, Node v26.13.1, Chrome qua `playwright-core`; frontend thật trong `frontend/site/` chạy local tại `http://127.0.0.1:8080/`.

- `npm.cmd test`: **8/8 bộ kiểm thử đạt**, không có suite lỗi.

| Bộ kiểm thử | Nội dung chính | Kết quả |
|---|---|---|
| `test-login-auto.js` | Đăng nhập tự động và xử lý phiên | Đạt |
| `test-botid-guard.js` | BotID tắt ngoài production, bảo vệ API | Đạt |
| `test-thumb-cache.js` | Proxy và cache ảnh thu nhỏ | Đạt |
| `test-api-not-found.js` | API lạ trả JSON 404 đúng định dạng | Đạt |
| `test-ask.js` | Chatbot, nguồn trích dẫn, lịch sử, kiểm tra đầu vào | Đạt |
| `test-event-window.js` | Ẩn sự kiện đã kết thúc quá 20 phút | Đạt |
| `test-queue-auth.js` | Xác thực hàng chờ khi API công khai | Đạt |
| `test-error-states.js` | Các mã lỗi API và trạng thái ẩn QR/hàng chờ | Đạt |

- `node backend/scripts/eval-ask.js --self-test`: **20/20 câu đạt** theo bộ chấm của script. Script ghi rõ đây là mô hình giả lập (mock), không phải kết quả Gemini thật.

## 9. Kiểm thử bổ sung — 5 trường hợp theo yêu cầu

Script `do_an/minh-chung/test-truong-hop.mjs` dùng Playwright trên frontend thật tại local, chặn và giả lập `/api/feed`, `/api/status`, `/api/ask`. Kết quả: **56/56 kiểm tra đạt**, `failures: []`, lưu tự động tại `do_an/minh-chung/ket-qua-truong-hop.json`.

| Trường hợp | Mô phỏng local | Kết quả xác minh | Ảnh minh chứng |
|---|---|---|---|
| Không có sự kiện nào | `/api/feed` trả `items: []`; `/api/status` báo đồng bộ bình thường | Hiện tiêu đề `Không có sự kiện nào` và thông báo hướng dẫn; 0 thẻ; ẩn hẳn thanh tìm kiếm/lọc (`display: none`); không có cảnh báo đồng bộ | `do_an/screenshots/truong-hop-khong-co-su-kien.png` |
| Dữ liệu sự kiện đã hết hạn hoặc chưa được cập nhật | Feed còn 2 sự kiện nhưng `updatedAt` lùi 3 ngày; `/api/status` có `refresh.ok: false` kèm thông báo phiên đăng nhập hết hạn | Hiện banner `#syncWarning` đúng lỗi đồng bộ; footer giữ mốc cập nhật cũ; vẫn hiển thị 2 thẻ để người dùng tham khảo | `do_an/screenshots/truong-hop-du-lieu-het-han.png` |
| Máy chủ hoặc API gặp lỗi | Bấm Làm mới nhận `/api/feed` HTTP 500 kèm `{error: "Máy chủ tạm thời gặp sự cố. Vui lòng thử lại sau."}`; thử thêm lần tải đầu nhận HTTP 500 | Hiện toast lỗi, giữ nguyên thẻ cũ, nút Làm mới bật lại; lần tải đầu hiện màn hình chờ kèm `Chờ chút, đang xử lý lỗi…` và tự thử lại | `do_an/screenshots/truong-hop-may-chu-api-loi.png` |
| Chatbot không tìm được thông tin | Hỏi “Sự kiện nào có điểm rèn luyện 100 điểm?”; giả lập `/api/ask` trả lời “Bảng tin hiện chưa có thông tin…” và `sources: []` | Hiện câu hỏi, câu trả lời của trợ lý, không có nguồn bịa, không lỗi; hộp thoại vừa màn hình | `do_an/screenshots/truong-hop-chatbot-khong-tim-thay.png` |
| Website hoạt động trên máy tính và điện thoại | 3 sự kiện mẫu, `/api/status` báo đồng bộ bình thường; đo ở 1440×900 và 390×844 | Desktop và mobile hiển thị đủ 3 thẻ, thanh tìm kiếm/lọc hoạt động, không tràn ngang, không cảnh báo đồng bộ; QR/hàng chờ vẫn ẩn; nút mở trợ lý hiển thị | `do_an/screenshots/website-hoat-dong-desktop.png`, `do_an/screenshots/website-hoat-dong-mobile.png` |

## 10. Minh chứng production và giới hạn

- Kiểm tra trực tiếp `https://ntu-event.anhsang.qzz.io/` bằng Chrome (Playwright, cả headless và có giao diện): `/api/status` trả 200, báo feed sẵn sàng và `refresh.ok: true`; nhưng `/api/feed` trả **403** `{"ok":false,"error":"Truy cập bị từ chối","code":"BOT_DETECTED"}`. Trang dừng ở màn hình tải, hiện `Chờ chút, đang xử lý lỗi…`, 0 thẻ. Ảnh thật: `do_an/screenshots/that-te-production-botid-chan.png`. Không vượt qua BotID/security checkpoint.
- Vì vậy 6 ảnh của 5 trường hợp ở mục 9 là mô phỏng local trên đúng `frontend/site/` với API giả lập, không phải ảnh production thành công.
- Phiên NTU local đã hết hạn, feed cache local cũ (`updatedAt 2026-12-05T07:34:55.559Z`, 4 sự kiện); `.env` không có khóa Gemini/Vercel/Upstash. Không có kết quả Gemini thật; `eval:ask --self-test` và phản hồi chatbot trong kịch bản chỉ là mock.
- Chưa thu thập phản hồi người dùng về tính khả dụng, độ chính xác và hữu ích.

## 11. Lỗi phát hiện và đã sửa trong lần kiểm thử bổ sung

Trạng thái “Không có sự kiện nào” đặt `hidden` cho `#feedTools` nhưng CSS `.feed-tools { display: flex; }` đè lên thuộc tính `hidden`, khiến thanh tìm kiếm/lọc rỗng vẫn hiện. Đã thêm `.feed-tools[hidden] { display: none; }` vào `frontend/site/assets/styles.css`; chạy lại kịch bản xác nhận `empty.toolsHidden: none` và 56/56 kiểm tra đạt.

## 12. Cách chạy lại

```powershell
npm.cmd test
node backend/scripts/eval-ask.js --self-test

# Terminal 1: frontend thật tại http://127.0.0.1:8080/
npm run frontend

# Terminal 2: kịch bản mô phỏng local và xuất ảnh/JSON
node do_an/minh-chung/test-truong-hop.mjs

# Tạo lại báo cáo PDF
node do_an/minh-chung/build-pdf.mjs
```

Kết quả kịch bản ghi vào `do_an/minh-chung/ket-qua-truong-hop.json`; ảnh ghi vào `do_an/screenshots/`.
