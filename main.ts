// Sunnypatch Garden — the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ to /output and writes
// /output/dossier.json with the vendored make.fun library, exactly as the kit
// asks. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps, from the kit: 160 KiB of dossier text, at most 4
// screenshots of 256 KiB each, game/ under 993 files and 48 MiB, paths short.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier written: ${join(out, 'dossier.json')}`);
  console.log(summariseOutput(out));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(listProblems(out));
  process.exitCode = 1;
}

/** One line per handed-in part, so a local run shows what the entry holds. */
function summariseOutput(dir: string): string {
  const countFiles = (path: string): number => {
    let n = 0;
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      n += entry.isDirectory() ? countFiles(join(path, entry.name)) : 1;
    }
    return n;
  };
  const gameFiles = countFiles(join(dir, 'game'));
  const shots = readdirSync(join(dir, 'screenshots')).filter((name) => !name.startsWith('.'));
  const dossierBytes = statSync(join(dir, 'dossier.json')).size;
  return [
    `  game/: ${gameFiles} files`,
    `  screenshots/: ${shots.length} images (${shots.join(', ')})`,
    `  dossier.json: ${dossierBytes.toLocaleString('en-US')} bytes`,
  ].join('\n');
}

/** A short, plain-English list of what buildDossier would refuse, for a local run. */
function listProblems(dir: string): string {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  const countTree = (path: string): { files: number; bytes: number } => {
    let files = 0;
    let bytes = 0;
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const full = join(path, entry.name);
      if (entry.isDirectory()) {
        const sub = countTree(full);
        files += sub.files;
        bytes += sub.bytes;
      } else if (entry.isFile()) {
        files += 1;
        bytes += statSync(full).size;
      } else {
        problems.push(`${full} is not a plain file`);
      }
    }
    return { files, bytes };
  };
  if (!existsSync(gameDir)) {
    problems.push('game/ is missing');
  } else {
    const tree = countTree(gameDir);
    if (tree.files > 993) problems.push(`game/ holds ${tree.files} files (max 993)`);
    if (tree.bytes > 50331648) problems.push(`game/ is ${tree.bytes} bytes (max 48 MiB)`);
    if (!existsSync(join(gameDir, 'index.html'))) problems.push('game/index.html is missing');
    else if (statSync(join(gameDir, 'index.html')).size > 1048576) problems.push('game/index.html is over 1 MiB');
  }
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
    if (shots.length < 3 || shots.length > 4) problems.push(`screenshots/ holds ${shots.length} images (need 3 or 4)`);
    for (const name of shots) {
      const size = statSync(join(shotsDir, name)).size;
      if (size > 262144) problems.push(`screenshots/${name} is ${size} bytes (max 256 KiB)`);
    }
  }
  return problems.length === 0 ? '(no further detail)' : problems.map((p) => `  - ${p}`).join('\n');
}
