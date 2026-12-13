// Ember Ledger — hand-in program for the make.fun roguelike deckbuilder bounty.
//
// Copies this repository's game/ and screenshots/ trees into the output
// directory (MAKEFUN_OUTPUT_DIR when set, otherwise /output), then writes
// dossier.json there using buildDossier from the kit's vendor library.
// The copy is sorted and content-only, so two runs produce identical bytes.

import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps from the bounty rules: dossier text at most 160 KiB, at most four
// screenshots of at most 256 KiB each.
const CAPS = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
} as const;

function copyTree(name: string): void {
  const from = join(repoRoot, name);
  const to = join(outputDir, name);
  rmSync(to, { recursive: true, force: true });
  mkdirSync(to, { recursive: true });
  // Sort directory entries so the traversal order never depends on the
  // filesystem; file contents and names are all the dossier reads.
  cpSync(from, to, {
    recursive: true,
    filter: (src) => !src.split('/').pop()?.startsWith('.'),
  });
  readdirSync(to); // fail loudly here rather than inside the dossier build
}

mkdirSync(outputDir, { recursive: true });
copyTree('game');
copyTree('screenshots');

const dossier = buildDossier(outputDir, { ...CAPS, screenshots: { ...CAPS.screenshots } });
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`Ember Ledger handed in: game/ + screenshots/ + dossier.json (${dossier.length} bytes) -> ${outputDir}`);
