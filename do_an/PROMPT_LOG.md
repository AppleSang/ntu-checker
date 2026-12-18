# Prompt Log — NTU-Event

> Nhật ký tóm tắt việc sử dụng AI trong đồ án Kỹ năng số NTU-Event (Nguyễn Anh Sang — 68132819 — 68.CNTT-CLC).
> Prompt tiêu biểu được ghi lại phục vụ kiểm chứng và báo cáo. Prompt đầy đủ nằm trong lịch sử phiên làm việc;
> không có mật khẩu, TGC, token, OTP, email hay dữ liệu cá nhân nào được đưa vào prompt.
> Việc dùng AI không phải là hạn chế; điểm cần làm rõ là em đã kiểm soát, kiểm chứng và chịu trách nhiệm thế nào.

## 1. Công cụ AI đã dùng

| Công cụ | Giai đoạn | Mục đích | Cách em kiểm soát |
|---|---|---|---|
| AI coding assistant (OpenCode) | Toàn bộ vòng đời | Gợi ý kiến trúc/phương án; đọc, tạo, sửa mã; viết test Playwright; soạn tài liệu | Xác định yêu cầu, đọc diff, chạy test thật, xem ảnh, tự quyết định nhận/sửa/bỏ |
| AI review độc lập | Sau khi có bản chạy được | Rà UX, accessibility, responsive như người dùng mới | Đối chiếu từng nhận xét với giao diện thật, sửa 6 điểm, kiểm chứng lại |
| ChatGPT | Phân tích kỹ thuật ban đầu | Trao đổi luồng NTU Connections và QR-NTU | Đối chiếu mã nguồn, README và hành vi thực tế trước khi dùng |
| AI tạo ảnh | Thử nghiệm hero/minh chứng | Thử tạo ảnh minh họa 3 lần | Không đạt bố cục/chữ tiếng Việt nên loại toàn bộ; dùng SVG tự vẽ và ảnh chụp thật |
| Gemini API | Thành phần sản phẩm (không phải công cụ viết mã) | Trả lời câu hỏi sự kiện dựa trên feed | Chỉ gọi ở server; giới hạn đầu vào/ra, timeout, retry, nguồn; không coi kết quả mock là Gemini thật |

## 2. Cách xây dựng prompt

Công thức thường dùng:

`Bối cảnh + Mục tiêu + Ràng buộc + Đầu ra + Cách kiểm chứng`

Nguyên tắc:

1. Nêu rõ **điều không được làm** (không bịa dữ liệu, không đưa bí mật, không sửa ngoài phạm vi, không giả làm kết quả thật).
2. Chia nhỏ theo tệp hoặc chức năng để đọc lại và kiểm tra được.
3. Yêu cầu đầu ra cụ thể: mã, test, JSON, ảnh hoặc tài liệu; kèm tiêu chí pass.
4. Không dán mật khẩu, TGC, token, OTP, email hay dữ liệu cá nhân vào prompt.
5. Khi kết quả sai, gửi lại prompt kèm lỗi thật, output test thật hoặc ảnh thật.
6. Mọi nội dung AI tạo đều được đọc lại; số liệu trong báo cáo chỉ lấy từ lần chạy thật.
7. Lưu prompt tiêu biểu, lỗi phát hiện và quyết định chỉnh sửa vào nhật ký.

## 3. Prompt tiêu biểu

| # | Giai đoạn | Prompt chính (trích hoặc tóm tắt) | AI đã hỗ trợ | Em đã kiểm chứng / quyết định |
|---|---|---|---|---|
| 1 | Ý tưởng | “Đổi trang giới thiệu NTU-Event thành nơi tổng hợp các sự kiện được công khai trên NTU Connections, có thêm mã QR để điểm danh. Giữ tinh thần minh bạch, không bịa dữ liệu.” | Gợi ý ba hướng: bảng tin, hồ sơ sự kiện, trợ lý điểm danh; đề xuất bảng tin + QR. | Chọn hướng bảng tin + QR; loại tuyên bố “điểm danh thật” vì bản tĩnh không có API. |
| 2 | Cấu trúc nội dung | “Đề xuất 8 phần cho landing page: vấn đề, cách hoạt động, bảng tin mẫu, tính năng, minh chứng, nhóm, liên hệ, ghi chú dữ liệu.” | Đề xuất thứ tự section và CTA; nhắc thêm disclaimer “không phải kênh chính thức của NTU”. | Rút gọn còn 8 phần; đổi CTA thành “Xem bảng tin mẫu”; thêm ghi chú nguồn dữ liệu. |
| 3 | Thiết kế | “Thiết kế giao diện bảng tin học đường, ưu tiên tiếng Việt, tương phản tốt, có thẻ sự kiện và hộp QR.” | Gợi ý palette ink/paper/indigo/sky, thẻ, thứ bậc tiêu đề, modal QR. | Chọn Be Vietnam Pro self-host; chỉnh màu trạng thái, khoảng cách, kích thước chạm. |
| 4 | HTML/CSS | “Viết lại `index.html` và CSS cho bảng tin mẫu, bộ lọc, thẻ sự kiện, modal QR; bảo đảm chạy được khi mở file tĩnh.” | Khung HTML/CSS, grid 3/2/1. | Đọc lại mã, sửa selector, thêm skip link, alt, trạng thái focus. |
| 5 | JavaScript | “Viết `app.js` cho tìm kiếm không dấu, lọc theo nhóm, mở/đóng chi tiết, modal QR, deep link `#checkin-...` và mô phỏng điểm danh.” | Logic lọc, focus trap, hash parser, thông báo mô phỏng. | Test tay Chrome; sửa nút mobile trùng selector và lỗi so sánh chữ hoa do CSS. |
| 6 | Kiểm thử | “Viết test Playwright cho desktop 1440×900 và mobile 390×844; kiểm tra 6 thẻ, tìm kiếm, bộ lọc, QR, deep link, overflow, console error.” | Sinh `test-ui.mjs`, ghi kết quả JSON. | Chạy thật, đối chiếu ảnh chụp; kết quả `pass: true`, `failures: []` (30 test). |
| 7 | Review độc lập | “Review giao diện như một người dùng mới: chỗ nào khó hiểu, khó bấm, thiếu focus hoặc dễ hiểu nhầm là điểm danh thật?” | Chỉ 6 điểm: thẻ mobile chật, modal QR cao quá màn hình, mất focus sau đóng, tìm kiếm có dấu, nút chi tiết thiếu trạng thái, banner mô phỏng chưa rõ. | Sửa cả 6 bằng kiểm chứng bàn phím, kích thước 390×844 và Playwright. |
| 8 | Hình ảnh | “Tạo ảnh minh họa cho phần hero và phần minh chứng.” | Thử tạo ảnh 3 lần. | Không đạt bố cục/chữ tiếng Việt; loại, dùng SVG tự vẽ + ảnh chụp thật. |
| 9 | Backend/API (tóm tắt) | Xây luồng lấy feed công khai từ NTU Connections bằng Playwright/CAS, lưu Redis và phục vụ qua API Vercel; không đưa mật khẩu, TGC hay token vào frontend. | Gợi ý cấu trúc server, GitHub Actions, API, xử lý làm mới. | Kiểm tra luồng đăng nhập, key lưu trữ, hành vi API; không commit `.env`, `.tgc`, `.profile*`. |
| 10 | Trợ lý AI (tóm tắt) | Thêm trợ lý hỏi đáp sự kiện: chỉ dùng dữ liệu feed, trả lời “chưa có thông tin” khi thiếu dữ liệu, trả nguồn chính thức, lưu lịch sử, retry/timeout; viết test bằng mock. | Gợi ý prompt hệ thống, cấu trúc request/response, xử lý fallback và test. | Kiểm tra ràng buộc nguồn, giới hạn đầu vào, `test-ask.js`; ghi rõ eval 20/20 chỉ là mock. |
| 11 | Bảo mật API (tóm tắt) | Siết API: allowlist origin, chặn truy cập trực tiếp, thêm BotID cho `/api/feed`, `/api/queue`, `/api/ask`; giữ nguyên web UI; viết test bảo vệ. | Gợi ý thứ tự kiểm tra BotID, xử lý origin và test. | Chạy `test-botid-guard.js`, kiểm tra bot bị 403, người thật đi qua, local bỏ qua BotID; không vượt BotID production. |
| 12 | Giao diện & trạng thái (tóm tắt) | Tạm ẩn QR điểm danh và hàng chờ trên giao diện công khai; thêm lọc, cảnh báo đồng bộ, thời điểm cập nhật và sửa thanh tìm kiếm bị cuộn khuất trên điện thoại. | Gợi ý thay đổi UI/CSS và nội dung cảnh báo. | Kiểm tra bằng ảnh desktop/mobile, `test-error-states.js`; xác nhận `NTU_QR_QUEUE_ENABLED = false` và QR/queue không hiện. |
| 13 | Kiểm thử & báo cáo (tóm tắt) | Bổ sung 5 kịch bản (rỗng, hết hạn, lỗi API, chatbot không có thông tin, desktop/mobile), lưu JSON và ảnh; không bypass BotID; ghi rõ mô phỏng; cơ cấu báo cáo theo 5 chương. | Gợi ý kịch bản, cách mock API, cấu trúc báo cáo và cách trình bày minh chứng. | Chạy lại, xem ảnh, sửa lỗi `.feed-tools[hidden]`; 56/56 kiểm tra đạt; tách rõ production/mô phỏng/mock trong báo cáo. |

Ghi chú: các prompt #9–#13 là **tóm tắt từ phiên làm việc**, không phải nguyên văn; prompt #1–#8 giữ nguyên cách diễn đạt đã ghi trong nhật ký ban đầu.

## 4. Quá trình cải tiến qua các phiên bản

| Phiên bản | Thời gian | Thay đổi chính | Minh chứng |
|---|---|---|---|
| V0 — Bản giới thiệu tĩnh | 11–12/12/2026 | 8 phần, 6 sự kiện mẫu, QR mô phỏng; 30 test Playwright; sửa 6 lỗi giao diện/a11y | `test-ui.mjs`, `ket-qua-kiem-tra.json`, ảnh `website-*.png` |
| V1 — Nền tảng dữ liệu | 07–12/12/2026 | Tự làm mới feed mỗi giờ; auto-login CAS; lưu Redis; API Vercel; lọc sự kiện hết hạn; chuyển sang bảng tin thực tế | Commit `c11a870`, `4b5a1f8`, `30eb042`; `README.md` |
| V2 — Cứng hóa API | 12–13/12/2026 | BotID; allowlist origin; chặn gọi trực tiếp; cache ảnh; bỏ analytics dễ lỗi dưới bảo vệ; chuẩn hóa redirect/404 | `test-botid-guard.js`, `test-api-not-found.js`, commit `edc5ad9`, `8bba7eb` |
| V3 — AI & QR thử nghiệm | 14–16/12/2026 | QR trực tiếp/giữ 5 giây; trợ lý Gemini, lịch sử, retry/timeout, bản đồ; giới hạn API, CI, font | `test-ask.js`, `test-queue-auth.js`, commit `1f2f401`, `02cd4a7`, `bf7850d`, `774f373` |
| V4 — Tinh gọn & minh bạch | 17–18/12/2026 | Tạm ẩn QR/hàng chờ; lọc, cảnh báo đồng bộ, nguồn AI; gửi toàn bộ sự kiện + lịch sử; sửa mobile; 5 kịch bản + báo cáo | 8/8 bộ test; 56/56 kiểm tra; commit `95d88e5`, `a9af213`, `39d55ba`, `7caee94`, `288b02d`, `1da6b68`, `8dae3ad` |

## 5. Lỗi tiêu biểu đã phát hiện và sửa

- Tràn ngang mobile ở bản tĩnh → `min-width: 0`, lưới 1 cột ≤ 680px; kiểm chứng `overflow: 0`.
- Modal QR cao quá màn hình 390×844 → giới hạn `max-height`, cuộn bên trong; modal nằm trong viewport.
- Mất focus sau khi đóng modal → lưu phần tử mở modal và trả focus khi đóng bằng Escape/nút đóng.
- Tìm kiếm “ngay hoi” không khớp “Ngày hội” → chuẩn hóa Unicode, bỏ dấu, chữ thường.
- Nút “Chi tiết” thiếu trạng thái → `aria-expanded`, `aria-controls`, đổi nhãn “Chi tiết/Thu gọn”.
- Banner mô phỏng QR dễ bị bỏ qua → `role="status"`, focus/cuộn, làm nổi bật và ghi rõ “mô phỏng, không phải điểm danh thật”.
- Thanh lọc vẫn hiện khi rỗng → `.feed-tools { display:flex }` thắng `[hidden]`; thêm `.feed-tools[hidden] { display:none; }`.
- AI tạo ảnh không đạt (3 lần) → loại, dùng SVG tự vẽ + ảnh chụp thật.
- `/api/feed` production bị BotID chặn 403 `BOT_DETECTED` khi kiểm thử tự động → không bypass; ghi nhận là giới hạn, kiểm thử 5 kịch bản bằng mô phỏng local trên frontend thật.

## 6. Bài học

- Prompt càng nêu rõ đối tượng, mục đích, điều không được làm và tiêu chí kiểm chứng thì càng ít phải sửa.
- Không đưa thông tin thật của tài khoản NTU, TGC, token, OTP hay dữ liệu cá nhân vào prompt.
- Mọi nội dung AI tạo đều phải đọc lại; số liệu kiểm thử chỉ lấy từ lần chạy thật.
- Không dùng ảnh AI khi không kiểm tra được bố cục, chữ tiếng Việt và tính phù hợp.
- Sản phẩm cuối dùng SVG tự vẽ + ảnh chụp thật.
- Sử dụng AI không phải là hạn chế; trách nhiệm của người thực hiện là hiểu, kiểm soát, kiểm chứng và nói rõ giới hạn.
