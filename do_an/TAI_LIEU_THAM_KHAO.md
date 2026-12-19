# Tài liệu tham khảo — NTU-Event

> Truy cập lần cuối: 11/12/2026. Các nguồn dưới đây được dùng để tham khảo cách trình bày, accessibility, responsive và bối cảnh sản phẩm; không có nguồn nào được trích dẫn thay cho dữ liệu kiểm thử thật.

1. **NTU Connections** — cổng hoạt động ngoại khóa của Trường Đại học Nha Trang (nguồn công khai chính thức).
   https://ntu.connections.vn/

2. **Trường Đại học Nha Trang** — thông tin chung về trường, đơn vị và hoạt động.
   https://ntu.edu.vn/

3. **W3C — Web Content Accessibility Guidelines (WCAG) 2.2** (chuẩn accessibility).
   https://www.w3.org/TR/WCAG22/

4. **W3C — ARIA Authoring Practices Guide** (mẫu dialog, tab, bàn phím).
   https://www.w3.org/WAI/ARIA/apg/

5. **MDN Web Docs — Responsive design** (hướng dẫn layout responsive).
   https://developer.mozilla.org/en-US/docs/Learn/CSS/CSS_layout/Responsive_Design

6. **web.dev — Responsive web design basics** (hướng dẫn của Google).
   https://web.dev/articles/responsive-web-design-basics

7. **Peng, S., Kalliamvakou, E., Cihon, P., & Demirer, M. (2023).** *The Impact of AI on Developer Productivity: Evidence from GitHub Copilot.* arXiv:2302.06590 (bài báo học thuật).
   https://arxiv.org/abs/2302.06590


## Ghi chú về nguồn dữ liệu

- Sáu sự kiện trong `data/vi-du-kiem-chung.csv` và bản giới thiệu tĩnh `do_an/website/` là **dữ liệu mẫu tự tạo**, không phải bài đăng thật trên NTU Connections; đây là minh chứng lịch sử, không phải sản phẩm hiện tại.
- Sản phẩm hiện tại `https://ntu-event.anhsang.qzz.io/` đọc feed qua API cùng miền; backend lấy hoạt động công khai trên NTU Connections bằng luồng đăng nhập riêng ở máy chủ/GitHub Actions, không đưa mật khẩu, TGC, token hay OTP ra frontend.
- Kịch bản `do_an/minh-chung/test-truong-hop.mjs` chạy frontend thật tại local với dữ liệu mẫu `DEMO001`–`DEMO003` và API giả lập bằng Playwright; phản hồi chatbot là mock, không phải Gemini thật. Kiểm tra production ngày 18/12/2026: `/api/status` trả 200 nhưng `/api/feed` trả 403 `BOT_DETECTED` với trình duyệt tự động.
- Không sử dụng tên, số điện thoại, email hoặc thông tin cá nhân của người tổ chức trong dữ liệu mẫu.
