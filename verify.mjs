// Saturday Verdict — local verification, not part of the entry.
// Serves the site, opens it in stock Chromium over CDP and asserts:
// 44 cards on the list, the 50%+ new-lows filter shows 4, the deal
// page carries a verdict box and a cross-store table, the how page
// renders, and no request leaves localhost. Usage: node verify.mjs

import { spawn, execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const here = fileURLToPath(new URL('.', import.meta.url));
const CHROME = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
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

let failures = 0;
function check(name, ok, extra = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`);
  if (!ok) failures++;
}

async function main() {
  const server = spawn('node', [join(here, 'serve.ts')], { stdio: 'ignore' });
  const chrome = execFile(CHROME, [
    '--headless', '--no-sandbox', '--disable-gpu',
    '--remote-debugging-port=9223', '--user-data-dir=/tmp/fv-chrome-verify', 'about:blank',
  ], () => {});
  chrome.stdout?.resume();
  chrome.stderr?.resume();
  try {
    await waitFor('http://localhost:8080/');
    await waitFor('http://localhost:9223/json/version');
    const targets = await (await fetch('http://localhost:9223/json/list')).json();
    const page = targets.find((t) => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
    let id = 1;
    const pending = new Map();
    const external = [];
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); }
      if (m.method === 'Network.requestWillBeSent') {
        const u = m.params.request.url;
        if (!u.startsWith('http://localhost:8080') && !u.startsWith('data:')) external.push(u);
      }
    };
    const call = (method, params = {}) => new Promise((res) => {
      const i = id++;
      pending.set(i, res);
      ws.send(JSON.stringify({ id: i, method, params }));
    });
    const evalJs = async (expr) => {
      const r = await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
      return r?.result?.value;
    };
    await call('Page.enable');
    await call('Runtime.enable');
    await call('Network.enable');

    const go = async (hash) => {
      await call('Page.navigate', { url: 'http://localhost:8080/' + hash });
      for (let i = 0; i < 50; i++) {
        await sleep(200);
        if (await evalJs('window.__shotReady === true')) return;
      }
      throw new Error('page never ready: ' + hash);
    };

    await go('#/');
    check('list shows 44 cards', (await evalJs('document.querySelectorAll(".card").length')) === 44);
    check('stats line says 44 of 44', (await evalJs('document.querySelector(".stats").textContent')).includes('44 of 44'));
    check('search box present', (await evalJs('!!document.getElementById("q")')) === true);

    await go('#/?minOff=50&newLows=1');
    check('50%+ new-lows filter shows 4', (await evalJs('document.querySelectorAll(".card").length')) === 4);
    check('clear-filters link appears when filtered', (await evalJs('!!document.querySelector(".controls .clear")')) === true);
    check('clear-filters link points to #/', (await evalJs('document.querySelector(".controls .clear").getAttribute("href")')) === '#/');

    await go('#/');
    check('no clear-filters link without filters', (await evalJs('!!document.querySelector(".controls .clear")')) === false);

    await go('#/?q=lego');
    check('search "lego" finds deals', (await evalJs('document.querySelectorAll(".card").length')) === 2);

    await go('#/deal/airpods-pro-3');
    check('deal page verdict box', (await evalJs('!!document.querySelector(".verdict-box")')) === true);
    check('deal page verdict says New low', (await evalJs('document.querySelector(".verdict-box h2").textContent')).includes('New low'));
    check('cross-store table has 4 rows', (await evalJs('document.querySelectorAll(".compare tbody tr").length')) === 4);
    check('compare table wrapped for phone scrolling', (await evalJs('!!document.querySelector(".table-wrap table.compare")')) === true);
    check('store link present', (await evalJs('document.querySelector(".store-link").href')).includes('amazon.com'));

    await go('#/how');
    check('how page renders', (await evalJs('document.querySelector(".how h1").textContent')).includes('How every price'));

    check('no external network requests', external.length === 0, external.join(', ') || 'none seen');
    ws.close();
  } finally {
    server.kill();
    chrome.kill();
  }
  console.log(failures === 0 ? 'ALL CHECKS PASSED' : `${failures} CHECK(S) FAILED`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(1); });
