// LEXCHAIN hand-in program (Node 22, standard library only).
// Copies this repository's game/ into /output, copies the four named screenshots
// explicitly (never a whole-directory sweep, so a stale file can never ride along),
// then writes /output/dossier.json with the vendored make.fun library.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The exact screenshots this entry hands in, in cover-first name order.
const SCREENSHOTS = [
  '1-cover-duel.jpg',
  '2-blitz.jpg',
  '3-daily.jpg',
  '4-progress.jpg',
];

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
for (const name of SCREENSHOTS) {
  const src = join(here, 'screenshots', name);
  if (!existsSync(src)) {
    console.error(`main.ts: missing screenshot ${name}`);
    process.exit(1);
  }
  cpSync(src, join(out, 'screenshots', name));
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log('main.ts: dossier written');
