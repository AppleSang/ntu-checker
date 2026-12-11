import { config } from '../config.js';
import { runLogin } from '../login.js';

runLogin({
  headless: config.loginHeadless,
  allowManual: !config.loginHeadless,
})
  .then(({ cardCount }) => {
    console.log(`Đăng nhập xong. Bảng hoạt động: ${cardCount} thẻ.`);
  })
  .catch((error) => {
    const code = error && error.code ? `[${error.code}] ` : '';
    console.error(
      `Lỗi đăng nhập: ${code}${error && error.message ? error.message : error}`,
    );
    process.exitCode = 1;
  });
