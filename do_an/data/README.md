# Dữ liệu mẫu

Thư mục này chứa hai bảng dùng cho phần minh chứng của đồ án. Toàn bộ sự kiện là **dữ liệu mẫu**, không phải lịch thật của NTU và không phải kết quả điểm danh thật.

## `tieu-chi.csv`

Bảy tiêu chí để quyết định một sự kiện có được đưa lên bảng tin giới thiệu hay không:

- nguồn bài đăng công khai trên NTU Connections;
- có liên kết hoặc mã sự kiện để mở lại bài gốc;
- có đủ tên, thời gian, địa điểm, đơn vị tổ chức;
- không đưa dữ liệu cá nhân vào bảng tin hoặc mã QR;
- mã QR chỉ chứa mã sự kiện và loại thao tác;
- sự kiện còn hiệu lực hoặc được ghi rõ đã kết thúc;
- dữ liệu mẫu phải được ghi rõ là mô phỏng.

Cột `bat_buoc` cho biết tiêu chí có bắt buộc trước khi hiển thị hay không. Cột `goi_y` là gợi ý kiểm tra, không phải kết luận tự động.

## `vi-du-kiem-chung.csv`

Sáu dòng tương ứng với sáu thẻ sự kiện trên website:

| Mã | Sự kiện | Nhóm | Trạng thái |
|---|---|---|---|
| `DEMO-GIT` | Workshop Git & GitHub cơ bản | Kỹ năng | Sắp diễn ra |
| `DEMO-CLB` | Ngày hội Câu lạc bộ | CLB | Sắp diễn ra |
| `DEMO-TALK` | Talkshow Kỹ năng thuyết trình | Kỹ năng | Sắp diễn ra |
| `DEMO-BLOOD` | Hiến máu nhân đạo đợt 2 | Cộng đồng | Sắp diễn ra |
| `DEMO-IDEA` | Cuộc thi Ý tưởng sáng tạo 2026 | Học thuật | Sắp diễn ra |
| `DEMO-ENGLISH` | CLB Tiếng Anh: English Night | CLB | Đã kết thúc |

Cột `nguon_cong_khai` ghi rõ đây là dữ liệu mẫu, không phải URL bài đăng thật. Cột `ma_checkin` / `ma_checkout` dùng để đối chiếu với mã QR mô phỏng trên website. Không có số điện thoại, email, MSSV hay danh sách người tham gia trong dữ liệu.

## Định dạng

- UTF-8 có BOM để mở đúng tiếng Việt trong Excel.
- Phân tách bằng dấu phẩy, trường có dấu phẩy được đặt trong dấu ngoặc kép.
- Dòng đầu tiên là tên cột.

## Cách dùng

1. Mở website `do_an/website/index.html` hoặc chạy `node do_an/website/serve.mjs`.
2. Đối chiếu sáu thẻ trong mục **Bảng tin mẫu** với bảng CSV.
3. Mở một mã QR để xem luồng mô phỏng check-in/check-out. Đây chỉ là minh họa giao diện, không gửi dữ liệu và không ghi nhận điểm danh.
