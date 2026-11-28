// theme.js — light / dark theme handling.
// The choice is stored in Neutralino storage so it survives restarts.

import { readData, writeData, STORAGE_KEYS } from "./store.js";

let currentTheme = "light";

/** Loads the saved theme and applies it to the document. */
export async function initTheme() {
  const settings = await readData(STORAGE_KEYS.settings, {});
  currentTheme = settings.theme === "dark" ? "dark" : "light";
  applyTheme(currentTheme);
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
}

export function getTheme() {
  return currentTheme;
}

/** Flips the theme, applies it and persists the choice. */
export async function toggleTheme() {
  currentTheme = currentTheme === "dark" ? "light" : "dark";
  applyTheme(currentTheme);

  const settings = await readData(STORAGE_KEYS.settings, {});
  settings.theme = currentTheme;
  await writeData(STORAGE_KEYS.settings, settings);

  return currentTheme;
}
