import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { config } from '../config.js';

const POLL_MS = 2000;
const MAX_WAIT_MS = 10 * 60 * 1000;

async function main() {
  console.log('Mở Chrome để đăng nhập (hồ sơ: %s)', config.profileDir);
  console.log('Hãy đăng nhập bằng tài khoản của bạn, cửa sổ sẽ tự đóng khi xong.\n');

  const context = await chromium.launchPersistentContext(config.profileDir, {
    channel: config.channel,
    headless: false,
    viewport: { width: 1280, height: 900 },
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    userAgent: config.userAgent,
  });

  const page = context.pages()[0] || (await context.newPage());
  await page.goto(config.listUrl, { waitUntil: 'domcontentloaded' }).catch(() => {});

  const startedAt = Date.now();
  let loggedIn = false;

  while (Date.now() - startedAt < MAX_WAIT_MS) {
    loggedIn = await page
      .evaluate(() => {
        try {
          return (
            typeof tôi !== 'undefined' &&
            typeof tôi.đãĐăngNhập === 'function' &&
            Boolean(tôi.đãĐăngNhập())
          );
        } catch {
          return false;
        }
      })
      .catch(() => false);
    if (loggedIn) break;
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }

  if (!loggedIn) {
    console.error('\nHết thời gian chờ. Chưa đăng nhập được.');
    await context.close().catch(() => {});
    process.exitCode = 1;
    return;
  }

  // TGC và sID là session cookie: Chrome xoá chúng khi đóng profile.
  // Lưu TGC ngay bây giờ để backend/GitHub Actions có thể silent SSO lại.
  const cookies = await context.cookies();
  const tgc = cookies.find((cookie) => cookie.name === 'TGC')?.value;
  if (!tgc) {
    console.error('\nĐã đăng nhập nhưng không tìm thấy cookie TGC. Không thể lưu phiên.');
    await context.close().catch(() => {});
    process.exitCode = 1;
    return;
  }

  const tgcFile = path.join(config.root, '.tgc');
  await fs.writeFile(tgcFile, tgc, { encoding: 'utf8', mode: 0o600 });
  console.log(
    `Đã lưu TGC (${tgc.length} ký tự) vào ${tgcFile}. File này đã được gitignore; không commit.`,
  );

  console.log('Đã đăng nhập. Đang kiểm tra trang hoạt động...');
  await page.goto(config.listUrl, { waitUntil: 'domcontentloaded' }).catch(() => {});

  const CARD_SELECTOR = 'a[href^="/s/"] div.fwb.fs12';
  await page
    .waitForFunction(
      (sel) =>
        document.querySelector(sel) ||
        /Hoạt động Ngoại khóa/.test(document.body.innerText || ''),
      CARD_SELECTOR,
      { timeout: config.navTimeoutMs },
    )
    .catch(() => {});

  const countCards = () =>
    page
      .evaluate((sel) => document.querySelectorAll(sel).length, CARD_SELECTOR)
      .catch(() => 0);

  if ((await countCards()) === 0) {
    await page
      .getByText('Hoạt động Ngoại khóa', { exact: true })
      .first()
      .click({ timeout: 8000 })
      .catch(() => {});
    await page
      .waitForSelector(CARD_SELECTOR, { timeout: config.navTimeoutMs })
      .catch(() => {});
  }

  const count = await countCards();

  console.log(`Đọc được ${count} hoạt động. Phiên đã lưu, có thể chạy: npm start`);
  await new Promise((resolve) => setTimeout(resolve, 1500));
  await context.close().catch(() => {});
}

main().catch((error) => {
  console.error('Lỗi đăng nhập:', error.message);
  process.exitCode = 1;
});
