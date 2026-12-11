# Website giới thiệu NTU-Event

Trang tĩnh giới thiệu NTU-Event: một bảng tin tổng hợp các sự kiện được đăng công khai trên NTU Connections, kèm mã QR mẫu để minh họa thao tác check-in/check-out.

## Chạy

```powershell
cd do_an/website
node serve.mjs
```

Mở `http://127.0.0.1:8090/`. Có thể mở trực tiếp `index.html`, nhưng nên dùng server để kiểm tra đúng đường dẫn asset.

## Cấu trúc

- `index.html`: trang giới thiệu, bảng tin mẫu, bộ lọc/tìm kiếm, modal QR, phần tính năng, minh chứng và nhóm.
- `assets/app.js`: lọc sự kiện, mở/đóng chi tiết, modal QR, mô phỏng check-in/check-out, deep link `#checkin-<mã>` / `#checkout-<mã>`, menu mobile.
- `assets/qrcode-generator.js`: thư viện QR MIT của Kazuhiko Arase, dùng cục bộ, không gọi mạng.
- `assets/styles.css`: giao diện responsive, font Be Vietnam Pro tự lưu.
- `assets/img/`: logo, ảnh chụp sản phẩm thật và hình minh họa SVG do nhóm làm.

## Dữ liệu và giới hạn

- Sáu sự kiện trong mục **Bảng tin mẫu** là dữ liệu mô phỏng, không phải lịch thật của NTU.
- Mã QR mã hóa URL hiện tại với hash `#checkin-...` hoặc `#checkout-...`; nút **Mô phỏng quét** chỉ hiển thị thông báo trên trình duyệt.
- Website không gọi API, không gửi form, không lưu dữ liệu cá nhân, không có API key.
- Không có thông tin liên hệ cá nhân, số điện thoại, email hay MSSV trong dữ liệu mẫu.

## Kiểm thử

Từ thư mục gốc repo:

```powershell
node do_an/minh-chung/test-ui.mjs
```

Kết quả được ghi vào `do_an/minh-chung/ket-qua-kiem-tra.json`. Test kiểm tra desktop/mobile, bộ lọc, chi tiết, QR, deep link, focus, menu mobile, tràn ngang, console error và request lỗi.

## Ghi công

- Font Be Vietnam Pro: Google Fonts, SIL Open Font License.
- Thư viện QR: Kazuhiko Arase, MIT License.
- Ảnh chụp sản phẩm: nhóm tự chụp từ NTU-Event.
- Hình minh họa hero: nhóm tự vẽ bằng SVG, không dùng ảnh stock.
