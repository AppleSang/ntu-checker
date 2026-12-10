# Minh chứng kiểm thử

Thư mục này chứa script và kết quả để tái lập kiểm thử của website NTU-Event.

## Tệp

| Tệp | Mục đích |
|-----|----------|
| `test-ui.mjs` | Kiểm thử Playwright: tải trang, font, ảnh, form, validation, focus, copy/download, lịch sử, mobile nav, tràn ngang, console. |
| `ket-qua-kiem-tra.json` | Kết quả chạy thật ngày 10/12/2026. |
| `capture.mjs` | Chụp lại ảnh website desktop/mobile/tool/result/proof. |
| `build-pdf.mjs` | In `BAO_CAO.html` thành `BAO_CAO.pdf` (A4, có số trang). |

## Cách chạy

Tại thư mục gốc repo:

```bash
cd do_an/website
node serve.mjs
```

Terminal khác:

```bash
node do_an/minh-chung/test-ui.mjs
node do_an/minh-chung/capture.mjs
node do_an/minh-chung/build-pdf.mjs
```

Yêu cầu: Node.js 18+, Chrome, `playwright-core` trong `node_modules`. Nếu thiếu:

```bash
npm install --no-save playwright-core
```

## Ảnh chụp

- `../screenshots/website-desktop.png` — hero desktop 1440×1000.
- `../screenshots/website-mobile.png` — hero mobile 390×844.
- `../screenshots/website-tool.png` — form và aside desktop.
- `../screenshots/website-result.png` — phiếu 100/100 desktop.
- `../screenshots/website-tool-mobile.png` — phiếu 55/100 mobile.
- `../screenshots/website-proof.png` — phần sản phẩm đang chạy.
- `../screenshots/desktop-app.png`, `mobile-app.png` — ảnh NTU-Event thật.

## Lưu ý

- Script chỉ chạy trên máy local; không gửi dữ liệu lên server.
- Không có mật khẩu, OTP, API key hay dữ liệu cá nhân trong thư mục này.
- Kết quả JSON là nguồn đối chiếu cho bảng trong `../KIEM_THU.md`; không sửa số liệu khi chưa chạy lại.
