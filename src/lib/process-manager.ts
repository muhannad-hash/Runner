import { spawn, ChildProcess } from 'node:child_process';
import type { RunConfig } from './config-store';

interface ManagedProcess {
  child: ChildProcess;
  configId: string;
}

// Patterns from zsh interactive mode that are harmless noise in a non-TTY pipe
const ZSH_NOISE = [
  /can't change option: monitor/,
  /can't change option: zle/,
  /gitstatus failed to initialize/,
  /GITSTATUS_LOG_LEVEL/,
  /Restart Zsh to retry/,
  /exec zsh/,
  /cannot bind to an empty key sequence/,
  /Add the following parameter/,
];

function filterZshNoise(data: string): string {
  return data
    .split('\n')
    .filter((line) => !ZSH_NOISE.some((re) => re.test(line)))
    .join('\n');
}

export class ProcessManager {
  private processes = new Map<string, ManagedProcess>();

  start(
    config: RunConfig,
    onData: (configId: string, data: string) => void,
    onExit: (configId: string, code: number | null) => void,
  ): void {
    // Stop existing process for this config if running
    if (this.processes.has(config.id)) {
      this.stop(config.id);
    }

    const env: Record<string, string> = { ...process.env } as Record<string, string>;
    // TERM=dumb disables prompt themes (powerlevel10k, gitstatus) in interactive mode
    env.TERM = 'dumb';
    for (const v of config.envVars) {
      if (v.enabled) {
        env[v.key] = v.value;
      }
    }

    // Use -i so .zshrc is loaded (aliases available), TERM=dumb suppresses prompt noise
    const child = spawn('/bin/zsh', ['-i', '-c', config.command], {
      cwd: config.cwd || undefined,
      env,
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    this.processes.set(config.id, { child, configId: config.id });

    child.stdout?.on('data', (data: Buffer) => {
      onData(config.id, data.toString());
    });

    child.stderr?.on('data', (data: Buffer) => {
      const filtered = filterZshNoise(data.toString());
      if (filtered.trim()) {
        onData(config.id, filtered);
      }
    });

    child.on('exit', (code) => {
      this.processes.delete(config.id);
      onExit(config.id, code);
    });
  }

  stop(id: string): void {
    const managed = this.processes.get(id);
    if (!managed) return;

    try {
      // Kill the entire process group
      process.kill(-managed.child.pid!, 'SIGTERM');
    } catch {
      try {
        managed.child.kill('SIGKILL');
      } catch {
        // Process already dead
      }
    }
    this.processes.delete(id);
  }

  isRunning(id: string): boolean {
    return this.processes.has(id);
  }

  stopAll(): void {
    for (const id of this.processes.keys()) {
      this.stop(id);
    }
  }
}
