// main.ts — hands Gobble Dash in to make.fun (Node 22, standard library
// only, no build step, no network).
//
// The entry is the game/ folder beside this file: plain static files a
// desktop browser loads offline, plus screenshots/ with the renders.
// This program copies both to the output directory and writes
// dossier.json with the kit's vendored buildDossier, so the dossier is
// exactly the one the gate rebuilds and compares byte for byte.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || 'out';

// Start from a clean output directory shape: game/, screenshots/,
// dossier.json. cpSync copies the trees as they stand in the repo.
mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// The caps are the scorer's own (reference/gate.json): only
// text_max_bytes shapes the dossier's bytes; the rest make this program
// refuse exactly what the scorer would refuse (more than 4 screenshots
// or one over 256 KiB, more than 993 entries or 48 MiB under game/, a
// game path over 1000 bytes).
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

// A one-line receipt for whoever runs this by hand; the files are the
// entry, this only says they were written.
console.log(`gobble-dash: wrote ${join(outDir, 'dossier.json')} (${dossier.length} bytes)`);
