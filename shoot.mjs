// Saturday Verdict — takes the 4 screenshots in shots.json of the
// site served locally, with stock Chromium over CDP. Node 22+ stdlib
// only (global WebSocket, child_process, fs). Usage: node shoot.mjs
// It starts `node serve.ts`, waits for the page's __shotReady flag on
// each view, and writes JPEGs to screenshots/.

import { spawn, execFile } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const CHROME = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const PORT = 9222;
const SITE = 'http://localhost:8080';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(url, tries = 50) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) return true;
    } catch {}
    await sleep(200);
  }
  throw new Error('never came up: ' + url);
}

function launchChrome() {
  const child = execFile(
    CHROME,
    [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      `--remote-debugging-port=${PORT}`,
      '--user-data-dir=/tmp/fv-chrome-profile',
      'about:blank',
    ],
    () => {},
  );
  child.stdout?.resume();
  child.stderr?.resume();
  return child;
}

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    };
  }
  ready() {
    return new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
    });
  }
  call(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async evalBool(expr) {
    const r = await this.call('Runtime.evaluate', { expression: expr, returnByValue: true });
    return r?.result?.value === true;
  }
}

async function main() {
  const shots = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));
  const server = spawn('node', [join(here, 'serve.ts')], { stdio: 'ignore' });
  const chrome = launchChrome();
  try {
    await waitFor(`${SITE}/`);
    await waitFor(`http://localhost:${PORT}/json/version`);
    const targets = await (await fetch(`http://localhost:${PORT}/json/list`)).json();
    const page = targets.find((t) => t.type === 'page');
    const cdp = new CDP(page.webSocketDebuggerUrl);
    await cdp.ready();
    await cdp.call('Page.enable');
    await cdp.call('Runtime.enable');

    for (const shot of shots) {
      const { width, height } = shot.viewport;
      await cdp.call('Emulation.setDeviceMetricsOverride', {
        width, height, deviceScaleFactor: 1, mobile: width < 500,
      });
      await cdp.call('Page.navigate', { url: `${SITE}/${shot.path}` });
      let ready = false;
      for (let i = 0; i < 50; i++) {
        await sleep(200);
        if (await cdp.evalBool('window.__shotReady === true')) { ready = true; break; }
      }
      if (!ready) throw new Error(`page never became ready: ${shot.path}`);
      await sleep(500);
      const shot64 = await cdp.call('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
      const buf = Buffer.from(shot64.data, 'base64');
      writeFileSync(join(here, 'screenshots', shot.file), buf);
      console.log(`${shot.file}: ${buf.length} bytes, ${width}x${height}`);
      if (buf.length > 262144) throw new Error(`${shot.file} is over the 256 KiB cap`);
    }
    console.log('all screenshots taken');
  } finally {
    server.kill();
    chrome.kill();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
