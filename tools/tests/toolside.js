// My timeline: the picture's buttons sit beside the picture, not on it (28 Dec 2026, the switch `toolside`).
// ON THIS COMPUTER ONLY: two copies of the site in a scratch folder, each on PHP's own server (ports 8821 and 8822),
// a made-up AJ with a password made by chance, never printed or kept. Nothing here talks to the live site.
// Run: node tools/tests/toolside.js      (SHOTS=<folder> keeps pictures of the screen)
// What must hold, at AJ's address and at the main site: the buttons are in the piece's right-hand side with its
// title, to the right of the picture on a wide screen and under it on a phone; nothing is laid over the picture;
// every button is still there and still does its job; a tap on the picture still opens it to draw; and with the
// switch off they are on the picture again, as since 8 Dec 2026.
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..'), SHOTS = process.env.SHOTS || '';
const WORK = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-side-'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
function ok(name, c, more) { if (c) pass++; else fail++; console.log((c ? 'PASS  ' : 'FAIL  ') + name + (c || !more ? '' : '  ' + more)); }
async function draw(pg, base) {
  await pg.goto(base + 'studio.html'); await pg.waitForSelector('#newStart', { timeout: 8000 }); await pg.click('#newStart'); await pg.waitForTimeout(500);
  const b = await pg.locator('#view').boundingBox(), cx = b.x + b.width / 2, cy = b.y + b.height / 2;
  for (let k = 0; k < 3; k++) { const r = 50 + k * 30; await pg.mouse.move(cx + r, cy); await pg.mouse.down(); for (let a = 0; a <= 24; a++) { const t = a / 24 * Math.PI * 2; await pg.mouse.move(cx + r * Math.cos(t), cy + r * Math.sin(t)); } await pg.mouse.up(); await pg.waitForTimeout(150); }
  for (let i = 0; i < 60; i++) { if (await pg.evaluate(() => (document.getElementById('saveMark') || {}).textContent === 'Saved')) break; await sleep(250); }
}
const facts = pg => pg.evaluate(() => { const it = document.querySelector('.tl-item.has-tools'); if (!it) return null; const pic = it.querySelector('.tl-pic').getBoundingClientRect(), t = it.querySelector('.tl-tools'), tr = t.getBoundingClientRect();
  return { onPicture: !!it.querySelector('.tl-pic .tl-tools'), inBody: !!it.querySelector('.tl-body .tl-tools'), rightOf: tr.left >= pic.right - 1, under: tr.top >= pic.bottom - 1, inPic: it.querySelector('.tl-pic').children.length,
    buttons: Array.from(t.querySelectorAll('.btn')).map(b => b.textContent), wide: document.documentElement.scrollWidth <= window.innerWidth + 1,
    order: Array.from(it.querySelector('.tl-body').children).map(c => c.className || c.tagName) }; });
const has = (f, list) => !!f && list.every(w => f.buttons.indexOf(w) !== -1);
async function mine(pg, base) {   // My timeline, by its tab
  await pg.goto(base + 'timeline.html'); await pg.waitForTimeout(900);
  await pg.locator('button:visible', { hasText: /^My timeline$/ }).first().click();
  await pg.waitForSelector('.tl-item.has-tools', { timeout: 10000 }); await pg.waitForTimeout(900);
}
(async () => {
  const SITE = path.join(WORK, 'aj', 'public'); fs.cpSync(path.join(ROOT, 'public'), SITE, { recursive: true, filter: s => !/[\\/]api[\\/](main-)?private/.test(s) && !/[\\/]shelf[\\/](art|retired|index\.json)/.test(s) });
  const MS = path.join(WORK, 'main', 'public'); fs.cpSync(SITE, MS, { recursive: true });
  execFileSync('node', [path.join(ROOT, 'tools', 'address.js'), '--stamp', MS, '--as', 'http://localhost:8822', '--mode', 'front', '--to', 'http://aj.localhost:8823'], { stdio: 'pipe' });
  const s1 = spawn('php', ['-d', 'memory_limit=1024M', '-S', '127.0.0.1:8821', '-t', SITE], { stdio: 'ignore' });
  const s2 = spawn('php', ['-d', 'memory_limit=1024M', '-S', '127.0.0.1:8822', '-t', MS], { stdio: 'ignore' });
  await sleep(1200);
  const browser = await chromium.launch();
  const faults = [];
  try {
    const A = 'http://127.0.0.1:8821/', M = 'http://localhost:8822/';
    const ALL = ['Edit picture', 'Edit as a new copy', 'Replay', 'See the picture', 'Save picture', 'Save file', 'Delete'];
    // ---------- AJ's address, a made-up AJ signed in ----------
    const ctx = await browser.newContext({ viewport: { width: 1100, height: 760 }, deviceScaleFactor: SHOTS ? 2 : 1 });
    const pg = await ctx.newPage(); pg.on('pageerror', e => faults.push(String(e.message).slice(0, 160)));
    await pg.goto(A + 'locker.html'); await pg.waitForTimeout(800);
    const pw = 't-' + crypto.randomBytes(9).toString('hex');
    await pg.evaluate(p => QA.aj.setup(p), pw);
    await draw(pg, A);
    await mine(pg, A);
    let f = await facts(pg);
    ok("AJ's address: the picture's buttons are beside the picture, with its title, and none is laid over the picture.", !!f && f.inBody && !f.onPicture && f.rightOf && f.inPic === 1, JSON.stringify(f));
    ok('Every button is there: Edit picture, Edit as a new copy, Replay, See the picture, Save picture, Save file, Delete, and hers to put it on show.', has(f, ALL) && /Main timeline|my timeline/.test(f.buttons.join('|')), JSON.stringify(f && f.buttons));
    ok('They come straight after the title and what the piece is, and the row that was there (Duplicate, Move to my scrapbook) follows them.', !!f && f.order.indexOf('tl-tools tl-side') === f.order.indexOf('soft facts') + 1 && f.order.indexOf('tl-acts') === f.order.indexOf('tl-tools tl-side') + 1, JSON.stringify(f && f.order));
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'toolside-aj-wide.png') });
    await pg.setViewportSize({ width: 390, height: 800 }); await pg.waitForTimeout(500);
    f = await facts(pg);
    ok('On a phone they sit under the picture, not on it, and nothing runs off the side.', !!f && f.under && !f.onPicture && f.wide, JSON.stringify(f));
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'toolside-aj-phone.png'), fullPage: true });
    await pg.setViewportSize({ width: 1100, height: 760 });
    await pg.locator('.tl-tools .btn', { hasText: 'See the picture' }).first().click(); await pg.waitForTimeout(800);
    ok('"See the picture" still opens the picture large.', await pg.evaluate(() => !!document.querySelector('dialog[open]')));
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
    await pg.locator('.tl-pic .thumb').first().click(); await pg.waitForTimeout(1500);
    ok('A tap on the picture still opens it to draw.', /studio\.html\?id=/.test(pg.url()));
    await mine(pg, A);
    await pg.locator('.tl-tools .btn', { hasText: 'Edit picture' }).first().click(); await pg.waitForTimeout(1500);
    ok('"Edit picture" still opens it to draw.', /studio\.html\?id=/.test(pg.url()));
    await mine(pg, A);
    const dl = pg.waitForEvent('download', { timeout: 8000 }).catch(() => null);
    await pg.locator('.tl-tools .btn', { hasText: 'Save file' }).first().click();
    ok('"Save file" still hands over the drawing\'s file.', !!await dl);
    await pg.locator('.tl-tools .btn', { hasText: 'Delete' }).first().click(); await pg.waitForTimeout(400);
    await pg.locator('.tl-tools .btn', { hasText: /Delete|Really|sure/i }).first().click().catch(() => {}); await pg.waitForTimeout(1200);
    ok('"Delete" still moves the drawing to the recycle bin.', await pg.evaluate(() => !document.querySelector('.tl-item.has-tools') && /Recycle bin \(1\)/.test(document.body.innerText)));
    // the switch off: on the picture again
    await draw(pg, A);
    const off = await ctx.newPage(); off.on('pageerror', e => faults.push(String(e.message).slice(0, 160)));
    await off.route('**/js/core.js*', async r => { const x = await r.fetch(); r.fulfill({ response: x, body: (await x.text()).replace('toolside: true,', 'toolside: false,') }); });
    await mine(off, A);
    f = await facts(off);
    ok('With the switch off the buttons are on the picture again, all of them.', !!f && f.onPicture && !f.inBody && has(f, ALL), JSON.stringify(f));
    await ctx.close();
    // ---------- the main site, signed out ----------
    const c2 = await browser.newContext({ viewport: { width: 1100, height: 760 }, deviceScaleFactor: SHOTS ? 2 : 1 });
    const p2 = await c2.newPage(); p2.on('pageerror', e => faults.push(String(e.message).slice(0, 160)));
    await draw(p2, M);
    await mine(p2, M);
    f = await facts(p2);
    ok('The main site: the same, beside the picture, with every button.', !!f && f.inBody && !f.onPicture && f.rightOf && has(f, ALL), JSON.stringify(f));
    if (SHOTS) await p2.screenshot({ path: path.join(SHOTS, 'toolside-main-wide.png') });
    await c2.close();
    ok('No page had a fault.', faults.length === 0, faults.join(' | '));
  } finally { await browser.close(); s1.kill(); s2.kill(); fs.rmSync(WORK, { recursive: true, force: true }); }
  console.log('\n' + pass + ' passed, ' + fail + ' failed.');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(String(e.stack || e).slice(0, 900)); process.exit(1); });
