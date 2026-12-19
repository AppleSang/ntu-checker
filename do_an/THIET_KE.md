# Thiết kế sản phẩm NTU-Event

## 1. Mục tiêu

NTU-Event tổng hợp các hoạt động ngoại khóa được công khai trên NTU Connections thành một bảng tin dễ đọc trên máy tính và điện thoại, có tìm kiếm, lọc, nguồn rõ ràng, cảnh báo đồng bộ và trợ lý hỏi đáp dựa trên dữ liệu feed.

Sản phẩm hiện tại chạy tại `https://ntu-event.anhsang.qzz.io/`; backend dùng Vercel + GitHub Actions + Upstash Redis. Báo cáo dùng dữ liệu mẫu `DEMO001`–`DEMO003` cho các kịch bản kiểm thử cục bộ, không phải lịch thật của NTU.

## 2. Người dùng và tình huống sử dụng

- Sinh viên muốn xem nhanh hoạt động nào sắp diễn ra, ở đâu, thuộc đơn vị nào và còn đăng ký được hay không.
- Sinh viên cần tìm kiếm/lọc theo nhóm hoặc trạng thái và mở nguồn gốc để xác nhận.
- Người xem cần biết dữ liệu có còn mới không và vì sao bảng tin trống hoặc lỗi.
- Người dùng muốn hỏi nhanh thông tin sự kiện qua trợ lý AI có nguồn.

## 3. Ý tưởng thiết kế

Giao diện theo hướng **bảng tin học đường**: nền sáng, chữ rõ, thẻ sự kiện có nhãn nhóm, trạng thái, thời gian, địa điểm và liên kết nguồn. Các nguyên tắc:

1. **Một việc chính:** xem và tìm hoạt động phù hợp.
2. **Nói rõ nguồn và độ mới:** hiển thị “Cập nhật lần cuối”, cảnh báo khi dữ liệu cũ hoặc phiên hết hạn.
3. **Không giả vờ là kênh chính thức:** sản phẩm là đồ án học tập, không thay thế thông báo chính thức.
4. **Trung thực với trạng thái lỗi/rỗng:** không hiển thị dữ liệu mẫu khi backend chưa sẵn sàng.

## 4. Bố cục chính

| Phần | Nội dung |
|---|---|
| Đầu trang | Tên sản phẩm, câu định vị, điều hướng, trạng thái đồng bộ trên logo |
| Giới thiệu | Vấn đề thông tin phân tán và cách NTU-Event gom hoạt động công khai |
| Bảng tin | Tìm kiếm không dấu, lọc theo nhóm/trạng thái, thẻ sự kiện, chi tiết và liên kết nguồn |
| Trạng thái | Màn hình chờ, rỗng, lỗi API, dữ liệu cũ; nút làm mới và cảnh báo đồng bộ |
| Trợ lý AI | Nút mở hộp thoại hỏi đáp, câu trả lời kèm nguồn, lịch sử lưu phía trình duyệt |
| Trang thông tin | Hoạt động, FAQ, Pháp lý |
| Footer | Thời điểm cập nhật, liên kết nguồn và ghi chú học tập |

## 5. Hệ thống thị giác

- **Màu:** nền giấy sáng, chữ ink đậm, indigo cho hành động, xanh lá cho trạng thái sắp/đang diễn ra, amber cho cảnh báo, đỏ cho đã kết thúc/lỗi.
- **Chữ:** Be Vietnam Pro self-host, có subset tiếng Việt; tiêu đề lớn, nội dung 16px, line-height 1.6.
- **Hình ảnh:** logo NTU dùng cho mục đích học tập; minh họa tự vẽ bằng SVG; ảnh giao diện do nhóm chụp từ bản chạy thật; không dùng ảnh AI.

## 6. Thành phần chính

### Thẻ sự kiện

- Nhãn nhóm, trạng thái “Sắp diễn ra” / “Đang diễn ra” / “Đã kết thúc”.
- Tiêu đề, thời gian, địa điểm, đơn vị tổ chức, ảnh proxy.
- Nút “Chi tiết” mở/thu gọn mô tả và liên kết về bài đăng gốc.

### Bộ lọc

- Ô tìm kiếm không phân biệt dấu tiếng Việt.
- Chip lọc theo nhóm và trạng thái; hiển thị số lượng kết quả.
- Trạng thái rỗng ẩn thanh công cụ và có nút xóa bộ lọc.

### Cập nhật và cảnh báo đồng bộ

- Footer hiển thị “Cập nhật lần cuối”.
- Khi lần làm mới gần nhất thất bại hoặc phiên hết hạn, logo có aura vàng và pulse; bấm logo mở toast cảnh báo 10 giây.

### Trợ lý hỏi đáp AI

- `POST /api/ask` nhận câu hỏi và tối đa 8 tin gần nhất làm ngữ cảnh.
- Câu trả lời chỉ dựa trên danh sách sự kiện trong feed; backend kiểm tra lại mã sự kiện và dựng URL nguồn.
- Giới hạn body 32 KB, câu hỏi 300 ký tự, output 500 token, timeout và rate limit.
- Khi thiếu dữ liệu, trợ lý nói rõ chưa có thông tin thay vì suy đoán.

## 7. Responsive và khả năng truy cập

- Desktop ≥ 981px: lưới 3 cột; tablet 681–980px: 2 cột; mobile ≤ 680px: 1 cột.
- Đã kiểm tra 1440×900 và 390×844; không tràn ngang.
- Có skip link, landmark `header/main/footer`, thứ tự tiêu đề hợp lý.
- Ảnh có alt; nút có nhãn rõ; focus nhìn thấy rõ; tôn trọng `prefers-reduced-motion`.
- Hộp thoại trợ lý dùng `role="dialog"`, `aria-modal`, `aria-labelledby`, trap Tab và trả focus về nút mở.

## 8. Giới hạn

- Kịch bản kiểm thử dùng dữ liệu mẫu và API giả lập cục bộ.
- Local không có `GEMINI_API_KEY` nên phần đánh giá trợ lý AI chỉ là mock 20/20.
- Trên production, `/api/status` trả 200 nhưng `/api/feed` trả 403 `BOT_DETECTED` với trình duyệt tự động.
- Chưa có phản hồi từ người dùng thật.
- Sản phẩm không thay thế kênh thông tin chính thức của Trường Đại học Nha Trang.
