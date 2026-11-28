// PriceProof hand-in program (Node 22, standard library only).
//
// Copies the static site (app/) and its screenshots (screenshots/) from this
// repository into the output directory and writes output/dossier.json with
// buildDossier from the vendored make.fun library. The grader runs this
// program twice; both runs must write the same bytes.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTree(source, target) {
  mkdirSync(target, { recursive: true });
  cpSync(source, target, { recursive: true });
}

function handIn() {
  mkdirSync(outputDir, { recursive: true });

  // The site itself, plain static files.
  copyTree(join(repoRoot, 'app'), join(outputDir, 'app'));

  // Screenshots of the site, taken from its own code (3 or 4, cover first).
  const shotsOut = join(outputDir, 'screenshots');
  if (existsSync(shotsOut)) rmSync(shotsOut, { recursive: true, force: true });
  copyTree(join(repoRoot, 'screenshots'), shotsOut);

  // The dossier: screenshots plus a text of the site (load totals and source).
  // Caps match the gate: at most 4 screenshots of 256 KiB, at most 993
  // files/dirs and 16 MiB in app/, dossier text capped at 160 KiB.
  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  });
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
}

handIn();
