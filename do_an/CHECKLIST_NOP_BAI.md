# Checklist nộp bài — NTU-Event

## 1. Thông tin người thực hiện

- [ ] Họ tên `Nguyễn Anh Sang` — MSSV `68132819` — lớp `68.CNTT-CLC`; giảng viên hướng dẫn `Phạm Thị Thu Thúy`; học phần `INT6001 — Kỹ năng số` khớp giữa `README.md`, `AI_USE_STATEMENT.md`, bìa `BAO_CAO.html`/PDF/DOCX.
- [ ] Sản phẩm hiện tại `https://ntu-event.anhsang.qzz.io/`; kho mã nguồn riêng tư `https://github.com/AppleSang/ntu-checker` đã cấp quyền cho giảng viên nếu học phần yêu cầu.
- [ ] Không còn placeholder tên nhóm, giảng viên hoặc thông tin thành viên cũ trong hồ sơ.

## 2. Sản phẩm

- [ ] Chạy local: `npm start` (tự đăng nhập theo `prestart`, cần phiên NTU còn hiệu lực) và `npm run frontend`; mở `http://127.0.0.1:8080/`.
- [ ] Kiểm tra bảng tin: tìm kiếm không dấu, lọc nhóm/trạng thái, mở/thu gọn chi tiết, trạng thái rỗng, cảnh báo đồng bộ (logo aura vàng + pulse, bấm logo mở toast 10 giây) và trợ lý hỏi đáp.
- [ ] `npm.cmd test`: 8/8 bộ kiểm thử đạt.
- [ ] `node backend/scripts/eval-ask.js --self-test`: 20/20 câu đạt theo mock; không trình bày là Gemini thật.
- [ ] `node do_an/minh-chung/test-truong-hop.mjs`: 60/60 kiểm tra đạt, 5 trường hợp, 6 ảnh mô phỏng; ghi `do_an/minh-chung/ket-qua-truong-hop.json`.
- [ ] Kiểm tra production `https://ntu-event.anhsang.qzz.io/`: `/api/status` trả 200 nhưng `/api/feed` trả 403 `BOT_DETECTED` với trình duyệt tự động; không vượt BotID, OTP hay kiểm soát an toàn.
- [ ] Kiểm tra ảnh minh chứng: 7 ảnh trong báo cáo (6 ảnh mô phỏng local + `that-te-production-botid-chan.png`); không dùng ảnh cũ `website-desktop.png`/`website-result.png`.

## 3. Hồ sơ

- [ ] `README.md`, `THIET_KE.md` mô tả đúng sản phẩm hiện tại, không còn nội dung của bản giới thiệu tĩnh cũ.
- [ ] `PROMPT_LOG.md` có 13 prompt tiêu biểu, ghi trung thực lần thử ảnh AI thất bại (không dùng trong báo cáo).
- [ ] `AI_USE_STATEMENT.md` có thông tin người thực hiện, công cụ AI (`AI coding assistant (OpenCode & skill)`, `ChatGPT`, `Gemini API`) và cam kết.
- [ ] `TAI_LIEU_THAM_KHAO.md` có 7 nguồn, ít nhất 2 nguồn chính thức/học thuật.
- [ ] `KIEM_THU.md` khớp `minh-chung/ket-qua-truong-hop.json` (60/60) và `ket-qua-kiem-tra.json` của bản giới thiệu tĩnh cũ (30/30).
- [ ] `BAO_CAO.html`, `BAO_CAO.pdf` và `BAO_CAO.docx` đồng bộ với bản HTML hiện tại; PDF xuất bằng `node do_an/minh-chung/build-pdf.mjs`.
- [ ] Báo cáo đã rà Unicode tiếng Việt (UTF-8/NFC) và không còn nội dung cũ.

## 4. An toàn và minh bạch

- [ ] Không có `.env`, `.tgc`, `.profile*`, mật khẩu, TGC, token, OTP, `sID` hay khóa `GEMINI_API_KEY` trong commit; không commit `Do_an_KNS.docx` hay `do_an/feedback.txt`.
- [ ] Không có tên/số điện thoại/email cá nhân trong dữ liệu mẫu hoặc ảnh chụp.
- [ ] Ghi rõ dữ liệu mẫu `DEMO001`–`DEMO003`, API giả lập local và phản hồi chatbot mock, không phải lịch thật của NTU hay Gemini thật; cache feed local cũ ghi 05/12/2026.
- [ ] Ghi rõ chưa có phản hồi người dùng thật; production `/api/feed` bị BotID chặn 403 khi kiểm thử tự động.
- [ ] Ảnh có nguồn: SVG tự vẽ, ảnh chụp giao diện thật/mô phỏng local và ảnh production; không dùng ảnh AI.
- [ ] Repo private đã cấp quyền cho giảng viên, hoặc chuyển public nếu được phép.

## 5. Lệnh kiểm tra nhanh

```powershell
npm.cmd test
node backend/scripts/eval-ask.js --self-test
# Terminal khác: npm run frontend
node do_an/minh-chung/test-truong-hop.mjs
node do_an/minh-chung/build-pdf.mjs
git status --short
```
