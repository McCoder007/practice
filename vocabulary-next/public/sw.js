/*
 * Offline study is turned off (2026-12-16). See docs/offline-study-china-plan.md.
 *
 * Phones that saved the Study section still have the old worker, which kept
 * showing them the saved pages and an "Update your offline copy" prompt after
 * every release. The browser fetches this file again when the app opens, so
 * this version replaces the old one there. It:
 *   1. deletes the saved copy (the "study-" caches and the "study-offline" database),
 *   2. reloads open pages so they come from the internet, and
 *   3. removes itself, so the app works online like it did before Offline study.
 * It answers no requests itself. Keep it deployed while Offline study is off, for
 * phones that haven't opened the app since.
 *
 * Only this feature's storage is deleted: other apps on the same site keep
 * theirs, and so do learner-insight writes waiting to send ("study-zone-insights").
 */

const CACHE_PREFIX = 'study-';
const STATE_DB = 'study-offline';

function deleteStateDb() {
  return new Promise((resolve) => {
    try {
      const request = indexedDB.deleteDatabase(STATE_DB);
      request.onsuccess = request.onerror = request.onblocked = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function retire() {
  try {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX)).map((key) => caches.delete(key)));
  } catch {
    // Nothing saved, or storage unavailable.
  }
  await deleteStateDb();
  let windows = [];
  try {
    await self.clients.claim();
    windows = await self.clients.matchAll({ type: 'window' });
  } catch {
    // The next app open loads fresh pages anyway.
  }
  await self.registration.unregister();
  // With the saved pages gone, a reload loads the latest version from the internet.
  // Not awaited: a page load waits for this worker to finish activating, so
  // waiting for the reload here would leave both stuck.
  for (const client of windows) client.navigate(client.url).catch(() => null);
}

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(retire());
});
