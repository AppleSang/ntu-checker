(function () {
  var host = window.location.hostname;
  var isLocal =
    window.location.protocol === 'file:' ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host === '[::1]';

  // BotID chỉ gắn header cho request cùng origin. Khi API nằm ở origin khác
  // (local hoặc GitHub Pages), bỏ qua để tránh gọi challenge không cần thiết.
  var crossOriginApi = Boolean(window.NTU_API_BASE);

  if (isLocal || crossOriginApi) {
    window.__botidEnabled = false;
    return;
  }

  if (typeof window.initBotId !== 'function') {
    console.warn('[botid] Không tìm thấy BotID client.');
    window.__botidEnabled = false;
    return;
  }

  try {
    window.initBotId({
      protect: [
        { path: '/api/feed', method: 'GET' },
        { path: '/api/queue', method: 'GET' },
        { path: '/api/ask', method: 'POST' },
      ],
    });
    window.__botidEnabled = true;
  } catch (error) {
    console.error('[botid] Khởi tạo thất bại:', error);
    window.__botidEnabled = false;
  }
})();
