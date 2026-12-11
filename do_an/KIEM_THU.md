# Kiểm thử website NTU-Event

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
- Bản giới thiệu không thay thế sản phẩm thật tại `https://ntu-checker-delta.vercel.app/`.

## 7. Cách chạy lại

```powershell
cd do_an/website
node serve.mjs
# cửa sổ khác
node do_an/minh-chung/test-ui.mjs
```

Kết quả ghi đè vào `do_an/minh-chung/ket-qua-kiem-tra.json`.
