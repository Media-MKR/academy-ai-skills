// node tools/shot.mjs <address or html file> [name]  ->  shots/<name>-phone.png and shots/<name>-desktop.png
// Uses the Chrome or Edge already on the computer, so Claude can look at its own pages.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const [target, name = 'page'] = process.argv.slice(2);
if (!target) { console.error('Usage: node tools/shot.mjs <address or html file> [name]'); process.exit(1); }
const env = process.env;
const browser = [
  ...[env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean).flatMap((d) => [join(d, 'Google/Chrome/Application/chrome.exe'), join(d, 'Microsoft/Edge/Application/msedge.exe')]),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/chromium',
].find((p) => existsSync(p));
if (!browser) { console.error('Chrome or Edge is needed for the pictures.'); process.exit(1); }

const url = /^https?:/.test(target) ? target : pathToFileURL(resolve(target)).href;
mkdirSync('shots', { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'shot-'));
const chrome = spawn(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const limit = setTimeout(() => { console.error('The browser did not answer in 60 seconds.'); chrome.kill(); process.exit(1); }, 60000);
let port;
while (!port) { await wait(150); try { port = readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { /* still starting */ } }
const page = (await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json())).find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const waiting = new Map();
ws.onmessage = ({ data }) => { const m = JSON.parse(data); waiting.get(m.id)?.(m); waiting.delete(m.id); };
const send = (method, params = {}) => new Promise((ok, bad) => { waiting.set(++id, (m) => (m.error ? bad(new Error(m.error.message)) : ok(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const run = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;

for (const [kind, width, height] of [['phone', 375, 812], ['desktop', 1280, 800]]) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: kind === 'phone' });
  const { errorText } = await send('Page.navigate', { url });
  if (errorText) { console.error(`${url}: ${errorText}`); process.exitCode = 1; break; }
  await wait(1500);
  // Scrolls once so lazy pictures and scroll effects appear, then returns to the top.
  const [wide, tall] = await run(`(async () => { await document.fonts.ready; const h = document.documentElement; for (let y = 0; y < h.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } scrollTo(0, 0); await new Promise((r) => setTimeout(r, 400)); return [h.scrollWidth, h.scrollHeight]; })()`);
  const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: Math.min(tall, 6000), scale: 1 } });
  const file = resolve('shots', `${name}-${kind}.png`);
  writeFileSync(file, Buffer.from(data, 'base64'));
  console.log(`${file}  ${width}x${tall}${wide > width ? `  OVERFLOW: the page is ${wide}px wide` : ''}`);
}
clearTimeout(limit);
await send('Browser.close').catch(() => {});
await wait(500);
try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* the system cleans its temp folder later */ }
process.exit();
