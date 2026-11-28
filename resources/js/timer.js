// timer.js — Pomodoro focus timer (25 min focus / 5 min break).
// Emits a native notification when a session finishes.

import { readData, writeData, STORAGE_KEYS } from "./store.js";
import { $, $$, todayKey, notify, toast } from "./utils.js";

const DURATIONS = {
  focus: 25 * 60,
  break: 5 * 60,
};

const LABELS = {
  focus: "Focus session",
  break: "Short break",
};

const RADIUS = 100;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const STATS_CHANGED = "campuscue:stats-changed";

let mode = "focus";
let total = DURATIONS.focus;
let remaining = DURATIONS.focus;
let running = false;
let tickHandle = null;
let stats = { focusSessions: {} };

/* ------------------------------------------------------------------ */
/* Lifecycle                                                          */
/* ------------------------------------------------------------------ */

export async function initTimer() {
  stats = await readData(STORAGE_KEYS.stats, { focusSessions: {} });
  if (!stats.focusSessions) stats.focusSessions = {};

  const ring = $("#ringProgress");
  ring.style.strokeDasharray = String(CIRCUMFERENCE);

  $("#timerStart").addEventListener("click", start);
  $("#timerPause").addEventListener("click", pause);
  $("#timerReset").addEventListener("click", reset);
  $("#modeSwitch").addEventListener("click", onModeClick);

  render();
  updateStatsLabel();
}

export function getFocusSessionsToday() {
  return stats.focusSessions[todayKey()] || 0;
}

/* ------------------------------------------------------------------ */
/* Controls                                                           */
/* ------------------------------------------------------------------ */

function start() {
  if (running) return;
  running = true;
  tickHandle = setInterval(tick, 1000);
  updateButtons();
}

function pause() {
  if (!running) return;
  running = false;
  clearInterval(tickHandle);
  tickHandle = null;
  updateButtons();
}

function reset() {
  pause();
  remaining = total;
  render();
}

function onModeClick(event) {
  const button = event.target.closest(".mode");
  if (!button) return;

  mode = button.dataset.mode;
  total = DURATIONS[mode];
  pause();
  remaining = total;

  $$(".mode", $("#modeSwitch")).forEach((item) =>
    item.classList.toggle("active", item === button)
  );
  render();
}

/* ------------------------------------------------------------------ */
/* Timer loop                                                         */
/* ------------------------------------------------------------------ */

function tick() {
  remaining -= 1;
  if (remaining <= 0) {
    remaining = 0;
    render();
    completeSession();
    return;
  }
  render();
}

async function completeSession() {
  pause();

  if (mode === "focus") {
    await recordFocusSession();
    await notify(
      "Focus session complete",
      "Great work! Time for a 5 minute break."
    );
    toast("Focus session complete — take a break", "success");
    switchMode("break");
  } else {
    await notify(
      "Break finished",
      "Ready to focus again? Start your next session."
    );
    toast("Break finished — ready to focus", "success");
    switchMode("focus");
  }
}

function switchMode(nextMode) {
  mode = nextMode;
  total = DURATIONS[mode];
  remaining = total;

  $$(".mode", $("#modeSwitch")).forEach((item) =>
    item.classList.toggle("active", item.dataset.mode === mode)
  );
  render();
}

/* ------------------------------------------------------------------ */
/* Rendering                                                          */
/* ------------------------------------------------------------------ */

function render() {
  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  $("#timerTime").textContent = `${String(minutes).padStart(2, "0")}:${String(
    seconds
  ).padStart(2, "0")}`;
  $("#timerLabel").textContent = LABELS[mode];
  $(".timer-wrap").classList.toggle("break", mode === "break");

  const progress = total > 0 ? remaining / total : 0;
  $("#ringProgress").style.strokeDashoffset = String(
    CIRCUMFERENCE * (1 - progress)
  );

  updateButtons();
}

function updateButtons() {
  $("#timerStart").disabled = running;
  $("#timerPause").disabled = !running;
}

function updateStatsLabel() {
  $("#focusStats").textContent = `Focus sessions completed today: ${getFocusSessionsToday()}`;
}

/* ------------------------------------------------------------------ */
/* Daily stats                                                        */
/* ------------------------------------------------------------------ */

async function recordFocusSession() {
  const key = todayKey();
  stats.focusSessions[key] = (stats.focusSessions[key] || 0) + 1;
  await writeData(STORAGE_KEYS.stats, stats);
  updateStatsLabel();
  document.dispatchEvent(
    new CustomEvent(STATS_CHANGED, { detail: getFocusSessionsToday() })
  );
}
