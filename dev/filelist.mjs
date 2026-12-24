// node dev/filelist.mjs
// Writes sw-files.js: the list of every file the game needs offline, and a version made from their contents.
// Run it before publishing. Also reports pictures that are listed but missing.
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const files = ['index.html', 'manifest.webmanifest', 'css/style.css', 'fonts/Caveat.ttf', 'fonts/PatrickHand.ttf',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];

const walk = (dir) => readdirSync(join(root, dir)).flatMap((f) => (statSync(join(root, dir, f)).isDirectory() ? walk(`${dir}/${f}`) : [`${dir}/${f}`]));
files.push(...walk('js').filter((f) => f.endsWith('.js') && f !== 'js/gen/test.js').sort());

const MODS = ['bg1', 'bg2', 'plants', 'peas', 'cats', 'critters', 'decor', 'ui'];
let pictures = 0;
for (const mod of MODS) {
  const table = (await import(pathToFileURL(join(root, 'js/gen', mod + '.js')).href)).default;
  for (const id of Object.keys(table)) { files.push(`img/${mod}/${id}.webp`); pictures++; }
}

const hash = createHash('sha1');
let bytes = 0;
const missing = [];
for (const f of files) {
  if (!existsSync(join(root, f))) { missing.push(f); continue; }
  const b = readFileSync(join(root, f));
  bytes += b.length;
  hash.update(f).update(b);
}
const version = hash.digest('hex').slice(0, 10);
writeFileSync(join(root, 'sw-files.js'), `// Written by dev/filelist.mjs. Do not edit.\nself.SW_VERSION = '${version}';\nself.SW_FILES = ${JSON.stringify(files, null, 1)};\n`);
console.log(`${files.length} files (${pictures} pictures), ${(bytes / 1048576).toFixed(1)} MB, version ${version}`);
if (missing.length) { console.log('MISSING:\n' + missing.join('\n')); process.exit(1); }
