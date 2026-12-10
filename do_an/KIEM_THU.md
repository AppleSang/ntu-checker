# Kiểm thử — NTU-Event · Kiểm chứng trước khi tin

## 1. Môi trường

- **Ngày:** 10/12/2026.
- **Máy:** Windows, Node.js 26.
- **Trình duyệt:** Chrome do Playwright điều khiển (headless).
- **Cách chạy:** `cd do_an/website` → `node serve.mjs` → `http://127.0.0.1:8090/`.
- **Kích thước:** desktop 1440×1000; mobile 390×844.
- **Script:** `minh-chung/test-ui.mjs`; kết quả JSON: `minh-chung/ket-qua-kiem-tra.json`.
- **Ảnh:** `screenshots/website-desktop.png`, `website-mobile.png`, `website-tool.png`, `website-result.png`, `website-tool-mobile.png`, `website-proof.png`.

## 2. Kịch bản và kết quả

| # | Kịch bản | Kết quả thực tế | Đạt |
|---|----------|-----------------|-----|
| 1 | Mở trang, đọc tiêu đề | `NTU-Event · Kiểm chứng trước khi tin` | ✅ |
| 2 | Kiểm tra H1 | “Trước khi bấm đăng ký, hãy kiểm chứng.” | ✅ |
| 3 | Đếm section trong `main` | 10 section | ✅ |
| 4 | Ảnh minh họa hero | SVG 800×600, `complete: true` | ✅ |
| 5 | Tràn ngang desktop | 0px | ✅ |
| 6 | Font tiếng Việt | 5 weight (400–800), 10 file tải đúng | ✅ |
| 7 | Submit khi chưa có tên | Báo “Hãy điền tên sự kiện…”, focus vào ô tên | ✅ |
| 8 | Submit khi có tên, thiếu 8 câu | Báo “Còn 8 câu chưa trả lời…”, đánh dấu 8 fieldset | ✅ |
| 9 | Vị trí hộp lỗi | Nằm trên khu vực tab, trong viewport | ✅ |
| 10 | Focus sau khi báo thiếu câu | `#formError` nhận focus | ✅ |
| 11 | Ví dụ “Chính thức” | 100/100 — Đủ tin cậy để cân nhắc | ✅ |
| 12 | Focus sau khi tạo phiếu | `#resultTitle` nhận focus | ✅ |
| 13 | Meta kết quả | `08:11 · 10/12/2026 · Kênh chính thức… · 8/8 câu` | ✅ |
| 14 | Sao chép phiếu | “Đã sao chép phiếu.” | ✅ |
| 15 | Tải tệp | `phieu-kiem-chung-202612100111.txt` | ✅ |
| 16 | Chuyển tab bằng ArrowRight | Sang “02 Nội dung” | ✅ |
| 17 | Sửa câu trả lời sau khi có kết quả | Kết quả cũ ẩn ngay, không còn copy/tải bản cũ | ✅ |
| 18 | Lưu lịch sử tối đa 5 | Sau 9 lần lưu còn 5 phiếu | ✅ |
| 19 | Tràn ngang mobile | 0px | ✅ |
| 20 | Menu mobile | `aria-expanded` true/false; menu hiện/ẩn đúng | ✅ |
| 21 | Kết quả trên mobile | Không tràn ngang (0px) | ✅ |
| 22 | Nút ví dụ trên mobile | 85×44px (đạt vùng chạm 44px) | ✅ |
| 23 | Console và request lỗi | 0 lỗi console; 0 request thất bại | ✅ |
| 24 | Ví dụ “Đáng ngờ” / “Mơ hồ” | 8/100 (Rủi ro cao) / 55/100 (Cần kiểm tra thêm) | ✅ |
| 25 | Nhãn hồ sơ trong footer | 4 nhãn đúng; 0 liên kết tới kho riêng; nút GitHub mở profile công khai | ✅ |

### Kết quả JSON rút gọn

```json
{
  "officialScore": "100",
  "officialLevel": "Đủ tin cậy để cân nhắc",
  "questionsMissingAfterName": 8,
  "errorFocus": "formError",
  "errorAboveTabs": true,
  "exampleButtonSize": { "width": 85, "height": 44 },
  "footerDocLabelCount": 4,
  "footerDocLinkCount": 0,
  "resultFocus": "resultTitle",
  "staleResultHidden": true,
  "suspiciousScore": "8",
  "unclearScore": "55",
  "historyCountAfterLimit": 5,
  "desktopOverflow": 0,
  "mobileOverflow": 0,
  "mobileResultOverflow": 0,
  "consoleErrors": [],
  "failedRequests": []
}
```

> Lần chạy này lưu 9 phiếu (chính thức, chính thức sau khi sửa, đáng ngờ, mơ hồ và 5 lần lặp kiểm tra giới hạn); lịch sử còn đúng 5. Điểm 8 và 55 được đo trong cùng lần chạy, không dùng lại số liệu cũ.

## 3. Năm lỗi UI đã sửa (trước khi review)

| # | Lỗi | Nguyên nhân | Cách sửa | Minh chứng |
|---|-----|-------------|----------|------------|
| 1 | Menu mobile không mở | JS query `#siteNav`, HTML dùng `#site-nav` | Đổi selector, cập nhật `aria-expanded` | Test mobile: menu mở/đóng đúng |
| 2 | Ảnh proof 404 | Ảnh nằm ngoài thư mục server tĩnh (`../screenshots`) | Copy vào `website/assets/img/`, đổi đường dẫn | Không còn request lỗi; ảnh 1440×1000 và 390×844 |
| 3 | Ảnh hero thiếu, caption sai | Ba lần tạo ảnh AI thất bại; HTML vẫn trỏ `hero-ai.png` | Vẽ `hero-illustration.svg`, đổi `src`/caption | Ảnh 800×600; caption “do nhóm thiết kế bằng SVG” |
| 4 | Ngày khó đọc | Chuỗi “07:37 10/12/2026” thiếu dấu phân cách | Đổi thành “08:11 · 10/12/2026” | Meta kết quả thực tế |
| 5 | Liên kết hồ sơ trong footer 404 | Footer dùng `../README.md` nhưng server tĩnh chỉ phục vụ `website/`; các tệp nằm ở thư mục cha. Khi trỏ GitHub, kho private nên vẫn 404 với người ngoài | Bỏ liên kết tới kho riêng, giữ 4 nhãn chữ; nút GitHub trỏ profile công khai | `footerDocLabelCount: 4`, `footerDocLinkCount: 0`; profile GitHub trả HTTP 200 |

## 4. Năm góp ý của reviewer độc lập và cách xử lý

Reviewer đọc `index.html`, `styles.css`, `app.js`, kiểm tra nhanh ở 390×844 và 390×667. Nhóm không sửa máy móc; mỗi mục dưới đây đã được tái hiện hoặc kiểm tra lại.

| # | Góp ý | Cách xử lý | Minh chứng |
|---|-------|------------|------------|
| 1 | Sau khi tạo phiếu, focus vẫn ở nút submit; người dùng bàn phím không được đưa vào kết quả | Thêm `tabindex="-1"` cho `#resultTitle`; gọi `resultTitle.focus()` sau `renderResult()` | `resultFocus: "resultTitle"` |
| 2 | Hộp lỗi “còn câu chưa trả lời” nằm dưới form, ngoài viewport; chỉ đổi màu, không có nhãn | Chuyển `#formError` lên trên tab; thêm `tabindex="-1"`, focus khi lỗi; thêm `aria-invalid`, `aria-describedby`, badge “Chưa trả lời” cho từng câu | `errorFocus: "formError"`, `errorAboveTabs: true`, `questionsMissingAfterName: 8` |
| 3 | Kết quả cũ vẫn hiện và vẫn copy/tải được sau khi sửa câu trả lời | Thêm `invalidateResult()`: ẩn kết quả, xóa `lastResult` khi tên/nguồn/link/câu trả lời thay đổi | `staleResultHidden: true` |
| 4 | Viền control và focus quá nhạt (khoảng 1,56:1 và 1,8:1) | Thêm token `--control-line: #767f8f` cho input/segmented/tab; đổi focus sang indigo; input focus có outline 2px indigo + ring sky | Kiểm tra thủ công: #767F8F trên trắng ≈ 4,0:1; indigo trên nền sáng > 7:1 |
| 5 | Nút ví dụ quá nhỏ (63,4×25,6px), dễ chạm nhầm và ghi đè dữ liệu | Tăng `.text-btn` lên tối thiểu 44px; thêm xác nhận trước khi thay câu trả lời đang có | `exampleButtonSize: 85×44`; hộp thoại xác nhận xuất hiện 8 lần trong test |

**Điểm mạnh reviewer ghi nhận:** form dùng `<fieldset><legend>` + radio thật; tabs có `role="tablist"`, roving `tabindex`, hỗ trợ Arrow/Home/End; có skip-link và `prefers-reduced-motion`. Nhóm giữ nguyên cấu trúc này, chỉ sửa phần thông báo/focus.

## 5. Hạn chế của kiểm thử

- Chưa chạy axe-core hoặc kiểm tra với trình đọc màn hình thật (NVDA/VoiceOver); mới kiểm tra DOM, focus và tương phản thủ công.
- Chưa có người dùng ngoài nhóm tham gia test usability; các kết luận UX dựa trên quan sát và reviewer.
- Chưa kiểm tra Safari/Firefox; mới kiểm tra Chrome trên Windows.
- Ba ví dụ là dữ liệu mô phỏng, không phải khảo sát thật.
- `localStorage` có thể bị chặn ở chế độ riêng tư; khi đó lịch sử không lưu nhưng form vẫn dùng được.

## 6. Cách chạy lại kiểm thử

```bash
cd do_an/website
node serve.mjs
# terminal khác, tại thư mục gốc repo:
node do_an/minh-chung/test-ui.mjs
node do_an/minh-chung/capture.mjs
```

Yêu cầu: Node.js 18+, Chrome, và gói `playwright-core` có trong `node_modules` của repo. Nếu chưa có:

```bash
npm install --no-save playwright-core
```
