import fs from 'node:fs';
import path from 'node:path';
import { app } from 'electron';

export interface EnvVar {
  key: string;
  value: string;
  enabled: boolean;
}

export interface RunConfig {
  id: string;
  name: string;
  cwd: string;
  command: string;
  envVars: EnvVar[];
  createdAt: string;
  updatedAt: string;
}

export class ConfigStore {
  private filePath: string;

  constructor() {
    const userDataPath = app.getPath('userData');
    this.filePath = path.join(userDataPath, 'runner-configs.json');
  }

  loadAll(): RunConfig[] {
    try {
      const data = fs.readFileSync(this.filePath, 'utf-8');
      return JSON.parse(data);
    } catch {
      return [];
    }
  }

  private writeAll(configs: RunConfig[]): void {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(this.filePath, JSON.stringify(configs, null, 2));
  }

  getById(id: string): RunConfig | undefined {
    return this.loadAll().find((c) => c.id === id);
  }

  save(config: RunConfig): RunConfig {
    const configs = this.loadAll();
    const idx = configs.findIndex((c) => c.id === config.id);
    config.updatedAt = new Date().toISOString();
    if (idx >= 0) {
      configs[idx] = config;
    } else {
      config.createdAt = config.createdAt || new Date().toISOString();
      configs.push(config);
    }
    this.writeAll(configs);
    return config;
  }

  delete(id: string): void {
    const configs = this.loadAll().filter((c) => c.id !== id);
    this.writeAll(configs);
  }
}
