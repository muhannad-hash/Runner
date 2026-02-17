import sharp from 'sharp';
import { mkdirSync, rmSync } from 'fs';
import { execSync } from 'child_process';
import { join } from 'path';

const ICONSET_DIR = 'build/icon.iconset';
const OUTPUT = 'build/icon.icns';

// Runner icon: dark rounded rect with emerald terminal prompt chevron
function makeSvg(size) {
  const pad = size * 0.12;
  const r = size * 0.18;
  // Chevron `>_` proportions
  const cx = size * 0.38;
  const cy = size * 0.46;
  const chevW = size * 0.18;
  const chevH = size * 0.20;
  const underX = size * 0.52;
  const underY = cy + chevH;
  const underW = size * 0.18;
  const sw = Math.max(size * 0.055, 2);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f1728"/>
      <stop offset="100%" stop-color="#070b14"/>
    </linearGradient>
    <linearGradient id="glow" x1="0" y1="0" x2="0.5" y2="1">
      <stop offset="0%" stop-color="#34d399" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#34d399" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect x="${pad}" y="${pad}" width="${size - pad * 2}" height="${size - pad * 2}" rx="${r}" fill="url(#bg)"/>
  <rect x="${pad}" y="${pad}" width="${size - pad * 2}" height="${size - pad * 2}" rx="${r}" fill="url(#glow)"/>
  <rect x="${pad}" y="${pad}" width="${size - pad * 2}" height="${size - pad * 2}" rx="${r}" fill="none" stroke="#1e293b" stroke-width="${Math.max(size * 0.01, 1)}"/>
  <polyline points="${cx},${cy - chevH} ${cx + chevW},${cy} ${cx},${cy + chevH}" fill="none" stroke="#34d399" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>
  <line x1="${underX}" y1="${underY}" x2="${underX + underW}" y2="${underY}" stroke="#34d399" stroke-width="${sw}" stroke-linecap="round" opacity="0.7"/>
</svg>`;
}

mkdirSync(ICONSET_DIR, { recursive: true });

const sizes = [16, 32, 64, 128, 256, 512, 1024];
const tasks = [];

for (const s of sizes) {
  const svg = Buffer.from(makeSvg(s));
  tasks.push(
    sharp(svg).resize(s, s).png().toFile(join(ICONSET_DIR, `icon_${s}x${s}.png`))
  );
  // @2x variants (except 1024 which has no @2x)
  if (s <= 512) {
    tasks.push(
      sharp(svg).resize(s, s).png().toFile(join(ICONSET_DIR, `icon_${s/2}x${s/2}@2x.png`))
    );
  }
}

await Promise.all(tasks);

// Also need the standard sizes: 16, 32, 128, 256, 512 + @2x
// Clean up extra files iconutil doesn't expect
execSync(`iconutil -c icns ${ICONSET_DIR} -o ${OUTPUT}`);
console.log(`Created ${OUTPUT}`);

// Cleanup iconset
rmSync(ICONSET_DIR, { recursive: true });
