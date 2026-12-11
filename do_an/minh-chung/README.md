# Minh chứng kiểm thử — NTU-Event

Thư mục này chứa mã kiểm thử và kết quả chạy thật cho website giới thiệu mới.

## Tệp

- `test-ui.mjs`: test Playwright cho desktop 1440×900 và mobile 390×844.
- `ket-qua-kiem-tra.json`: kết quả lần chạy gần nhất, ghi bằng UTF-8.
- `capture.mjs`: chụp ảnh website (desktop, mobile, bảng tin, QR).
- `build-pdf.mjs`: xuất `BAO_CAO.pdf` từ `BAO_CAO.html`.

## Cách chạy

```powershell
cd do_an/website
node serve.mjs
```

Mở terminal khác:

```powershell
node do_an/minh-chung/test-ui.mjs
node do_an/minh-chung/capture.mjs
node do_an/minh-chung/build-pdf.mjs
```

## Kết quả hiện tại

- `pass: true`, `failures: []`.
- 8 section, 6 thẻ sự kiện mẫu.
- Tìm kiếm “Git” còn 1 thẻ; lọc CLB còn 2; lọc Đã kết thúc còn 1.
- Mở/đóng chi tiết, mở modal QR, đổi check-in/check-out, mô phỏng điểm danh, deep link `#checkin-DEMO-CLB`, đóng banner, Escape và khôi phục focus đều đạt.
- Không tràn ngang desktop/mobile; `consoleErrors: []`; `failedRequests: []`.

## Giới hạn

- QR chỉ là mô phỏng trên trang tĩnh, không gọi API điểm danh thật.
- Sự kiện là dữ liệu mẫu, không phải lịch thật của NTU.
- Không thu thập dữ liệu người dùng, không có đăng nhập, không có API key.
