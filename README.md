# Runner

A minimal macOS desktop app for managing and running shell commands — built with Electron, Vite, and TypeScript.

Keep all your dev commands (servers, watchers, scripts) in one place, run them with one click, and watch their output in a built-in terminal.

## Features

- **Named configs** — save any command with a name, working directory, and environment variables
- **One-click run/stop** — start and kill processes without touching a terminal
- **Built-in output** — live xterm.js terminal showing stdout and stderr
- **Env var management** — add variables manually or load them from a `.env` file in the project directory
- **Persistent storage** — configs are saved to disk and restored on next launch

## Getting Started

### Prerequisites

- Node.js 18+
- macOS (the app uses `hiddenInset` title bar and zsh)

### Install & Run

```bash
npm install
npm start
```

> **Troubleshooting:** If you see `Cannot find module @rollup/rollup-darwin-x64`, this is a known npm bug with optional native dependencies. Fix it by doing a clean reinstall:
> ```bash
> rm -rf node_modules package-lock.json
> npm install
> ```

### Build

```bash
npm run make
```

The packaged app will be in `out/`.

## Usage

1. Click **+** in the sidebar to create a new config
2. Fill in a **name**, the **directory** to run from (use the folder button to browse), and the **command**
3. Optionally add environment variables manually or click **.env** to load from a `.env` file in the chosen directory
4. Click **Save**, then **Run**
5. Output streams live in the terminal panel below

## Tech Stack

| | |
|---|---|
| Framework | [Electron](https://www.electronjs.org/) via [Electron Forge](https://www.electronforge.io/) |
| Bundler | [Vite](https://vitejs.dev/) |
| Language | TypeScript |
| Terminal | [xterm.js](https://xtermjs.org/) |
| Processes | Node.js `child_process` (zsh `-i`) |

## Project Structure

```
src/
  main.ts          # Electron main process — IPC handlers, window setup
  preload.ts       # Context bridge — exposes API to renderer
  lib/
    config-store.ts  # Reads/writes configs to disk (userData)
    env-parser.ts    # Parses .env files
    process-manager.ts # Spawns and kills child processes
  renderer/
    index.ts       # UI logic
    terminal.ts    # xterm.js wrapper
    styles.css     # Midnight dark theme
```
