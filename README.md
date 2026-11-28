# CampusCue

A lightweight **student productivity desktop app** built with [Neutralinojs](https://neutralino.js.org/).

CampusCue is a small, beginner-friendly sample project that shows how to build a real
cross-platform desktop application using only **HTML, CSS and vanilla JavaScript** — no
Electron, no React, no backend server. It demonstrates the native Neutralinojs APIs
(storage, window, notifications, clipboard, app info and the system tray) in a clean,
modular codebase.

![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-informational)
![Neutralinojs](https://img.shields.io/badge/Neutralinojs-6.x-blueviolet)
![License](https://img.shields.io/badge/license-MIT-green)

---

## Features

### 1. Dashboard
- Welcome greeting that changes with the time of day.
- Today's full date.
- Live counters for **total**, **completed** and **pending** tasks.
- Productivity summary with a progress bar.
- "Up next" list of the most recent pending tasks.
- Chips showing today's focus sessions and the number of notes.

### 2. Task Manager
- Add a task with a **title** and an optional **description**.
- Mark tasks as completed or pending.
- Edit and delete tasks (with a confirmation dialog).
- Filter by **All**, **Pending** and **Completed**.
- Friendly empty state when there are no tasks.
- Pending-task badge on the sidebar.

### 3. Quick Notes
- Create notes with a title and content.
- Edit notes inline — changes **save automatically** (debounced).
- Delete notes and copy a note's text to the clipboard.
- Clean, responsive card layout.
- Empty notes are discarded automatically.

### 4. Pomodoro Focus Timer
- 25-minute focus session and 5-minute short break.
- Start, pause and reset controls.
- Animated circular progress ring and a large timer readout.
- Native desktop notification when a session finishes.
- Daily count of completed focus sessions.

### 5. Desktop Integration
- Reads the app **name**, **version** and **application id** from the Neutralinojs config.
- Sets the native **window title**.
- Shows an **About** dialog using `os.showMessageBox` (native message box).
- **Native notifications** when the Pomodoro session ends.
- **Clipboard** integration for copying notes.
- **System tray** icon with Show / About / Quit menu options (Windows & Linux).
- Handles startup initialization and window-close events cleanly.

### 6. User Interface
- Sidebar navigation: **Dashboard · Tasks · Notes · Focus**.
- Light and **dark theme** toggle (the choice is remembered between restarts).
- Inline SVG icons (Lucide-style), clean typography and spacing.
- Reusable CSS variables, card shadows and subtle transitions.
- Responsive layout that adapts down to small window sizes.

---

## Technology

| Layer        | Choice                                             |
| ------------ | -------------------------------------------------- |
| Desktop shell | Neutralinojs                                      |
| Markup        | HTML5                                              |
| Styling       | CSS (custom properties, no framework)              |
| Logic         | Vanilla JavaScript (ES modules, no build step)     |
| Storage       | Neutralinojs `storage` API (falls back to `localStorage`) |

> No bundlers, no frameworks and no backend server are required.

---

## Prerequisites

- [Node.js](https://nodejs.org/) (includes `npm`)
- The official Neutralinojs CLI:

```bash
npm install -g @neutralinojs/neu
```

Verify the installation:

```bash
neu version
```

---

## Getting started

Clone the repository and move into the project folder:

```bash
git clone https://github.com/Prathvikmehra/CampusCue.git
cd CampusCue
```

Download the Neutralinojs binaries and client library (only needed once after cloning):

```bash
neu update
```

> If you skip `neu update`, the first `neu run` will download everything automatically.

### Run the app

```bash
neu run
```

A desktop window titled **CampusCue** opens.

During development you can enable the built-in devtools / inspector by setting
`"enableInspector": true` inside `neutralino.config.json`.

### Build for distribution

```bash
neu build
```

This creates a `dist/` folder containing:
- `CampusCue-win_x64.exe`, `CampusCue-mac_x64`, `CampusCue-linux_x64`, … (platform binaries)
- `resources.neu` (your bundled application)

Each platform binary runs together with `resources.neu` in the same directory.

To build for a single platform and pick a release type:

```bash
neu build --release        # optimized release build
neu build --targets win_x64,linux_x64
```

---

## Project structure

```
CampusCue/
├── neutralino.config.json      # Neutralinojs configuration (window, permissions, metadata)
├── resources/
│   ├── index.html              # Application markup (sidebar, views, modals, toasts)
│   ├── css/
│   │   ├── styles.css          # Design tokens, layout, buttons, forms, modals
│   │   └── components.css      # Dashboard, tasks, notes and timer components
│   ├── icons/
│   │   ├── appIcon.png
│   │   └── trayIcon.png
│   └── js/
│       ├── app.js              # Entry point: bootstrap + desktop integration
│       ├── store.js            # Persistence (Neutralino storage / localStorage)
│       ├── theme.js            # Light / dark theme handling
│       ├── utils.js            # Shared helpers (DOM, formatting, toast, dialogs)
│       ├── tasks.js            # Task manager
│       ├── notes.js            # Quick notes
│       ├── timer.js            # Pomodoro focus timer
│       └── dashboard.js        # Dashboard aggregation
├── LICENSE
└── README.md
```

Each JavaScript module is small and single-purpose. Modules communicate through simple
exported functions and custom DOM events (for example `campuscue:tasks-changed`), which
keeps the dashboard in sync without coupling the components together.

---

## How storage works

All data is stored locally through the Neutralinojs `storage` API, under these keys:

| Key                | Contents                          |
| ------------------ | --------------------------------- |
| `campuscue.tasks`  | Your tasks                        |
| `campuscue.notes`  | Your notes                        |
| `campuscue.stats`  | Daily focus-session counts        |
| `campuscue.settings` | Theme preference                |

On the desktop these values are written to the `.storage` folder next to the app, so
your tasks and notes **persist after the app is closed and reopened**. When the page is
opened in a normal browser (for a quick preview), the same code transparently falls back
to `localStorage`.

---

## Permissions

For security, Neutralinojs only allows explicitly whitelisted native calls. The
`nativeAllowList` in `neutralino.config.json` enables exactly what CampusCue needs:

```
app.* , window.* , storage.* , clipboard.* ,
os.showNotification , os.showMessageBox , os.setTray , debug.log
```

---

## Troubleshooting

- **`neu` is not recognized** — install the CLI globally: `npm install -g @neutralinojs/neu`.
- **Binaries missing / app won't start** — run `neu update` to download them.
- **Native notification does not appear** — make sure OS notifications are enabled for
  the app / terminal in your system settings. This is an operating-system level setting.
- **On macOS the tray icon is skipped** — tray support has platform limitations there;
  all other native features (notifications, clipboard, dialogs) still work.

---

## License

Released under the [MIT License](LICENSE).

## Acknowledgements

Built with [Neutralinojs](https://neutralino.js.org/) — a lightweight, portable
alternative to Electron. Icons are simple inline SVGs drawn in a Lucide-inspired style.
