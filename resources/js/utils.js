// utils.js — small shared helpers used across CampusCue.
// Keeps DOM access, formatting, notifications and dialogs in one place.

/** Shorthand for document.querySelector. */
export const $ = (selector, scope = document) => scope.querySelector(selector);

/** Shorthand for document.querySelectorAll (returns a real array). */
export const $$ = (selector, scope = document) =>
  Array.from(scope.querySelectorAll(selector));

/** Generates a short unique id. */
export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/** Escapes HTML so user text is never interpreted as markup. */
export function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Returns true when running inside the Neutralinojs desktop runtime. */
export function isDesktop() {
  return (
    typeof window.Neutralino !== "undefined" &&
    typeof window.Neutralino.init === "function"
  );
}

/** "YYYY-MM-DD" key for the given date (used for daily stats). */
export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Friendly, short date such as "Today", "Yesterday" or "Sep 12". */
export function formatDate(timestamp) {
  const date = new Date(timestamp);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** Relative time such as "just now", "5m ago", "2h ago" or "3d ago". */
export function relativeTime(timestamp) {
  const seconds = Math.floor((Date.now() - new Date(timestamp).getTime()) / 1000);
  if (seconds < 45) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${Math.max(minutes, 1)}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(timestamp);
}

/** Full readable date, e.g. "Friday, November 28, 2026". */
export function fullDate(date = new Date()) {
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/** Time-of-day greeting. */
export function greeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

/** Minimal inline SVG icon set (Lucide-style strokes). */
export const icons = {
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`,
  edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>`,
  copy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
};

/** Shows a temporary toast message. type: "info" | "success" | "error". */
export function toast(message, type = "info") {
  const container = $("#toastContainer");
  if (!container) return;

  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);

  setTimeout(() => {
    el.classList.add("leaving");
    setTimeout(() => el.remove(), 220);
  }, 2600);
}

/**
 * Wraps Neutralino's native notification. Falls back to a toast when the
 * native API is unavailable (e.g. previewing in a plain browser).
 */
export async function notify(title, content, icon = "INFO") {
  if (isDesktop() && window.Neutralino.os) {
    try {
      await window.Neutralino.os.showNotification(title, content, icon);
      return;
    } catch (err) {
      console.error("Notification failed:", err);
    }
  }
  toast(`${title} — ${content}`, "info");
}

/** Copies text using the Neutralino clipboard, falling back to the browser. */
export async function copyText(text) {
  try {
    if (isDesktop() && window.Neutralino.clipboard) {
      await window.Neutralino.clipboard.writeText(text);
    } else {
      await navigator.clipboard.writeText(text);
    }
    return true;
  } catch (err) {
    console.error("Copy failed:", err);
    return false;
  }
}

/**
 * Shows the shared confirmation modal.
 * @returns {Promise<boolean>} resolves true when the user confirms.
 */
export function confirmDialog({
  title = "Are you sure?",
  message = "This action cannot be undone.",
  confirmText = "Delete",
} = {}) {
  return new Promise((resolve) => {
    const overlay = $("#confirmModal");
    const okBtn = $("#confirmOk");
    const cancelBtn = $("#confirmCancel");

    $("#confirmTitle").textContent = title;
    $("#confirmMessage").textContent = message;
    okBtn.textContent = confirmText;
    overlay.hidden = false;

    const cleanup = () => {
      overlay.hidden = true;
      okBtn.removeEventListener("click", onOk);
      cancelBtn.removeEventListener("click", onCancel);
      overlay.removeEventListener("click", onBackdrop);
    };
    const onOk = () => {
      cleanup();
      resolve(true);
    };
    const onCancel = () => {
      cleanup();
      resolve(false);
    };
    const onBackdrop = (e) => {
      if (e.target === overlay) onCancel();
    };

    okBtn.addEventListener("click", onOk);
    cancelBtn.addEventListener("click", onCancel);
    overlay.addEventListener("click", onBackdrop);
    okBtn.focus();
  });
}
