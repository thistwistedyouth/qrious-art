// Areas, the second walk: the usual way of working (lines on a layer above, colour on the layer below), a pretend
// finger, Mirror, a pretend slow device, and what a copy of the site from BEFORE areas makes of such a drawing.
// Needs the site running on this computer and Playwright:  node tools/tests/areas-more.js
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://127.0.0.1:8791';
const WAS = fs.readFileSync(__dirname + '/engine-was.js', 'utf8');     // the engine as it was live on 21 Dec 2026
let pass = 0, fail = 0;
function ok(what, good, extra) { console.log((good ? 'PASS  ' : 'FAIL  ') + what + (extra !== undefined ? '  (' + extra + ')' : '')); good ? pass++ : fail++; }
async function studio(b, touch) {
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1, hasTouch: !!touch });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => { console.log('PAGEERR', e.message); fail++; });
  await pg.goto(BASE + '/studio.html');
  await pg.waitForTimeout(600);
  if (await pg.locator('#newDlg').evaluate(d => d.open).catch(() => false)) await pg.click('#newStart');
  await pg.waitForTimeout(500);
  return { ctx, pg };
}
async function state(pg, dots, layer) {
  await pg.waitForTimeout(1300);
  return pg.evaluate(async ([dots, layer]) => {
    function sum(c) { var d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, h = 2166136261, i; for (i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619); } return h >>> 0; }
    var id = new URLSearchParams(location.search).get("id"), d = await QA.store.get(id);
    var P = QA.renderFinal(d), c = document.createElement("canvas"), ink = document.createElement("canvas"), x;
    c.width = ink.width = d.w; c.height = ink.height = d.h; P.render(c.getContext("2d")); x = ink.getContext("2d");
    if (layer && P.layer(layer)) x.drawImage(P.layer(layer).canvas, 0, 0); else P.renderInk(x);
    var px = (dots || []).map(function (q) { return Array.prototype.slice.call(x.getImageData(q[0], q[1], 1, 1).data); });
    P.free();
    await new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); });
    return { doc: d, log: d.log, same: sum(c) === sum(document.getElementById("view")), px: px };
  }, [dots, layer]);
}
async function at(pg, x, y) {
  const box = await pg.locator('#view').boundingBox(), w = await pg.evaluate(() => document.getElementById('view').width);
  return [box.x + x * box.width / w, box.y + y * box.width / w];
}
async function drag(pg, x0, y0, x1, y1) {
  const a = await at(pg, x0, y0), b = await at(pg, x1, y1);
  await pg.mouse.move(a[0], a[1]); await pg.mouse.down();
  for (let i = 1; i <= 12; i++) await pg.mouse.move(a[0] + (b[0] - a[0]) * i / 12, a[1] + (b[1] - a[1]) * i / 12);
  await pg.mouse.up();
}
async function tap(pg, x, y) { const p = await at(pg, x, y); await pg.mouse.move(p[0], p[1]); await pg.mouse.down(); await pg.mouse.up(); await pg.waitForTimeout(200); }
const tool = (pg, t) => pg.evaluate((t) => { document.querySelector('.tool[data-tool="' + t + '"]').click(); }, t);
const colour = (pg, c) => pg.evaluate((c) => { var e = document.getElementById('customColour'); e.value = c; e.dispatchEvent(new Event('input', { bubbles: true })); }, c);
const red = (p) => p[3] > 200 && p[0] > 180 && p[1] < 90 && p[2] < 90;
const bare = (p) => p[3] < 10;

(async () => {
  const b = await chromium.launch();
  let { ctx, pg } = await studio(b);
  // ---- lines on the layer above, colour on the layer below
  await pg.click('#addLayer'); await pg.waitForTimeout(200);
  await tool(pg, 'ink'); await pg.selectOption('#neat', 'oval'); await drag(pg, 300, 250, 800, 650); await pg.selectOption('#neat', '');
  let s = await state(pg);
  const top = s.log[s.log.length - 1].layer;
  ok('The oval is on the new layer, above the first', top !== 1, 'layer ' + top);
  await pg.locator('.lname').last().click(); await pg.waitForTimeout(150);          // the first layer is at the bottom of the list
  await pg.click('#areaBtn'); await tap(pg, 550, 450);
  await colour(pg, '#e02020'); await pg.click('#areaFill');
  s = await state(pg, [[550, 450], [302, 450], [303, 450], [296, 450], [100, 100]], 1);
  let op = s.log[s.log.length - 1];
  ok('The fill is on the first layer, under the lines, and found from the lines on the layer above', op.k === 'fill' && op.layer === 1 && op.un === 1 && red(s.px[0]) && bare(s.px[4]) && s.same);
  ok('It runs a little way under the line (no rim), and stops there', s.px[1][3] > 230 && red(s.px[2]) && bare(s.px[3]), JSON.stringify(s.px.slice(1, 4).map(p => p[3])));
  // "This layer only": the first layer has only the red, so a tap on the red chooses the red alone
  await pg.check('#areaOne'); await tap(pg, 550, 450);
  await tool(pg, 'eraser'); await pg.click('#areaFill');
  s = await state(pg, [[550, 450]], 1);
  ok('This layer only: the red is chosen by itself, and Fill with the rubber takes it off', bare(s.px[0]) && s.same);
  await pg.click('#undoBtn'); await pg.uncheck('#areaOne');
  // ---- Mirror, painting inside
  await tap(pg, 550, 450); await pg.click('#areaKeep');
  await tool(pg, 'ink'); await colour(pg, '#103090'); await pg.check('#mirror');
  await drag(pg, 100, 400, 500, 430);
  s = await state(pg, [[150, 405], [1450, 405], [450, 426], [1150, 426]], 1); op = s.log[s.log.length - 1];
  ok('With Mirror, the half of the stroke inside the area is laid and the mirrored half, which falls outside it, is not', op.mirror === 1 && op.ar > 0 && bare(s.px[0]) && bare(s.px[1]) && !red(s.px[2]) && !bare(s.px[2]) && bare(s.px[3]) && s.same, JSON.stringify(s.px));
  await pg.uncheck('#mirror');
  // a neat shape, filled, while painting inside: only the part inside the area
  await pg.selectOption('#neat', 'rect'); await pg.check('#neatFill'); await colour(pg, '#f0c020');
  await drag(pg, 200, 500, 500, 620);
  s = await state(pg, [[230, 560], [450, 560]], 1); op = s.log[s.log.length - 1];
  ok('A filled box drawn while painting inside is cut to the area', op.k === 'fill' && bare(s.px[0]) && s.px[1][0] > 200 && s.px[1][1] > 150 && s.px[1][2] < 90 && s.same, JSON.stringify(s.px));
  await pg.uncheck('#neatFill'); await pg.selectOption('#neat', '');
  await pg.click('#areaCancel');
  const made = s.doc;
  await ctx.close();

  // ---- a copy of the site from before areas: the drawing still opens and plays, the fills left out
  const old = await b.newPage();
  let oldErr = 0; old.on('pageerror', e => { console.log('PAGEERR old', e.message); oldErr++; });
  await old.route('**/js/engine.js*', r => r.fulfill({ contentType: 'text/javascript', body: WAS }));
  await old.goto(BASE + '/replay.html');
  const o = await old.evaluate((d) => {
    var P = QA.renderFinal(d), c = document.createElement("canvas"); c.width = d.w; c.height = d.h;
    var x = c.getContext("2d"); P.renderInk(x);
    var mid = x.getImageData(550, 330, 1, 1).data[3], line = x.getImageData(300, 450, 1, 1).data[3], n = P.active.length;
    for (var i = 0; i < 6; i++) P.apply({ k: "undo" });
    for (i = 0; i < 6; i++) P.apply({ k: "redo" });
    P.free();
    return { mid: mid, line: line, n: n };
  }, made);
  ok('The engine from before areas still draws the drawing, leaves the fills out, and does not stumble', !oldErr && o.line > 200 && o.mid < 10, JSON.stringify(o));
  await old.close();

  // ---- a pretend finger, on a pretend slow device
  ({ ctx, pg } = await studio(b, true));
  await tool(pg, 'ink'); await pg.selectOption('#neat', 'rect');
  const cdp = await ctx.newCDPSession(pg);
  const T = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: p[0], y: p[1], id: 1 }] });
  let p0 = await at(pg, 300, 300), p1 = await at(pg, 700, 600);
  await T('touchStart', p0); for (let k = 1; k <= 8; k++) { await T('touchMove', [p0[0] + (p1[0] - p0[0]) * k / 8, p0[1] + (p1[1] - p0[1]) * k / 8]); await pg.waitForTimeout(16); } await T('touchEnd');
  await pg.selectOption('#neat', '');
  await pg.locator('#areaBtn').tap();
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  p0 = await at(pg, 500, 450);
  const t0 = Date.now();
  await T('touchStart', p0); await T('touchEnd');
  await pg.waitForFunction(() => !document.getElementById('areaFill').disabled, null, { timeout: 8000 }).catch(() => {});
  const took = Date.now() - t0;
  ok('A finger tap chooses the area; on a device four times slower it lit up in ' + took + ' ms', !(await pg.locator('#areaFill').isDisabled()) && took < 1500);
  const t1 = Date.now();
  await pg.locator('#areaFill').tap();
  await pg.waitForFunction(() => /Filled/.test(document.getElementById('areaCap').textContent), null, { timeout: 8000 }).catch(() => {});
  const took2 = Date.now() - t1;
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  s = await state(pg, [[500, 450]]);
  ok('Fill by finger laid one step, in ' + took2 + ' ms on the slow device', s.log.length === 2 && s.log[1].k === 'fill' && !bare(s.px[0]) && s.same && took2 < 1500);
  // held still, a finger must not pick up a colour while an area is being chosen
  p0 = await at(pg, 900, 200);
  await T('touchStart', p0); await pg.waitForTimeout(800); await T('touchEnd'); await pg.waitForTimeout(200);
  ok('A finger held still while choosing an area chooses one (it does not pick up a colour)', !(await pg.locator('#areaFill').isDisabled()), await pg.locator('#areaCap').textContent());
  await ctx.close();
  console.log(fail ? 'FAILED ' + fail + ' of ' + (pass + fail) : 'all ' + pass + ' passed');
  await b.close();
  process.exit(fail ? 1 : 0);
})();
