// Bengkel Rakit Kali Code — the hand-in program (Node 22, standard library
// only). It copies this repository's game/ and screenshots/ into the output
// directory and writes /output/dossier.json with the vendored make.fun
// library, so the judge can read the game. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The dossier caps below mirror the gate: at most 4 screenshots of at most
// 256 KiB, game/ at most 993 entries and 48 MiB, paths at most 1000 bytes.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: DOSSIER_MAX_IMAGES, max_bytes: DOSSIER_MAX_BYTES },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message) {
  console.error(`main.ts: ${message}`);
  process.exitCode = 1;
}

// Copy the game and its screenshots into /output first; buildDossier then
// reads exactly what the grader will see.
mkdirSync(out, { recursive: true });
if (!existsSync(join(here, 'game', 'index.html'))) {
  fail('game/index.html is missing — the entry has no playable page.');
} else {
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
}

// A quick local pre-flight, so a bad screenshot is caught here and not on
// the server: names, count and sizes, before buildDossier does its own pass.
const shotNames = existsSync(join(out, 'screenshots'))
  ? readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.')).sort()
  : [];
if (shotNames.length < 3 || shotNames.length > 4) {
  fail(`screenshots/ holds ${shotNames.length} images; the gate wants 3 or 4.`);
} else {
  for (const name of shotNames) {
    const bytes = statSync(join(out, 'screenshots', name)).size;
    if (bytes > DOSSIER_MAX_BYTES) fail(`screenshots/${name} is ${bytes} bytes (max ${DOSSIER_MAX_BYTES}).`);
  }
}

if (process.exitCode !== 1) {
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    console.log(`main.ts: wrote ${join(out, 'dossier.json')} (${shotNames.length} screenshots)`);
  } catch (err) {
    if (err instanceof DossierError) fail(`no dossier.json written: ${err.message}`);
    else throw err;
  }
}
