# AI Use Statement

**Đồ án:** NTU-Event · Kiểm chứng trước khi tin
**Nhóm:** `[Điền tên nhóm]`
**Ngày:** 10/12/2026

## 1. Tóm tắt

Nhóm có sử dụng AI để hỗ trợ **ý tưởng, cấu trúc, mã mẫu, nội dung nháp, kiểm thử và phản biện thiết kế**. AI không thay nhóm ra quyết định, không tạo dữ liệu thật, không tự chạy kiểm thử mà không có người xác nhận, và không tạo ra hình ảnh nào được đưa vào sản phẩm.

Sản phẩm cuối cùng là website tĩnh do nhóm chọn phạm vi, viết lại nội dung, chỉnh sửa mã, chạy kiểm thử và đối chiếu nguồn. Không có đầu ra AI nào được nộp nguyên văn.

## 2. Công cụ AI đã dùng

| Công cụ | Giai đoạn | Mục đích | Đầu vào | Đầu ra có dùng? |
|---------|-----------|----------|---------|-----------------|
| **AI coding agent** trong OpenCode (DeepSeek V4.1 Flash) | Ý tưởng → thiết kế → code → gỡ lỗi | Gợi ý hướng đề tài; design brief; scaffold HTML/CSS/JS; nội dung nháp; gợi ý test case | Mô tả đồ án, yêu cầu sản phẩm, mã nguồn do nhóm cung cấp; không có dữ liệu cá nhân | Có, nhưng đã được nhóm đọc, sửa, kiểm tra và viết lại |
| **AI review agent** (subagent độc lập) | Sau khi sản phẩm chạy | Phản biện UX/accessibility/responsive | Ba tệp HTML/CSS/JS của prototype | Có, dùng để phân loại và sửa lỗi; nhóm tự kiểm chứng từng góp ý |
| **AI image generator** tích hợp | Thử minh họa hero | Tạo ảnh minh họa | Prompt mô tả bằng chữ; không có ảnh/dữ liệu cá nhân | **Không.** Ba lần thử thất bại do hạn mức/dịch vụ; nhóm vẽ SVG thay thế |

## 3. AI đã hỗ trợ những phần nào

- **Ý tưởng:** gợi ý 5 hướng; nhóm chọn hướng kiểm chứng nguồn tin.
- **Thiết kế:** gợi ý concept “hồ sơ kiểm chứng”, palette, kiểu chữ, bố cục và checklist accessibility.
- **Mã nguồn:** gợi ý cấu trúc HTML, CSS responsive, logic tính điểm, lưu `localStorage`, copy/download.
- **Nội dung:** bản nháp tiêu đề, mô tả tính năng, thông điệp; nhóm biên tập lại cho đúng giọng và đúng sản phẩm.
- **Kiểm thử:** gợi ý test case; nhóm chạy bằng Playwright/Chrome và ghi kết quả thật.
- **Phản biện:** reviewer độc lập chỉ ra vấn đề UX; nhóm tự quyết định sửa gì.

## 4. Phần nhóm tự làm

- Chọn đề tài, phạm vi, đối tượng người dùng và tiêu chí thành công.
- Viết lại toàn bộ nội dung tiếng Việt; kiểm tra tính chính xác và giọng điệu.
- Chỉnh sửa mã nguồn, sửa selector menu mobile, sửa đường dẫn ảnh, thay ảnh AI bằng SVG.
- Thiết kế hình minh họa SVG, chụp ảnh sản phẩm, kiểm tra giao diện desktop/mobile.
- Chạy test, đọc lỗi console, đo tràn ngang, kiểm tra bàn phím và form.
- Chọn và kiểm tra 8 nguồn; viết báo cáo, prompt log, test log và tuyên bố này.
- Quyết định không dùng ảnh AI sau khi ba lần thử thất bại.

## 5. Cách nhóm kiểm chứng đầu ra AI

1. **Đọc lại toàn bộ** nội dung, sửa chỗ sai hoặc quá chung.
2. **Chạy mã** bằng `node --check` và kiểm thử tương tác bằng Playwright/Chrome.
3. **Đối chiếu giao diện** ở 1440×1000 và 390×844; kiểm tra tràn ngang, ảnh, font, console.
4. **Kiểm tra logic điểm** bằng ba bộ đáp án: 100, 8, 55.
5. **Kiểm tra nguồn** bằng cách mở từng URL, xác nhận HTTP 200 và tiêu đề.
6. **Rà soát bảo mật:** không có API key, token, mật khẩu, OTP, dữ liệu cá nhân; website không gửi form lên server.
7. **Đối chiếu yêu cầu đồ án** theo bảng trong `README.md`.

## 6. Những gì AI không được dùng để làm

- Không dùng để tạo dữ liệu khảo sát, kết quả kiểm thử hoặc nguồn giả.
- Không dùng để thay nhóm quyết định phạm vi hay đạo đức của sản phẩm.
- Không đưa thông tin cá nhân, mật khẩu, OTP, token, API key hoặc tài liệu nội bộ vào prompt.
- Không dùng ảnh AI (vì không có ảnh nào được tạo thành công).
- Không sao chép nguyên mã hoặc văn bản của bên thứ ba.

## 7. Tuyên bố

Nhóm chịu trách nhiệm về toàn bộ nội dung, mã nguồn, hình ảnh, số liệu kiểm thử và nguồn trích dẫn trong hồ sơ. Các phần có hỗ trợ của AI đã được ghi rõ trong `PROMPT_LOG.md`; các phần nhóm tự làm được liệt kê ở mục 4. Nhóm hiểu rằng nộp nguyên văn đầu ra AI hoặc bịa nguồn/dữ liệu là vi phạm yêu cầu học thuật.

**Đại diện nhóm:** `[Họ và tên]`
**Liên hệ:** `[Email]`
