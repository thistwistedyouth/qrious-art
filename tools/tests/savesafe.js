// A save can never fail without a word (21 Dec 2026, the switch `savesafe`).
// Run: php -S 127.0.0.1:8791 -t public, then: node tools/tests/savesafe.js
// The device's store is made to go wrong the ways an iPad's can: a kept connection that takes questions and
// never answers (ZOMBIE), a store that cannot be opened at all (DEAD), and a small picture that cannot be made.
const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:8791/';
let pass = 0, fail = 0;
function ok(c, name, more) { if (c) pass++; else fail++; console.log((c ? 'PASS  ' : 'FAIL  ') + name + (more ? '  ' + more : '')); }

// Put in every page before its scripts: the ways the store can go wrong, switched on from the test.
const BREAK = `
  window.__idb = { zombie: false, dead: false };
  (function () {
    var realTx = IDBDatabase.prototype.transaction, realOpen = IDBFactory.prototype.open, stamp = 0;
    function never() { return { objectStore: function () { return { put: function () { return {}; }, get: function () { return {}; }, getAll: function () { return {}; }, getAllKeys: function () { return {}; }, delete: function () { return {}; }, clear: function () { return {}; }, openCursor: function () { return {}; } }; } }; }
    // A zombie: every connection opened BEFORE the moment it was switched on answers nothing; a fresh one works.
    IDBFactory.prototype.open = function () {
      if (window.__idb.dead) return {};
      if (window.__hang > 0 && arguments[0] === 'qriousart') { window.__hang--; return {}; }   // the first so many openings never answer
      if (window.__noPics && arguments[0] === 'qriousart-pics') return {};
      var rq = realOpen.apply(this, arguments), born = ++stamp;
      rq.addEventListener('success', function () { try { rq.result.__born = born; } catch (e) {} });
      return rq;
    };
    IDBDatabase.prototype.transaction = function () {
      if (window.__idb.dead) return never();
      if (window.__idb.zombie && this.__born <= window.__idb.zombie) return never();
      return realTx.apply(this, arguments);
    };
    window.__zombieNow = function () { window.__idb.zombie = stamp; };
  })();
`;
async function page(br, opts) {
  const cx = await br.newContext({ viewport: { width: 1180, height: 820 } });
  const pg = await cx.newPage();
  await pg.addInitScript(BREAK);
  if (opts && opts.off) await pg.addInitScript(() => { try { localStorage.setItem('qa-switches-test', '1'); } catch (e) {} });
  pg.on('pageerror', e => console.log('  page error: ' + e.message));
  return pg;
}
async function newDrawing(pg) {
  await pg.goto(BASE + 'studio.html');
  await pg.waitForSelector('#newStart');
  await pg.click('#newStart');
  await pg.waitForFunction(() => /id=/.test(location.search) || document.querySelector('#view'));
  await pg.waitForTimeout(300);
  await pg.evaluate(() => { QA.IDB_WAIT = [500, 800]; QA.SAVE_LATE = 4000; QA.SAVE_SPARE = 1500; QA.STEPS_WAIT = 600; QA.STEP_WAIT = 1500; QA.SAVE_STUCK = 6000; });
}
async function stroke(pg, n) {
  const b = await pg.locator('#view').boundingBox();
  for (let k = 0; k < n; k++) {
    const y = b.y + 60 + ((await strokes(pg)) % 12) * 22 + k;
    await pg.mouse.move(b.x + 80, y); await pg.mouse.down();
    for (let i = 1; i <= 8; i++) await pg.mouse.move(b.x + 80 + i * 30, y + (i % 2) * 6);
    await pg.mouse.up();
    await pg.waitForTimeout(120);
  }
}
const strokes = pg => pg.evaluate(() => (window.QA_TEST_strokes ? window.QA_TEST_strokes() : document.querySelectorAll('nothing').length));
async function stored(pg) {   // how many strokes the device's stores really hold for this drawing (asked on fresh connections)
  // Since the switch `stepsave` that is the whole copy with the single steps written since joined on.
  return pg.evaluate(() => new Promise(res => {
    const id = new URLSearchParams(location.search).get('id');
    const z = window.__idb.zombie, d = window.__idb.dead; window.__idb.zombie = false; window.__idb.dead = false;
    const back = v => { window.__idb.zombie = z; window.__idb.dead = d; res(v); };
    const count = doc => doc ? doc.log.filter(o => o.k === 's').length : -1;
    const rq = indexedDB.open('qriousart', 1);
    rq.onsuccess = () => {
      const g = rq.result.transaction('docs').objectStore('docs').get(id);
      g.onsuccess = () => {
        rq.result.close();
        const doc = g.result || null;
        if (!doc || !QA.parts || !QA.isOn('stepsave')) return back(count(doc));
        const b = indexedDB.open('qriousart-steps', 1);
        b.onupgradeneeded = () => { b.transaction.abort(); };
        b.onerror = () => back(count(doc));
        b.onsuccess = () => {
          const q = b.result.transaction('steps').objectStore('steps').index('id').getAll(id);
          q.onsuccess = () => { b.result.close(); (q.result || []).sort((x, y) => x.n - y.n).forEach(r => QA.parts.apply(doc, r.parts, r.updated)); back(count(doc)); };
          q.onerror = () => back(-2);
        };
      };
      g.onerror = () => back(-2);
    };
    rq.onerror = () => back(-3);
  }));
}
const mark = pg => pg.evaluate(() => { const m = document.getElementById('saveMark'); return m && !m.hidden ? m.textContent : ''; });
const warn = pg => pg.evaluate(() => !document.getElementById('saveWarn').hidden);

(async () => {
  const br = await chromium.launch();
  let pg, n;

  // 1. An ordinary day.
  pg = await page(br);
  await newDrawing(pg);
  await stroke(pg, 3);
  await pg.waitForTimeout(1800);
  ok(await stored(pg) === 3, 'ordinary: three strokes are in the store');
  ok(await mark(pg) === 'Saved', 'ordinary: the word beside the name says Saved', await mark(pg));
  ok(!(await warn(pg)), 'ordinary: no warning');
  ok(await pg.evaluate(() => !localStorage.getItem('qa-rescue')), 'ordinary: no rescue copy is left lying');

  // 2. THE ZOMBIE: the kept connection stops answering (the iPad came back from the background).
  await pg.evaluate(() => window.__zombieNow());
  await stroke(pg, 4);
  await pg.waitForTimeout(700);
  ok(await mark(pg) === 'Saving', 'zombie: while it waits the word says Saving', await mark(pg));
  await pg.waitForTimeout(3500);
  n = await stored(pg);
  ok(n === 7, 'zombie: the store was opened afresh and all seven strokes are saved', 'stored ' + n);
  ok(await mark(pg) === 'Saved' && !(await warn(pg)), 'zombie: it ends on Saved, with no warning');
  await pg.reload(); await pg.waitForTimeout(1200);
  ok(await pg.evaluate(() => QA.lastOpen && QA.lastOpen.strokes) === 7, 'zombie: after a reload the drawing has all seven strokes');

  // 3. THE DEAD STORE: nothing can be saved at all.
  await pg.evaluate(() => { QA.IDB_WAIT = [500, 800]; QA.SAVE_LATE = 4000; QA.SAVE_SPARE = 1500; QA.STEPS_WAIT = 600; QA.STEP_WAIT = 1500; QA.SAVE_STUCK = 6000; });
  await pg.evaluate(() => { window.__idb.dead = true; });
  await stroke(pg, 5);
  await pg.waitForTimeout(7500);
  ok(await warn(pg), 'dead: the warning is showing');
  ok(await mark(pg) === 'NOT SAVED', 'dead: the word says NOT SAVED', await mark(pg));
  await pg.waitForTimeout(4000);
  ok(await warn(pg), 'dead: the warning STAYS');
  ok(/rescue copy is kept/.test(await pg.textContent('#saveWarnText')), 'dead: it says a rescue copy is kept');
  ok(await stored(pg) === 7, 'dead: the store still holds the old seven (nothing got through)');
  // Leaving asks first.
  let asked = '';
  pg.once('dialog', d => { asked = d.message(); d.dismiss(); });
  await pg.click('#homeBtn');
  await pg.waitForTimeout(6000);
  ok(/could NOT be saved/.test(asked) && /studio\.html/.test(pg.url()), 'dead: Home asks before leaving, and Cancel stays in the studio');
  // The download button works with the store dead.
  const dl = pg.waitForEvent('download', { timeout: 5000 }).catch(() => null);
  await pg.click('#saveWarnFile');
  const got = await dl;
  ok(!!got && /\.qriousart\.json$/.test(got.suggestedFilename()), 'dead: Download drawing file gives the file');
  // She reloads, as a child would. The store works again after a reload. The rescue copy brings the strokes back.
  await pg.reload(); await pg.waitForTimeout(2500);
  ok(await pg.evaluate(() => QA.lastOpen && QA.lastOpen.strokes) === 12, 'dead, then a reload: all twelve strokes are back from the rescue copy', String(await pg.evaluate(() => QA.lastOpen && QA.lastOpen.strokes)));
  n = await stored(pg);
  ok(n === 12, 'dead, then a reload: and they are now saved in the store', 'stored ' + n);
  ok(await pg.evaluate(() => !localStorage.getItem('qa-rescue')), 'dead, then a reload: the rescue copy is let go once saved');
  ok(await mark(pg) === 'Saved' && !(await warn(pg)), 'dead, then a reload: Saved, no warning');

  // 4. The store comes back by itself while the page is open: the warning goes.
  await pg.evaluate(() => { QA.IDB_WAIT = [500, 800]; QA.SAVE_LATE = 4000; QA.SAVE_SPARE = 1500; QA.STEPS_WAIT = 600; QA.STEP_WAIT = 1500; QA.SAVE_STUCK = 6000; window.__idb.dead = true; });
  await stroke(pg, 1);
  await pg.waitForTimeout(7500);
  ok(await warn(pg), 'comes back: the warning shows while the store is dead');
  await pg.evaluate(() => { window.__idb.dead = false; });
  await pg.click('#saveWarnAgain');
  await pg.waitForTimeout(2500);
  ok(!(await warn(pg)) && await mark(pg) === 'Saved', 'comes back: Try saving again saves it and the warning goes');
  ok(await stored(pg) === 13, 'comes back: thirteen strokes in the store');

  // 5. The small picture cannot be made (an iPad out of room for pictures): the drawing is saved all the same.
  await pg.evaluate(() => { HTMLCanvasElement.prototype.toDataURL = function () { throw new Error('no room'); }; const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function () { return this.width === 360 ? null : g.apply(this, arguments); }; });
  await stroke(pg, 2);
  await pg.waitForTimeout(2000);
  n = await stored(pg);
  ok(n === 15, 'no picture: the drawing is saved even though its small picture failed', 'stored ' + n);
  ok(await mark(pg) === 'Saved', 'no picture: Saved');
  await pg.close();

  // 6. A save that hangs with NOTHING thrown and nothing timed out (the catch-all minute).
  pg = await page(br);
  await newDrawing(pg);
  await stroke(pg, 2);
  await pg.waitForTimeout(1500);
  await pg.evaluate(() => { QA.store.save = QA.store.step = function () { return new Promise(function () {}); }; QA.STEP_WAIT = 800; });
  await stroke(pg, 2);
  await pg.waitForTimeout(9500);
  ok(await warn(pg) && await mark(pg) === 'NOT SAVED', 'hangs for ever: after the wait the warning comes all the same');
  await pg.close();

  // 7. Reloading the instant after a stroke (before the 0.9 s save): nothing is lost.
  pg = await page(br);
  await newDrawing(pg);
  await stroke(pg, 2);
  await pg.waitForTimeout(1500);
  await pg.evaluate(() => { window.__idb.dead = true; });
  await stroke(pg, 1);
  await pg.reload(); await pg.waitForTimeout(2000);
  ok(await pg.evaluate(() => QA.lastOpen && QA.lastOpen.strokes) === 3, 'reload at once with the store dead: the third stroke is back', String(await pg.evaluate(() => QA.lastOpen && QA.lastOpen.strokes)));
  await pg.close();

  // 8. The switch off: the studio is as it was.
  pg = await page(br);
  await pg.addInitScript(() => { document.addEventListener('readystatechange', () => {}); });
  await pg.route('**/js/core.js*', async r => { const x = await r.fetch(); r.fulfill({ response: x, body: (await x.text()).replace('savesafe: true,', 'savesafe: false,') }); });
  await newDrawing(pg);
  await stroke(pg, 2);
  await pg.waitForTimeout(1800);
  ok(await stored(pg) === 2, 'switch off: it still saves');
  ok(await mark(pg) === '' && !(await warn(pg)), 'switch off: no word beside the name, no warning');
  await pg.close();

  // 9. The page comes back from the background with a dead connection: it is let go at once, so the next save
  //    does not even have to wait for the time limit.
  pg = await page(br);
  await newDrawing(pg);
  await stroke(pg, 2);
  await pg.waitForTimeout(1500);
  await pg.evaluate(() => { QA.IDB_WAIT = [20000, 20000]; window.__zombieNow(); document.dispatchEvent(new Event('visibilitychange')); });
  await stroke(pg, 1);
  await pg.waitForTimeout(2200);
  ok(await stored(pg) === 3, 'back from the background: the next stroke is saved at once on a store opened afresh');
  await pg.close();

  // 10. My timeline when the store does not answer the first time it is opened: the cards still come.
  pg = await page(br);
  await newDrawing(pg);
  await stroke(pg, 2);
  await pg.waitForTimeout(1500);
  const madeUp = await pg.evaluate(() => new Promise(res => {
    const id = new URLSearchParams(location.search).get('id'), rq = indexedDB.open('qriousart', 1);
    rq.onsuccess = () => { const g = rq.result.transaction('docs').objectStore('docs').get(id); g.onsuccess = () => res(JSON.stringify(g.result)); };
  }));
  await pg.addInitScript(() => { window.__hang = 1; });
  await pg.goto(BASE + 'timeline.html?who=mine');
  await pg.evaluate(() => { QA.IDB_WAIT = [1500, 5000]; });
  await pg.waitForTimeout(700);
  const before = await pg.evaluate(() => document.body.innerText.indexOf('2 strokes') !== -1);
  await pg.waitForTimeout(8000);
  const after = await pg.evaluate(() => document.body.innerText.indexOf('2 strokes') !== -1);
  ok(!before && after, 'My timeline: the store does not answer at first, and the drawing still shows by itself', 'before ' + before + ', after ' + after);
  await pg.close();

  // 11. The pictures kept of public drawings never answer: a public drawing is still read and shown.
  pg = await page(br);
  await pg.addInitScript(() => { window.__noPics = true; });
  await pg.route('**/art/made-up.json', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { ETag: '"t1"' }, body: madeUp }));
  await pg.goto(BASE + 'timeline.html');
  const came = await pg.evaluate(async () => {
    const t0 = performance.now();
    const p = await Promise.race([QA.piece('art', 'made-up.json'), new Promise(r => setTimeout(() => r(null), 9000))]);
    return p && p.card ? Math.round(performance.now() - t0) : 'never came';
  });
  ok(typeof came === 'number' && came < 6000, 'public pictures: with their store dead a drawing still comes', String(came) + (typeof came === 'number' ? ' ms' : ''));
  await pg.close();

  await br.close();
  console.log(fail ? '\n' + fail + ' FAILED, ' + pass + ' passed' : '\nAll ' + pass + ' passed');
  process.exit(fail ? 1 : 0);
})();
