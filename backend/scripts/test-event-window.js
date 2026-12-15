import assert from 'node:assert/strict';

const { hasEnded } = await import('../../backend/feed.js');

const now = Date.parse('2026-12-15T10:00:00+07:00');
const eventEndingAt = (end, status = 'live') => ({
  status,
  detail: { timeRange: { end } },
});

assert.equal(
  hasEnded(eventEndingAt('09:45, 15/12/2026'), now),
  false,
  'sự kiện mới hết hạn 15 phút vẫn phải hiển thị',
);
assert.equal(
  hasEnded(eventEndingAt('09:39, 15/12/2026'), now),
  true,
  'sự kiện hết hạn quá 20 phút phải bị ẩn',
);
assert.equal(
  hasEnded(eventEndingAt('10:05, 15/12/2026', 'ended'), now),
  true,
  'badge đã kết thúc nhưng thời gian kết thúc còn ở tương lai vẫn ẩn như cũ',
);
assert.equal(
  hasEnded({ status: 'ended', detail: {} }, now),
  true,
  'không có thời gian kết thúc thì badge đã kết thúc vẫn ẩn',
);
assert.equal(
  hasEnded({ status: 'live', detail: {} }, now),
  false,
  'không có thời gian kết thúc và chưa kết thúc thì vẫn hiển thị',
);

console.log('PASS: sự kiện hiển thị thêm 20 phút sau khi kết thúc.');
