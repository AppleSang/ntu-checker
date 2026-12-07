import { config } from '../config.js';
import { getFeed, closeBrowser, FeedError } from '../feed.js';
import {
  isStoreConfigured,
  readStatus,
  writeFeed,
  writeStatus,
} from '../store.js';

const startedAt = Date.now();

function failureStatus(error, previous) {
  const code = error instanceof FeedError ? error.code : 'REFRESH_FAILED';
  return {
    ok: false,
    startedAt: new Date(startedAt).toISOString(),
    finishedAt: new Date().toISOString(),
    durationMs: Date.now() - startedAt,
    tgcConfigured: Boolean(config.tgc),
    store: isStoreConfigured() ? 'kv' : 'file',
    code,
    message: String(error && error.message ? error.message : error).slice(0, 500),
    needsLogin: code === 'NO_FEED',
    lastSuccessAt: previous && previous.lastSuccessAt ? previous.lastSuccessAt : null,
  };
}

async function main() {
  const previous = await readStatus().catch(() => null);

  try {
    const feed = await getFeed({ force: true });
    await writeFeed(feed);

    const status = {
      ok: true,
      startedAt: new Date(startedAt).toISOString(),
      finishedAt: new Date().toISOString(),
      durationMs: Date.now() - startedAt,
      tgcConfigured: Boolean(config.tgc),
      store: isStoreConfigured() ? 'kv' : 'file',
      count: feed.count,
      updatedAt: feed.updatedAt,
      lastSuccessAt: new Date().toISOString(),
      needsLogin: false,
    };
    await writeStatus(status);

    console.log(
      `[refresh] ok count=${feed.count} duration=${status.durationMs}ms store=${status.store}`,
    );
  } catch (error) {
    const status = failureStatus(error, previous);
    await writeStatus(status).catch((writeError) => {
      console.error(`[refresh] status write failed: ${writeError.message}`);
    });
    console.error(
      `[refresh] failed code=${status.code} duration=${status.durationMs}ms: ${status.message}`,
    );
    process.exitCode = 1;
  } finally {
    await closeBrowser();
  }
}

main().catch((error) => {
  console.error(`[refresh] fatal: ${error.message}`);
  process.exitCode = 1;
});
