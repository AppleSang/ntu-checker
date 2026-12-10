# Website NTU-Event · Kiểm chứng trước khi tin

Website tĩnh, không cần build, không gọi API, không thu thập dữ liệu.

## Chạy

```bash
cd do_an/website
node serve.mjs
```

Mở http://127.0.0.1:8090/.

Hoặc mở trực tiếp `index.html`; một số trình duyệt có thể hạn chế clipboard/`localStorage` khi dùng `file://`.

## Cấu trúc

- `index.html` — nội dung và form 8 câu.
- `assets/styles.css` — giao diện responsive, font self-host.
- `assets/app.js` — tính điểm, validation, lịch sử, copy/download, tabs, mobile nav.
- `assets/fonts/` — Be Vietnam Pro (Vietnamese + Latin subsets).
- `assets/img/` — logo, SVG minh họa, ảnh chụp sản phẩm thật.

## Kiểm thử

Xem `../KIEM_THU.md` và `../minh-chung/`.

## Ghi công

- Logo NTU thuộc Trường Đại học Nha Trang.
- Font Be Vietnam Pro theo SIL Open Font License.
- Hình minh họa hero do nhóm vẽ bằng SVG; không dùng ảnh stock hay ảnh AI.
- Ảnh sản phẩm do nhóm chụp từ NTU-Event.
