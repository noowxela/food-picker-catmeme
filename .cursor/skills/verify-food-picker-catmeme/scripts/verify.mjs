#!/usr/bin/env node
/**
 * verify-food-picker-catmeme helper. Run from the repo root:
 *   node .cursor/skills/verify-food-picker-catmeme/scripts/verify.mjs launch
 *   node .cursor/skills/verify-food-picker-catmeme/scripts/verify.mjs doctor
 *   node .cursor/skills/verify-food-picker-catmeme/scripts/verify.mjs drive <picker|choose|restaurants|history>
 *   node .cursor/skills/verify-food-picker-catmeme/scripts/verify.mjs cleanup
 *
 * Env: VERIFY_PORT (site, default 4340), VERIFY_API_PORT (mock API, default 4341),
 *      VERIFY_EVIDENCE (default /tmp/verify-food-picker-catmeme-evidence),
 *      PLAYWRIGHT (path to playwright index.mjs if it does not resolve from frontend/).
 * State: /tmp/verify-food-picker-catmeme-run/{run.json,site/,api.log,requests.jsonl}
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = path.resolve(SKILL_DIR, '../../..');
const STATE_DIR = '/tmp/verify-food-picker-catmeme-run';
const STATE_FILE = path.join(STATE_DIR, 'run.json');
const SITE_DIR = path.join(STATE_DIR, 'site');
const REQ_LOG = path.join(STATE_DIR, 'requests.jsonl');
const EVIDENCE = process.env.VERIFY_EVIDENCE || '/tmp/verify-food-picker-catmeme-evidence';
const PORT = Number(process.env.VERIFY_PORT || 4340);
const API_PORT = Number(process.env.VERIFY_API_PORT || 4341);
const BASE = `http://127.0.0.1:${PORT}`;

const readState = () => (fs.existsSync(STATE_FILE) ? JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) : null);
function alive(pid) { try { process.kill(pid, 0); return true; } catch { return false; } }
function portOpen(port) {
  return new Promise((resolve) => {
    const s = net.connect({ host: '127.0.0.1', port }, () => { s.end(); resolve(true); });
    s.on('error', () => resolve(false));
  });
}
async function status(url) { try { return (await fetch(url)).status; } catch { return 0; } }
function startDetached(args, log, env = {}) {
  const child = spawn('node', args, { cwd: ROOT, detached: true, stdio: ['ignore', log, log], env: { ...process.env, ...env } });
  child.unref();
  return child;
}
async function waitFor(fn, ms) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await new Promise((r) => setTimeout(r, 250)); } return false; }

async function launch() {
  const st = readState();
  if (st && (alive(st.sitePid) || alive(st.apiPid))) throw new Error('verification servers already running; run cleanup first');
  for (const p of [PORT, API_PORT]) if (await portOpen(p)) throw new Error(`port ${p} is taken by a process this run did not start; set VERIFY_PORT / VERIFY_API_PORT`);
  fs.rmSync(STATE_DIR, { recursive: true, force: true });
  fs.mkdirSync(STATE_DIR, { recursive: true });
  const log = fs.openSync(path.join(STATE_DIR, 'server.log'), 'a');
  const build = spawn('bash', ['scripts/build-static-site.sh', SITE_DIR], { cwd: path.join(ROOT, 'frontend'), stdio: ['ignore', log, log], env: { ...process.env, API_BASE: `http://127.0.0.1:${API_PORT}/v1/`, CAT_API_KEY: '' } });
  if ((await new Promise((r) => build.on('close', r))) !== 0) throw new Error('frontend/scripts/build-static-site.sh failed');
  const api = startDetached([path.join(SKILL_DIR, 'scripts', 'mock-api.mjs'), String(API_PORT), REQ_LOG], log);
  const site = startDetached([path.join(SKILL_DIR, 'scripts', 'static-server.mjs'), SITE_DIR, String(PORT)], log);
  fs.closeSync(log);
  fs.writeFileSync(STATE_FILE, JSON.stringify({ sitePid: site.pid, apiPid: api.pid, port: PORT, apiPort: API_PORT, startedAt: new Date().toISOString() }, null, 2));
  const ok = await waitFor(async () => (await status(`${BASE}/`)) === 200 && (await status(`http://127.0.0.1:${API_PORT}/v1/restaurants`)) === 200, 20000);
  if (!ok) throw new Error('site or mock API did not become ready');
  console.log(JSON.stringify({ ok: true, url: BASE, api: `http://127.0.0.1:${API_PORT}/v1/`, sitePid: site.pid, apiPid: api.pid }));
}

async function doctor() {
  const st = readState();
  const problems = [];
  if (!st) problems.push('no run.json: this verification run did not launch');
  else {
    if (!alive(st.sitePid)) problems.push(`site pid ${st.sitePid} is not running`);
    if (!alive(st.apiPid)) problems.push(`mock API pid ${st.apiPid} is not running`);
  }
  if ((await status(`${BASE}/`)) !== 200) problems.push(`GET ${BASE}/ failed`);
  if ((await status(`http://127.0.0.1:${API_PORT}/v1/restaurants/randomRestaurants`)) !== 200) problems.push('mock API not answering');
  let apiBase = null;
  try { apiBase = fs.readFileSync(path.join(SITE_DIR, 'assets/js/config.js'), 'utf8').trim(); } catch {}
  if (!apiBase || !apiBase.includes(`127.0.0.1:${API_PORT}`)) problems.push(`built config.js does not point at the mock API: ${apiBase}`);
  console.log(JSON.stringify({ ok: problems.length === 0, url: BASE, apiBase, problems }, null, 2));
  if (problems.length) process.exit(1);
}

async function loadChromium() {
  const req = createRequire(path.join(ROOT, 'frontend', 'package.json'));
  for (const t of [process.env.PLAYWRIGHT, 'playwright', 'playwright-core'].filter(Boolean)) {
    try {
      const m = t.startsWith('/') ? await import(pathToFileURL(t).href) : await import(pathToFileURL(req.resolve(t)).href);
      const c = m.chromium || m.default?.chromium;
      if (c) return c;
    } catch {}
  }
  throw new Error('Playwright not found. Run `npm i --no-save playwright` in frontend/ or set PLAYWRIGHT=/abs/path/to/playwright/index.mjs');
}

const CAT_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="#c8a27a"/><text x="150" y="160" font-size="40" text-anchor="middle">cat</text></svg>';

async function openBrowser() {
  const st = readState();
  if (!st || !alive(st.sitePid)) throw new Error('doctor would fail: run launch first');
  const chromium = await loadChromium();
  let browser;
  try { browser = await chromium.launch({ channel: 'chrome', headless: true }); }
  catch { browser = await chromium.launch({ headless: true }); }
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  // Stand-in for The Cat API (external production boundary): return 10 inline images.
  await context.route(/api\.thecatapi\.com/, (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(Array.from({ length: 10 }, (_, i) => ({ id: `cat${i}`, url: `data:image/svg+xml;utf8,${encodeURIComponent(CAT_SVG)}` }))) }));
  // Do not load Google Maps embeds.
  await context.route(/maps\.google\.com/, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<p>map stub</p>' }));
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message || e).slice(0, 200)));
  return { browser, page, errors };
}

async function proof(name, page, region, extra = {}) {
  const dir = path.join(EVIDENCE, name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'aria.txt'), await region.ariaSnapshot());
  await page.screenshot({ path: path.join(dir, 'page.png'), fullPage: true });
  fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({ feature: name, url: page.url(), at: new Date().toISOString(), api: 'mock API (verification scaffolding)', ...extra }, null, 2));
  console.log(JSON.stringify({ ok: true, feature: name, url: page.url(), evidence: dir }));
}
const assert = (c, m) => { if (!c) throw new Error(`assertion failed: ${m}`); };
const requests = () => (fs.existsSync(REQ_LOG) ? fs.readFileSync(REQ_LOG, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);

async function drive(feature) {
  const { browser, page, errors } = await openBrowser();
  try {
    if (feature === 'picker') {
      await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
      await page.getByRole('heading', { level: 1, name: 'Restaurant Random Picker' }).waitFor();
      await page.locator('#catList .info-card').first().waitFor();
      const before = await page.locator('#catList .info-card').count();
      // Action: filter by category Noodle and FindFood
      await page.locator('#filter_category').fill('Noodle');
      await page.locator('#findFood').click();
      await page.waitForTimeout(800);
      const names = await page.locator('#catList .info-card h2').allInnerTexts();
      assert(names.length === 2 && names.every((n) => /Kin Kin|Madras Lane/.test(n)), `category Noodle should show the 2 noodle places, got ${JSON.stringify(names)}`);
      await proof('picker', page, page.locator('main'), { action: `loaded ${before} cards, filtered Category=Noodle via FindFood`, names, pageErrors: errors });
      return;
    }
    if (feature === 'choose') {
      await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
      const card = page.locator('#catList .info-card').filter({ hasText: 'Sushi Zanmai' }).first();
      await card.waitFor();
      await card.hover();
      const beforeReq = requests().length;
      await card.getByRole('button', { name: 'Choose This as lunch' }).click();
      const modal = page.locator('#lunchPickModal');
      await modal.waitFor({ state: 'visible' });
      await page.waitForTimeout(600);
      const title = await page.locator('#lunchPickTitle').innerText();
      assert(/Sushi Zanmai/.test(title), `modal title is ${title}`);
      const posted = requests().slice(beforeReq).filter((r) => r.method === 'POST' && r.path.includes('chooseVisit'));
      assert(posted.length === 1, `expected one chooseVisit POST, saw ${posted.length}`);
      await proof('choose-modal', page, modal, { action: 'hovered Sushi Zanmai card and clicked Choose This as lunch', modalTitle: title, chooseVisit: posted });
      // The pick history table (#history-list, "Other People Eat") is on Home; history.html is a static template.
      await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(800);
      const rows = await page.locator('#history-list tr').allInnerTexts();
      assert(rows.some((r) => /Sushi Zanmai/.test(r)), `history does not list Sushi Zanmai: ${JSON.stringify(rows)}`);
      await proof('choose', page, page.locator('main'), { action: 'opened Lunch Pick History after choosing', historyRows: rows, pageErrors: errors });
      return;
    }
    if (feature === 'restaurants') {
      await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
      await page.getByRole('navigation').getByRole('link', { name: 'Restaurants' }).click();
      await page.waitForURL(/restaurants\.html/);
      await page.locator('#restaurant-list tr').first().waitFor();
      const all = await page.locator('#restaurant-list tr').count();
      const search = page.locator('main input').first();
      await search.fill('Sushi');
      await page.getByRole('button', { name: 'search' }).click();
      await page.waitForTimeout(800);
      const rows = await page.locator('#restaurant-list tr').allInnerTexts();
      assert(rows.length === 1 && /Sushi Zanmai/.test(rows[0]), `search Sushi should leave one row, got ${JSON.stringify(rows)}`);
      await proof('restaurants', page, page.locator('main'), { action: `opened Restaurants from nav (${all} rows), searched Name=Sushi`, rows, pageErrors: errors });
      return;
    }
    if (feature === 'history') {
      await page.goto(`${BASE}/history.html`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(600);
      await page.getByRole('heading', { level: 1, name: 'History' }).waitFor();
      await proof('history', page, page.locator('main'), { note: 'history.html is a static template page; the live pick history table is on Home (#history-list)', pageErrors: errors });
      return;
    }
    throw new Error(`unknown feature ${feature}; use picker | choose | restaurants | history`);
  } finally {
    await browser.close();
  }
}

async function cleanup() {
  const st = readState();
  for (const pid of [st?.sitePid, st?.apiPid]) {
    if (pid && alive(pid)) {
      try { process.kill(-pid, 'SIGTERM'); } catch { try { process.kill(pid, 'SIGTERM'); } catch {} }
    }
  }
  await new Promise((r) => setTimeout(r, 800));
  fs.rmSync(STATE_DIR, { recursive: true, force: true });
  const kept = fs.existsSync(EVIDENCE) ? fs.readdirSync(EVIDENCE) : [];
  console.log(JSON.stringify({ ok: true, evidenceKept: kept, evidence: EVIDENCE }));
}

const [cmd, arg] = process.argv.slice(2);
try {
  if (cmd === 'launch') await launch();
  else if (cmd === 'doctor') await doctor();
  else if (cmd === 'drive') await drive(arg);
  else if (cmd === 'cleanup') await cleanup();
  else { console.error('usage: verify.mjs launch | doctor | drive <feature> | cleanup'); process.exit(2); }
} catch (e) {
  console.error(JSON.stringify({ ok: false, error: e.message }));
  process.exit(1);
}
