# Checklist nộp bài — NTU-Event

## 1. Thông tin nhóm

- [ ] Thay `[Tên nhóm]`, `[Tên giảng viên]`, `[Mã học phần]` trong `README.md`, `AI_USE_STATEMENT.md`, bìa `BAO_CAO.html`.
- [ ] Thay `[Họ và tên]`, `[MSSV]`, `[Lớp]`, phân công thật trong `README.md` và `AI_USE_STATEMENT.md`.
- [ ] Thay `[Email liên hệ]` hoặc dùng link GitHub profile công khai.
- [ ] Giữ đúng số thành viên 3–5 người; thêm/bớt dòng vai trò nếu cần.

## 2. Sản phẩm

- [ ] Chạy `cd do_an/website && node serve.mjs`, mở `http://127.0.0.1:8090/`.
- [ ] Kiểm tra 6 thẻ sự kiện mẫu, tìm kiếm, bộ lọc, chi tiết, modal QR, deep link và banner mô phỏng.
- [ ] Chạy `node do_an/minh-chung/test-ui.mjs`, xác nhận `pass: true`, `failures: []`.
- [ ] Chụp lại ảnh desktop/mobile/QR nếu giao diện thay đổi.
- [ ] Kiểm tra `https://ntu-checker-delta.vercel.app/` còn hoạt động.

## 3. Hồ sơ

- [ ] `README.md` mô tả đúng bảng tin sự kiện công khai + QR, không còn nội dung “8 câu kiểm chứng”.
- [ ] `PROMPT_LOG.md` có đủ 8 prompt, ghi trung thực ảnh AI thất bại.
- [ ] `AI_USE_STATEMENT.md` có thông tin nhóm và cam kết.
- [ ] `TAI_LIEU_THAM_KHAO.md` có 8 nguồn, ít nhất 2 nguồn chính thức/học thuật.
- [ ] `KIEM_THU.md` khớp với `minh-chung/ket-qua-kiem-tra.json`.
- [ ] `BAO_CAO.html` và `BAO_CAO.pdf` đã cập nhật; chạy `node do_an/minh-chung/build-pdf.mjs` sau khi sửa bìa.

## 4. An toàn và minh bạch

- [ ] Không có `.env`, `.tgc`, `.profile*`, mật khẩu, TGC, token, OTP, `sID` trong commit.
- [ ] Không có tên/số điện thoại/email cá nhân trong dữ liệu mẫu hoặc ảnh chụp.
- [ ] Ghi rõ sự kiện là dữ liệu mẫu; QR là mô phỏng, không phải điểm danh thật.
- [ ] Ảnh có nguồn: SVG nhóm tự vẽ, ảnh chụp sản phẩm thật.
- [ ] Repo private đã cấp quyền cho giảng viên, hoặc chuyển public nếu được phép.

## 5. Lệnh kiểm tra nhanh

```powershell
node --check do_an/website/assets/app.js
node do_an/minh-chung/test-ui.mjs
node do_an/minh-chung/build-pdf.mjs
git status --short
```
