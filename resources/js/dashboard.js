// dashboard.js — combines data from tasks, notes and the timer into an
// at-a-glance overview.

import { $, escapeHtml, greeting, fullDate } from "./utils.js";
import { getTasks } from "./tasks.js";
import { getNotes } from "./notes.js";
import { getFocusSessionsToday } from "./timer.js";

export function initDashboard() {
  document.addEventListener("campuscue:tasks-changed", renderDashboard);
  document.addEventListener("campuscue:notes-changed", renderDashboard);
  document.addEventListener("campuscue:stats-changed", renderDashboard);

  renderDashboard();
}

export function renderDashboard() {
  const tasks = getTasks();
  const notes = getNotes();

  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  const pending = total - completed;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  // Header
  $("#dashboardGreeting").textContent = `${greeting()}. ${
    pending === 0
      ? "You're all caught up."
      : `You have ${pending} task${pending === 1 ? "" : "s"} to do.`
  }`;
  $("#todayDate").textContent = fullDate();

  // Stat cards
  $("#statTotal").textContent = total;
  $("#statCompleted").textContent = completed;
  $("#statPending").textContent = pending;

  // Productivity summary
  $("#progressBar").style.width = `${percent}%`;
  if (total === 0) {
    $("#summaryText").textContent = "Add a task to start tracking your progress.";
  } else if (percent === 100) {
    $("#summaryText").textContent =
      "Every task is complete. Excellent work today.";
  } else {
    $("#summaryText").textContent = `You've completed ${percent}% of your tasks (${completed} of ${total}).`;
  }

  $("#chipFocus").textContent = `${getFocusSessionsToday()} focus session${
    getFocusSessionsToday() === 1 ? "" : "s"
  } today`;
  $("#chipNotes").textContent = `${notes.length} note${notes.length === 1 ? "" : "s"}`;

  renderUpNext(tasks);
}

function renderUpNext(tasks) {
  const container = $("#recentTasks");
  const pending = tasks
    .filter((task) => !task.completed)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 5);

  if (tasks.length === 0) {
    container.innerHTML = `<li class="mini-empty">No tasks yet — add one from the Tasks tab.</li>`;
    return;
  }

  if (pending.length === 0) {
    container.innerHTML = `<li class="mini-empty">All tasks completed. Nothing pending.</li>`;
    return;
  }

  container.innerHTML = pending
    .map(
      (task) => `
      <li class="mini-item">
        <span class="mini-dot"></span>
        <span class="mini-title">${escapeHtml(task.title)}</span>
      </li>`
    )
    .join("");
}
