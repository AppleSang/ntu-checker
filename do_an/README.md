# NTU-Event — Bảng tin hoạt động cho sinh viên NTU

> Hồ sơ đồ án học phần INT6001 — Kỹ năng số.
> Sản phẩm hiện tại: https://ntu-event.anhsang.qzz.io/ · Kho mã nguồn (riêng tư): https://github.com/AppleSang/ntu-checker

## 1. Thông tin người thực hiện

- **Họ và tên:** Nguyễn Anh Sang — **MSSV:** 68132819 — **Lớp:** 68.CNTT-CLC
- **Giảng viên hướng dẫn:** Phạm Thị Thu Thúy
- **Học phần:** INT6001 — Kỹ năng số
- **Sản phẩm hiện tại:** https://ntu-event.anhsang.qzz.io/
- **Kho mã nguồn:** https://github.com/AppleSang/ntu-checker (kho riêng tư)

## 2. Ý tưởng và sản phẩm

NTU-Event gom các hoạt động ngoại khóa được công khai trên NTU Connections về một bảng tin dễ đọc trên máy tính và điện thoại. Sản phẩm hiện tại gồm:

- **Bảng tin sự kiện:** thẻ hiển thị tiêu đề, thời gian, địa điểm, đơn vị tổ chức, nhóm, trạng thái và liên kết nguồn; ảnh đi qua proxy `/api/thumb`.
- **Tìm kiếm và lọc:** tìm kiếm không dấu, lọc theo nhóm và trạng thái; trạng thái rỗng ẩn thanh công cụ.
- **Chi tiết và nguồn:** mở/thu gọn bằng bàn phím, giữ liên kết về bài đăng gốc.
- **Cập nhật và cảnh báo đồng bộ:** footer ghi “Cập nhật lần cuối”; khi dữ liệu cũ hoặc phiên hết hạn, logo có aura vàng và bấm logo mở toast cảnh báo 10 giây.
- **Trợ lý hỏi đáp:** `POST /api/ask` gọi Gemini phía máy chủ, chỉ trả lời từ dữ liệu feed, kèm nguồn và giới hạn đầu vào.
- **Trang thông tin:** Hoạt động, FAQ, Pháp lý.

Backend chạy trên Vercel, đọc feed đã được GitHub Actions làm mới mỗi giờ vào Upstash Redis; đăng nhập NTU bằng Playwright/CAS. Không đưa mật khẩu, TGC, token hay OTP vào mã công khai.

## 3. Báo cáo và tài liệu

- `BAO_CAO.html` — nguồn báo cáo đồ án; `BAO_CAO.pdf` và `BAO_CAO.docx` là bản xuất.
- `KIEM_THU.md` — kết quả kiểm thử bản giới thiệu tĩnh và sản phẩm hiện tại.
- `PROMPT_LOG.md` — nhật ký prompt tiêu biểu.
- `AI_USE_STATEMENT.md` — tuyên bố sử dụng AI.
- `TAI_LIEU_THAM_KHAO.md` — nguồn tham khảo.
- `minh-chung/` — mã kiểm thử, kết quả JSON và ảnh minh chứng.
- `screenshots/` — ảnh chụp giao diện và kịch bản kiểm thử.

## 4. Kiểm thử và xuất báo cáo

```powershell
# Terminal 1: frontend + API local (xem hướng dẫn ở README gốc)
npm start
npm run frontend

# Terminal 2
npm.cmd test                              # 8 bộ kiểm thử
node do_an/minh-chung/test-truong-hop.mjs # 5 kịch bản, 60/60 kiểm tra
node do_an/minh-chung/build-pdf.mjs       # xuất lại do_an/BAO_CAO.pdf
```

Kịch bản hiện tại dùng dữ liệu mẫu `DEMO001`–`DEMO003` và API giả lập cục bộ; local không có `GEMINI_API_KEY` nên phần đánh giá trợ lý AI chỉ là mock 20/20. Trên production, `/api/status` trả 200 nhưng `/api/feed` trả 403 `BOT_DETECTED` khi trình duyệt tự động truy cập.

## 5. Giới hạn đã ghi trong báo cáo

- Số liệu 30/30, 60/60, 20/20 là kết quả chạy thật trong môi trường mô phỏng cục bộ; không đại diện cho dữ liệu production thật.
- Chưa có phản hồi từ người dùng thật; chưa đánh giá được Gemini thật trên production vì thiếu key cục bộ và BotID chặn truy cập tự động.
- Cache feed local cũ ghi ngày 05/12/2026; không công bố là dữ liệu hiện tại.
- Sản phẩm không thay thế kênh thông tin chính thức của Trường Đại học Nha Trang.
