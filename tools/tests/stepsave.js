// A step at a time, on the device (21 Dec 2026, the switch `stepsave`; docs/ideas/step-save.md).
// Run: php -S 127.0.0.1:8791 -t public, then: node tools/tests/stepsave.js
// What must hold: whatever is on the paper is what comes back when the drawing is opened again, whether it
// was last written as single steps or as a whole copy, and one page never writes over a newer drawing.
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = 'http://127.0.0.1:8791/';
let pass = 0, fail = 0;
function ok(c, name, more) { if (c) pass++; else fail++; console.log((c ? 'PASS  ' : 'FAIL  ') + name + (more ? '  ' + more : '')); }

async function page(cx, off) {
  const pg = await cx.newPage();
  pg.on('pageerror', e => console.log('  page error: ' + e.message));
  if (off) await pg.route('**/js/core.js*', async r => { const x = await r.fetch(); r.fulfill({ response: x, body: (await x.text()).replace('stepsave: true,', 'stepsave: false,') }); });
  return pg;
}
async function newDrawing(pg) {
  await pg.goto(BASE + 'studio.html');
  await pg.waitForSelector('#newStart');
  await pg.click('#newStart');
  await pg.waitForTimeout(300);
  await far(pg);
}
// The whole copy is due every half minute. A test machine can be slow, so here it is put far off, and each
// check that wants a whole copy asks for one. (Check 3 tries the clock itself.)
const far = pg => pg.evaluate(() => { QA.WHOLE_EVERY = 1e9; });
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
// What the device's stores hold for this drawing, read on connections of the test's own: the whole copy, how
// many single records wait beside it, and the two joined as QA.store.get joins them.
async function held(pg, id) {
  return pg.evaluate(id => new Promise(res => {
    id = id || new URLSearchParams(location.search).get('id');
    const a = indexedDB.open('qriousart', 1);
    a.onsuccess = () => {
      const g = a.result.transaction('docs').objectStore('docs').get(id);
      g.onsuccess = () => {
        a.result.close();
        const whole = g.result || null, b = indexedDB.open('qriousart-steps', 1);
        b.onupgradeneeded = () => { b.transaction.abort(); };
        b.onerror = () => res({ whole: whole ? whole.log.length : -1, recs: 0, joined: whole ? JSON.stringify(whole) : '' });
        b.onsuccess = () => {
          const q = b.result.transaction('steps').objectStore('steps').index('id').getAll(id);
          q.onsuccess = () => {
            b.result.close();
            const recs = (q.result || []).sort((x, y) => x.n - y.n), joined = whole ? JSON.parse(JSON.stringify(whole)) : null;
            if (joined) recs.forEach(r => QA.parts.apply(joined, r.parts, r.updated));
            res({ whole: whole ? whole.log.length : -1, recs: recs.length, joined: joined ? JSON.stringify(joined) : '', steps: joined ? joined.log.length : -1 });
          };
        };
      };
    };
  }), id || null);
}
// The drawing as the page itself holds it: what "Download drawing file" gives.
async function onPage(pg) {
  await pg.click('#moreBtn').catch(() => {});
  const dl = pg.waitForEvent('download', { timeout: 8000 });
  await pg.evaluate(() => document.getElementById('fileBtn').click());
  const d = await dl, path = await d.path();
  await pg.evaluate(() => { const m = document.getElementById('moreMenu'); if (m) m.hidden = true; });
  return fs.readFileSync(path, 'utf8');
}
// The same drawing: every field and every step equal (the order the fields are written in does not count).
const canon = v => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => (o[k] = canon(v[k]), o), {}) : v;
const same = (a, b) => JSON.stringify(canon(JSON.parse(a))) === JSON.stringify(canon(JSON.parse(b)));
// After the drawing is opened again the page has noted that moment (the switch `moments`): a note, not a step.
const noNote = t => { const d = JSON.parse(t); delete d.moments; return JSON.stringify(d); };
const sameOpened = (a, b) => same(noNote(a), noNote(b));
const idOf = pg => pg.evaluate(() => new URLSearchParams(location.search).get('id'));

(async () => {
  const br = await chromium.launch();
  let cx = await br.newContext({ viewport: { width: 1180, height: 820 }, acceptDownloads: true });
  let pg = await page(cx), h, file;

  // 1. Strokes are written as single steps, and joined they are the drawing on the page.
  await newDrawing(pg);
  await stroke(pg, 1); await pg.waitForTimeout(1500);
  h = await held(pg);
  ok(h.whole === 1 && h.recs === 0, 'the first save of a new drawing is a whole copy', JSON.stringify({ whole: h.whole, recs: h.recs }));
  await stroke(pg, 4); await pg.waitForTimeout(1600);
  h = await held(pg);
  ok(h.whole === 1 && h.recs >= 1 && h.steps === 5, 'the next strokes are written as single steps beside it', JSON.stringify({ whole: h.whole, recs: h.recs, steps: h.steps }));
  file = await onPage(pg);
  ok(same(file, h.joined), 'joined, the store holds exactly the drawing on the page');
  ok(same(file, await pg.evaluate(async () => JSON.stringify(await QA.store.get(new URLSearchParams(location.search).get('id'))))), 'QA.store.get hands back the whole drawing');

  // 2. Undo, a layer, a new name: steps and the things that are not steps. Then a reload.
  await pg.click('#undoBtn'); await pg.waitForTimeout(200);
  await pg.click('#layersBtn').catch(() => {});
  await pg.click('#addLayer'); await pg.waitForTimeout(200);
  await stroke(pg, 2);
  await pg.fill('#title', 'A test drawing'); await pg.press('#title', 'Tab'); await pg.waitForTimeout(1900);
  file = await onPage(pg);
  h = await held(pg);
  ok(same(file, h.joined) && h.recs >= 2, 'after Undo, a new layer, more strokes and a new name the store still holds the page exactly', 'recs ' + h.recs);
  await pg.reload(); await pg.waitForTimeout(1500); await far(pg);
  ok(sameOpened(file, await onPage(pg)), 'after a reload the drawing on the page is the same, step for step');
  ok(await pg.inputValue('#title') === 'A test drawing', 'and it has its new name');

  // 3. The whole copy comes round: the single steps are folded in and let go.
  await pg.evaluate(() => { QA.WHOLE_EVERY = 1; });
  await stroke(pg, 1); await pg.waitForTimeout(1700);
  h = await held(pg);
  file = await onPage(pg);
  ok(h.recs === 0 && h.whole === JSON.parse(file).log.length && same(file, h.joined), 'when the whole copy is due it is written and the single steps are let go', JSON.stringify({ whole: h.whole, recs: h.recs }));
  await far(pg);

  // 4. Leaving by a button writes a whole copy; My timeline's card has the right count.
  await stroke(pg, 2); await pg.waitForTimeout(1500);
  const id = await idOf(pg);
  const strokesNow = JSON.parse(await onPage(pg)).log.filter(o => o.k === 's').length;
  await pg.evaluate(() => document.getElementById('saveCloseBtn').click());
  await pg.waitForURL(/timeline\.html/); await pg.waitForTimeout(1500);
  h = await held(pg, id);
  ok(h.recs === 0, 'Save and close leaves a whole copy and no loose steps', 'recs ' + h.recs);
  ok(await pg.evaluate(() => /A test drawing/.test(document.body.innerText)), 'My timeline shows the drawing');

  // 5. A zoom level: steps on a deeper level come back too.
  await pg.goto(BASE + 'studio.html?id=' + id); await pg.waitForTimeout(1200); await far(pg);
  const zoomable = await pg.evaluate(() => { const b = document.getElementById('zoomInto'); return !!b && !b.hidden && !b.disabled; });
  if (zoomable) {
    await pg.click('#zoomInto'); await pg.waitForTimeout(300);
    const b = await pg.locator('#view').boundingBox();
    await pg.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await pg.waitForTimeout(400);
    const okBtn = await pg.$('#zoomGo, #zoomOk, #pickGo');
    if (okBtn) { await okBtn.click(); await pg.waitForTimeout(600); }
    const levels = await pg.evaluate(async () => QA.parts.levels(await QA.store.get(new URLSearchParams(location.search).get('id'))).length);
    if (levels > 1) {
      await stroke(pg, 3); await pg.waitForTimeout(1700);
      file = await onPage(pg); h = await held(pg);
      ok(same(file, h.joined) && JSON.parse(file).deeper.doc.log.length >= 3, 'strokes on a zoom level are saved as steps and joined exactly', 'recs ' + h.recs);
      await pg.reload(); await pg.waitForTimeout(1500);
      ok(sameOpened(file, await onPage(pg)), 'and they are there after a reload');
    } else console.log('SKIP  the zoom level could not be made by this test (' + levels + ' level)');
  } else console.log('SKIP  no Zoom into button');

  // 6. The page closed between a step and the next whole copy: nothing is lost.
  await newDrawing(pg);
  await stroke(pg, 1); await pg.waitForTimeout(1500);
  await stroke(pg, 3); await pg.waitForTimeout(1500);
  file = await onPage(pg);
  const id6 = await idOf(pg);
  h = await held(pg);
  ok(h.whole === 1 && h.steps === 4, 'before closing: one stroke in the whole copy, three as steps');
  await pg.close();                                   // closed with no chance to tidy up
  pg = await page(cx);
  await pg.goto(BASE + 'studio.html?id=' + id6); await pg.waitForTimeout(1500); await far(pg);
  ok(sameOpened(file, await onPage(pg)), 'closed and opened again: all four strokes, step for step');

  // 7. TWO TABS on one drawing. The old one never writes over the newer one.
  const A = pg, B = await page(cx);
  await B.goto(BASE + 'studio.html?id=' + id6); await B.waitForTimeout(1500); await far(B);
  await A.bringToFront();
  await stroke(A, 2); await A.waitForTimeout(1600);
  const fileA = await onPage(A);
  // B has drawn nothing and goes out of sight: it must write nothing.
  await B.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await B.waitForTimeout(1200);
  h = await held(A, id6);
  ok(same(fileA, h.joined), 'an old tab with nothing new, going out of sight, leaves the newer drawing alone');
  await B.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); });
  // Now B draws on its old copy.
  await B.bringToFront();
  await stroke(B, 1);
  await B.waitForURL(u => !u.toString().includes(id6), { timeout: 8000 }).catch(() => {});
  await B.waitForTimeout(1500);
  const idB = await idOf(B);
  ok(idB && idB !== id6, 'an old tab that draws is moved onto a copy of its own');
  h = await held(A, id6);
  ok(same(fileA, h.joined), 'the first drawing still holds what the newer tab drew, untouched');
  const copy = JSON.parse(await onPage(B));
  ok(/\(copy\)$/.test(copy.title) && copy.log.filter(o => o.k === 's').length === 5, 'the copy holds the old tab\'s own strokes', copy.title + ', ' + copy.log.filter(o => o.k === 's').length + ' strokes');
  await B.close();

  // 8. The small store for steps cannot be used: the studio writes whole copies, as it always did.
  pg = await page(cx);
  await pg.addInitScript(() => { const o = IDBFactory.prototype.open; IDBFactory.prototype.open = function (n) { if (n === 'qriousart-steps') throw new Error('no'); return o.apply(this, arguments); }; });
  await newDrawing(pg);
  await stroke(pg, 3); await pg.waitForTimeout(2500);
  file = await onPage(pg);
  const whole8 = await pg.evaluate(() => new Promise(res => { const a = indexedDB.__proto__.open.call(indexedDB, 'qriousart', 1); a.onsuccess = () => { const g = a.result.transaction('docs').objectStore('docs').get(new URLSearchParams(location.search).get('id')); g.onsuccess = () => res(g.result ? JSON.stringify(g.result) : ''); }; }));
  ok(whole8 && same(file, whole8), 'with the steps store out of use every save is a whole copy and nothing is lost');
  ok(await pg.evaluate(() => document.getElementById('saveMark').textContent) === 'Saved', 'and the word says Saved');
  await pg.close();

  // 8b. A step that never answers is not waited for: the whole copy is written instead, and the word says Saved.
  pg = await page(cx);
  await newDrawing(pg);
  await stroke(pg, 1); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { QA.STEP_WAIT = 700; QA.store.step = function () { return new Promise(function () {}); }; });
  await stroke(pg, 2); await pg.waitForTimeout(3200);
  h = await held(pg);
  ok(h.whole === 3 && await pg.evaluate(() => document.getElementById('saveMark').textContent) === 'Saved', 'a step that never answers: the whole copy is written instead and the word says Saved', JSON.stringify({ whole: h.whole, recs: h.recs }));
  await pg.close();

  // 9. The switch off: no single steps are written at all.
  pg = await page(cx, true);
  await newDrawing(pg);
  await stroke(pg, 3); await pg.waitForTimeout(1700);
  h = await held(pg);
  ok(h.whole === 3 && h.recs === 0, 'switch off: whole copies only, as before', JSON.stringify({ whole: h.whole, recs: h.recs }));
  await pg.close();

  await br.close();
  console.log(fail ? '\n' + fail + ' FAILED, ' + pass + ' passed' : '\nAll ' + pass + ' passed');
  process.exit(fail ? 1 : 0);
})();
