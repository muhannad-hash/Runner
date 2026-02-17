import './styles.css';
import { TerminalWrapper } from './terminal';

interface EnvVar {
  key: string;
  value: string;
  enabled: boolean;
}

interface RunConfig {
  id: string;
  name: string;
  cwd: string;
  command: string;
  envVars: EnvVar[];
  createdAt: string;
  updatedAt: string;
}

declare global {
  interface Window {
    api: {
      config: {
        loadAll: () => Promise<RunConfig[]>;
        save: (config: RunConfig) => Promise<RunConfig>;
        delete: (id: string) => Promise<void>;
      };
      env: {
        load: (dirPath: string) => Promise<EnvVar[]>;
      };
      process: {
        start: (config: RunConfig) => Promise<void>;
        stop: (id: string) => Promise<void>;
        isRunning: (id: string) => Promise<boolean>;
        onOutput: (cb: (configId: string, data: string) => void) => void;
        onExit: (cb: (configId: string, code: number | null) => void) => void;
      };
      dialog: {
        openFolder: () => Promise<string | null>;
      };
    };
  }
}

// --- State ---
let configs: RunConfig[] = [];
let selectedId: string | null = null;
let runningIds = new Set<string>();
let terminal: TerminalWrapper | null = null;
let terminalConfigId: string | null = null;

// --- DOM refs ---
const $ = (sel: string) => document.querySelector(sel)!;
const configList = $('#config-list') as HTMLUListElement;
const configCount = $('#config-count') as HTMLSpanElement;
const editorEmpty = $('#editor-empty') as HTMLDivElement;
const editorForm = $('#editor-form') as HTMLDivElement;
const inputName = $('#input-name') as HTMLInputElement;
const inputCwd = $('#input-cwd') as HTMLInputElement;
const inputCommand = $('#input-command') as HTMLInputElement;
const envListEl = $('#env-list') as HTMLDivElement;
const btnNew = $('#btn-new') as HTMLButtonElement;
const btnBrowse = $('#btn-browse') as HTMLButtonElement;
const btnLoadEnv = $('#btn-load-env') as HTMLButtonElement;
const btnAddEnv = $('#btn-add-env') as HTMLButtonElement;
const btnSave = $('#btn-save') as HTMLButtonElement;
const btnDelete = $('#btn-delete') as HTMLButtonElement;
const btnRun = $('#btn-run') as HTMLButtonElement;
const btnStop = $('#btn-stop') as HTMLButtonElement;
const btnClear = $('#btn-clear') as HTMLButtonElement;
const terminalContainer = $('#terminal-container') as HTMLDivElement;

// --- Helpers ---
function uuid(): string {
  return crypto.randomUUID();
}

function getFormEnvVars(): EnvVar[] {
  const rows = envListEl.querySelectorAll('.env-row');
  const vars: EnvVar[] = [];
  rows.forEach((row) => {
    const checkbox = row.querySelector('input[type="checkbox"]') as HTMLInputElement;
    const keyInput = row.querySelector('.env-key') as HTMLInputElement;
    const valueInput = row.querySelector('.env-value') as HTMLInputElement;
    vars.push({
      key: keyInput.value,
      value: valueInput.value,
      enabled: checkbox.checked,
    });
  });
  return vars;
}

function getFormConfig(): RunConfig | null {
  const name = inputName.value.trim();
  const command = inputCommand.value.trim();
  if (!name) return null;

  const existing = selectedId ? configs.find((c) => c.id === selectedId) : null;
  return {
    id: existing?.id || uuid(),
    name,
    cwd: inputCwd.value,
    command,
    envVars: getFormEnvVars(),
    createdAt: existing?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// --- Rendering ---

function renderSidebar(): void {
  configList.innerHTML = '';
  for (const config of configs) {
    const li = document.createElement('li');
    li.dataset.id = config.id;
    if (config.id === selectedId) li.classList.add('active');

    const dot = document.createElement('span');
    dot.className = `status-dot ${runningIds.has(config.id) ? 'running' : 'stopped'}`;

    const info = document.createElement('div');
    info.className = 'config-item-info';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'config-item-name';
    nameSpan.textContent = config.name;
    info.appendChild(nameSpan);

    if (config.command) {
      const cmdSpan = document.createElement('span');
      cmdSpan.className = 'config-item-cmd';
      cmdSpan.textContent = config.command;
      info.appendChild(cmdSpan);
    }

    li.appendChild(dot);
    li.appendChild(info);
    li.addEventListener('click', () => selectConfig(config.id));
    configList.appendChild(li);
  }

  // Update footer count
  const running = runningIds.size;
  configCount.textContent = `${configs.length} config${configs.length !== 1 ? 's' : ''}${running ? ` \u00b7 ${running} running` : ''}`;
}

function renderEnvVars(vars: EnvVar[]): void {
  envListEl.innerHTML = '';
  for (const v of vars) {
    addEnvRow(v);
  }
}

function addEnvRow(v?: EnvVar): void {
  const row = document.createElement('div');
  row.className = 'env-row';

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = v?.enabled ?? true;

  const keyInput = document.createElement('input');
  keyInput.type = 'text';
  keyInput.className = 'env-key';
  keyInput.placeholder = 'KEY';
  keyInput.value = v?.key ?? '';
  keyInput.spellcheck = false;

  const eq = document.createElement('span');
  eq.className = 'env-eq';
  eq.textContent = '=';

  const valueInput = document.createElement('input');
  valueInput.type = 'text';
  valueInput.className = 'env-value';
  valueInput.placeholder = 'value';
  valueInput.value = v?.value ?? '';
  valueInput.spellcheck = false;

  const removeBtn = document.createElement('button');
  removeBtn.className = 'env-remove';
  removeBtn.textContent = '\u00d7';
  removeBtn.addEventListener('click', () => row.remove());

  row.append(checkbox, keyInput, eq, valueInput, removeBtn);
  envListEl.appendChild(row);
}

function populateEditor(config: RunConfig): void {
  inputName.value = config.name;
  inputCwd.value = config.cwd;
  inputCommand.value = config.command;
  renderEnvVars(config.envVars);
  updateRunStopButtons(config.id);
}

function showEditor(show: boolean): void {
  editorEmpty.classList.toggle('hidden', show);
  editorForm.classList.toggle('hidden', !show);
}

function updateRunStopButtons(configId: string): void {
  const running = runningIds.has(configId);
  btnRun.classList.toggle('hidden', running);
  btnStop.classList.toggle('hidden', !running);
}

function selectConfig(id: string): void {
  selectedId = id;
  const config = configs.find((c) => c.id === id);
  if (config) {
    showEditor(true);
    populateEditor(config);
    terminalConfigId = id;
    terminal?.clear();
  }
  renderSidebar();
}

// --- Event handlers ---

btnNew.addEventListener('click', () => {
  const newConfig: RunConfig = {
    id: uuid(),
    name: 'New Config',
    cwd: '',
    command: '',
    envVars: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  configs.push(newConfig);
  selectConfig(newConfig.id);
  inputName.focus();
  inputName.select();
});

btnBrowse.addEventListener('click', async () => {
  const folder = await window.api.dialog.openFolder();
  if (folder) {
    inputCwd.value = folder;
  }
});

btnLoadEnv.addEventListener('click', async () => {
  const dirPath = inputCwd.value;
  if (!dirPath) {
    terminal?.writeLine('\x1b[33m[Runner] Set a folder path first before loading .env\x1b[0m');
    return;
  }
  const vars = await window.api.env.load(dirPath);
  if (vars.length === 0) {
    terminal?.writeLine('\x1b[33m[Runner] No .env file found in ' + dirPath + '\x1b[0m');
    return;
  }
  renderEnvVars(vars);
  terminal?.writeLine(`\x1b[32m[Runner] Loaded ${vars.length} env vars from .env\x1b[0m`);
});

btnAddEnv.addEventListener('click', () => {
  addEnvRow();
});

btnSave.addEventListener('click', async () => {
  const config = getFormConfig();
  if (!config) {
    terminal?.writeLine('\x1b[31m[Runner] Name is required\x1b[0m');
    return;
  }
  const saved = await window.api.config.save(config);
  const idx = configs.findIndex((c) => c.id === saved.id);
  if (idx >= 0) {
    configs[idx] = saved;
  } else {
    configs.push(saved);
  }
  selectedId = saved.id;
  renderSidebar();
  terminal?.writeLine(`\x1b[32m[Runner] Config "${saved.name}" saved\x1b[0m`);
});

btnDelete.addEventListener('click', async () => {
  if (!selectedId) return;
  const config = configs.find((c) => c.id === selectedId);
  if (!config) return;

  if (runningIds.has(selectedId)) {
    await window.api.process.stop(selectedId);
    runningIds.delete(selectedId);
  }

  await window.api.config.delete(selectedId);
  configs = configs.filter((c) => c.id !== selectedId);
  selectedId = null;
  terminalConfigId = null;
  showEditor(false);
  terminal?.clear();
  renderSidebar();
});

btnRun.addEventListener('click', async () => {
  if (!selectedId) return;
  const config = getFormConfig();
  if (!config) {
    terminal?.writeLine('\x1b[31m[Runner] Name is required\x1b[0m');
    return;
  }
  if (!config.command) {
    terminal?.writeLine('\x1b[31m[Runner] Command is required\x1b[0m');
    return;
  }

  terminalConfigId = config.id;
  terminal?.clear();
  terminal?.writeLine(`\x1b[36m[Runner] Starting: ${config.command}\x1b[0m`);
  terminal?.writeLine(`\x1b[36m[Runner] CWD: ${config.cwd || '(default)'}\x1b[0m`);
  terminal?.writeLine('');

  runningIds.add(config.id);
  updateRunStopButtons(config.id);
  renderSidebar();

  await window.api.process.start(config);
});

btnStop.addEventListener('click', async () => {
  if (!selectedId) return;
  await window.api.process.stop(selectedId);
  terminal?.writeLine('\n\x1b[33m[Runner] Process stopped\x1b[0m');
  runningIds.delete(selectedId);
  updateRunStopButtons(selectedId);
  renderSidebar();
});

btnClear.addEventListener('click', () => {
  terminal?.clear();
});

// --- Process output/exit from main process ---

window.api.process.onOutput((configId, data) => {
  if (configId === terminalConfigId) {
    terminal?.write(data);
  }
});

window.api.process.onExit((configId, code) => {
  runningIds.delete(configId);
  if (configId === terminalConfigId) {
    terminal?.writeLine(`\n\x1b[33m[Runner] Process exited with code ${code}\x1b[0m`);
  }
  if (configId === selectedId) {
    updateRunStopButtons(configId);
  }
  renderSidebar();
});

// --- Init ---

async function init(): Promise<void> {
  terminal = new TerminalWrapper(terminalContainer);
  terminal.writeLine('\x1b[36m[Runner] Ready. Create or select a config to get started.\x1b[0m');

  configs = await window.api.config.loadAll();
  renderSidebar();
}

init();
