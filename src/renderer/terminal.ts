import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';

export class TerminalWrapper {
  private terminal: Terminal;
  private fitAddon: FitAddon;

  constructor(container: HTMLElement) {
    this.terminal = new Terminal({
      cursorBlink: false,
      disableStdin: true,
      fontSize: 13,
      lineHeight: 1.4,
      fontFamily: "'DM Mono', 'SF Mono', 'Fira Code', 'JetBrains Mono', monospace",
      theme: {
        background: '#06080c',
        foreground: '#c0c8d8',
        cursor: '#34d399',
        selectionBackground: 'rgba(52, 211, 153, 0.2)',
        black: '#1a2235',
        red: '#fb7185',
        green: '#34d399',
        yellow: '#fbbf24',
        blue: '#38bdf8',
        magenta: '#c084fc',
        cyan: '#22d3ee',
        white: '#c0c8d8',
        brightBlack: '#3e4a5e',
        brightRed: '#fda4af',
        brightGreen: '#6ee7b7',
        brightYellow: '#fde68a',
        brightBlue: '#7dd3fc',
        brightMagenta: '#d8b4fe',
        brightCyan: '#67e8f9',
        brightWhite: '#e8ecf4',
      },
      convertEol: true,
      scrollback: 5000,
    });

    this.fitAddon = new FitAddon();
    this.terminal.loadAddon(this.fitAddon);
    this.terminal.open(container);
    this.fit();

    const resizeObserver = new ResizeObserver(() => this.fit());
    resizeObserver.observe(container);
  }

  write(data: string): void {
    this.terminal.write(data);
  }

  clear(): void {
    this.terminal.clear();
  }

  writeLine(text: string): void {
    this.terminal.writeln(text);
  }

  fit(): void {
    try {
      this.fitAddon.fit();
    } catch {
      // Container may not be visible yet
    }
  }
}
