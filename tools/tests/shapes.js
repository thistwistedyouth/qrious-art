// (Kept in the project since 21 Dec 2026. Needs the site running on this computer and Playwright:  node tools/tests/shapes.js)
// The line and shape tools and Perspective, in the real studio, by pretend mouse and pretend finger.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8791';
let pass = 0, fail = 0;
function ok(what, good, extra) { console.log((good ? 'PASS  ' : 'FAIL  ') + what + (extra ? '  (' + extra + ')' : '')); good ? pass++ : fail++; }
async function studio(b, touch) {
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: !!touch, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => { console.log('PAGEERR', e.message); fail++; });
  await pg.goto(BASE + '/studio.html');
  await pg.waitForTimeout(600);
  if (await pg.locator('#newDlg').evaluate(d => d.open).catch(() => false)) await pg.click('#newStart');
  await pg.waitForTimeout(500);
  return { ctx, pg };
}
// what the studio holds: the drawing as saved on the device, and whether the paper equals the drawing drawn fresh
async function state(pg) {
  await pg.waitForTimeout(1300);            // the save
  return pg.evaluate(async () => {
    function sum(c) { var d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, h = 2166136261, i; for (i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619); } return h >>> 0; }
    var id = new URLSearchParams(location.search).get("id"), d = await QA.store.get(id);
    var P = QA.renderFinal(d), c = document.createElement("canvas"); c.width = d.w; c.height = d.h; P.render(c.getContext("2d")); P.free();
    await new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); });
    return { log: d.log, same: sum(c) === sum(document.getElementById("view")) };
  });
}
async function drag(pg, x0, y0, x1, y1) {
  const box = await pg.locator('#view').boundingBox();
  await pg.mouse.move(box.x + x0, box.y + y0); await pg.mouse.down();
  for (let i = 1; i <= 10; i++) await pg.mouse.move(box.x + x0 + (x1 - x0) * i / 10, box.y + y0 + (y1 - y0) * i / 10);
  const look = await pg.evaluate(() => !document.getElementById('poseOver').hidden);
  await pg.mouse.up();
  return look;
}
function straight(p) {            // are the points of a stroke all on the line between its ends?
  const x0 = p[0], y0 = p[1], x1 = p[p.length - 5], y1 = p[p.length - 4], L = Math.hypot(x1 - x0, y1 - y0) || 1; let worst = 0;
  for (let i = 0; i < p.length; i += 5) worst = Math.max(worst, Math.abs((p[i] - x0) * (y1 - y0) - (p[i + 1] - y0) * (x1 - x0)) / L);
  return worst;
}
(async () => {
  const b = await chromium.launch();
  let { ctx, pg } = await studio(b);
  ok('The Draw choice is on the strip, on Freehand, and Even is out of sight', await pg.locator('#neat').inputValue() === '' && !(await pg.locator('#neatEvenSet').isVisible()));
  // a freehand line first: nothing has changed for it
  await drag(pg, 80, 60, 200, 90);
  let s = await state(pg);
  ok('Freehand still draws a line by hand (no sh)', s.log.length === 1 && s.log[0].k === 's' && !s.log[0].sh && s.same);
  // straight line
  await pg.selectOption('#neat', 'line');
  ok('Even shows once a shape is chosen', await pg.locator('#neatEvenSet').isVisible());
  let look = await drag(pg, 100, 120, 420, 260);
  s = await state(pg); let op = s.log[s.log.length - 1];
  ok('While dragging, a look of the line shows over the paper', look);
  ok('Straight line: one more step, an ordinary stroke with sh kind 1', s.log.length === 2 && op.k === 's' && op.sh && op.sh[0] === 1 && op.tool === 'pencil', JSON.stringify(op.sh));
  ok('Its points are on a straight line (worst ' + straight(op.p).toFixed(2) + ' tenths of a dot off)', straight(op.p) <= 1.5);
  ok('The paper equals the drawing drawn fresh from its file', s.same);
  ok('The look is gone after the lift', await pg.evaluate(() => document.getElementById('poseOver').hidden));
  // box, oval, triangle with other brushes
  for (const [shape, tool, kind] of [['rect', 'ink', 2], ['oval', 'water', 3], ['tri', 'pencil', 4]]) {
    await pg.selectOption('#neat', shape);
    await pg.evaluate((t) => { var bt = document.querySelector('.tool[data-tool="' + t + '"]'); if (bt) bt.click(); }, tool);
    await drag(pg, 150, 150, 380, 330);
    s = await state(pg); op = s.log[s.log.length - 1];
    const p = op.p, shut = Math.hypot(p[0] - p[p.length - 5], p[1] - p[p.length - 4]) < 2;
    ok(shape + ' with ' + op.tool + ': a stroke with sh kind ' + kind + ', closed, and the paper equals the file', op.k === 's' && op.sh[0] === kind && shut && s.same, (p.length / 5) + ' points');
  }
  // Even: a square
  await pg.selectOption('#neat', 'rect'); await pg.check('#neatEven');
  await drag(pg, 420, 100, 560, 190);
  s = await state(pg); op = s.log[s.log.length - 1];
  ok('Even makes the box a square', Math.abs(Math.abs(op.sh[3] - op.sh[1]) - Math.abs(op.sh[4] - op.sh[2])) <= 1, JSON.stringify(op.sh));
  await pg.selectOption('#neat', 'line');
  await drag(pg, 420, 300, 560, 318);
  s = await state(pg); op = s.log[s.log.length - 1];
  ok('Even makes a nearly level line level', Math.abs(op.sh[4] - op.sh[2]) <= 1, JSON.stringify(op.sh));
  await pg.uncheck('#neatEven');
  // mirror
  await pg.check('#mirror'); await pg.selectOption('#neat', 'oval');
  await drag(pg, 60, 380, 160, 440);
  s = await state(pg); op = s.log[s.log.length - 1];
  ok('With Mirror on the shape carries mirror, and the paper equals the file', op.mirror === 1 && s.same);
  await pg.uncheck('#mirror');
  // a tap lays nothing
  const n0 = s.log.length;
  const vb = await pg.locator('#view').boundingBox();
  await pg.mouse.click(vb.x + 300, vb.y + 420);
  s = await state(pg);
  ok('A tap without a drag lays nothing', s.log.length === n0);
  // undo takes the whole shape in one go
  await pg.click('#undoBtn'); s = await state(pg);
  ok('One Undo takes the whole shape away', s.log[s.log.length - 1].k === 'undo' && s.same);
  await pg.click('#redoBtn');
  // the rubber in a straight line
  await pg.selectOption('#neat', 'line');
  await pg.evaluate(() => document.querySelector('.tool[data-tool="eraser"]').click());
  await drag(pg, 120, 200, 420, 200);
  s = await state(pg); op = s.log[s.log.length - 1];
  ok('The rubber rubs out in a straight line too', op.tool === 'eraser' && op.sh[0] === 1 && s.same);
  if (process.env.SHOTS) await pg.screenshot({ path: process.env.SHOTS + '/shapes1.png' });
  // PERSPECTIVE: a square on a layer of its own, then Warp, Perspective, a corner dragged
  await pg.evaluate(() => document.querySelector('.tool[data-tool="ink"]').click());
  if (await pg.locator('#layersBtn').isVisible()) await pg.click('#layersBtn'); await pg.click('#addLayer');
  await pg.selectOption('#neat', 'rect'); await pg.check('#neatEven');
  await drag(pg, 620, 120, 800, 300);
  await pg.selectOption('#neat', 'oval');
  await drag(pg, 650, 150, 770, 270);
  await pg.click('#warpLayer'); await pg.waitForTimeout(300);
  ok('Warp shows nine handles', (await pg.evaluate(() => QA.poseHandles().length)) === 9);
  await pg.click('#posePersp'); await pg.waitForTimeout(200);
  let hs = await pg.evaluate(() => QA.poseHandles());
  ok('Perspective shows four corner handles', hs.length === 4, await pg.locator('#poseCap').textContent());
  const st = await pg.locator('#stage').boundingBox();
  // top right corner down and left, bottom right corner up and left: the right side becomes the far side
  for (const [i, dx, dy] of [[1, -50, 45], [3, -50, -45]]) {
    hs = await pg.evaluate(() => QA.poseHandles());
    await pg.mouse.move(st.x + hs[i].x, st.y + hs[i].y); await pg.mouse.down();
    for (let k = 1; k <= 6; k++) await pg.mouse.move(st.x + hs[i].x + dx * k / 6, st.y + hs[i].y + dy * k / 6);
    await pg.mouse.up(); await pg.waitForTimeout(150);
  }
  if (process.env.SHOTS) await pg.screenshot({ path: process.env.SHOTS + '/persp-during.png' });
  await pg.click('#poseDone');
  s = await state(pg); op = s.log[s.log.length - 1];
  ok('Done writes one ordinary warp step (box and 18 numbers)', op.k === 'shape' && Array.isArray(op.box) && op.w.length === 18, JSON.stringify(op.w));
  if (op.w) {
    const w = op.w, P = i => [w[i * 2], w[i * 2 + 1]];
    const off = (a, m, c) => { const A = P(a), M = P(m), C = P(c), L = Math.hypot(C[0] - A[0], C[1] - A[1]); return Math.abs((M[0] - A[0]) * (C[1] - A[1]) - (M[1] - A[1]) * (C[0] - A[0])) / L; };
    const worst = Math.max(off(0, 1, 2), off(6, 7, 8), off(0, 3, 6), off(2, 5, 8));
    ok('All four sides stay straight (worst ' + worst.toFixed(2) + ' tenths of a dot)', worst <= 1.5);
    const top = P(1)[0] - P(0)[0], rest = P(2)[0] - P(1)[0];
    ok('The far half is shorter than the near half (it leans away)', rest < top, 'near ' + top + ', far ' + rest);
  }
  ok('The paper equals the drawing drawn fresh from its file', s.same);
  if (process.env.SHOTS) await pg.screenshot({ path: process.env.SHOTS + '/persp-after.png' });
  await pg.click('#undoBtn'); s = await state(pg);
  ok('Undo puts the square back', s.same);
  await ctx.close();
  // a pretend finger
  ({ ctx, pg } = await studio(b, true));
  await pg.selectOption('#neat', 'line');
  const cdp = await ctx.newCDPSession(pg);
  const vb2 = await pg.locator('#view').boundingBox();
  const T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: vb2.x + x, y: vb2.y + y, id: 1 }] });
  await T('touchStart', 100, 100); await pg.waitForTimeout(700);        // held still: must not pick up a colour
  for (let k = 1; k <= 8; k++) { await T('touchMove', 100 + k * 30, 100 + k * 12); await pg.waitForTimeout(16); }
  await T('touchEnd');
  s = await state(pg);
  ok('A finger held still, then dragged, draws the line (no colour is picked up)', s.log.length === 1 && s.log[0].sh && s.log[0].sh[0] === 1 && s.same, s.log.length + ' steps');
  await ctx.close();
  // the switches off
  const c3 = await b.newContext({ viewport: { width: 1180, height: 820 } });
  const p3 = await c3.newPage();
  await p3.addInitScript(() => { Object.defineProperty(window, 'QA', { configurable: true, set(v) { Object.defineProperty(window, 'QA', { value: v, writable: true, configurable: true }); }, get() { return undefined; } }); });
  await p3.route('**/js/core.js*', async r => { const res = await r.fetch(); let body = await res.text(); body = body.replace('neat: true,', 'neat: false,').replace('persp: true,', 'persp: false,'); r.fulfill({ response: res, body }); });
  await p3.goto(BASE + '/studio.html'); await p3.waitForTimeout(700);
  ok('Switched off, Draw and Perspective are out of sight', !(await p3.locator('#neat').isVisible()) && !(await p3.locator('#posePersp').isVisible()));
  await c3.close();
  console.log(fail ? 'FAILED ' + fail + ' of ' + (pass + fail) : 'all ' + pass + ' passed');
  await b.close();
})();
