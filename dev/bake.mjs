// Paints the sprites of one art module into image files, with the installed google-chrome.
// No dependencies (Node's built-in fetch + WebSocket).
//
//   node dev/bake.mjs <module> [id ...]      e.g.  node dev/bake.mjs cats       node dev/bake.mjs plants 'plant-pods-*'
//
// Reads art/<module>.js through dev/bake.html, writes img/<module>/<id>.webp at 1.5x scene size
// and js/gen/<module>.js (id -> [w, h, ax, ay]). With ids given, only those images are repainted
// (the size list is still written for the whole module).
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCALE = 1.5;
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const mod = process.argv[2];
const only = process.argv.slice(3);
if (!mod) { console.log('usage: node dev/bake.mjs <module> [id ...]'); process.exit(1); }

const port = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn('google-chrome', ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${port}`,
  `--user-data-dir=${mkdtempSync(join(tmpdir(), 'bake-'))}`, '--window-size=1600,1200', '--allow-file-access-from-files',
  'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let targets;
for (let i = 0; i < 50; i++) {
  try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.length) break; } catch (e) { /* not up yet */ }
  await sleep(200);
}
const page = targets.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const pending = new Map(); const logs = [];
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === 'Runtime.consoleAPICalled') logs.push(m.params.type + ': ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
  if (m.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;

await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1200, deviceScaleFactor: SCALE, mobile: false });
await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
await send('Page.navigate', { url: `file://${join(root, 'dev/bake.html')}?mod=${encodeURIComponent(mod)}` });
for (let i = 0; i < 100 && !(await evaluate('window.BAKE_READY === true')); i++) await sleep(200);

const count = await evaluate('window.BAKE_COUNT');
let failed = count < 0;
if (!failed) {
  const cells = await evaluate(`[...document.querySelectorAll('.cell')].map((c) => { const b = c.getBoundingClientRect(); return { id: c.dataset.id, meta: JSON.parse(c.dataset.meta), x: b.left + scrollX, y: b.top + scrollY }; })`);
  const wanted = (sid) => !only.length || only.some((o) => (o.endsWith('*') ? sid.startsWith(o.slice(0, -1)) : sid === o));
  mkdirSync(join(root, 'img', mod), { recursive: true });
  mkdirSync(join(root, 'js/gen'), { recursive: true });
  const meta = {};
  let bytes = 0, n = 0;
  for (const c of cells) {
    const [w, h, ax, ay, opaque] = c.meta;
    meta[c.id] = [w, h, ax, ay];
    if (!wanted(c.id)) continue;
    const r = await send('Page.captureScreenshot', {
      format: 'webp', quality: opaque ? 84 : 88, captureBeyondViewport: true,
      clip: { x: c.x, y: c.y, width: w, height: h, scale: 1 },
    });
    if (!r.result?.data) { logs.push('NO IMAGE for ' + c.id + ': ' + JSON.stringify(r.error || r)); failed = true; continue; }
    const buf = Buffer.from(r.result.data, 'base64');
    writeFileSync(join(root, 'img', mod, c.id + '.webp'), buf);
    bytes += buf.length; n++;
  }
  writeFileSync(join(root, 'js/gen', mod + '.js'),
    `// Written by dev/bake.mjs from art/${mod}.js. Do not edit. id: [width, height, anchorX, anchorY]\nexport default ${JSON.stringify(meta, null, 1).replace(/\[\n\s+/g, '[').replace(/,\n\s+(\d)/g, ', $1').replace(/\n\s+\]/g, ']')};\n`);
  console.log(`${mod}: painted ${n} of ${cells.length} sprites, ${(bytes / 1024).toFixed(0)} KB -> img/${mod}/`);
}
if (logs.length) console.log(logs.join('\n'));
ws.close(); chrome.kill();
process.exit(failed ? 1 : 0);
