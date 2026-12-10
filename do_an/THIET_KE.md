# Thiết kế sản phẩm — NTU-Event

## 1. Mục tiêu

Sinh viên năm nhất thường nhận thông tin sự kiện qua nhiều kênh: fanpage trường/khoa, nhóm chat, bạn bè chuyển tiếp, poster dán ở trường. Thông tin có thể bị cũ, thiếu nguồn, hoặc bị làm giả để lừa đăng ký, thu phí, hoặc chiếm tài khoản.

**NTU-Event** là một website giới thiệu sản phẩm học tập kết hợp công cụ kiểm chứng thông tin sự kiện. Người dùng có thể:

- Hiểu sản phẩm NTU-Event đang giải quyết vấn đề gì.
- Tự kiểm tra một tin sự kiện trước khi đăng ký/chia sẻ.
- Nhận điểm tin cậy, lý do và các bước cần làm tiếp.
- Lưu phiếu kiểm chứng trên trình duyệt.

Đây là **prototype học tập**, không phải kênh thông tin chính thức của Trường Đại học Nha Trang.

## 2. Người dùng và phạm vi

- **Người dùng chính:** sinh viên năm 1–2, nhất là sinh viên CNTT.
- **Tình huống dùng:** thấy một bài đăng sự kiện trên Facebook/Zalo/email; muốn biết có nên tin, có nên chuyển khoản, có nên đăng ký hay không.
- **Phạm vi:** kiểm tra thông tin sự kiện dựa trên checklist; không xác minh tự động qua API, không thu thập dữ liệu cá nhân, không gửi nội dung lên server.
- **Ngoài phạm vi:** đăng nhập, thanh toán, chat trực tiếp với ban tổ chức, xác thực danh tính, tự động crawl Facebook.

## 3. Concept thiết kế

**“Hồ sơ kiểm chứng”** — giao diện như một bàn kiểm tra hồ sơ học đường: giấy, tab hồ sơ, dấu đóng, bút highlight. Cảm giác tin cậy, có tổ chức, hơi “giấy tờ” nhưng vẫn hiện đại và thân thiện.

Không dùng ảnh stock hay gradient trang trí. Điểm nhấn là **thẻ kiểm chứng** ở hero và **công cụ chấm điểm** ở giữa trang.

## 4. Token thiết kế

### Màu

| Token | Hex | Dùng cho |
|---|---|---|
| `--ink` | `#171A2E` | Chữ chính, viền đậm |
| `--paper` | `#F4F6FB` | Nền chính (giấy lạnh, không phải kem) |
| `--surface` | `#FFFFFF` | Mặt thẻ, form |
| `--indigo` | `#3D46A6` | Màu thương hiệu NTU, nút chính |
| `--sky` | `#57C7F2` | Điểm nhấn phụ, trạng thái “đang kiểm tra” |
| `--signal` | `#D7263D` | Cảnh báo, dấu “chưa xác minh” |
| `--verified` | `#117A55` | Trạng thái đủ tin cậy |
| `--amber` | `#A15C00` | Trạng thái cần kiểm tra thêm |
| `--muted` | `#5D6478` | Chữ phụ |
| `--line` | `#C9CFDF` | Đường kẻ, viền |

Màu không bao giờ là tín hiệu duy nhất: mỗi trạng thái luôn có nhãn chữ + biểu tượng.

### Kiểu chữ

- **Be Vietnam Pro** (self-host, subset Vietnamese + Latin) cho toàn bộ giao diện.
- Display: 800, tracking âm nhẹ, line-height 0.95–1.05.
- Body: 400/500, line-height 1.6–1.7, độ dài dòng dưới 75 ký tự.
- Số liệu: `ui-monospace`, tabular nums.
- Không dùng all-caps cho label; chỉ dùng cho dấu “CHƯA XÁC MINH” có chủ đích như con dấu.

### Layout

```
┌──────────────────────────────────────────────┐
│ logo  NTU-Event        Vấn đề  Cách làm  ... │
├──────────────────────────────────────────────┤
│  HEADLINE LỚN                    ┌─────────┐ │
│  Trước khi bấm đăng ký,          │ HỒ SƠ   │ │
│  hãy kiểm chứng.                 │ 72/100  │ │
│  [Kiểm chứng ngay] [Xem demo]    │ ✓ ...   │ │
│                                  │ ! ...   │ │
│                                  └─────────┘ │
├──────────────────────────────────────────────┤
│  3 nguyên tắc: nguồn gốc · đối chiếu · chậm │
├──────────────────────────────────────────────┤
│  VẤN ĐỀ: 3 mảnh giấy / 3 dấu hiệu           │
├──────────────────────────────────────────────┤
│  CÁCH HOẠT ĐỘNG: 01 → 02 → 03 → 04          │
├──────────────────────────────────────────────┤
│  CÔNG CỤ: form 3 tab  |  phiếu kết quả      │
├──────────────────────────────────────────────┤
│  TÍNH NĂNG: 4 hàng có đường kẻ              │
├──────────────────────────────────────────────┤
│  SẢN PHẨM ĐANG CHẠY: screenshot + link      │
├──────────────────────────────────────────────┤
│  NHÓM: 4 dòng hồ sơ                         │
└──────────────────────────────────────────────┘
```

- Nội dung canh trái; hero dùng grid 7/5.
- Container tối đa 1180px; gutter 24px; section padding 88–112px desktop, 56–72px mobile.
- Thẻ hồ sơ có góc cắt/đường kẻ, không dùng chung một `border-radius` cho mọi thứ.
- Mobile: một cột, nav thu gọn, thẻ hero xuống dưới, form và kết quả xếp dọc.

## 5. Thành phần tương tác

### Công cụ kiểm chứng

- 3 tab: **Nguồn gốc**, **Nội dung**, **Bằng chứng**.
- 8 câu hỏi, mỗi câu chọn: `Có` / `Chưa rõ` / `Không`.
- Trọng số: 18, 10, 11, 13, 14, 9, 15, 10 = 100.
- Điểm = tổng trọng số × hệ số (Có = 1, Chưa rõ = 0.4, Không = 0).
- Mức:
  - `>= 80`: **Đủ tin cậy để cân nhắc** (xanh).
  - `50–79`: **Cần kiểm tra thêm** (hổ phách).
  - `< 50`: **Rủi ro cao** (đỏ).
- Kết quả gồm: điểm, mức, các mục còn yếu, 3 hành động cụ thể, thời gian, tên sự kiện/nguồn.
- Lưu tối đa 5 phiếu gần nhất vào `localStorage`; có nút xóa.
- Nút “Sao chép phiếu” và “Tải phiếu .txt”.
- 3 ví dụ mẫu: tin chính thức, tin đáng ngờ, tin mơ hồ.

### Nội dung

- Hero: “Trước khi bấm đăng ký, hãy kiểm chứng.”
- Vấn đề: 3 dấu hiệu + 1 câu chuyện mẫu.
- Cách hoạt động: 4 bước thực sự tuần tự.
- Tính năng: feed tự cập nhật, kiểm chứng nguồn, QR check-in/out, dùng được trên điện thoại.
- Sản phẩm đang chạy: link `https://ntu-checker-delta.vercel.app/` + screenshot.
- Nhóm: 4 hồ sơ với vai trò; tên/MSSV là placeholder có ghi chú điền trước khi nộp.

## 6. Nguyên tắc

1. **Một điểm nhấn:** thẻ kiểm chứng và con dấu. Các phần còn lại tiết chế.
2. **Tin cậy bằng cấu trúc:** đường kẻ, tab hồ sơ, số thứ tự bước — chỉ dùng khi thông tin thật sự có thứ tự.
3. **Không hù dọa:** cảnh báo nêu rõ “vì sao” và “làm gì tiếp”, không chỉ đổi màu đỏ.
4. **Dữ liệu ở lại trình duyệt:** nói rõ ngay cạnh form.
5. **Truy cập được:** focus rõ, label thật, kích thước chạm >= 44px, tôn trọng `prefers-reduced-motion`.

## 7. Phương án đã cân nhắc

| Phương án | Ưu | Nhược | Quyết định |
|---|---|---|---|
| Landing page giới thiệu NTU-Event | Nhanh, sát sản phẩm thật | Ít tương tác, khó chứng minh kỹ năng | Không chọn làm toàn bộ |
| Web app kiểm chứng nguồn tin | Có sản phẩm chạy được, đúng chủ đề kỹ năng số | Cần nội dung và logic chấm điểm | **Chọn làm lõi** |
| Kết hợp landing page + công cụ | Có câu chuyện, có demo, có bằng chứng | Nhiều phần hơn | **Chọn** |

## 8. Tiêu chí hoàn thành

- Website chạy offline/local, không cần API key.
- Có đủ 4 phần bắt buộc: vấn đề, giải pháp, chức năng, nhóm/liên hệ.
- Form kiểm chứng hoạt động, cho kết quả khác nhau với 3 ví dụ mẫu.
- Desktop 1440px và mobile 390px không tràn ngang, nav dùng được.
- Có screenshot, test log, prompt log, AI statement, nguồn tham khảo.
- Không có thông tin cá nhân thật, token, mật khẩu, API key trong sản phẩm.
