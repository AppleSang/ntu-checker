# AI Use Statement — NTU-Event

## 1. Thông tin nhóm

- **Nhóm:** [Tên nhóm]
- **Thành viên:** Nguyễn Anh Sang — 68132819 — 68.CNTT-CLC
- **Giảng viên hướng dẫn:** Phạm Thị Thu Thúy
- **Học phần:** INT6001 — Kỹ năng số

## 2. Công cụ AI đã dùng

| Công cụ | Giai đoạn | Mục đích | Mức độ sử dụng |
|---------|-----------|----------|----------------|
| AI coding assistant | Ý tưởng, thiết kế, viết mã | Gợi ý cấu trúc, soạn khung HTML/CSS/JS, viết test Playwright | Có, nhưng nhóm đọc và sửa lại toàn bộ |
| AI review độc lập | Sau khi có bản chạy được | Rà soát UX, accessibility, responsive | Có; nhóm sửa 6 điểm được chỉ ra |
| AI tạo ảnh | Thử nghiệm | Tạo ảnh minh họa hero | Thử 3 lần, không dùng kết quả |

## 3. AI đã làm gì và nhóm đã kiểm tra gì

- AI hỗ trợ **gợi ý ý tưởng, bố cục, mã nguồn mẫu và test case**. Nhóm chọn lọc, chỉnh sửa và chịu trách nhiệm về nội dung cuối.
- Các thông tin về sản phẩm thật (feed NTU Connections, mã QR check-in/check-out, API `/api/event`) do nhóm đối chiếu với mã nguồn và README của dự án, không lấy nguyên từ AI.
- Kết quả kiểm thử trong `KIEM_THU.md` và `minh-chung/ket-qua-kiem-tra.json` là kết quả chạy thật bằng Playwright, không phải số liệu AI tự tạo.
- Sáu lỗi giao diện/khả dụng được ghi nhận và sửa sau review: grid mobile, chiều cao modal QR, khôi phục focus, tìm kiếm không dấu, trạng thái nút chi tiết, banner mô phỏng.
- Không có mật khẩu NTU, TGC, token, OTP, `sID`, email hay dữ liệu cá nhân trong prompt, mã nguồn công khai hoặc tệp minh chứng.

## 4. Hình ảnh và nội dung

- Ảnh minh họa hero là **SVG do nhóm tự vẽ**, không dùng ảnh stock.
- Ảnh trong phần minh chứng là **ảnh chụp sản phẩm NTU-Event thật**, có ghi chú nguồn.
- Ba lần thử tạo ảnh bằng AI không đạt yêu cầu nên **không có ảnh AI trong sản phẩm cuối**. Điều này được ghi trung thực trong Prompt Log.
- Sáu sự kiện trong bảng tin mẫu là **dữ liệu mô phỏng**, không phải lịch thật của NTU; website ghi rõ “Dữ liệu mẫu” và “Mô phỏng, không phải điểm danh thật”.

## 5. Cam kết

Nhóm cam kết:

- Không dùng AI để bịa dữ liệu, nguồn, kết quả kiểm thử hoặc phản hồi người dùng.
- Không đưa thông tin đăng nhập hoặc dữ liệu cá nhân vào prompt/công cụ AI.
- Đã đọc, hiểu và chỉnh sửa mã nguồn do AI gợi ý.
- Chịu trách nhiệm cuối cùng về sản phẩm và báo cáo.

**Đại diện nhóm:** [Họ và tên]
**Ngày:** 11/12/2026
