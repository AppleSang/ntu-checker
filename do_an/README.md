# NTU-Event · Kiểm chứng trước khi tin

> Đồ án Kỹ năng số — website/prototype hướng dẫn sinh viên kiểm chứng thông tin sự kiện trước khi đăng ký, chuyển khoản hoặc chia sẻ.

Đây là sản phẩm học tập, **không phải kênh chính thức** của Trường Đại học Nha Trang. Logo NTU thuộc Trường Đại học Nha Trang và chỉ được dùng để nhận diện trong phạm vi bài học.

## 1. Thông tin nhóm

> Điền thông tin thật trước khi nộp. Không tự bịa tên, MSSV hoặc phân công.

| Họ và tên | MSSV | Lớp | Phân công chính |
|-----------|------|-----|-----------------|
| `[Họ và tên]` | `[MSSV]` | `[Lớp]` | Nội dung & kiểm chứng (nhóm trưởng) |
| `[Họ và tên]` | `[MSSV]` | `[Lớp]` | Thiết kế & frontend |
| `[Họ và tên]` | `[MSSV]` | `[Lớp]` | Kiểm thử & dữ liệu |
| `[Họ và tên]` | `[MSSV]` | `[Lớp]` | Báo cáo & nguồn |

- **Giảng viên hướng dẫn:** `[Tên giảng viên]`
- **Học phần:** `[Mã học phần]` — Kỹ năng số
- **Năm học:** 2026–2027
- **Kho mã nguồn:** https://github.com/AppleSang/ntu-checker (kho private; cấp quyền cho giảng viên khi nộp)

## 2. Ý tưởng và mục tiêu

Sinh viên nhận rất nhiều tin sự kiện qua Facebook, Zalo, email và tin nhắn chuyển tiếp. Một bài đăng có thể được chia sẻ hàng trăm lần nhưng vẫn thiếu câu trả lời: ai tổ chức, thông tin có nhất quán không, link đăng ký có đúng tên miền không, và tiền có đi đúng chỗ không.

**NTU-Event · Kiểm chứng trước khi tin** là một lớp kiểm tra nhỏ trước khi hành động:

- Giúp người đọc nhận ra tín hiệu đáng ngờ.
- Đưa ra 8 câu hỏi ngắn, có trọng số rõ ràng.
- Trả về điểm tin cậy, lý do và việc cần làm tiếp theo.
- Không gửi dữ liệu lên server, không yêu cầu tài khoản.

Sản phẩm **không** thay thế cơ quan chức năng hoặc ban tổ chức; đây là công cụ hỗ trợ ra quyết định.

## 3. Sản phẩm

### 3.1 Website prototype

Thư mục `website/` chứa website tĩnh hoàn chỉnh:

- **Vấn đề** (`#van-de`): ba kiểu thất bại thường gặp khi đọc tin sự kiện.
- **Cách hoạt động** (`#cach-lam`): bốn bước từ dừng lại đến hành động.
- **Công cụ kiểm chứng** (`#kiem-chung`): form 3 tab, 8 câu hỏi, kết quả và lịch sử.
- **Tính năng** (`#tinh-nang`): feed tự cập nhật, kiểm chứng, QR check-in/out, mobile.
- **Sản phẩm đang chạy**: ảnh chụp và liên kết tới NTU-Event thật.
- **Nhóm & liên hệ** (`#nhom`): bốn vai trò và kênh liên hệ.

### 3.2 Công cụ kiểm chứng

8 tiêu chí, tổng trọng số 100:

| Mã | Tiêu chí | Trọng số |
|----|----------|----------|
| q1 | Người đăng là kênh chính thức | 18 |
| q2 | Ngày, giờ, địa điểm cụ thể và nhất quán | 10 |
| q3 | Có ít nhất hai nguồn độc lập | 11 |
| q4 | Link/tệp trỏ đúng tên miền chính thức | 13 |
| q5 | Có thông tin liên hệ rõ ràng | 14 |
| q6 | Không tạo áp lực chuyển khoản/thời hạn giả | 9 |
| q7 | Tìm được thông báo gốc của ban tổ chức | 15 |
| q8 | Sẵn sàng xác nhận qua kênh khác | 10 |

Mỗi câu trả lời: **Có = 1**, **Chưa rõ = 0,4**, **Không = 0**. Điểm cuối cùng được làm tròn:

- **80–100:** Đủ tin cậy để cân nhắc.
- **50–79:** Cần kiểm tra thêm.
- **0–49:** Rủi ro cao.

Kết quả còn liệt kê tiêu chí yếu, hành động tiếp theo, cho phép sao chép/tải `.txt` và lưu tối đa 5 phiếu gần nhất trong `localStorage` của trình duyệt.

### 3.3 Sản phẩm NTU-Event đang chạy

Website giới thiệu và dẫn tới sản phẩm thật:

**https://ntu-checker-delta.vercel.app/**

Sản phẩm thật có feed hoạt động ngoại khóa tự làm mới, lọc sự kiện hết hạn theo giờ Việt Nam và hỗ trợ điểm danh QR. Mã nguồn đầy đủ nằm trong kho GitHub ở mục 1.

## 4. Cách mở và chạy

### Cách nhanh (khuyến nghị)

Cần **Node.js 18+**. Mở terminal tại thư mục này:

```bash
cd do_an/website
node serve.mjs
```

Sau đó mở:

```text
http://127.0.0.1:8090/
```

`serve.mjs` chỉ dùng thư viện chuẩn của Node, không cần cài thêm gói.

### Cách mở trực tiếp

Mở `do_an/website/index.html` bằng Chrome/Edge. Cách này vẫn xem được giao diện và làm form, nhưng một số trình duyệt có thể hạn chế clipboard hoặc `localStorage` khi chạy bằng `file://`. Dùng `serve.mjs` nếu cần kiểm thử đầy đủ.

### Kiểm tra nhanh

1. Mở trang, cuộn tới **Công cụ**.
2. Bấm một trong ba ví dụ: `Chính thức`, `Đáng ngờ`, `Chưa rõ`.
3. Bấm **Tạo phiếu kiểm chứng**.
4. Thử **Sao chép phiếu**, **Tải .txt**, **Xóa lịch sử**.
5. Thu nhỏ cửa sổ về 390px, mở menu ba gạch.

## 5. Cấu trúc hồ sơ

```text
do_an/
├── README.md                  ← trang giới thiệu, hướng dẫn chạy
├── BAO_CAO.html               ← báo cáo bản đọc trên trình duyệt
├── BAO_CAO.pdf                ← báo cáo để nộp
├── PROMPT_LOG.md              ← 8 prompt quan trọng
├── AI_USE_STATEMENT.md        ← tuyên bố sử dụng AI
├── TAI_LIEU_THAM_KHAO.md      ← 8 nguồn, ngày truy cập
├── KIEM_THU.md                ← kịch bản, kết quả, lỗi đã sửa
├── CHECKLIST_NOP_BAI.md       ← đối chiếu yêu cầu trước khi nộp
├── THIET_KE.md                ← quyết định thiết kế
├── data/
│   ├── tieu-chi.csv           ← 8 tiêu chí và trọng số
│   └── vi-du-kiem-chung.csv   ← 3 mẫu kiểm thử
├── website/
│   ├── index.html
│   ├── serve.mjs
│   └── assets/                ← CSS, JS, font, SVG, ảnh chụp
├── screenshots/               ← ảnh minh chứng
└── minh-chung/                ← chỉ mục minh chứng
```

## 6. Đối chiếu yêu cầu đồ án

| Yêu cầu | Đáp ứng |
|---------|---------|
| Xác định vấn đề, người dùng, mục tiêu, dữ liệu, đầu ra | Mục 2; báo cáo chương 1–2 |
| Tối thiểu 5 nguồn, ≥2 nguồn chính thức/học thuật | `TAI_LIEU_THAM_KHAO.md` (8 nguồn) |
| Dataset nhỏ / bảng tổng hợp / nhật ký hành động / minh chứng | `data/*.csv`, `KIEM_THU.md`, `screenshots/` |
| ≥2 công cụ AI ở 2 giai đoạn khác nhau | AI coding agent (ý tưởng + code) và AI review agent (kiểm thử UX); xem `PROMPT_LOG.md` mục 1–2, 6 |
| Prompt Log ≥6 prompt | `PROMPT_LOG.md` (8 prompt) |
| AI Use Statement | `AI_USE_STATEMENT.md` |
| Không đưa mật khẩu/OTP/API key/dữ liệu nhạy cảm vào AI | Website tĩnh, không có biến môi trường hay khóa; dữ liệu form chỉ ở trình duyệt |
| Kiểm tra bản quyền, ghi nguồn ảnh/dữ liệu/mã | Footer, `TAI_LIEU_THAM_KHAO.md`, mục 9 |
| Sản phẩm chạy được, đặt trong một thư mục chung | `website/` + `serve.mjs`; kho GitHub |
| Không bịa dữ liệu, nguồn, kết quả kiểm thử | Dữ liệu mẫu ghi rõ “mẫu kiểm thử”; kết quả test có ảnh và log |
| Website có ≥4 phần theo gợi ý đề 11 | Vấn đề, giải pháp, tính năng, nhóm/liên hệ + demo |
| Kiểm tra desktop/mobile, ≥3 sửa lỗi UI | `KIEM_THU.md` mục 2–4 |
| Không có API key trong mã công khai | Không dùng API; `rg` kiểm tra không có `key/token/secret` |

## 7. AI và liêm chính học thuật

- AI được dùng để **gợi ý ý tưởng, cấu trúc, mã mẫu, nội dung nháp và phản biện UX**.
- Nhóm tự chọn phạm vi, viết lại nội dung, chỉnh code, chạy kiểm thử, chụp ảnh và đối chiếu nguồn.
- Không dùng ảnh do AI tạo: ba lần thử tạo ảnh đều thất bại do hạn mức/dịch vụ, nên nhóm vẽ SVG và ghi rõ “do nhóm thiết kế”.
- Không đưa dữ liệu cá nhân, mật khẩu, OTP, token hoặc thông tin nội bộ vào prompt.
- Chi tiết: `AI_USE_STATEMENT.md` và `PROMPT_LOG.md`.

## 8. Kiểm thử và minh chứng

- **Môi trường:** Chrome (Playwright), desktop 1440×1000, mobile 390×844.
- **Kết quả chính:** không tràn ngang; form chặn câu trả lời thiếu; ba ví dụ cho 100/8/55 điểm; menu mobile mở/đóng; ảnh proof tải đúng; không có lỗi console nghiêm trọng.
- **Lỗi đã sửa:** selector menu mobile sai (`#siteNav` → `#site-nav`), ảnh proof 404 do trỏ ra ngoài thư mục website, ảnh hero AI bị thiếu (thay bằng SVG), định dạng ngày thiếu dấu phân cách, liên kết hồ sơ trong footer 404 (kho private nên chuyển thành nhãn chữ, nút GitHub trỏ profile công khai).
- **Sửa theo review độc lập:** focus vào tiêu đề kết quả; đưa hộp lỗi lên trên tab và gắn badge/ARIA cho câu thiếu; ẩn kết quả cũ khi sửa đáp án; tăng tương phản viền/focus; tăng nút ví dụ lên 44px và thêm xác nhận trước khi ghi đè.
- **Ảnh:** `screenshots/website-desktop.png`, `website-mobile.png`, `website-tool.png`, `website-result.png`, `website-tool-mobile.png`, `website-proof.png`, `desktop-app.png`, `mobile-app.png`.
- **Nhật ký đầy đủ:** `KIEM_THU.md`.

## 9. Nguồn, bản quyền và giới hạn

- Font **Be Vietnam Pro** theo SIL Open Font License, tải từ Google Fonts [7].
- Logo NTU thuộc Trường Đại học Nha Trang; dùng trong bài học, có ghi nguồn ở footer.
- Hình minh họa hero do nhóm vẽ bằng SVG; không dùng ảnh stock.
- Ảnh chụp sản phẩm do nhóm chụp từ website NTU-Event.
- Mã nguồn tham khảo: xem kho GitHub; không sao chép nguyên mã của bên thứ ba.
- **Giới hạn:** đây là prototype tĩnh, không xác thực thay người dùng, không tự crawl hay kiểm tra link thật, điểm số chỉ mang tính hỗ trợ. Không dùng thay cho cảnh giác cá nhân.

## 10. Liên hệ

- Kho mã nguồn: https://github.com/AppleSang/ntu-checker
- Sản phẩm đang chạy: https://ntu-checker-delta.vercel.app/
- Email nhóm: `[Email liên hệ]`

> Trước khi nộp: thay các ô `[Họ và tên]`, `[MSSV]`, `[Lớp]`, `[Tên giảng viên]`, `[Mã học phần]`, `[Email liên hệ]` bằng thông tin thật; giữ nguyên phần ghi công và tuyên bố AI.
