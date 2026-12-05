// STARFALL SURVEY — hand-in program (Node 22, standard library only).
//
// The game is the static files under game/: one self-contained index.html
// (canvas 2D, no libraries, no network) that opens in a desktop browser and
// plays offline, keyboard and mouse. This program hands the entry in: it
// copies game/ and screenshots/ from beside this file into the output
// directory and writes output/dossier.json — the summary the judge reads —
// using the vendored make.fun dossier library.
//
// Local run (stands in for the grader's /output):
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Screenshots live in screenshots/: exactly 4 PNG renders of the game,
// the first by name (1-title.png) is the cover. The dossier library refuses
// the entry while they are missing or over their byte cap; that refusal is
// expected until the screenshots are taken.

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

if (!existsSync(join(here, 'game'))) {
  console.error('main.ts: game/ is missing — expected a directory of static files with index.html at its root');
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The caps the gate scorer applies (from the kit's reference/gate.json).
// Only text_max_bytes shapes the dossier's bytes; the rest refuse an entry
// the scorer would refuse: more than 4 screenshots or one over 256 KiB,
// more than 993 files in game/ or 48 MiB of game files in all, or a path
// under game/ over 1000 bytes. game/, screenshots/ and dossier.json share
// the output directory's own 1000-entry cap, so the counts below leave room.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals ----
//
// Every refusal buildDossier would make of `dir` under `caps`, one line
// each. buildDossier itself stops at the first refusal it meets, so this
// list is what lets a local run see all of them at once. It reads only
// directory listings and each screenshot's first 8 bytes.

function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');

  // game/: walk the whole tree once, counting entries and bytes, and note
  // any path over the path cap, any link/special file, and a missing or
  // oversized index.html.
  const treeDir = join(dir, 'game');
  const maxEntries = (caps as unknown as Record<string, number | undefined>).game_max_files ?? Infinity;
  const maxTreeBytes = (caps as unknown as Record<string, number | undefined>).game_max_bytes ?? Infinity;
  const maxPathBytes = (caps as unknown as Record<string, number | undefined>).game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
  let entries = 0;
  let totalBytes = 0;
  let indexBytes: number | undefined;
  let indexIsDir = false;
  const perTop = new Map<string, number>();
  const overlong: string[] = [];
  const stack: string[] = [''];
  let treeOk = true;
  try {
    if (!lstatSync(treeDir).isDirectory()) treeOk = false;
  } catch {
    treeOk = false;
  }
  if (!treeOk) {
    found.push('dossier: game/ is missing or not a directory (it is a directory of static files, its index.html at its root)');
  } else {
    while (stack.length > 0) {
      const rel = stack.pop()!;
      let listing;
      try {
        listing = readdirSync(rel === '' ? treeDir : join(treeDir, rel), { withFileTypes: true });
      } catch {
        found.push(`dossier: game/${rel === '' ? '' : rel + '/'} cannot be read`);
        continue;
      }
      for (const e of listing) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        if (Buffer.byteLength(path) > maxPathBytes) overlong.push(path);
        entries++;
        const top = path.split('/')[0]!;
        perTop.set(top, (perTop.get(top) ?? 0) + 1);
        let st;
        try {
          st = lstatSync(join(treeDir, path));
        } catch {
          found.push(`dossier: game/${path} vanished while being read`);
          continue;
        }
        if (st.isDirectory()) {
          if (path === 'index.html') indexIsDir = true;
          stack.push(path);
        } else if (st.isFile()) {
          totalBytes += st.size;
          if (path === 'index.html') indexBytes = st.size;
        } else {
          found.push(`dossier: game/${path} is a symbolic link or special file (game/ holds plain files and directories only)`);
        }
      }
    }
    found.push(...overlong.slice(0, 5).map((p) => `dossier cap: game/${p} is a path of ${n(Buffer.byteLength(p))} bytes (max ${n(maxPathBytes)})`));
    if (overlong.length > 5) found.push(`dossier cap: ... and ${n(overlong.length - 5)} more paths under game/ over ${n(maxPathBytes)} bytes`);
    if (entries > maxEntries) {
      const most = [...perTop].sort((a, b) => b[1] - a[1]).slice(0, 3)
        .map(([top, count]) => `game/${top}/ (${n(count)})`);
      found.push(`dossier cap: game/ has ${n(entries)} files and directories (max ${n(maxEntries)})${most.length > 0 ? `; the most in ${most.join(', ')}` : ''}`);
    }
    if (totalBytes > maxTreeBytes) {
      found.push(`dossier cap: game/'s files come to ${n(totalBytes)} bytes (max ${n(maxTreeBytes)})`);
    }
    if (indexIsDir) {
      found.push('dossier: game/index.html is a directory, not the page');
    } else if (indexBytes === undefined) {
      found.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
    } else if (indexBytes > INDEX_HTML_MAX_BYTES) {
      found.push(`dossier cap: game/index.html is ${n(indexBytes)} bytes (max ${n(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  // screenshots/: plain files whose names do not start with '.', in name
  // order, as buildDossier reads them.
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  let shotsDirOk = true;
  try {
    if (!lstatSync(shotsDir).isDirectory()) shotsDirOk = false;
  } catch {
    shotsDirOk = false;
  }
  if (!shotsDirOk) {
    found.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    let shots: string[] = [];
    try {
      shots = readdirSync(shotsDir, { withFileTypes: true })
        .filter((e) => e.isFile() && !e.name.startsWith('.'))
        .map((e) => e.name)
        .sort();
    } catch {
      found.push('dossier: screenshots/ cannot be read');
    }
    if (shots.length === 0) {
      found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    }
    if (shots.length > maxShots) {
      found.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max ${n(maxShots)}): ${shots.join(', ')}`);
    }
    const pngHead = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const bytes = lstatSync(path).size;
      if (bytes > maxShotBytes) {
        found.push(`dossier cap: screenshots/${name} is ${n(bytes)} bytes (max ${n(maxShotBytes)})`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = head.equals(pngHead);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images: keep a file such as shots.json beside it)`);
      }
    }
  }

  // Keep the byte count honest: readFileSync is unused elsewhere in this
  // file; the dossier itself is written by buildDossier above.
  void readFileSync;

  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
