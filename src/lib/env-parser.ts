import fs from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';

export interface EnvVar {
  key: string;
  value: string;
  enabled: boolean;
}

export function parseEnvFile(dirPath: string): EnvVar[] {
  const envPath = path.join(dirPath, '.env');
  if (!fs.existsSync(envPath)) {
    return [];
  }

  const content = fs.readFileSync(envPath, 'utf-8');

  // Use Node's built-in parseEnv (Node 21.7+), with regex fallback
  let parsed: Record<string, string>;
  try {
    parsed = parseEnv(content);
  } catch {
    parsed = {};
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let value = trimmed.slice(eqIdx + 1).trim();
      // Strip surrounding quotes
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      parsed[key] = value;
    }
  }

  return Object.entries(parsed).map(([key, value]) => ({
    key,
    value,
    enabled: true,
  }));
}
