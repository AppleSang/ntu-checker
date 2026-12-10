# Checklist nộp bài — NTU-Event · Kiểm chứng trước khi tin

Dùng checklist này trước khi nộp. Mọi mục đều trỏ tới tệp hoặc lệnh có thể kiểm tra lại.

## 1. Hồ sơ tối thiểu theo đề bài

| Yêu cầu | Trạng thái | Minh chứng |
|---------|------------|------------|
| Sản phẩm chính chạy được, nằm trong một thư mục chung | ✅ | `website/`, chạy `node website/serve.mjs` |
| README ghi tên đề tài, thành viên, phân công, cách chạy, link kho | ⚠️ cần điền tên thật | `README.md` mục 1, 4 |
| Prompt Log ≥6 prompt, có công cụ/mục đích/kết quả/phần đã sửa | ✅ 8 prompt | `PROMPT_LOG.md` |
| AI Use Statement | ✅ | `AI_USE_STATEMENT.md` |
| ≥5 nguồn, ≥2 nguồn chính thức/học thuật | ✅ 8 nguồn, link HTTP 200 ngày 10/12/2026 | `TAI_LIEU_THAM_KHAO.md` |
| Dataset/bảng/nhật ký/minh chứng | ✅ | `data/*.csv`, `KIEM_THU.md`, `screenshots/`, `minh-chung/` |
| ≥2 công cụ AI ở 2 giai đoạn | ✅ | AI coding agent + AI review agent; AI image generator thử nhưng không dùng |
| Không có mật khẩu/OTP/API key/dữ liệu cá nhân | ✅ | Website tĩnh; đã rà `rg`, không có biến môi trường |
| Ghi nguồn ảnh/dữ liệu/mã | ✅ | Footer website, `README.md` mục 9, `TAI_LIEU_THAM_KHAO.md` |

## 2. Yêu cầu riêng của đề tài 11 (website)

| Yêu cầu | Trạng thái | Minh chứng |
|---------|------------|------------|
| ≥4 phần: vấn đề, giải pháp, chức năng, nhóm/liên hệ | ✅ 6 phần | `website/index.html` |
| Dùng AI hỗ trợ cấu trúc/code nhưng nhóm đọc và sửa | ✅ | `PROMPT_LOG.md`, `AI_USE_STATEMENT.md` |
| Kiểm tra desktop và mobile | ✅ 1440×1000, 390×844 | `KIEM_THU.md` mục 2, `screenshots/` |
| Sửa ≥3 vấn đề giao diện/khả dụng | ✅ 5 lỗi trước review + 5 góp ý review | `KIEM_THU.md` mục 3–4 |
| Ảnh có nguồn hoặc ghi rõ AI tạo | ✅ SVG do nhóm vẽ; ảnh chụp sản phẩm; logo NTU ghi nguồn | Footer, `website/README.md` |
| Không có API key/tài khoản thật trong mã công khai | ✅ | Không có API, không có `.env` |

## 3. Việc còn lại trước khi nộp

- [ ] Điền **họ tên, MSSV, lớp, phân công** thật vào `README.md` mục 1.
- [ ] Điền **tên nhóm, giảng viên, mã học phần** vào `README.md`, `AI_USE_STATEMENT.md` và bìa `BAO_CAO.html`.
- [ ] Điền **email liên hệ** thật (hoặc link GitHub profile công khai) vào `README.md` mục 10.
- [ ] Nếu sửa bìa báo cáo, chạy lại `node do_an/minh-chung/build-pdf.mjs`.
- [ ] Chạy lại `node do_an/minh-chung/test-ui.mjs` sau mọi thay đổi giao diện.
- [ ] Kiểm tra footer có 4 nhãn hồ sơ, không còn liên kết tới kho riêng; nút GitHub mở profile công khai.
- [ ] Kiểm tra quyền truy cập kho (public hoặc thêm giảng viên) và link sản phẩm Vercel.
- [ ] Không đưa `.env`, token, mật khẩu, OTP, `sID` hoặc dữ liệu cá nhân vào commit.

## 4. Lệnh kiểm tra nhanh

Tại thư mục gốc repo:

```bash
node --check do_an/website/assets/app.js
node --check do_an/minh-chung/test-ui.mjs
cd do_an/website && node serve.mjs
# terminal khác:
node do_an/minh-chung/test-ui.mjs
node do_an/minh-chung/capture.mjs
node do_an/minh-chung/build-pdf.mjs
```

Tìm các ô còn trống:

```bash
rg -n "\[(Họ và tên|MSSV|Lớp|Tên giảng viên|Mã học phần|Email|Tên nhóm|Điền tên nhóm)" do_an
```

## 5. Ghi chú trung thực

- Ba ví dụ trong `data/vi-du-kiem-chung.csv` là dữ liệu kiểm thử mô phỏng, không phải khảo sát thật.
- Chưa kiểm thử với người dùng ngoài nhóm, chưa chạy axe-core, chưa thử Safari/Firefox.
- Ba lần tạo ảnh AI đều thất bại; sản phẩm dùng SVG do nhóm vẽ, không ghi nhận sai là ảnh AI.
- Báo cáo và website không dùng số liệu khảo sát, không có kết quả test nào được bịa.
