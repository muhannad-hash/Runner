import { contextBridge, ipcRenderer } from 'electron';

export interface ElectronAPI {
  config: {
    loadAll: () => Promise<any[]>;
    save: (config: any) => Promise<any>;
    delete: (id: string) => Promise<void>;
  };
  env: {
    load: (dirPath: string) => Promise<any[]>;
  };
  process: {
    start: (config: any) => Promise<void>;
    stop: (id: string) => Promise<void>;
    isRunning: (id: string) => Promise<boolean>;
    onOutput: (callback: (configId: string, data: string) => void) => void;
    onExit: (callback: (configId: string, code: number | null) => void) => void;
  };
  dialog: {
    openFolder: () => Promise<string | null>;
  };
}

contextBridge.exposeInMainWorld('api', {
  config: {
    loadAll: () => ipcRenderer.invoke('config:loadAll'),
    save: (config: any) => ipcRenderer.invoke('config:save', config),
    delete: (id: string) => ipcRenderer.invoke('config:delete', id),
  },
  env: {
    load: (dirPath: string) => ipcRenderer.invoke('env:load', dirPath),
  },
  process: {
    start: (config: any) => ipcRenderer.invoke('process:start', config),
    stop: (id: string) => ipcRenderer.invoke('process:stop', id),
    isRunning: (id: string) => ipcRenderer.invoke('process:isRunning', id),
    onOutput: (callback: (configId: string, data: string) => void) => {
      ipcRenderer.on('process:output', (_event, configId, data) =>
        callback(configId, data),
      );
    },
    onExit: (callback: (configId: string, code: number | null) => void) => {
      ipcRenderer.on('process:exit', (_event, configId, code) =>
        callback(configId, code),
      );
    },
  },
  dialog: {
    openFolder: () => ipcRenderer.invoke('dialog:open-folder'),
  },
} satisfies ElectronAPI);
