# Thiết kế website NTU-Event

## 1. Mục tiêu

Website giới thiệu một sản phẩm học tập có tên **NTU-Event**: nơi tổng hợp các hoạt động được công khai trên NTU Connections thành một bảng tin dễ đọc, kèm mã QR để thao tác điểm danh nhanh.

Bản trong `do_an/website/` là **bản giới thiệu tĩnh**. Sáu sự kiện trong bảng tin là dữ liệu mẫu, không phải lịch thật của NTU. Mã QR cũng chỉ mô phỏng luồng check-in/check-out, không gửi dữ liệu điểm danh.

## 2. Người dùng và tình huống sử dụng

- Sinh viên muốn tìm hoạt động ngoại khóa, workshop, cuộc thi hoặc hoạt động cộng đồng.
- Sinh viên đã đến sự kiện và cần mở nhanh mã QR điểm danh.
- Người xem muốn hiểu sản phẩm làm gì, dữ liệu lấy từ đâu và giới hạn của bản demo.

## 3. Ý tưởng thiết kế

Giao diện đi theo hướng **bảng tin học đường**: nền giấy sáng, chữ đậm, thẻ sự kiện có nhãn danh mục, trạng thái và một khối QR nổi bật. Cảm giác quen thuộc như đọc thông báo của trường nhưng gọn hơn, có tìm kiếm và lọc.

Các nguyên tắc:

1. **Một việc chính:** tìm sự kiện và mở QR.
2. **Nói rõ dữ liệu mẫu:** mọi khu vực có sự kiện đều ghi “Dữ liệu mẫu”.
3. **Không giả vờ là kênh chính thức:** đầu trang ghi rõ đây là đồ án học tập.
4. **QR chỉ là công cụ:** không che mất thông tin thời gian, địa điểm, đơn vị tổ chức.

## 4. Bố cục

| Phần | Nội dung |
|---|---|
| Hero | Tên sản phẩm, câu định vị, 3 thông tin nhanh, bảng tin mini và QR mẫu |
| Nguyên tắc | Ba cam kết ngắn: nguồn công khai, một bảng tin, QR nhanh |
| Vấn đề | Thông tin rải rác, deadline dễ bỏ lỡ, điểm danh thủ công |
| Cách hoạt động | 4 bước: thu thập → chuẩn hóa → hiển thị → quét QR |
| Bảng tin mẫu | Tìm kiếm, lọc danh mục, 6 thẻ sự kiện, chi tiết và nút mở QR |
| Tính năng | Bảng tin, tìm kiếm/lọc, QR check-in/out, dùng trên điện thoại |
| Minh chứng | Ảnh chụp sản phẩm thật và liên kết bản đang chạy |
| Nhóm | Vai trò, cách liên hệ, ghi chú học tập |

## 5. Hệ thống thị giác

### Màu

- `--ink: #171a2e` — chữ chính.
- `--paper: #f4f6fb` — nền giấy.
- `--surface: #ffffff` — thẻ, modal.
- `--indigo: #3d46a6` — hành động chính, liên kết.
- `--sky: #57c7f2` — điểm nhấn, focus trên nền tối.
- `--green: #117a55` — trạng thái sắp diễn ra/check-in.
- `--amber: #a15c00` — cảnh báo nhẹ, nhãn demo.
- `--red: #d7263d` — lỗi hoặc trạng thái đã kết thúc.
- `--muted: #5d6478` — chữ phụ.

### Chữ

- **Be Vietnam Pro**, tự lưu 5 mức 400/500/600/700/800, có subset tiếng Việt.
- Tiêu đề lớn, khoảng dòng chặt; nội dung 16px, line-height 1.6.
- Không dùng quá ba cỡ chữ trong một thẻ sự kiện.

### Hình ảnh

- Logo NTU lấy từ bộ nhận diện của trường, dùng cho mục đích học tập.
- Minh họa hero do nhóm vẽ bằng SVG.
- Ảnh sản phẩm do nhóm chụp từ NTU-Event thật.
- Không dùng ảnh stock; không có ảnh do AI tạo trong bản này.

## 6. Thành phần chính

### Thẻ sự kiện

- Nhãn danh mục: Kỹ năng, CLB, Cộng đồng, Học thuật.
- Trạng thái: “Sắp diễn ra” hoặc “Đã kết thúc”.
- Tên sự kiện, thời gian, địa điểm, đơn vị tổ chức.
- Nút “Chi tiết” mở phần mô tả ngắn.
- Nút “Mở QR” mở hộp thoại QR.

### Bộ lọc

- Ô tìm kiếm không phân biệt dấu tiếng Việt.
- Chip lọc: Tất cả, Kỹ năng, CLB, Cộng đồng, Học thuật, Đã kết thúc.
- Bộ đếm “Hiển thị N/6 sự kiện mẫu”.
- Trạng thái rỗng có nút xóa bộ lọc.

### Hộp thoại QR

- Hai chế độ: Check-in và Check-out.
- QR được tạo ngay trên trình duyệt, không gọi API.
- Nội dung QR là URL hiện tại kèm `#checkin-<mã>` hoặc `#checkout-<mã>`.
- Nút “Mô phỏng quét” đóng hộp thoại, hiện banner xác nhận và tô sáng thẻ.
- Ghi rõ: “Mô phỏng, không phải điểm danh thật”.

## 7. Tương tác và trạng thái

- Menu mobile đóng/mở bằng nút, đóng khi chọn mục hoặc nhấn Escape.
- Nút chi tiết đổi nhãn “Chi tiết”/“Thu gọn” và cập nhật `aria-expanded`.
- Hộp thoại QR: khóa cuộn nền, focus vào nút đóng, trap Tab, trả focus về nút đã mở.
- Banner mô phỏng dùng `role="status"`, được focus và cuộn tới.
- Deep link `#checkin-DEMO-CLB` mở đúng thẻ và hiện banner.

## 8. Responsive

- Desktop ≥ 981px: lưới 3 cột.
- Tablet 681–980px: lưới 2 cột.
- Mobile ≤ 680px: lưới 1 cột, nút chạm tối thiểu 44px, hộp thoại QR cao tối đa theo viewport.
- Đã kiểm tra 1440×900 và 390×844; không tràn ngang.

## 9. Accessibility

- Có skip link, landmark `header/main/footer`, tiêu đề theo thứ tự.
- Ảnh có alt; ảnh trang trí dùng `aria-hidden`.
- Nút có nhãn rõ; trạng thái không chỉ dựa vào màu.
- Focus nhìn thấy rõ; tôn trọng `prefers-reduced-motion`.
- Hộp thoại có `role="dialog"`, `aria-modal`, `aria-labelledby`.
- Bộ lọc dùng `aria-pressed`; banner dùng `role="status"`.

## 10. Giới hạn

- Sự kiện là dữ liệu mẫu, không phải lịch thật.
- QR là mô phỏng; không kết nối hệ thống điểm danh.
- Không có đăng nhập, không thu thập dữ liệu cá nhân.
- Bản giới thiệu không gọi API thật; sản phẩm thật nằm ở `https://ntu-checker-delta.vercel.app/`.
