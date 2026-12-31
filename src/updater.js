// Detects when the server has a different version than the running bundle.

/* global __APP_VERSION__ */
export const CURRENT_VERSION = __APP_VERSION__;

const CHECK_TIMEOUT_MS = 10_000;

/** Resolve to the version on the server, or to null if there is no answer. */
export async function fetchServerVersion() {
  try {
    const response = await fetch(`./version.json?t=${Date.now()}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
    });
    if (!response.ok) return null;
    const { version } = await response.json();
    return typeof version === 'string' ? version : null;
  } catch {
    // Offline or invalid response: keep playing the current version.
    return null;
  }
}

/** Reload past the HTTP cache. localStorage is not touched. */
export async function reloadToUpdate() {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  try {
    // Refresh the cached page at the normal address too, so that the next
    // ordinary visit does not bring the old version back.
    await fetch(url, { cache: 'reload', signal: AbortSignal.timeout(5000) });
  } catch {
    // The cache-busted address below still loads the new version.
  }
  url.searchParams.set('v', Date.now());
  window.location.replace(url);
}
