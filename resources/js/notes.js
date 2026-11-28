// notes.js — quick notes with automatic saving.
// Notes are rendered as inline-editable cards; changes save automatically.

import { readData, writeData, STORAGE_KEYS } from "./store.js";
import {
  $,
  icons,
  uid,
  escapeHtml,
  relativeTime,
  confirmDialog,
  copyText,
  toast,
} from "./utils.js";

let notes = [];
const saveTimers = new Map();

const NOTES_CHANGED = "campuscue:notes-changed";

/* ------------------------------------------------------------------ */
/* Lifecycle                                                          */
/* ------------------------------------------------------------------ */

export async function initNotes() {
  notes = await readData(STORAGE_KEYS.notes, []);

  $("#addNoteBtn").addEventListener("click", createNote);

  const grid = $("#notesGrid");
  grid.addEventListener("input", onInput);
  grid.addEventListener("click", onGridClick);
  grid.addEventListener("blur", onBlur, true);

  render();
}

export function getNotes() {
  return notes;
}

/* ------------------------------------------------------------------ */
/* Rendering                                                          */
/* ------------------------------------------------------------------ */

function render() {
  const grid = $("#notesGrid");
  const empty = $("#notesEmpty");

  const sorted = [...notes].sort((a, b) => b.updatedAt - a.updatedAt);
  grid.innerHTML = sorted.map(noteTemplate).join("");

  empty.hidden = notes.length > 0;
}

function noteTemplate(note) {
  return `
    <article class="note-card" data-id="${note.id}">
      <div class="note-head">
        <input class="note-title" type="text" maxlength="120"
               placeholder="Note title" value="${escapeHtml(note.title)}" />
        <div class="note-actions">
          <button class="icon-btn" data-action="copy" title="Copy to clipboard">${icons.copy}</button>
          <button class="icon-btn danger" data-action="delete" title="Delete note">${icons.trash}</button>
        </div>
      </div>
      <textarea class="note-body" placeholder="Start writing…">${escapeHtml(note.content)}</textarea>
      <div class="note-foot">
        <span class="muted">${relativeTime(note.updatedAt)}</span>
        <span class="save-status">Saved</span>
      </div>
    </article>`;
}

/* ------------------------------------------------------------------ */
/* Event handlers                                                     */
/* ------------------------------------------------------------------ */

function createNote() {
  const note = {
    id: uid(),
    title: "",
    content: "",
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  notes.unshift(note);
  render();
  broadcastChange();

  const card = $(`.note-card[data-id="${note.id}"]`);
  if (card) card.querySelector(".note-title").focus();
}

function onInput(event) {
  const card = event.target.closest(".note-card");
  if (!card) return;

  const id = card.dataset.id;
  const note = notes.find((item) => item.id === id);
  if (!note) return;

  note.title = card.querySelector(".note-title").value;
  note.content = card.querySelector(".note-body").value;
  note.updatedAt = Date.now();

  const status = card.querySelector(".save-status");
  status.textContent = "Saving…";
  status.classList.add("visible");

  clearTimeout(saveTimers.get(id));
  saveTimers.set(
    id,
    setTimeout(async () => {
      await persist();
      broadcastChange();
      status.textContent = "Saved";
      setTimeout(() => status.classList.remove("visible"), 1500);
    }, 600)
  );
}

function onBlur(event) {
  const card = event.target.closest(".note-card");
  if (!card) return;

  // Ignore focus moving to another control inside the same card.
  if (event.relatedTarget && card.contains(event.relatedTarget)) return;

  const id = card.dataset.id;
  const note = notes.find((item) => item.id === id);

  // Discard cards that were created but left completely empty.
  if (note && !note.title.trim() && !note.content.trim()) {
    notes = notes.filter((item) => item.id !== id);
    persist();
    render();
    broadcastChange();
  }
}

async function onGridClick(event) {
  const actionButton = event.target.closest("[data-action]");
  if (!actionButton) return;

  const card = event.target.closest(".note-card");
  const id = card.dataset.id;
  const action = actionButton.dataset.action;

  if (action === "copy") await copyNote(id);
  else if (action === "delete") await deleteNote(id);
}

/* ------------------------------------------------------------------ */
/* Actions                                                            */
/* ------------------------------------------------------------------ */

async function copyNote(id) {
  const note = notes.find((item) => item.id === id);
  if (!note) return;

  const text = [note.title, note.content].filter(Boolean).join("\n\n");
  if (!text.trim()) {
    toast("This note is empty", "error");
    return;
  }

  const ok = await copyText(text);
  toast(ok ? "Note copied to clipboard" : "Could not copy note", ok ? "success" : "error");
}

async function deleteNote(id) {
  const note = notes.find((item) => item.id === id);
  if (!note) return;

  const label = note.title.trim() || "this note";
  const confirmed = await confirmDialog({
    title: "Delete note?",
    message: `“${label}” will be permanently removed.`,
    confirmText: "Delete",
  });
  if (!confirmed) return;

  notes = notes.filter((item) => item.id !== id);
  await persist();
  render();
  broadcastChange();
  toast("Note deleted", "success");
}

/* ------------------------------------------------------------------ */
/* Persistence                                                        */
/* ------------------------------------------------------------------ */

async function persist() {
  await writeData(STORAGE_KEYS.notes, notes);
}

function broadcastChange() {
  document.dispatchEvent(new CustomEvent(NOTES_CHANGED, { detail: notes }));
}
