// tasks.js — task manager: add, edit, complete, delete and filter tasks.

import { readData, writeData, STORAGE_KEYS } from "./store.js";
import {
  $,
  $$,
  icons,
  uid,
  escapeHtml,
  formatDate,
  confirmDialog,
  toast,
} from "./utils.js";

let tasks = [];
let activeFilter = "all";
let editingId = null;

/** Custom event name used to notify other modules (e.g. the dashboard). */
const TASKS_CHANGED = "campuscue:tasks-changed";

/* ------------------------------------------------------------------ */
/* Lifecycle                                                          */
/* ------------------------------------------------------------------ */

export async function initTasks() {
  tasks = await readData(STORAGE_KEYS.tasks, []);

  $("#addTaskBtn").addEventListener("click", () => openModal());
  $("#taskFilters").addEventListener("click", onFilterClick);
  $("#taskForm").addEventListener("submit", onFormSubmit);
  $("#taskList").addEventListener("click", onListClick);
  $$('[data-close="taskModal"]').forEach((btn) =>
    btn.addEventListener("click", closeModal)
  );

  render();
  broadcastChange();
}

/* ------------------------------------------------------------------ */
/* Public getters                                                     */
/* ------------------------------------------------------------------ */

export function getTasks() {
  return tasks;
}

/* ------------------------------------------------------------------ */
/* Rendering                                                          */
/* ------------------------------------------------------------------ */

function render() {
  const list = $("#taskList");
  const empty = $("#taskEmpty");

  const visible = tasks
    .filter((task) => {
      if (activeFilter === "pending") return !task.completed;
      if (activeFilter === "completed") return task.completed;
      return true;
    })
    // Pending first, newest first within each group.
    .sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return b.createdAt - a.createdAt;
    });

  list.innerHTML = visible.map(taskTemplate).join("");

  if (visible.length === 0) {
    empty.hidden = false;
    const title = empty.querySelector("h4");
    const text = empty.querySelector("p");
    if (tasks.length === 0) {
      title.textContent = "No tasks here yet";
      text.textContent = "Click “New task” to add the first item.";
    } else {
      title.textContent = "Nothing to show";
      text.textContent = `You have no ${activeFilter} tasks.`;
    }
  } else {
    empty.hidden = true;
  }

  updateBadge();
}

function taskTemplate(task) {
  const description = task.description
    ? `<p class="task-desc">${escapeHtml(task.description)}</p>`
    : "";
  const meta = task.completed
    ? `Completed · created ${formatDate(task.createdAt)}`
    : `Created ${formatDate(task.createdAt)}`;

  return `
    <li class="task-item ${task.completed ? "completed" : ""}" data-id="${task.id}">
      <button class="task-check ${task.completed ? "checked" : ""}"
              data-action="toggle"
              aria-label="${task.completed ? "Mark as pending" : "Mark as completed"}">
        ${icons.check}
      </button>
      <div class="task-main">
        <p class="task-title">${escapeHtml(task.title)}</p>
        ${description}
        <p class="task-meta">${meta}</p>
      </div>
      <div class="task-actions">
        <button class="icon-btn" data-action="edit" title="Edit task">${icons.edit}</button>
        <button class="icon-btn danger" data-action="delete" title="Delete task">${icons.trash}</button>
      </div>
    </li>`;
}

function updateBadge() {
  const badge = $("#navTaskBadge");
  const pending = tasks.filter((task) => !task.completed).length;
  badge.textContent = pending;
  badge.hidden = pending === 0;
}

/* ------------------------------------------------------------------ */
/* Event handlers                                                     */
/* ------------------------------------------------------------------ */

function onFilterClick(event) {
  const button = event.target.closest(".filter");
  if (!button) return;

  activeFilter = button.dataset.filter;
  $$(".filter", $("#taskFilters")).forEach((filter) =>
    filter.classList.toggle("active", filter === button)
  );
  render();
}

async function onListClick(event) {
  const actionButton = event.target.closest("[data-action]");
  if (!actionButton) return;

  const id = event.target.closest(".task-item").dataset.id;
  const action = actionButton.dataset.action;

  if (action === "toggle") await toggleTask(id);
  else if (action === "edit") openModal(id);
  else if (action === "delete") await deleteTask(id);
}

async function onFormSubmit(event) {
  event.preventDefault();

  const titleInput = $("#taskTitle");
  const title = titleInput.value.trim();
  const description = $("#taskDescription").value.trim();

  if (!title) {
    showTitleError("Please enter a task title.");
    titleInput.focus();
    return;
  }

  if (editingId) {
    const task = tasks.find((t) => t.id === editingId);
    if (task) {
      task.title = title;
      task.description = description;
      task.updatedAt = Date.now();
    }
  } else {
    tasks.push({
      id: uid(),
      title,
      description,
      completed: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  }

  await persist();
  closeModal();
  render();
  broadcastChange();
  toast(editingId ? "Task updated" : "Task added", "success");
}

/* ------------------------------------------------------------------ */
/* Actions                                                            */
/* ------------------------------------------------------------------ */

async function toggleTask(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  task.completed = !task.completed;
  task.updatedAt = Date.now();
  await persist();
  render();
  broadcastChange();
}

async function deleteTask(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  const confirmed = await confirmDialog({
    title: "Delete task?",
    message: `“${task.title}” will be permanently removed.`,
    confirmText: "Delete",
  });
  if (!confirmed) return;

  tasks = tasks.filter((t) => t.id !== id);
  await persist();
  render();
  broadcastChange();
  toast("Task deleted", "success");
}

/* ------------------------------------------------------------------ */
/* Modal + persistence                                                */
/* ------------------------------------------------------------------ */

function openModal(id = null) {
  editingId = id;
  const titleInput = $("#taskTitle");
  const descriptionInput = $("#taskDescription");

  clearTitleError();

  if (id) {
    const task = tasks.find((t) => t.id === id);
    $("#taskModalTitle").textContent = "Edit task";
    $("#taskSaveBtn").textContent = "Save changes";
    titleInput.value = task ? task.title : "";
    descriptionInput.value = task ? task.description : "";
  } else {
    $("#taskModalTitle").textContent = "New task";
    $("#taskSaveBtn").textContent = "Save task";
    titleInput.value = "";
    descriptionInput.value = "";
  }

  $("#taskModal").hidden = false;
  titleInput.focus();
}

function closeModal() {
  $("#taskModal").hidden = true;
  editingId = null;
  clearTitleError();
}

function showTitleError(message) {
  $("#taskTitle").classList.add("invalid");
  const error = $("#taskTitleError");
  error.textContent = message;
  error.hidden = false;
}

function clearTitleError() {
  $("#taskTitle").classList.remove("invalid");
  $("#taskTitleError").hidden = true;
}

async function persist() {
  await writeData(STORAGE_KEYS.tasks, tasks);
}

function broadcastChange() {
  document.dispatchEvent(
    new CustomEvent(TASKS_CHANGED, { detail: tasks })
  );
}
