// A step at a time, to the server (21 Dec 2026, the switch `stepsend`; docs/ideas/step-save.md).
// ON THIS COMPUTER ONLY: it talks to PHP's own server here and never to the live site.
// Run: php -d memory_limit=1024M -S 127.0.0.1:8791 -t public, then: node tools/tests/stepsend.js
// It EMPTIES this computer's test folder (qriousart-private/, never saved) before and after. The password is
// made up by chance on each run, held in memory, never printed or kept.
// What must hold: signed in, the open studio page sends only the NEW STEPS of its drawing; the server's copy,
// handed back, is the drawing on the page step for step; it goes even when the device's store is dead; and
// newer work from another device is never written over without being kept first.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const BASE = 'http://127.0.0.1:8791/';
const PRIV = path.join(__dirname, '..', '..', 'qriousart-private'), BOOK = path.join(PRIV, 'locker-book-aj-0');
const PW = 't-' + crypto.randomBytes(9).toString('hex');
let pass = 0, fail = 0;
function ok(c, name, more) { if (c) pass++; else fail++; console.log((c ? 'PASS  ' : 'FAIL  ') + name + (more ? '  ' + more : '')); }
const canon = v => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => (o[k] = canon(v[k]), o), {}) : v;
const same = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
const strokesOf = d => d.log.filter(o => o.k === 's').length;

async function page(cx, off) {
  const pg = await cx.newPage();
  pg.asked = [];
  pg.on('pageerror', e => console.log('  page error: ' + e.message));
  pg.on('request', r => { const m = /aj\.php\?a=([a-z-]+)/.exec(r.url()); if (m && r.method() === 'POST') pg.asked.push(m[1]); });
  if (off) await pg.route('**/js/core.js*', async r => { const x = await r.fetch(); r.fulfill({ response: x, body: (await x.text()).replace('stepsend: true,', 'stepsend: false,') }); });
  return pg;
}
const quick = pg => pg.evaluate(() => { QA.STEP_EVERY = 1200; QA.WHOLE_EVERY = 1e9; });
async function newDrawing(pg) {
  await pg.goto(BASE + 'studio.html');
  await pg.waitForSelector('#newStart');
  await pg.click('#newStart');
  await pg.waitForTimeout(300);
  await quick(pg);
}
let row = 0;
async function stroke(pg, n) {
  const b = await pg.locator('#view').boundingBox();
  for (let k = 0; k < (n || 1); k++) {
    const y = b.y + 40 + (row++ % 20) * 18;
    await pg.mouse.move(b.x + 80, y); await pg.mouse.down();
    for (let i = 1; i <= 8; i++) await pg.mouse.move(b.x + 80 + i * 30, y + (i % 2) * 6);
    await pg.mouse.up();
    await pg.waitForTimeout(150);
  }
}
async function onPage(pg) {   // the drawing as the page holds it: what "Download drawing file" gives
  const dl = pg.waitForEvent('download', { timeout: 8000 });
  await pg.evaluate(() => document.getElementById('fileBtn').click());
  return JSON.parse(fs.readFileSync(await (await dl).path(), 'utf8'));
}
const idOf = pg => pg.evaluate(() => new URLSearchParams(location.search).get('id'));
const fromServer = (pg, id) => pg.evaluate(id => QA.aj.locker.get(id).then(r => r && r.ok ? r.doc : null), id);
const lines = id => { try { return fs.readFileSync(path.join(BOOK, id + '.steps.php'), 'utf8').split('\n').slice(1).filter(Boolean); } catch (e) { return null; } };
const whole = id => { try { return fs.statSync(path.join(BOOK, id + '.php')); } catch (e) { return null; } };
const count = (pg, what) => pg.asked.filter(a => a === what).length;
// Waits until the page has nothing left to send for this drawing (or the time is up).
async function settled(pg, id, ms) {
  await pg.waitForTimeout(1400);        // (the studio saves 0.9 seconds after a change, and only then asks for the copy)
  const end = Date.now() + (ms || 9000);
  while (Date.now() < end) {
    const s = await pg.evaluate(id => { try { const a = JSON.parse(localStorage.getItem('qa-autokeep') || '{}')[id]; return a ? (a.sent === a.want ? 'sent' : a.err || 'waiting') : 'none'; } catch (e) { return 'x'; } }, id);
    if (s === 'sent') return true;
    await pg.waitForTimeout(250);
  }
  return false;
}

(async () => {
  fs.rmSync(PRIV, { recursive: true, force: true });
  const br = await chromium.launch();
  const cx = await br.newContext({ viewport: { width: 1180, height: 820 }, acceptDownloads: true });
  let pg = await page(cx);

  // Signed in as AJ (her sign-in is her sketchbook).
  await pg.goto(BASE + 'index.html');
  const made = await pg.evaluate(pw => QA.aj.setup(pw), PW);
  ok(made && made.signedIn === true, 'signed in on this computer\'s own test server');

  // 1. The first time the whole drawing goes up; after that only the new steps.
  await newDrawing(pg);
  await stroke(pg, 2);
  const id = await idOf(pg);
  ok(await settled(pg, id), 'the first copy went up');
  ok(count(pg, 'locker-put') === 1 && !!whole(id) && lines(id) === null, 'the first time the whole drawing goes up', JSON.stringify(pg.asked));
  const first = whole(id);
  await pg.waitForTimeout(1100);
  await stroke(pg, 3);
  ok(await settled(pg, id), 'the next strokes went up');
  let l = lines(id), now = whole(id);
  ok(count(pg, 'locker-put') === 1 && l && l.length >= 1, 'the next strokes go as new steps, not as a whole drawing', 'whole copies ' + count(pg, 'locker-put') + ', pieces ' + (l ? l.length : 0));
  ok(now.mtimeMs === first.mtimeMs && now.size === first.size, 'the whole copy on the server was not rewritten');
  ok(!!l && l.every(x => x.length < 20000), 'each piece is small', (l || []).map(x => x.length + ' bytes').join(', '));
  let mine = await onPage(pg), theirs = await fromServer(pg, id);
  ok(theirs && same(mine, theirs), 'handed back by the server, it is the drawing on the page, step for step', theirs ? strokesOf(theirs) + ' strokes' : 'nothing');

  // 2. Undo, a layer, a new name: steps and the things that are not steps.
  await pg.click('#undoBtn'); await pg.waitForTimeout(200);
  await pg.click('#layersBtn').catch(() => {});
  await pg.click('#addLayer'); await pg.waitForTimeout(200);
  await stroke(pg, 2);
  await pg.fill('#title', 'Sent in steps'); await pg.press('#title', 'Tab'); await pg.waitForTimeout(1200);
  ok(await settled(pg, id), 'undo, a layer, strokes and a new name went up');
  mine = await onPage(pg); theirs = await fromServer(pg, id);
  ok(theirs && same(mine, theirs) && theirs.title === 'Sent in steps', 'the server has them all: the same drawing, with its new name');
  ok(count(pg, 'locker-put') === 1, 'still only the one whole copy', 'whole copies ' + count(pg, 'locker-put'));
  const box = await pg.evaluate(() => QA.aj.locker.box().then(b => b.box.items));
  const card = box.find(x => x.id === id);
  ok(card && card.title === 'Sent in steps' && card.strokes === strokesOf(mine) && card.updated === mine.updated, 'the sketchbook\'s list shows the new name, count and time', JSON.stringify(card && { t: card.title, s: card.strokes }));

  // 3. A new visit to the page: it asks where the server's copy ends and sends only the rest.
  await pg.reload(); await pg.waitForTimeout(1500); await quick(pg);
  pg.asked.length = 0;
  await stroke(pg, 2);
  ok(await settled(pg, id), 'after a reload the new strokes went up');
  ok(count(pg, 'locker-put') === 0 && count(pg, 'locker-add') >= 2, 'after a reload no whole copy is sent: the page asks where the server ends and sends the rest', JSON.stringify(pg.asked));
  mine = await onPage(pg); theirs = await fromServer(pg, id);
  ok(theirs && same(mine, theirs), 'and the server has the same drawing');

  // 4. THE DEVICE'S STORE IS DEAD. The steps still reach the server, straight from the page.
  await pg.evaluate(() => {
    QA.IDB_WAIT = [300, 400]; QA.STEP_WAIT = 600; QA.STEPS_WAIT = 300; QA.SAVE_STUCK = 4000;
    IDBDatabase.prototype.transaction = function () { throw new Error('dead'); };
    IDBFactory.prototype.open = function () { return {}; };
  });
  pg.asked.length = 0;
  await stroke(pg, 3);
  await pg.waitForTimeout(6000);
  ok(await pg.evaluate(() => document.getElementById('saveMark').textContent) === 'NOT SAVED', 'store dead: the page says NOT SAVED on this device');
  ok(await settled(pg, id, 12000), 'store dead: the new strokes went up all the same');
  mine = await onPage(pg); theirs = await fromServer(pg, id);
  ok(theirs && same(mine, theirs), 'store dead: the server has every stroke on the page', theirs ? strokesOf(theirs) + ' of ' + strokesOf(mine) : 'nothing');
  await pg.close();

  // 5. ANOTHER DEVICE draws on the same drawing; this one, with an older copy, draws too.
  const cxB = await br.newContext({ viewport: { width: 1180, height: 820 }, acceptDownloads: true });
  const B = await page(cxB);
  await B.goto(BASE + 'index.html');
  ok((await B.evaluate(pw => QA.aj.signIn(pw), PW)).signedIn === true, 'a second device signs in to the same sketchbook');
  ok((await B.evaluate(id => QA.aj.locker.bring(id, 0), id)).ok === true, 'and brings the drawing down');
  // The first device opens its copy now (so it is as new as the server's), then the second device draws.
  const cxA2 = await br.newContext({ viewport: { width: 1180, height: 820 }, acceptDownloads: true });
  const A = await page(cxA2);
  await A.goto(BASE + 'index.html');
  await A.evaluate(pw => QA.aj.signIn(pw), PW);
  await A.evaluate(id => QA.aj.locker.bring(id, 0), id);
  await A.goto(BASE + 'studio.html?id=' + id); await A.waitForTimeout(1500); await quick(A);
  const atOpen = strokesOf(await onPage(A));
  await B.goto(BASE + 'studio.html?id=' + id); await B.waitForTimeout(1500); await quick(B);
  await stroke(B, 2);
  ok(await settled(B, id), 'the second device\'s strokes went up');
  const bDoc = await onPage(B);
  ok(strokesOf(bDoc) === atOpen + 2 && same(bDoc, await fromServer(B, id)), 'the server now holds the second device\'s work');
  await A.bringToFront();
  await stroke(A, 1);
  ok(await settled(A, id, 15000), 'the first device, with its older copy, drew and its work went up');
  const aDoc = await onPage(A), after = await fromServer(A, id);
  ok(same(aDoc, after), 'the server now holds the first device\'s drawing');
  const kept = await A.evaluate(() => QA.store.list(true, true).then(l => l.filter(m => /\(other device\)$/.test(m.title)).map(m => m.id)));
  ok(kept.length === 1, 'and the second device\'s newer work was kept first, as a drawing of its own', kept.length + ' kept');
  if (kept.length) {
    const other = await A.evaluate(k => QA.store.get(k), kept[0]);
    bDoc.id = other.id; bDoc.title = other.title;
    ok(same(bDoc, other), 'it holds every stroke the second device drew: nothing was merged and nothing lost');
  }
  await A.close(); await B.close();

  // 6. The switch off: whole copies only, as before, and the new question is never asked.
  const cxC = await br.newContext({ viewport: { width: 1180, height: 820 }, acceptDownloads: true });
  const C = await page(cxC, true);
  await C.goto(BASE + 'index.html');
  await C.evaluate(pw => QA.aj.signIn(pw), PW);
  await newDrawing(C);
  await stroke(C, 2);
  const idC = await idOf(C);
  await C.waitForTimeout(23000);                       // (the old road waits 20 seconds by itself)
  ok(count(C, 'locker-put') >= 1 && count(C, 'locker-add') === 0 && lines(idC) === null, 'switch off: the whole drawing goes as before and no steps are sent', JSON.stringify(C.asked));
  await C.close();

  await br.close();
  fs.rmSync(PRIV, { recursive: true, force: true });
  console.log(fail ? '\n' + fail + ' FAILED, ' + pass + ' passed' : '\nAll ' + pass + ' passed');
  process.exit(fail ? 1 : 0);
})();
