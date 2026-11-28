// store.js — data persistence for CampusCue.
// Uses the official Neutralinojs storage API (persisted to the .storage folder)
// and transparently falls back to localStorage when previewed in a browser.

export const STORAGE_KEYS = {
  tasks: "campuscue.tasks",
  notes: "campuscue.notes",
  settings: "campuscue.settings",
  stats: "campuscue.stats",
};

/** Native Neutralino storage handle, or null when running in a browser. */
const nativeStorage =
  typeof window.Neutralino !== "undefined" && window.Neutralino.storage
    ? window.Neutralino.storage
    : null;

/** Reads a JSON value for the given key, returning `fallback` when missing. */
export async function readData(key, fallback) {
  try {
    const raw = nativeStorage
      ? await nativeStorage.getData(key)
      : window.localStorage.getItem(key);

    if (raw === null || raw === undefined || raw === "") return fallback;
    return JSON.parse(raw);
  } catch (err) {
    // Neutralino throws NE_ST_NOSTKEX the first time a key is read.
    // Any parse error is also treated as "no data yet".
    return fallback;
  }
}

/** Writes a JSON value for the given key. */
export async function writeData(key, value) {
  const raw = JSON.stringify(value);
  if (nativeStorage) {
    await nativeStorage.setData(key, raw);
  } else {
    window.localStorage.setItem(key, raw);
  }
}
