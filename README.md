# Focus Flow

A small, no-build pomodoro timer that runs entirely in the browser.

## Features

- Focus / Short Break / Long Break modes with independent durations
- Circular progress ring and a chime + browser notification when a session ends
- Task list — add tasks, mark them done, and track completed pomodoros per task
- Session history (last 30 sessions) and a daily focus-session counter
- State persists to `localStorage`, so your tasks and progress survive a page reload

## Running locally

No build step or dependencies — just serve the folder and open it in a browser.

**With the included PowerShell server:**

```powershell
./serve.ps1
```

Then open http://localhost:8765.

**Or with any static file server**, e.g.:

```bash
npx serve .
```

## Files

| File | Purpose |
|---|---|
| `index.html` | App markup |
| `style.css` | Styling and theme (supports light/dark via `prefers-color-scheme`) |
| `app.js` | Timer logic, state persistence, and UI rendering |
| `serve.ps1` | Minimal static file server for local development |
