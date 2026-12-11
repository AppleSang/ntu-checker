# Prompt Log — NTU-Event

> Nhật ký tóm tắt các prompt chính đã dùng trong quá trình làm đồ án. Prompt đầy đủ nằm trong lịch sử làm việc của nhóm; không có mật khẩu, TGC, token, email hay dữ liệu cá nhân nào được đưa vào prompt.

## 1. Bảng prompt

| # | Giai đoạn | Prompt chính (tóm tắt) | AI đã hỗ trợ | Nhóm đã kiểm tra, chỉnh sửa |
|---|-----------|------------------------|--------------|------------------------------|
| 1 | Ý tưởng | “Đổi trang giới thiệu NTU-Event thành nơi tổng hợp các sự kiện được công khai trên NTU Connections, có thêm mã QR để điểm danh. Giữ tinh thần minh bạch, không bịa dữ liệu.” | Gợi ý ba hướng kể chuyện: bảng tin, hồ sơ sự kiện, trợ lý điểm danh; đề xuất hướng bảng tin + QR. | Nhóm chọn hướng bảng tin + QR; loại bỏ các tuyên bố “điểm danh thật” vì bản demo tĩnh không có API. |
| 2 | Cấu trúc nội dung | “Đề xuất 8 phần cho landing page: vấn đề, cách hoạt động, bảng tin mẫu, tính năng, minh chứng, nhóm, liên hệ, ghi chú dữ liệu.” | Đề xuất thứ tự section và CTA; nhắc thêm disclaimer “không phải kênh chính thức của NTU”. | Nhóm rút gọn còn 8 section, đổi CTA chính thành “Xem bảng tin mẫu”. |
| 3 | Thiết kế | “Thiết kế giao diện bảng tin học đường, ưu tiên tiếng Việt, tương phản tốt, có thẻ sự kiện và hộp QR.” | Gợi ý palette ink/paper/indigo/sky, kiểu thẻ sự kiện, thứ bậc tiêu đề, cách đặt QR trong modal. | Nhóm chọn font Be Vietnam Pro tự lưu; chỉnh lại màu trạng thái và khoảng cách thẻ. |
| 4 | HTML/CSS | “Viết lại `index.html` và CSS cho bảng tin mẫu, bộ lọc, thẻ sự kiện, modal QR; bảo đảm chạy được khi mở file tĩnh.” | Sinh khung HTML/CSS và component; gợi ý grid 3/2/1 cột. | Nhóm đọc lại toàn bộ mã, sửa selector, bổ sung skip link, alt text và trạng thái focus. |
| 5 | JavaScript | “Viết `app.js` cho tìm kiếm không dấu, lọc theo nhóm, mở/đóng chi tiết, modal QR, deep link `#checkin-...` và mô phỏng điểm danh.” | Sinh logic lọc, focus trap, hash parser và thông báo mô phỏng. | Nhóm kiểm tra bằng tay trên Chrome; sửa lỗi nút mobile trùng selector và lỗi so sánh chữ hoa do CSS. |
| 6 | Kiểm thử | “Viết test Playwright cho desktop 1440×900 và mobile 390×844; kiểm tra 6 thẻ, tìm kiếm, bộ lọc, QR, deep link, overflow, console error.” | Sinh `test-ui.mjs`, ghi kết quả JSON. | Nhóm chạy test thật, đối chiếu ảnh chụp; kết quả cuối `pass: true`, `failures: []`. |
| 7 | Review độc lập | “Review giao diện như một người dùng mới: chỗ nào khó hiểu, khó bấm, thiếu focus hoặc dễ hiểu nhầm là điểm danh thật?” | Chỉ ra 6 điểm: thẻ mobile bị chật, modal QR cao quá màn hình, mất focus sau khi đóng, tìm kiếm có dấu, nút chi tiết thiếu trạng thái, banner mô phỏng chưa rõ. | Nhóm sửa cả 6 điểm và ghi vào `KIEM_THU.md`. |
| 8 | Hình ảnh | “Tạo ảnh minh họa cho phần hero và phần minh chứng.” | Thử tạo ảnh AI ba lần; cả ba lần không đạt yêu cầu về bố cục/chữ tiếng Việt nên không dùng. | Nhóm dùng SVG tự vẽ cho hero, ảnh chụp sản phẩm thật cho phần minh chứng; ghi rõ nguồn. |

## 2. Bài học

- Prompt càng nêu rõ **đối tượng, mục đích và điều không được làm** thì kết quả càng ít phải sửa.
- Không đưa thông tin thật của tài khoản NTU, TGC, token hoặc dữ liệu cá nhân vào prompt.
- Mọi nội dung AI viết đều được nhóm đọc lại; các số liệu kiểm thử lấy từ lần chạy thật, không lấy từ câu trả lời của AI.
- Ảnh do AI tạo không được dùng nếu không kiểm tra được bố cục, chữ và bản quyền; sản phẩm cuối dùng SVG tự vẽ và ảnh chụp thật.
