// LAYERS MOVED BY DRAGGING (24 Dec 2026, the switch `layerdrag`). Needs the site running on this computer and
// Playwright:  node tools/tests/layerdrag.js      (SHOTS=/some/folder keeps pictures of the screen)
// In the real studio, by pretend mouse and pretend finger: three layers, a drag of a layer's small picture up
// and down the list, the step kept, the paper the same as the drawing drawn fresh, Undo and Redo, the arrow
// keys, Move up and Move down, a tap that only chooses, a reload, and the switch off.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8791';
const SHOTS = process.env.SHOTS || '';
let pass = 0, fail = 0;
function ok(what, good, extra) { console.log((good ? 'PASS  ' : 'FAIL  ') + what + (extra !== undefined && !good ? '  (' + JSON.stringify(extra) + ')' : '')); good ? pass++ : fail++; }
async function studio(b, opts) {
  opts = opts || {};
  const ctx = opts.ctx || await b.newContext({ viewport: opts.small ? { width: 700, height: 900 } : { width: 1180, height: 820 }, hasTouch: !!opts.touch, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => { console.log('PAGEERR', e.message); fail++; });
  if (opts.off) await pg.addInitScript(() => { Object.defineProperty(window, 'QA', { configurable: true, set(v) { Object.defineProperty(window, 'QA', { value: v, writable: true, configurable: true }); }, get() { return undefined; } }); });
  await pg.goto(BASE + '/studio.html' + (opts.id ? '?id=' + opts.id : ''));
  await pg.waitForTimeout(700);
  if (await pg.locator('#newDlg').evaluate(d => d.open).catch(() => false)) await pg.click('#newStart');
  await pg.waitForTimeout(500);
  return { ctx, pg };
}
async function state(pg) {
  await pg.waitForTimeout(1400);            // the save
  return pg.evaluate(async () => {
    function sum(c) { var d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, h = 2166136261, i; for (i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619); } return h >>> 0; }
    var id = new URLSearchParams(location.search).get("id"), d = await QA.store.get(id);
    var P = QA.renderFinal(d), c = document.createElement("canvas"); c.width = d.w; c.height = d.h; P.render(c.getContext("2d"));
    var stack = P.layers.map(function (l) { return l.id; }); P.free();
    await new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); });
    var rows = Array.prototype.map.call(document.querySelectorAll("#layerList .layer-row"), function (r) { return Number(r.getAttribute("data-layer")); });
    var on = document.querySelector("#layerList .layer-row.on");
    return { id: id, log: d.log, kinds: d.log.map(function (o) { return o.k; }).join(" "), same: sum(c) === sum(document.getElementById("view")), sum: sum(c), stack: stack, rows: rows,
      chosen: on ? Number(on.getAttribute("data-layer")) : 0 };
  });
}
async function line(pg, x0, y0, x1, y1) {
  const box = await pg.locator('#view').boundingBox();
  await pg.mouse.move(box.x + x0, box.y + y0); await pg.mouse.down();
  for (let i = 1; i <= 10; i++) await pg.mouse.move(box.x + x0 + (x1 - x0) * i / 10, box.y + y0 + (y1 - y0) * i / 10);
  await pg.mouse.up(); await pg.waitForTimeout(120);
}
const grip = id => '#layerList .layer-row[data-layer="' + id + '"] .lgrip';
async function mid(pg, sel) { const b = await pg.locator(sel).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, h: b.height }; }
// drags layer "id" by its small picture to the middle of the row of layer "to", a little past it
async function dragRow(pg, id, to, past) {
  const a = await mid(pg, grip(id)), z = await mid(pg, '#layerList .layer-row[data-layer="' + to + '"]');
  const y1 = z.y + (z.y > a.y ? 1 : -1) * (past || 6);
  await pg.mouse.move(a.x, a.y); await pg.mouse.down();
  for (let i = 1; i <= 8; i++) await pg.mouse.move(a.x, a.y + (y1 - a.y) * i / 8);
  const lifted = await pg.locator('#layerList .layer-row.lifted').count();
  await pg.mouse.up(); await pg.waitForTimeout(150);
  return lifted;
}
(async () => {
  const b = await chromium.launch();
  let { ctx, pg } = await studio(b);
  // three layers, a thick line on each, crossing in the middle
  await pg.fill('#size', '40').catch(() => {});
  await line(pg, 100, 200, 400, 200);
  await pg.click('#addLayer'); await pg.click('.swatch >> nth=3').catch(() => {}); await line(pg, 250, 80, 250, 330);
  await pg.click('#addLayer'); await pg.click('.swatch >> nth=5').catch(() => {}); await line(pg, 120, 100, 380, 300);
  let s = await state(pg);
  ok('Three layers, a line on each: the list reads 3, 2, 1 from the top', s.rows.join() === '3,2,1' && s.stack.join() === '1,2,3' && s.same, s);
  ok('Each row has a small picture as its handle', await pg.locator('#layerList .lgrip canvas.lpic').count() === 3);
  await pg.waitForTimeout(500);
  const drawn = await pg.evaluate(() => Array.prototype.map.call(document.querySelectorAll('#layerList .lpic'), c => { var d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, n = 0, i; for (i = 0; i < d.length; i += 4) if (Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2]) > 40) n++; return n; }));
  ok('Each small picture shows its layer\'s line', drawn.every(n => n > 8), drawn);
  const before = s.sum;
  if (SHOTS) await pg.screenshot({ path: SHOTS + '/layerdrag-1.png' });

  // drag the top layer (3) down to the bottom
  let lifted = await dragRow(pg, 3, 1);
  s = await state(pg);
  ok('While it is dragged the row is lifted', lifted === 1);
  ok('Dragged to the bottom: one step "order", the stack is 3, 1, 2', s.kinds.endsWith('s order') && s.stack.join() === '3,1,2' && s.rows.join() === '2,1,3', s.kinds + ' ' + s.stack);
  ok('The step names every layer, bottom first', JSON.stringify(s.log[s.log.length - 1].ids) === '[3,1,2]' && s.log[s.log.length - 1].t > 0, s.log[s.log.length - 1]);
  ok('The paper is the drawing drawn fresh, and it changed', s.same && s.sum !== before);
  ok('The layer dragged is the one chosen', s.chosen === 3);
  const moved = s.sum;
  if (SHOTS) await pg.screenshot({ path: SHOTS + '/layerdrag-2.png' });

  // Undo, Redo
  await pg.click('#undoBtn'); s = await state(pg);
  ok('Undo puts the stack back', s.stack.join() === '1,2,3' && s.rows.join() === '3,2,1' && s.same && s.sum === before && s.kinds.endsWith('order undo'), s.kinds);
  await pg.click('#redoBtn'); s = await state(pg);
  ok('Redo moves it again', s.stack.join() === '3,1,2' && s.same && s.sum === moved);

  // drag the bottom one (3) up one place
  await dragRow(pg, 3, 1);
  s = await state(pg);
  ok('Dragged up one place', s.stack.join() === '1,3,2' && s.rows.join() === '2,3,1' && s.same, s.stack);
  // a drag let go where it began keeps no step
  let n = s.log.length;
  const a = await mid(pg, grip(2));
  await pg.mouse.move(a.x, a.y); await pg.mouse.down(); await pg.mouse.move(a.x, a.y + 30); await pg.mouse.move(a.x, a.y + 60); await pg.mouse.move(a.x, a.y + 2); await pg.mouse.up();
  s = await state(pg);
  ok('A drag brought back to where it began keeps no step', s.log.length === n && s.rows.join() === '2,3,1' && s.chosen === 2, s.kinds);
  // a tap on the small picture only chooses
  await pg.click(grip(1)); s = await state(pg);
  ok('A tap on the small picture chooses the layer and keeps no step', s.log.length === n && s.chosen === 1);
  // the arrow keys
  await pg.focus(grip(1)); await pg.keyboard.press('ArrowUp'); s = await state(pg);
  ok('Arrow up on the handle moves the layer up one', s.stack.join() === '3,1,2' && s.log.length === n + 1 && s.same, s.stack);
  ok('The handle keeps the keyboard', await pg.evaluate(() => document.activeElement && document.activeElement.classList.contains('lgrip') && document.activeElement.parentNode.getAttribute('data-layer') === '1'));
  await pg.keyboard.press('ArrowDown'); await pg.keyboard.press('ArrowDown'); s = await state(pg);
  ok('Arrow down stops at the bottom', s.stack.join() === '1,3,2' && s.log.length === n + 2, s.stack);
  // Move up and Move down
  ok('At the bottom, Move down is greyed out', await pg.locator('#layerDown').isDisabled() && !(await pg.locator('#layerUp').isDisabled()));
  await pg.click('#layerUp'); await pg.click('#layerUp'); s = await state(pg);
  ok('Move up, twice: on top, and Move up is greyed out', s.stack.join() === '3,2,1' && await pg.locator('#layerUp').isDisabled() && s.same, s.stack);
  await pg.click('#layerDown'); s = await state(pg);
  ok('Move down', s.stack.join() === '3,1,2' && s.same);
  // Merge down follows the new order: layer 1 now lies on layer 3
  await pg.click('#mergeLayer'); s = await state(pg);
  const mg = s.log[s.log.length - 1];
  ok('Merge down lays the layer onto the one now below it', mg.k === 'merge' && mg.from === 1 && mg.layer === 3 && s.same && s.stack.join() === '3,2', mg);
  await pg.click('#undoBtn'); s = await state(pg);
  ok('Undo of that merge puts both back in the new order', s.stack.join() === '3,1,2' && s.same);
  // a new layer goes on top, a copy just above
  await pg.click(grip(3)); await pg.click('#dupLayer'); s = await state(pg);
  ok('A copy still sits just above its layer', s.stack.join() === '3,4,1,2' && s.same, s.stack);
  // drawing still lands on the layer chosen
  await line(pg, 60, 300, 300, 310); s = await state(pg);
  ok('A line drawn after all that is on the layer chosen', s.log[s.log.length - 1].k === 's' && s.log[s.log.length - 1].layer === 4 && s.same);
  const end = s.sum, id = s.id, endStack = s.stack.join();

  // a reload: the drawing opens as it was (quick opening from kept pictures)
  await pg.waitForTimeout(3200);
  await pg.close();
  ({ pg } = await studio(b, { ctx, id }));
  s = await state(pg);
  ok('Opened again: the same stack and the same picture', s.stack.join() === endStack && s.rows.join() === endStack.split(',').reverse().join() && s.same && s.sum === end, s.stack);
  await pg.click('#undoBtn'); await pg.click('#undoBtn'); s = await state(pg);
  ok('Opened again, two Undos take the line and the copy away', s.same && s.stack.join() === '3,1,2', s.stack);
  await pg.click('#undoBtn'); s = await state(pg);
  ok('... and a third undoes the last move', s.same && s.stack.join() === '3,2,1', s.stack);
  // the replay page ends on the same picture
  const rp = await ctx.newPage();
  await rp.goto(BASE + '/replay.html?id=' + id); await rp.waitForTimeout(1200);
  const rs = await rp.evaluate(async (want) => {
    function sum(c) { var d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, h = 2166136261, i; for (i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619); } return h >>> 0; }
    var d = await QA.store.get(want), cv = document.createElement("canvas"), pl = new QA.Player(d, cv), k, T = pl.duration();
    for (k = 1; k <= 30; k++) pl.seek(T * k / 30);
    var P = QA.renderFinal(d), c = document.createElement("canvas"); c.width = d.w; c.height = d.h; P.render(c.getContext("2d"));
    return sum(cv) === sum(c);
  }, id);
  ok('A replay of it, bit by bit, ends on the same picture', rs);
  await rp.close(); await pg.close(); await ctx.close();

  // a pretend finger, on a narrow screen where Layers is a button
  ({ ctx, pg } = await studio(b, { touch: true, small: true }));
  await pg.click('#layersBtn'); await pg.click('#addLayer'); await pg.waitForTimeout(500);
  const g2 = await mid(pg, grip(2)), r1 = await mid(pg, '#layerList .layer-row[data-layer="1"]');
  const cdp = await ctx.newCDPSession(pg);
  const pt = (x, y) => [{ x, y, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(g2.x, g2.y) });
  for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(g2.x, g2.y + (r1.y + 8 - g2.y) * i / 8) });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  s = await state(pg);
  ok('A finger drags a layer too (narrow screen)', s.stack.join() === '2,1' && s.kinds.endsWith('order') && s.same, s.kinds + ' ' + s.stack);
  if (SHOTS) await pg.screenshot({ path: SHOTS + '/layerdrag-3.png' });
  const tid = s.id;
  await pg.waitForTimeout(1500); await pg.close();

  // the switch off: no handle, no buttons, and the drawing still draws with its order
  ({ pg } = await studio(b, { ctx, id: tid, off: true }));
  ok('(the switch is off for this page)', await pg.evaluate(() => { QA.SWITCHES.layerdrag = false; return true; }));
  await pg.close();
  const off = await ctx.newPage();
  await off.route('**/js/core.js*', async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace('layerdrag: true,', 'layerdrag: false,') }); });
  await off.goto(BASE + '/studio.html?id=' + tid); await off.waitForTimeout(1500);
  s = await state(off);
  ok('Switch off: no handle and no Move buttons, and the drawing keeps its order', await off.locator('.lgrip').count() === 0 && !(await off.locator('#layerUp').isVisible()) && s.stack.join() === '2,1' && s.same, s.stack);
  await off.close(); await ctx.close();

  console.log(pass + ' passed, ' + fail + ' failed');
  await b.close(); process.exit(fail ? 1 : 0);
})();
