# Minh chứng kiểm thử — NTU-Event

Thư mục này chứa mã kiểm thử và kết quả chạy thật cho bản giới thiệu tĩnh và kịch bản kiểm thử bổ sung trên sản phẩm NTU-Event hiện tại.

## Tệp

- `test-ui.mjs`: test Playwright cho desktop 1440×900 và mobile 390×844 của bản giới thiệu tĩnh.
- `ket-qua-kiem-tra.json`: kết quả lần chạy gần nhất của bản giới thiệu tĩnh, ghi bằng UTF-8.
- `capture.mjs`: chụp ảnh bản giới thiệu tĩnh (desktop, mobile, bảng tin, QR).
- `test-truong-hop.mjs`: kịch bản Playwright cho 5 trường hợp bổ sung, giả lập API local và lưu ảnh vào `do_an/screenshots/`.
- `ket-qua-truong-hop.json`: kết quả 56/56 kiểm tra bổ sung đạt, ghi bằng UTF-8.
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

## Kiểm thử bổ sung (12/2026)

```powershell
# Terminal 1: frontend thật tại http://127.0.0.1:8080/
npm run frontend
# Terminal 2:
node do_an/minh-chung/test-truong-hop.mjs
```

- Kết quả: `pass: true`, 56/56 kiểm tra đạt, `failures: []`.
- 5 trường hợp: không có sự kiện; dữ liệu hết hạn/chưa cập nhật; máy chủ/API lỗi; chatbot không tìm được thông tin; website hoạt động desktop/mobile.
- 6 ảnh minh chứng được lưu trong `do_an/screenshots/` với tên `truong-hop-*.png` và `website-hoat-dong-*.png`.
- API được giả lập local bằng Playwright route; phản hồi chatbot là mock, không phải Gemini thật. Kiểm tra production trực tiếp bị BotID chặn `/api/feed` (403).

## Kết quả bản giới thiệu tĩnh (ban đầu)

- `pass: true`, `failures: []`.
- 8 section, 6 thẻ sự kiện mẫu.
- Tìm kiếm “Git” còn 1 thẻ; lọc CLB còn 2; lọc Đã kết thúc còn 1.
- Mở/đóng chi tiết, mở modal QR, đổi check-in/check-out, mô phỏng điểm danh, deep link `#checkin-DEMO-CLB`, đóng banner, Escape và khôi phục focus đều đạt.
- Không tràn ngang desktop/mobile; `consoleErrors: []`; `failedRequests: []`.

## Giới hạn

- QR chỉ là mô phỏng trên trang tĩnh, không gọi API điểm danh thật.
- Sự kiện là dữ liệu mẫu, không phải lịch thật của NTU.
- Không thu thập dữ liệu người dùng, không có đăng nhập, không có API key.
