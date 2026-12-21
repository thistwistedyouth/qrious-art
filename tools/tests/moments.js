// Earlier moments of a drawing (21 Dec 2026, the switch `moments`; docs/ideas/step-save.md, leg 3).
// Run: php -S 127.0.0.1:8791 -t public, then: node tools/tests/moments.js
// What must hold: a moment is a note only; a copy made from one is the drawing's own first steps, exactly;
// the drawing itself is never changed by it.
const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:8791/';
let pass = 0, fail = 0;
function ok(c, name, more) { if (c) pass++; else fail++; console.log((c ? 'PASS  ' : 'FAIL  ') + name + (more ? '  ' + more : '')); }

async function page(cx, off) {
  const pg = await cx.newPage();
  pg.on('pageerror', e => console.log('  page error: ' + e.message));
  if (off) await pg.route('**/js/core.js*', async r => { const x = await r.fetch(); r.fulfill({ response: x, body: (await x.text()).replace('moments: true,', 'moments: false,') }); });
  return pg;
}
let row = 0;
async function stroke(pg, n) {
  const b = await pg.locator('#view').boundingBox();
  for (let k = 0; k < (n || 1); k++) {
    const y = b.y + 40 + (row++ % 20) * 18;
    await pg.mouse.move(b.x + 80, y); await pg.mouse.down();
    for (let i = 1; i <= 8; i++) await pg.mouse.move(b.x + 80 + i * 30, y + (i % 2) * 6);
    await pg.mouse.up();
    await pg.waitForTimeout(1300);            // (each stroke is saved before the next, so each can be a moment)
  }
}
const stored = (pg, id) => pg.evaluate(id => QA.store.get(id), id);
const cards = pg => pg.evaluate(() => QA.store.list(true, true).then(l => l.map(m => ({ id: m.id, title: m.title, strokes: m.strokes, moments: m.moments || 0 }))));
async function closeStudio(pg) {
  await pg.evaluate(() => document.getElementById('saveCloseBtn').click());
  await pg.waitForURL(/timeline\.html/); await pg.waitForTimeout(1500);
}

(async () => {
  const br = await chromium.launch();
  const cx = await br.newContext({ viewport: { width: 1180, height: 900 } });
  let pg = await page(cx);

  // 1. A new drawing has no earlier moments.
  await pg.goto(BASE + 'studio.html'); await pg.click('#newStart'); await pg.waitForTimeout(300);
  await stroke(pg, 3);
  const id = await pg.evaluate(() => new URLSearchParams(location.search).get('id'));
  await pg.fill('#title', 'Moments test'); await pg.press('#title', 'Tab'); await pg.waitForTimeout(1200);
  await closeStudio(pg);
  let d = await stored(pg, id);
  ok(!d.moments && d.log.length === 3, 'a new drawing, drawn once, has no moments noted');
  ok(await pg.locator('button', { hasText: 'Earlier moments' }).count() === 0, 'and My timeline shows no Earlier moments button for it');

  // 2. Opened again: this moment is noted, and written with the next thing drawn.
  await pg.goto(BASE + 'studio.html?id=' + id); await pg.waitForTimeout(1500);
  await pg.waitForTimeout(1200);
  d = await stored(pg, id);
  ok(!d.moments, 'opening a drawing and only looking changes nothing in the store');
  await stroke(pg, 2);
  d = await stored(pg, id);
  ok(Array.isArray(d.moments) && d.moments.length === 1 && d.moments[0].n.join() === '3' && d.log.length === 5, 'drawn on again: the moment it was opened at is noted (3 steps)', JSON.stringify(d.moments));
  // 3. Every ten minutes of drawing (here: at every save).
  await pg.evaluate(() => { QA.moments.EVERY = 1; });
  await stroke(pg, 2);
  await pg.evaluate(() => { QA.moments.EVERY = 600000; });
  await closeStudio(pg);
  d = await stored(pg, id);
  const before = JSON.stringify(d);
  ok(d.moments.length >= 3 && d.log.length === 7, 'a moment is noted as the drawing goes on', d.moments.map(m => m.n.join()).join(' | '));
  ok(d.log.every(o => o.k === 's'), '(the test drawing is seven strokes)');
  const c0 = (await cards(pg)).find(c => c.id === id);
  ok(c0 && c0.moments >= 2, 'the card knows there are earlier moments', JSON.stringify(c0));

  // 4. My timeline: Earlier moments, see one, make a copy from it.
  const btn = pg.locator('button', { hasText: 'Earlier moments' });
  ok(await btn.count() === 1, 'My timeline shows Earlier moments on that drawing');
  await btn.first().click();
  await pg.waitForSelector('dialog.moments[open]');
  const rows = pg.locator('dialog.moments .mom-list button');
  const n = await rows.count();
  ok(n >= 2, 'the moments are listed', n + ' listed');
  ok(await pg.locator('dialog.moments button', { hasText: 'Make a copy from here' }).isDisabled(), 'nothing can be copied until a moment is picked');
  ok(/3 strokes/.test(await rows.nth(n - 1).textContent()), 'the oldest is the moment it was first opened again, 3 strokes', await rows.nth(n - 1).textContent());
  await rows.nth(n - 1).click();
  await pg.waitForSelector('dialog.moments .slim-pic canvas', { timeout: 15000 });
  ok(true, 'picking one shows the drawing as it was then');
  await pg.locator('dialog.moments button', { hasText: 'Make a copy from here' }).click();
  await pg.waitForTimeout(1500);
  const all = await cards(pg), copy = all.find(c => /\(earlier\)$/.test(c.title));
  ok(copy && copy.strokes === 3 && copy.title === 'Moments test (earlier)', 'a copy is made, as a drawing of its own', JSON.stringify(copy));
  const cd = await stored(pg, copy.id), od = await stored(pg, id);
  ok(JSON.stringify(cd.log) === JSON.stringify(od.log.slice(0, 3)), 'the copy holds exactly the first three steps of the drawing');
  ok(JSON.stringify(od) === before, 'the drawing itself is exactly as it was');
  ok(await pg.evaluate(c => QA.isDoc(c), cd) && cd.id !== od.id && !cd.snapOf, 'the copy is a whole drawing with its own id');
  ok(await pg.locator('dialog.moments[open]').count() === 0, 'the window closed');

  // 5. The copy opens in the studio and can be drawn on.
  await pg.goto(BASE + 'studio.html?id=' + copy.id); await pg.waitForTimeout(1500);
  await stroke(pg, 1);
  const cd2 = await stored(pg, copy.id);
  ok(cd2.log.length === 4, 'the copy opens in the studio and takes a new stroke');
  await pg.close();

  // 6. The switch off: nothing is noted and nothing is shown.
  pg = await page(cx, true);
  await pg.goto(BASE + 'studio.html?id=' + id); await pg.waitForTimeout(1500);
  await stroke(pg, 1);
  d = await stored(pg, id);
  ok(d.log.length === 8 && d.moments.length === JSON.parse(before).moments.length, 'switch off: no new moment is noted', d.moments.length + ' moments');
  await closeStudio(pg);
  ok(await pg.locator('button', { hasText: 'Earlier moments' }).count() === 0, 'switch off: My timeline shows no Earlier moments button');
  await pg.close();

  await br.close();
  console.log(fail ? '\n' + fail + ' FAILED, ' + pass + ' passed' : '\nAll ' + pass + ' passed');
  process.exit(fail ? 1 : 0);
})();
