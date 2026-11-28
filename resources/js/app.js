// app.js — CampusCue entry point.
// Initialises Neutralinojs, wires the UI together and handles desktop
// specific behaviour (window title, tray icon, notifications, about dialog).

import { $, $$, isDesktop, toast } from "./utils.js";
import { initTheme, toggleTheme } from "./theme.js";
import { initTasks } from "./tasks.js";
import { initNotes } from "./notes.js";
import { initTimer } from "./timer.js";
import { initDashboard, renderDashboard } from "./dashboard.js";

// App metadata, filled in from the Neutralinojs config at startup.
const runtime = { name: "CampusCue", version: "1.0.0", id: "js.campuscue.app" };

/* ------------------------------------------------------------------ */
/* Bootstrap                                                          */
/* ------------------------------------------------------------------ */

async function bootstrap() {
  if (isDesktop()) {
    window.Neutralino.init();
    window.Neutralino.events.on("windowClose", onWindowClose);
    window.Neutralino.events.on("trayMenuItemClicked", onTrayMenuItemClicked);
  }

  await initTheme();
  await initTasks();
  await initNotes();
  await initTimer();
  initDashboard();

  setupNavigation();
  wireThemeToggle();
  wireAbout();
  await setupDesktop();

  if (isDesktop()) {
    window.Neutralino.debug.log("CampusCue initialised successfully", "INFO");
  }
}

/* ------------------------------------------------------------------ */
/* Error handling                                                     */
/* ------------------------------------------------------------------ */

// Surfaces any unexpected runtime error in the console and, on the desktop,
// in the framework log. Keeps failures visible instead of silently breaking.
function installGlobalErrorHandlers() {
  const report = (label, detail) => {
    console.error(label, detail);
    if (isDesktop() && window.Neutralino.debug) {
      window.Neutralino.debug.log(`${label}: ${detail}`, "ERROR");
    }
  };

  window.addEventListener("error", (event) =>
    report("Uncaught error", event.message || event.error)
  );
  window.addEventListener("unhandledrejection", (event) =>
    report("Unhandled promise rejection", event.reason)
  );
}

/* ------------------------------------------------------------------ */
/* Navigation                                                         */
/* ------------------------------------------------------------------ */

function setupNavigation() {
  $("#nav").addEventListener("click", (event) => {
    const item = event.target.closest(".nav-item");
    if (item) showView(item.dataset.view);
  });
}

function showView(view) {
  $$(".nav-item").forEach((item) =>
    item.classList.toggle("active", item.dataset.view === view)
  );
  $$(".view").forEach((section) =>
    section.classList.toggle("active", section.dataset.view === view)
  );

  if (view === "dashboard") renderDashboard();
  $(".content").scrollTop = 0;
}

/* ------------------------------------------------------------------ */
/* Desktop integration                                                */
/* ------------------------------------------------------------------ */

async function setupDesktop() {
  if (!isDesktop()) return;

  const { Neutralino } = window;

  try {
    await Neutralino.window.setTitle("CampusCue");
  } catch (err) {
    console.error("Could not set window title:", err);
  }

  try {
    const config = await Neutralino.app.getConfig();
    runtime.version = config.version || runtime.version;
    runtime.id = config.applicationId || runtime.id;
    runtime.name = config.modes?.window?.title || runtime.name;
  } catch (err) {
    console.error("Could not read app config:", err);
  }

  $("#appName").textContent = runtime.name;
  $("#appVersion").textContent = `v${runtime.version}`;

  await setupTray();
}

async function setupTray() {
  // The native tray is only available in window mode and has known
  // limitations on macOS, so it is skipped there.
  if (typeof NL_MODE === "undefined" || NL_MODE !== "window") return;
  if (typeof NL_OS !== "undefined" && NL_OS === "Darwin") return;

  try {
    await window.Neutralino.os.setTray({
      icon: "/resources/icons/trayIcon.png",
      menuItems: [
        { id: "SHOW", text: "Show CampusCue" },
        { id: "ABOUT", text: "About" },
        { text: "-" },
        { id: "QUIT", text: "Quit" },
      ],
    });
  } catch (err) {
    console.error("Could not set up the tray icon:", err);
  }
}

async function onTrayMenuItemClicked(event) {
  switch (event.detail.id) {
    case "SHOW":
      await window.Neutralino.window.show();
      await window.Neutralino.window.focus();
      break;
    case "ABOUT":
      await showAbout();
      break;
    case "QUIT":
      await window.Neutralino.app.exit();
      break;
  }
}

function onWindowClose() {
  if (isDesktop()) window.Neutralino.app.exit();
}

/* ------------------------------------------------------------------ */
/* Dialogs & theme                                                    */
/* ------------------------------------------------------------------ */

function wireAbout() {
  $("#aboutBtn").addEventListener("click", showAbout);
}

async function showAbout() {
  const message =
    `${runtime.name} v${runtime.version}\n` +
    "A lightweight student productivity companion built with Neutralinojs.\n\n" +
    `Application ID: ${runtime.id}\n` +
    `Platform: ${typeof NL_OS !== "undefined" ? NL_OS : "browser"}`;

  if (isDesktop() && window.Neutralino.os) {
    try {
      await window.Neutralino.os.showMessageBox(
        "About CampusCue",
        message,
        "OK",
        "INFO"
      );
      return;
    } catch (err) {
      console.error("Could not show about dialog:", err);
    }
  }
  toast(`${runtime.name} v${runtime.version}`);
}

function wireThemeToggle() {
  $("#themeToggle").addEventListener("click", () => toggleTheme());
}

/* ------------------------------------------------------------------ */

bootstrap();
