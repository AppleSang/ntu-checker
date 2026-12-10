# Dữ liệu mẫu

Hai tệp CSV phục vụ kiểm thử và minh họa, **không phải khảo sát thật**:

- `tieu-chi.csv` — 8 tiêu chí, trọng số và gợi ý khi chưa rõ. Tổng trọng số = 100.
- `vi-du-kiem-chung.csv` — 3 bộ đáp án mẫu:
  - Chính thức: tất cả `1` → 100 điểm.
  - Đáng ngờ: q3/q8 = `0.4`, còn lại `0` → 8 điểm.
  - Mơ hồ: q1/q2/q4/q6/q7/q8 = `0.4`, q3/q5 = `1` → 55 điểm.

Quy ước: `1` = Có, `0.4` = Chưa rõ, `0` = Không. Điểm được làm tròn đến số nguyên.

Các tên sự kiện trong `vi-du-kiem-chung.csv` là ví dụ mô phỏng để kiểm thử giao diện, không đại diện cho sự kiện có thật.
