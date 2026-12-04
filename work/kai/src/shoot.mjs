// Headless-Chrome capture tool (CDP). usage: node shoot.mjs jobs.json
// jobs: [{url, out, width=1440, height=900, scale=2, mobile=false, selector?, all?, clip?{x,y,w,h}, full?, wait=2500,
//         before? (JS run after load), storage? {k:v} set in localStorage then reload}]
// selector+all: captures every match with an id to <out>/<id>.png (out = dir)
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
const jobs = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const port = 9100 + Math.floor(Math.random() * 800);
const prof = mkdtempSync(join(tmpdir(), 'shoot-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, '--hide-scrollbars', '--no-first-run', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let targets;
for (let i = 0; i < 80; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.length) break; } catch {} await sleep(200); }
const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let id = 0; const pending = new Map();
ws.addEventListener('message', ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value;
await send('Page.enable');
for (const j of jobs) {
  const url = /^https?:|^file:/.test(j.url) ? j.url : pathToFileURL(resolve(j.url)).href;
  const W = j.width || 1440, H = j.height || 900, S = j.scale || 2;
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: S, mobile: !!j.mobile });
  if (j.mobile) await send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  else await send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' });
  await send('Page.navigate', { url });
  await sleep(j.wait || 2500);
  if (j.storage) { await ev(`(()=>{localStorage.clear();sessionStorage.clear();const s=${JSON.stringify(j.storage)};for(const k in s)localStorage.setItem(k,s[k]);return 1})()`); await send('Page.reload'); await sleep(j.wait || 2500); }
  await ev('document.fonts.ready.then(()=>1)');
  if (j.before) { console.log('before ->', JSON.stringify(await ev(j.before)).slice(0, 300)); await sleep(j.after || 800); }
  const shot = async (clip, out) => { mkdirSync(dirname(out), { recursive: true }); const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { ...clip, scale: 1 } }); writeFileSync(out, Buffer.from(r.result.data, 'base64')); console.log('saved', out, Math.round(clip.width), Math.round(clip.height)); };
  if (j.selector) {
    const els = await ev(`[...document.querySelectorAll(${JSON.stringify(j.selector)})].map((e,i)=>{const r=e.getBoundingClientRect();return {id:e.id||('el'+i),x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height}})`);
    if (!els || !els.length) { console.log('NO MATCH', j.selector, url); continue; }
    if (j.all) for (const e of els) { if (j.only && !j.only.includes(e.id)) continue; await shot(e, join(j.out, e.id + '.png')); }
    else await shot(els[j.index || 0], j.out);
  } else if (j.clip) await shot({ x: j.clip.x, y: j.clip.y, width: j.clip.w, height: j.clip.h }, j.out);
  else if (j.full) { const h = await ev('Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)'); await shot({ x: 0, y: 0, width: W, height: Math.min(h, j.maxh || 20000) }, j.out); }
  else await shot({ x: 0, y: 0, width: W, height: H }, j.out);
}
ws.close(); chrome.kill(); process.exit(0);
