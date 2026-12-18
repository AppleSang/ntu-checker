# AI Use Statement — NTU-Event

## 1. Thông tin người thực hiện

- **Họ và tên:** Nguyễn Anh Sang
- **MSSV:** 68132819 — **Lớp:** 68.CNTT-CLC
- **Giảng viên hướng dẫn:** Phạm Thị Thu Thúy
- **Học phần:** INT6001 — Kỹ năng số
- **Sản phẩm hiện tại:** https://ntu-event.anhsang.qzz.io/
- **Kho mã nguồn:** https://github.com/AppleSang/ntu-checker (kho riêng tư)

## 2. Tuyên bố sử dụng AI

Em sử dụng AI xuyên suốt quá trình phát triển NTU-Event: từ gợi ý ý tưởng, thiết kế, viết mã, viết kiểm thử, rà soát giao diện đến soạn tài liệu. **Việc dùng AI không phải là hạn chế.** Điều em phải làm là hiểu, kiểm soát, kiểm chứng và chịu trách nhiệm về sản phẩm do mình tạo ra. AI hỗ trợ tạo và sửa mã; em không tự nhận viết tay toàn bộ mã nguồn, nhưng em là người đặt vấn đề, xác định ràng buộc, chạy kiểm thử, đọc kết quả, đưa ra quyết định cuối cùng và chịu trách nhiệm về nội dung báo cáo.

## 3. Công cụ AI đã sử dụng

| Công cụ | Giai đoạn | AI đã làm gì | Em đã kiểm soát thế nào |
|---|---|---|---|
| AI coding assistant (OpenCode) | Toàn bộ vòng đời | Gợi ý kiến trúc/phương án; đọc, tạo, sửa mã HTML/CSS/JS/Node; viết test Playwright; hỗ trợ soạn tài liệu | Xác định yêu cầu, đọc lại diff, chạy test thật, xem ảnh chụp, quyết định nhận/sửa/bỏ |
| AI review độc lập | Sau khi có bản chạy được | Rà UX, accessibility, responsive như người dùng mới | Đối chiếu từng nhận xét với giao diện thật, sửa 6 điểm và kiểm chứng lại |
| ChatGPT | Phân tích kỹ thuật ban đầu | Trao đổi luồng NTU Connections và QR-NTU | Đối chiếu mã nguồn, README, hành vi thực tế; chỉ giữ phần kiểm chứng được |
| AI tạo ảnh | Thử nghiệm hero/minh chứng | Thử tạo ảnh minh họa 3 lần | Không đạt bố cục/chữ tiếng Việt nên loại toàn bộ; dùng SVG tự vẽ + ảnh chụp thật |
| Gemini API | Thành phần sản phẩm (không phải công cụ viết mã) | Trả lời câu hỏi sự kiện từ dữ liệu feed | Chỉ gọi ở server; giới hạn đầu vào/ra, timeout, retry, rate limit, nguồn; không coi mock là Gemini thật |

AI không phải nguồn dữ liệu sự kiện. Nguồn dữ liệu là hoạt động công khai trên NTU Connections và tài liệu kỹ thuật của dự án.

## 4. Cách xây dựng prompt và kiểm chứng

Công thức: **Bối cảnh + Mục tiêu + Ràng buộc + Đầu ra + Cách kiểm chứng**.

- Nêu rõ điều không được làm: không bịa dữ liệu/nguồn, không đưa bí mật, không giả làm kết quả thật, không vượt cơ chế bảo vệ.
- Chia việc theo tệp hoặc chức năng để đọc lại và kiểm thử được.
- Yêu cầu đầu ra cụ thể (mã, test, JSON, ảnh, tài liệu) và tiêu chí pass.
- Không dán mật khẩu NTU, TGC, token, OTP, email hay dữ liệu cá nhân vào prompt.
- Khi kết quả sai, gửi lại prompt kèm lỗi thật, output test thật hoặc ảnh thật.
- Thứ bậc bằng chứng: quan sát production > kiểm thử local trên frontend thật với API mock (dán nhãn rõ) > kiểm thử bản tĩnh > mock model/dữ liệu mẫu (không trình bày như thật).

Nhật ký prompt đầy đủ hơn ở `do_an/PROMPT_LOG.md`.

## 5. Những nội dung em trực tiếp làm và quyết định

- **Phân tích:** nhu cầu sinh viên; giới hạn của feed công khai NTU Connections; kiến trúc frontend/API/Redis/Actions; nơi được phép lưu bí mật.
- **Thiết kế & quyết định:** chọn hướng bảng tin + tìm kiếm/lọc thay vì chỉ làm trang giới thiệu hoặc hồ sơ sự kiện; tách bạch bản tĩnh, sản phẩm hiện tại và QR/hàng chờ tạm ẩn; từ chối tuyên bố “điểm danh thật”; không dùng ảnh AI; không bịa nguồn hay phản hồi người dùng.
- **Kiểm chứng:** tự chạy `npm test` (8/8 bộ), `eval-ask.js --self-test` (20/20 với mock), script Playwright 5 kịch bản (56/56) và bộ test bản tĩnh (30/30); đọc JSON, xem ảnh, kiểm tra console/overflow/trạng thái nút và modal; kiểm tra production, ghi nhận 403 `BOT_DETECTED` ở `/api/feed` và không vượt BotID.
- **Phát hiện và sửa lỗi tiêu biểu:** tràn ngang mobile; modal QR quá cao; mất focus khi đóng modal; tìm kiếm thiếu dấu; nút chi tiết thiếu trạng thái; banner mô phỏng chưa rõ; thanh lọc vẫn hiện khi rỗng do `.feed-tools { display: flex }` thắng `[hidden]` → thêm `.feed-tools[hidden] { display: none; }` trong `frontend/site/assets/styles.css`.
- **An toàn & minh bạch:** không commit `.env`, `.tgc`, `.profile*`, token hay dữ liệu cá nhân; không đưa `Do_an_KNS.docx` vào commit; nêu rõ giới hạn môi trường (không có key Gemini, phiên NTU local hết hạn, cache cũ) và chưa có phản hồi người dùng.

## 6. Dữ liệu, hình ảnh và trách nhiệm

- 6 sự kiện trong bản giới thiệu tĩnh và 3 sự kiện `DEMO001`–`DEMO003` trong kịch bản kiểm thử là **dữ liệu mẫu tự tạo**, không phải lịch thật của NTU; giao diện/README ghi rõ “Dữ liệu mẫu”.
- QR trong bản tĩnh chỉ mô phỏng, không gửi dữ liệu điểm danh. QR/hàng chờ ở sản phẩm hiện tại đang tạm ẩn bằng `window.NTU_QR_QUEUE_ENABLED = false`; không tính là chức năng đang hoạt động.
- Hình ảnh: hero là SVG tự vẽ; ảnh minh chứng là ảnh chụp thật của sản phẩm/bản tĩnh; không dùng ảnh AI. Logo NTU chỉ dùng cho mục đích học tập.
- Ảnh của 5 kịch bản là **mô phỏng cục bộ trên frontend thật với API mock**; ảnh production ghi nhận đúng việc BotID chặn `/api/feed` với trình duyệt tự động. Báo cáo không tuyên bố đã kiểm thử production thành công hay đã chạy Gemini thật.
- Sản phẩm là học phần học tập, không phải kênh chính thức của Trường Đại học Nha Trang và không thay thế thông báo chính thức.

## 7. Cam kết

Em cam kết không bịa dữ liệu, nguồn, số liệu kiểm thử hay phản hồi người dùng; không đưa thông tin bí mật/dữ liệu cá nhân vào prompt hoặc minh chứng; đọc hiểu và kiểm chứng mã trước khi đưa vào sản phẩm; không vượt qua BotID, OTP hay kiểm soát an toàn; công khai công cụ AI, lỗi phát sinh, phần việc em trực tiếp làm và các giới hạn còn lại.

Ngày cập nhật: 18/12/2026.
