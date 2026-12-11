# NTU-Event — Một bảng tin, một mã QR

> Hồ sơ đồ án Kỹ năng số · Website giới thiệu sản phẩm **NTU-Event**.
> Đây là sản phẩm học tập, không phải kênh chính thức của Trường Đại học Nha Trang.

## 1. Thông tin nhóm

- **Tên nhóm:** [Tên nhóm]
- **Giảng viên hướng dẫn:** [Tên giảng viên]
- **Học phần:** [Mã học phần] — Kỹ năng số
- **Kho mã nguồn:** https://github.com/AppleSang/ntu-checker (kho private; cấp quyền cho giảng viên khi nộp)
- **Sản phẩm đang chạy:** https://ntu-checker-delta.vercel.app/

| Vai trò | Họ và tên | MSSV | Lớp | Phân công chính |
|---|---|---|---|---|
| Nhóm trưởng | [Họ và tên] | [MSSV] | [Lớp] | Điều phối, nội dung, kiểm thử |
| Thành viên | [Họ và tên] | [MSSV] | [Lớp] | Giao diện, responsive |
| Thành viên | [Họ và tên] | [MSSV] | [Lớp] | Dữ liệu, mã QR, kiểm thử |
| Thành viên | [Họ và tên] | [MSSV] | [Lớp] | Tài liệu, minh chứng, báo cáo |

> Thay các ô `[Họ và tên]`, `[MSSV]`, `[Lớp]`, `[Tên nhóm]`, `[Tên giảng viên]`, `[Mã học phần]`, `[Email liên hệ]` bằng thông tin thật trước khi nộp. Không tự bịa thông tin nhóm.

## 2. Ý tưởng

Sinh viên NTU thường phải theo dõi nhiều nơi để biết hoạt động ngoại khóa: bảng tin NTU Connections, fanpage khoa/CLB, nhóm chat, email. Thông tin nằm rải rác nên dễ bỏ lỡ deadline, nhầm địa điểm hoặc không biết mã điểm danh.

**NTU-Event** gom các bài đăng sự kiện **công khai trên NTU Connections** về một bảng tin thống nhất. Mỗi sự kiện có:

- tên, thời gian, địa điểm, đơn vị tổ chức;
- liên kết về bài đăng gốc;
- mã QR check-in/check-out để thao tác điểm danh nhanh.

Website trong thư mục này là **bản giới thiệu tĩnh** dùng dữ liệu mẫu. Sản phẩm thật chạy tại Vercel và lấy feed công khai từ NTU Connections; website giới thiệu không gọi API, không thu thập dữ liệu người xem.

## 3. Sản phẩm

- **Website giới thiệu:** `do_an/website/index.html`
- **Bảng tin mẫu:** 6 sự kiện mô phỏng, có tìm kiếm, lọc theo nhóm, xem chi tiết và mở mã QR.
- **Mã QR:** minh họa luồng check-in/check-out; QR chứa mã sự kiện và trạng thái, không chứa thông tin cá nhân.
- **Sản phẩm thật:** https://ntu-checker-delta.vercel.app/

### Giới hạn của bản giới thiệu

- Toàn bộ sự kiện trong `website/` là **dữ liệu mẫu**, không phải lịch thật của NTU.
- Nút “Mô phỏng quét QR” chỉ minh họa luồng điểm danh; không ghi danh, không gửi dữ liệu lên server.
- Website không có đăng nhập, không có API key, không lưu thông tin cá nhân.
- Sản phẩm thật cần đăng nhập NTU để lấy dữ liệu; phần đó nằm ngoài website giới thiệu tĩnh.

## 4. Cách chạy

```powershell
cd do_an/website
node serve.mjs
# mở http://127.0.0.1:8090/
```

Kiểm thử giao diện:

```powershell
# từ thư mục gốc repo
node do_an/minh-chung/test-ui.mjs
```

Máy cần Node.js >= 20.12 và Chrome/Chromium cho Playwright. Kết quả mới nhất nằm ở `do_an/minh-chung/ket-qua-kiem-tra.json`.

## 5. Cấu trúc

```text
do_an/
├─ website/
│  ├─ index.html                 # trang giới thiệu + bảng tin mẫu + modal QR
│  ├─ assets/app.js              # tìm kiếm, lọc, chi tiết, QR, thông báo mô phỏng
│  ├─ assets/styles.css          # giao diện responsive
│  ├─ assets/qrcode-generator.js # thư viện QR MIT (Kazuhiko Arase)
│  ├─ assets/fonts/              # Be Vietnam Pro, self-host
│  ├─ assets/img/                # logo, SVG nhóm vẽ, ảnh chụp sản phẩm
│  └─ serve.mjs                  # static server local
├─ data/
│  ├─ tieu-chi.csv               # tiêu chí đưa sự kiện công khai vào bảng tin
│  ├─ vi-du-kiem-chung.csv       # 6 sự kiện mẫu khớp website
│  └─ README.md
├─ minh-chung/
│  ├─ test-ui.mjs                # kiểm thử Playwright
│  ├─ ket-qua-kiem-tra.json      # kết quả kiểm thử mới nhất
│  ├─ capture.mjs                # chụp ảnh minh chứng
│  └─ build-pdf.mjs              # xuất báo cáo PDF
├─ screenshots/                  # ảnh desktop/mobile/bảng tin/QR
├─ README.md
├─ KIEM_THU.md
├─ THIET_KE.md
├─ PROMPT_LOG.md
├─ AI_USE_STATEMENT.md
├─ TAI_LIEU_THAM_KHAO.md
├─ CHECKLIST_NOP_BAI.md
├─ BAO_CAO.html
└─ BAO_CAO.pdf
```

## 6. Đối chiếu yêu cầu đề tài

| Yêu cầu | Đáp ứng |
|---|---|
| Website có ít nhất 4 phần: vấn đề, giải pháp, chức năng, nhóm/liên hệ | 8 phần trong `main`: hero, nguyên tắc, vấn đề, cách hoạt động, bảng tin mẫu, tính năng, minh chứng, nhóm; footer liên hệ |
| Có thể chạy hoặc link triển khai | Chạy local bằng `serve.mjs`; sản phẩm thật tại Vercel |
| Dùng AI hỗ trợ HTML/CSS/JS nhưng nhóm đọc và chỉnh sửa | Có; xem `AI_USE_STATEMENT.md` và `PROMPT_LOG.md` |
| Kiểm tra desktop và mobile; sửa ít nhất 3 vấn đề giao diện/khả dụng | Đã kiểm tra 1440×900 và 390×844; các lỗi được ghi ở `KIEM_THU.md` |
| Hình ảnh có nguồn hoặc ghi rõ do AI tạo | Logo NTU, ảnh chụp sản phẩm, SVG nhóm vẽ; không dùng ảnh AI/stock |
| Không đưa API key hoặc thông tin tài khoản thật vào mã công khai | Website tĩnh không có API, không có `.env`, không có dữ liệu cá nhân |
| README kèm sản phẩm | File này |
| Prompt Log tối thiểu 6 prompt | 8 prompt trong `PROMPT_LOG.md` |
| AI Use Statement | `AI_USE_STATEMENT.md` |
| Ít nhất 5 nguồn, trong đó ≥2 nguồn chính thức/học thuật | 8 nguồn trong `TAI_LIEU_THAM_KHAO.md` |

## 7. Dữ liệu

- `data/tieu-chi.csv`: 7 tiêu chí để một sự kiện công khai được đưa vào bảng tin.
- `data/vi-du-kiem-chung.csv`: 6 sự kiện mẫu khớp với thẻ trên website.
- Cả hai file dùng UTF-8 **có BOM** để Excel trên Windows hiển thị đúng tiếng Việt.
- Không có tên, số điện thoại, email hay mã sinh viên của người khác trong dữ liệu.
- Các mã `DEMO-*` chỉ dùng cho bản mô phỏng.

## 8. Kiểm thử

Xem `KIEM_THU.md` để đọc 20 trường hợp kiểm thử và kết quả thật. Tóm tắt lần chạy mới nhất:

- `pass: true`, `failures: []`.
- 8 phần trong `main`, 6 thẻ sự kiện mẫu.
- Tìm kiếm, lọc, xóa lọc, xem chi tiết, mở QR, đổi check-in/check-out, mô phỏng quét QR và deep link đều hoạt động.
- Không tràn ngang ở desktop 1440×900 và mobile 390×844.
- Menu mobile mở/đóng được; hộp thoại QR nằm trong viewport.
- `consoleErrors: []`, `failedRequests: []`.

## 9. AI

- AI được dùng ở 2 giai đoạn: (1) coding agent hỗ trợ ý tưởng, cấu trúc, HTML/CSS/JS; (2) review agent độc lập rà soát UX/khả dụng.
- Nhóm đọc, chạy thử và chỉnh sửa mã; không dán nguyên văn kết quả AI.
- Ba lần thử tạo ảnh AI không đạt nên nhóm không dùng ảnh AI; hình minh họa là SVG do nhóm vẽ.
- Chi tiết: `AI_USE_STATEMENT.md`, `PROMPT_LOG.md`.

## 10. Nguồn tham khảo

Xem `TAI_LIEU_THAM_KHAO.md` — 8 nguồn, gồm NTU Connections, website NTU, W3C WCAG, MDN, Denso Wave QR, arXiv và web.dev.

## 11. Liên hệ

- GitHub công khai: https://github.com/AppleSang
- Email nhóm: `[Email liên hệ]`
- Sản phẩm: https://ntu-checker-delta.vercel.app/

> Trước khi nộp: điền đủ thông tin nhóm, cấp quyền kho private cho giảng viên, chạy lại kiểm thử và xuất lại PDF nếu có sửa bìa.
