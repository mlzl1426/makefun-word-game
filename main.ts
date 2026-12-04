// LEXCHAIN hand-in program: copies the game and its screenshots to /output and writes the dossier.
// Explicit file list (no whole-directory copy) so stale files can never leak into the entry.
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const GAME_FILES = [
  'index.html',
  'src/words1.js',
  'src/words2.js',
  'src/words3.js',
  'src/words4.js',
  'src/words5.js',
  'src/engine.js',
  'src/ui.js',
  'src/main.js',
];
const SCREENSHOTS = [
  '1-menu.jpg',
  '2-duel.jpg',
  '3-daily.jpg',
  '4-results.jpg',
];

mkdirSync(join(out, 'game', 'src'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
for (const rel of GAME_FILES) {
  const src = join(here, 'game', rel);
  if (!existsSync(src)) throw new Error('missing game file: ' + rel);
  copyFileSync(src, join(out, 'game', rel));
}
for (const name of SCREENSHOTS) {
  const src = join(here, 'screenshots', name);
  if (!existsSync(src)) throw new Error('missing screenshot: ' + name);
  copyFileSync(src, join(out, 'screenshots', name));
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log('LEXCHAIN dossier written: ' + GAME_FILES.length + ' game files, ' + SCREENSHOTS.length + ' screenshots.');
