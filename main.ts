// Portmanteau Pantry — entry program for make.fun.
// Copies game/ and screenshots/ to the output directory and writes
// dossier.json with the house library from vendor/makefun-game.ts.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.
import { cpSync, existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const repoRoot = dirname(fileURLToPath(import.meta.url));

// Fail fast with a clear error instead of a raw ENOENT from cpSync when
// a required input directory is missing from the checkout.
for (const dir of ['game', 'screenshots']) {
  if (!existsSync(join(repoRoot, dir))) {
    throw new Error(`missing required directory: ${dir}/`);
  }
}

cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log('dossier written:', dossier.length, 'bytes');
