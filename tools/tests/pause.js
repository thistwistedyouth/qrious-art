// DRAWING THROUGH THE PAUSE (the run newhome, leg 3, 27 Dec 2026; docs/ideas/newhome.md).
// ON THIS COMPUTER ONLY. Needs nothing started first: it starts its own server (port 8796) in a folder of its own.
// Everything is made up: the drawing, the password (made by chance, never printed).
//
// It walks the switch as a signed-in person's device meets it, with the very copies the upload makes:
//   1. THE SITE AS IT WAS BEFORE THE MOVE: the code of `main` from before leg 1 (git: the save named in WAS below),
//      whose sign-in notes do not yet say which address they were made at. A made-up AJ signs in and draws.
//   2. THE PAUSE: the same folder now holds the project's files stamped as the upload stamps them for the old
//      address (--as the first address --mode paused). The studio page is STILL OPEN, with the old scripts in it.
//      She draws on. Then a fresh page. Every stroke must stay on the device, the server must change nothing,
//      and the page must not say NOT SAVED.
//   3. MOVED: the folder holds the copy stamped "moved". The device keeps things, so every page must lead to
//      Move my things, and the file it makes must hold the drawing with every stroke, the ones from the pause too.
// Run: node tools/tests/pause.js      (WAS=<a save's number> to say which save stands for "before the move")
const { chromium } = require('playwright');
const { spawn, execFileSync, execSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..');
const WAS = process.env.WAS || 'd7100802697343ea3424ed3941f991edd38c0349';   // main, 26 Dec 2026: the live site before the move
const PORT = 8796, BASE = 'http://localhost:' + PORT + '/';
const WORK = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-pause-')), SITE = path.join(WORK, 'site', 'public'), PRIV = path.join(WORK, 'site', 'qriousart-private');
const FIRST = /^const FIRST_SITE = '([^']+)';$/m.exec(fs.readFileSync(path.join(ROOT, 'public', 'api', 'aj.php'), 'utf8'))[1];
const NEW = 'http://aj.localhost:8792';   // (never opened: only named in the stamped copies)
const PW = 't-' + crypto.randomBytes(9).toString('hex');
let pass = 0, fail = 0, server = null;
function ok(what, good, extra) { console.log((good ? 'PASS  ' : 'FAIL  ') + what + (extra !== undefined && !good ? '  (' + JSON.stringify(extra).slice(0, 500) + ')' : '')); good ? pass++ : fail++; }
const sleep = ms => new Promise(r => setTimeout(r, ms));
function hashDir(dir) {
  const h = crypto.createHash('sha256');
  (function each(d) { if (!fs.existsSync(d)) return; fs.readdirSync(d).sort().forEach(f => { const p = path.join(d, f); if (/^lock/.test(f) || /\.lock$/.test(f)) return; if (fs.statSync(p).isDirectory()) each(p); else { h.update(p); h.update(fs.readFileSync(p)); } }); })(dir);
  return h.digest('hex');
}
async function serve() {
  if (server) { server.kill(); await sleep(400); }
  server = spawn('php', ['-d', 'memory_limit=1024M', '-S', '127.0.0.1:' + PORT, '-t', SITE], { stdio: 'ignore' });
  for (let i = 0; i < 60; i++) { try { await fetch('http://127.0.0.1:' + PORT + '/api/aj.php?a=ping'); return; } catch (e) { await sleep(100); } }
  throw new Error('no server');
}
// Puts a set of the site's files into the served folder, as an upload does: files are written over, none removed.
function put(from) { fs.cpSync(from, SITE, { recursive: true, filter: s => !/[\\/]api[\\/]private/.test(s) && !/[\\/]shelf[\\/](art|index\.json)/.test(s) }); }
function stamped(name, mode) {
  const dir = path.join(WORK, name);
  fs.cpSync(path.join(ROOT, 'public'), dir, { recursive: true, filter: s => !/[\\/]api[\\/]private/.test(s) && !/[\\/]shelf[\\/](art|index\.json)/.test(s) });
  execFileSync('node', [path.join(ROOT, 'tools', 'address.js'), '--stamp', dir, '--as', FIRST, '--mode', mode, '--to', NEW], { stdio: 'pipe' });
  return dir;
}
let row = 0;
async function stroke(pg, n) {
  const b = await pg.locator('#view').boundingBox();
  for (let k = 0; k < n; k++) {
    const y = b.y + 40 + (row++ % 20) * 18;
    await pg.mouse.move(b.x + 80, y); await pg.mouse.down();
    for (let i = 1; i <= 8; i++) await pg.mouse.move(b.x + 80 + i * 30, y + (i % 2) * 6);
    await pg.mouse.up();
    await pg.waitForTimeout(150);
  }
}
const kept = (pg, id) => pg.evaluate(id => QA.store.get(id).then(d => d ? d.log.filter(o => o.k === 's').length : -1), id);
const mark = pg => pg.evaluate(() => { const m = document.getElementById('saveMark'); return m ? m.textContent : ''; });

(async () => {
  // ---- 1. the site as it was before the move ----
  console.log('== 1. the site as it was before the move (the save ' + WAS.slice(0, 7) + ')');
  fs.mkdirSync(path.join(WORK, 'was'), { recursive: true });
  execSync('git -C "' + ROOT + '" archive ' + WAS + ' public | tar -x -C "' + path.join(WORK, 'was') + '"');
  fs.mkdirSync(SITE, { recursive: true }); put(path.join(WORK, 'was', 'public'));
  ok('(that save knows nothing of the move: it has no Move my things page)', !fs.existsSync(path.join(SITE, 'move.html')));
  await serve();
  const br = await chromium.launch();
  const cx = await br.newContext({ viewport: { width: 1180, height: 820 }, acceptDownloads: true });
  const errs = [];
  const A = await cx.newPage(); A.on('pageerror', e => errs.push(e.message));
  await A.goto(BASE + 'index.html');
  ok('A made-up AJ signs in at the old address', (await A.evaluate(pw => QA.aj.setup(pw), PW)).signedIn === true);
  ok('Her sign-in note does not say where it was made (it is from before the move)', !/"at"/.test(fs.readFileSync(path.join(PRIV, 'signins.php'), 'utf8')));
  await A.goto(BASE + 'studio.html'); await A.waitForSelector('#newStart'); await A.click('#newStart'); await A.waitForTimeout(300);
  await stroke(A, 3);
  const id = await A.evaluate(() => new URLSearchParams(location.search).get('id'));
  let up = false;
  for (let i = 0; i < 80 && !up; i++) { await sleep(500); up = fs.existsSync(PRIV) && execSync('grep -rl "' + id + '" "' + PRIV + '" || true').toString().includes(id + '.php'); }
  ok('She draws three strokes and the drawing reaches her sketchbook on the server', up);
  await sleep(1500);

  // ---- 2. the pause ----
  console.log('== 2. the pause: the copy the upload sends the old address, over the same folder');
  put(stamped('paused', 'paused')); await serve();
  const h0 = hashDir(PRIV);
  ok('The copy is the one the upload makes: the first address, paused', new RegExp("^const SITE = '" + FIRST.replace(/[.\/]/g, '\\$&') + "';$", 'm').test(fs.readFileSync(path.join(SITE, 'api', 'aj.php'), 'utf8')) && /^const MOVED_MODE = 'paused';$/m.test(fs.readFileSync(path.join(SITE, 'api', 'aj.php'), 'utf8')));
  // (a) the studio page that was already open, old scripts and all
  await stroke(A, 2);
  await A.waitForTimeout(26000);   // (long enough for the old page to try the server, be refused, and save on the device)
  ok('The page that was open before the pause keeps every stroke on the device', await kept(A, id) === 5, await kept(A, id));
  ok('and does not say NOT SAVED', (await mark(A)) !== 'NOT SAVED', await mark(A));
  ok('The server changed nothing', hashDir(PRIV) === h0);
  // (b) a reload: the paused pages now
  await A.reload(); await A.waitForTimeout(2500);
  ok('After a reload the page says the site is moving', await A.locator('#qa-moving').count() === 1);
  ok('She is still signed in to read (a sign-in from before the move counts at the old address)', (await A.evaluate(() => fetch('api/aj.php?a=state', { credentials: 'same-origin' }).then(r => r.json()))).signedIn === true);
  ok('and all five strokes open again', await kept(A, id) === 5 && await A.evaluate(() => !!document.getElementById('view')));
  await stroke(A, 2);
  await A.waitForTimeout(26000);
  ok('Two more strokes drawn on the paused page are kept on the device', await kept(A, id) === 7, await kept(A, id));
  ok('and it does not say NOT SAVED', (await mark(A)) !== 'NOT SAVED', await mark(A));
  await A.reload(); await A.waitForTimeout(2500);
  ok('A reload brings back all seven', await kept(A, id) === 7, await kept(A, id));
  const r = await A.evaluate(() => fetch('api/aj.php?a=locker-out', { method: 'POST', credentials: 'same-origin', headers: { 'X-QriousArt': '1', 'Content-Type': 'application/json' }, body: '{}' }).then(r => r.json().then(j => [r.status, j.error])));
  ok('The server refuses every change with one answer', r[0] === 503 && r[1] === 'moving', r);
  ok('Through the whole pause the server changed nothing', hashDir(PRIV) === h0);
  ok('The device says it keeps things here', await A.evaluate(() => QA.kept()) > 0);

  // ---- 3. moved ----
  console.log('== 3. moved: the copy the upload sends the old address after the switch');
  put(stamped('moved', 'moved')); await serve();
  await A.goto(BASE + 'studio.html?id=' + id).catch(() => {}); await A.waitForTimeout(2500);
  ok('The studio at the old address leads to Move my things, not past her drawing', /\/move\.html$/.test(new URL(A.url()).pathname) && new URL(A.url()).port === String(PORT), A.url());
  await A.goto(BASE).catch(() => {}); await A.waitForTimeout(2500);
  ok('and so does the front page', /\/move\.html$/.test(new URL(A.url()).pathname) && new URL(A.url()).port === String(PORT), A.url());
  const dl = A.waitForEvent('download', { timeout: 20000 });
  await A.click('#mvMake');
  const file = fs.readFileSync(await (await dl).path(), 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch (e) { return null; } });
  const found = [];
  (function look(v) { if (!v || typeof v !== 'object') return; if (v.id === id && Array.isArray(v.log)) found.push(v.log.filter(o => o.k === 's').length); Object.keys(v).forEach(k => look(v[k])); })(file);
  ok('Her file holds the drawing with all seven strokes, the four drawn during the pause among them', found.length >= 1 && Math.max.apply(null, found) === 7, found);
  ok('The server still changed nothing', hashDir(PRIV) === h0);
  ok('No page stopped with an error', errs.length === 0, errs);

  await br.close(); server.kill();
  fs.rmSync(WORK, { recursive: true, force: true });
  console.log('\n' + pass + ' passed, ' + fail + ' failed.');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('STOPPED: ' + (e && e.stack || e)); try { server && server.kill(); } catch (x) {} process.exit(1); });
