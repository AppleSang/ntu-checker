import fs from 'node:fs';
import path from 'node:path';

const sourcePath = path.resolve('node_modules/botid/dist/client/core/index.mjs');
const outputPath = path.resolve('frontend/site/assets/botid-client.js');

if (!fs.existsSync(sourcePath)) {
  throw new Error(`Không tìm thấy ${sourcePath}. Chạy npm install trước.`);
}

const source = fs.readFileSync(sourcePath, 'utf8');
const body = source.replace(
  /export\s*\{\s*B\s+as\s+initBotId\s*,\s*M\s+as\s+validateProtectedRoutes\s*\};?\s*$/,
  'window.initBotId = B;\n  window.validateProtectedRoutes = M;',
);

if (!body.includes('window.initBotId')) {
  throw new Error('Không tìm thấy export của botid/client/core để chuyển thành script tĩnh.');
}

const output = `/* BotID client core 1.5.15 - https://vercel.com/docs/botid
 * Copyright (c) 2026 Vercel, Inc. Licensed for use with Vercel BotID.
 * Bundled locally so the static site can initialize BotID without a build step.
 */
(function () {
  var process = { env: { NODE_ENV: "production" } };
  ${body}
})();
`;

fs.writeFileSync(outputPath, output, 'utf8');
console.log(`Đã tạo ${path.relative(process.cwd(), outputPath)} (${output.length} byte).`);
