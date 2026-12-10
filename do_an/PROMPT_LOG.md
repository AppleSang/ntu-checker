# Prompt Log — NTU-Event · Kiểm chứng trước khi tin

Nhật ký này ghi **8 prompt quan trọng** (yêu cầu tối thiểu: 6), không ghi toàn bộ phiên làm việc. Mỗi mục nêu công cụ, mục đích, prompt rút gọn, kết quả chính và phần nhóm đã kiểm chứng/chỉnh sửa.

**Công cụ:**
- **A — AI coding agent** trong OpenCode (model DeepSeek V4.1 Flash), dùng cho ý tưởng, thiết kế, mã mẫu, nội dung nháp và gỡ lỗi.
- **B — AI review agent** (subagent độc lập trong cùng môi trường), dùng ở giai đoạn kiểm thử để phản biện UX/accessibility.
- **C — AI image generator** tích hợp, chỉ dùng để thử tạo ảnh hero; **không có kết quả được sử dụng**.

> Nguyên tắc: không đưa mật khẩu, OTP, API key, dữ liệu cá nhân hoặc thông tin nội bộ vào prompt. Mọi đầu ra đều được nhóm đọc, sửa và kiểm tra lại; không nộp nguyên văn đầu ra AI.

---

## 1. Gợi ý ý tưởng và chọn phạm vi

- **Công cụ:** A
- **Mục đích:** tìm hướng đồ án gắn với sản phẩm NTU-Event, khả thi trong 2 tuần, không cần backend.
- **Prompt chính:**
  > “Nhóm tôi có đồ án Kỹ năng số, 3–5 người, được tự chọn đề tài. Hãy gợi ý 5 hướng xây dựng quanh một website sự kiện sinh viên NTU-Event. Mỗi hướng nêu: người dùng, vấn đề, sản phẩm đầu ra, dữ liệu cần dùng, rủi ro và mức độ khả thi trong 2 tuần. Không chọn thay nhóm; chỉ ra hướng nào phù hợp với website tĩnh và AI hỗ trợ.”
- **Kết quả chính:** 5 hướng; nổi bật hướng “kiểm chứng nguồn tin sự kiện” vì gắn với sản phẩm thật, không cần API, có thể demo bằng form 8 câu.
- **Nhóm đã chỉnh/kiểm chứng:** chọn hướng kiểm chứng; loại các hướng cần crawl dữ liệu thật hoặc xác thực người dùng; chốt tên **NTU-Event · Kiểm chứng trước khi tin**.

## 2. Thiết kế giao diện và hệ thống nhận diện

- **Công cụ:** A
- **Mục đích:** tạo design brief có cá tính, tránh giao diện mẫu “card + gradient”.
- **Prompt chính:**
  > “Tạo design brief cho website tĩnh tiếng Việt về kiểm chứng tin sự kiện, người dùng là sinh viên. Concept: ‘hồ sơ kiểm chứng’ — giấy, tab hồ sơ, con dấu, bút highlight nhưng vẫn hiện đại. Đề xuất palette 4–6 màu, font hỗ trợ tiếng Việt, layout desktop/mobile, nguyên tắc accessibility. Tránh gradient trang trí, ảnh stock và lưới card đồng nhất.”
- **Kết quả chính:** concept hồ sơ; palette ink/paper/indigo/sky/red/green; Be Vietnam Pro; hero 7/5; nhịp section 88–112px; breakpoint 390/1440.
- **Nhóm đã chỉnh/kiểm chứng:** chỉnh lại màu chữ/muted để đủ tương phản; bỏ một số chi tiết trang trí; chốt font self-host và kiểm tra 5 weight tải đúng.

## 3. Dựng HTML/CSS/JS cho prototype

- **Công cụ:** A
- **Mục đích:** tạo bản chạy được của form kiểm chứng, không dùng thư viện ngoài.
- **Prompt chính:**
  > “Viết HTML/CSS/JS thuần cho một trang giới thiệu + công cụ kiểm chứng. Có 8 câu hỏi với trọng số 18/10/11/13/14/9/15/10; đáp án Có/Chưa rõ/Không; 3 mức kết quả; lưu tối đa 5 phiếu vào localStorage; sao chép và tải .txt; form phải dùng được bằng bàn phím. Không dùng framework, không gọi API, không thu thập dữ liệu.”
- **Kết quả chính:** scaffold HTML/CSS/JS, logic tính điểm, result/history, copy/download.
- **Nhóm đã chỉnh/kiểm chứng:** viết lại toàn bộ nội dung tiếng Việt; sửa selector; thêm trạng thái lỗi; chạy `node --check`; kiểm tra điểm 100/8/55.

## 4. Gỡ lỗi menu mobile

- **Công cụ:** A
- **Mục đích:** tìm nguyên nhân menu ba gạch không mở, sửa tối thiểu.
- **Prompt chính:**
  > “Menu mobile không mở. HTML có `<nav id="site-nav">`, JS đang query `#siteNav`. Hãy chỉ ra nguyên nhân, đề xuất fix nhỏ nhất và cách kiểm tra lại ở 390px. Không đổi kiến trúc trang.”
- **Kết quả chính:** selector sai (`#siteNav` thay vì `#site-nav`); đổi selector, thêm kiểm tra `aria-expanded`.
- **Nhóm đã chỉnh/kiểm chứng:** tự sửa file, chạy Playwright ở 390px, xác nhận menu mở/đóng; ghi vào `KIEM_THU.md` là lỗi UI #1.

## 5. Đề xuất test case và dữ liệu mẫu

- **Công cụ:** A
- **Mục đích:** lập ma trận kiểm thử cho form, validation, localStorage và responsive.
- **Prompt chính:**
  > “Đề xuất 12 test case cho form kiểm chứng: validation, 3 ví dụ (chính thức/đáng ngờ/chưa rõ), bàn phím, lưu lịch sử, copy/download, mobile 390px. Mỗi case ghi hành động, kết quả mong đợi và cách kiểm tra. Không bịa kết quả.”
- **Kết quả chính:** ma trận test; gợi ý dùng 3 bộ đáp án mẫu để kiểm tra công thức.
- **Nhóm đã chỉnh/kiểm chứng:** chạy test thật bằng Playwright; xác nhận điểm 100/8/55; bổ sung case ảnh proof 404 và menu mobile.

## 6. Phản biện UX độc lập

- **Công cụ:** B
- **Mục đích:** có góc nhìn thứ hai sau khi sản phẩm đã chạy, tập trung mobile và bàn phím.
- **Prompt chính (nguyên văn rút gọn):**
  > “Bạn là reviewer độc lập cho đồ án Kỹ năng số. Đọc `index.html`, `styles.css`, `app.js` của prototype ‘NTU-Event · Kiểm chứng trước khi tin’. Nêu đúng 5 vấn đề UX/accessibility/responsive cụ thể nhất, ưu tiên mobile 390px và bàn phím; mỗi vấn đề kèm cách sửa ngắn. Chỉ ra 1 điểm mạnh nên giữ. Không đổi thương hiệu, không viết lại toàn bộ code, không thêm thư viện.”
- **Kết quả chính:** 5 vấn đề: (1) focus còn ở nút submit sau khi tạo phiếu; (2) hộp lỗi nằm ngoài viewport, chưa gắn với câu hỏi; (3) kết quả cũ vẫn hiện/copy được sau khi sửa đáp án; (4) viền control và focus quá nhạt; (5) nút ví dụ quá nhỏ, dễ ghi đè dữ liệu. Reviewer cũng khen cấu trúc `<fieldset><legend>`, tabs bàn phím, skip-link và `prefers-reduced-motion`.
- **Nhóm đã chỉnh/kiểm chứng:** sửa cả 5 mục: focus vào `#resultTitle`; chuyển hộp lỗi lên trên tab, thêm badge/ARIA; ẩn kết quả cũ khi dữ liệu đổi; đổi viền control sang `#767F8F`, focus indigo; tăng nút ví dụ lên 44px và thêm xác nhận. Chạy lại Playwright, ghi kết quả vào `KIEM_THU.md` mục 4.

## 7. Dàn ý báo cáo và kiểm tra yêu cầu đồ án

- **Công cụ:** A
- **Mục đích:** chuyển sản phẩm và quá trình làm thành báo cáo có cấu trúc, đối chiếu đủ yêu cầu.
- **Prompt chính:**
  > “Lập dàn ý báo cáo 8–10 trang cho đồ án Kỹ năng số về website kiểm chứng tin sự kiện. Gồm: vấn đề, người dùng, mục tiêu, giải pháp, thiết kế, AI, kiểm thử, nguồn, hạn chế. Chỉ rõ chỗ nào cần dẫn nguồn và chỗ nào phải dùng kết quả kiểm thử thật, không được bịa.”
- **Kết quả chính:** dàn ý 6 chương + phụ lục; danh sách minh chứng cần chụp.
- **Nhóm đã chỉnh/kiểm chứng:** viết lại văn phong, thêm số liệu test thật, gắn 8 nguồn, tạo PDF từ HTML.

## 8. Thử tạo ảnh hero và chuyển sang SVG

- **Công cụ:** C
- **Mục đích:** thử tạo một minh họa hero cho phần “Vấn đề”.
- **Prompt chính:**
  > “Tạo minh họa ngang cho website về kiểm chứng tin sự kiện: chồng poster nhiều màu, kính lúp, giấy ghi chú; phong cách giấy in hiện đại, không chữ, không logo, tông indigo/sky/đỏ tín hiệu.”
- **Kết quả chính:** cả ba lần thử đều thất bại do hạn mức/dịch vụ (OpenCode balance; Vercel AI Gateway authentication). **Không có ảnh AI nào được dùng.**
- **Nhóm đã chỉnh/kiểm chứng:** vẽ `assets/img/hero-illustration.svg` bằng tay, đổi caption thành “Hình minh họa do nhóm thiết kế bằng SVG”, kiểm tra ảnh hiển thị 800×600; ghi trung thực vào báo cáo và AI Statement.

---

## Tổng hợp theo yêu cầu

| Yêu cầu | Minh chứng |
|---------|------------|
| ≥6 prompt quan trọng | 8 mục ở trên |
| ≥2 công cụ AI, 2 giai đoạn | A (ý tưởng/thiết kế/code) và B (review độc lập); C chỉ thử và không dùng |
| Nêu công cụ, mục đích, kết quả, phần đã sửa/kiểm chứng | Có ở từng mục |
| Không có dữ liệu nhạy cảm | Không có mật khẩu/OTP/API key/dữ liệu cá nhân trong prompt |
| Không nộp nguyên văn AI | Nhóm viết lại, sửa code, chạy test, đối chiếu nguồn |
