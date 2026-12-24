// A FADE BETWEEN TWO COLOURS (24 Dec 2026, the switch `fade2`), in the real studio by pretend mouse.
// Needs the site running on this computer (php -S 127.0.0.1:8791 -t public) and Playwright:  node tools/tests/fade2.js
// From is the brush's colour, To is chosen by a tap on To and then a colour: the brush keeps its own. One "fill"
// with g and c2, as the format always had. To nothing, Swap, round, the rubber, and the switch off.   (SHOTS=/folder)
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8791', SHOTS = process.env.SHOTS || '';
let pass = 0, fail = 0;
function ok(what, good, extra) { console.log((good ? 'PASS  ' : 'FAIL  ') + what + (extra !== undefined && !good ? '  (' + JSON.stringify(extra) + ')' : '')); good ? pass++ : fail++; }
async function studio(b, off) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => { console.log('PAGEERR', e.message); fail++; });
  if (off) await pg.route('**/js/core.js*', async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace('fade2: true,', 'fade2: false,') }); });
  await pg.goto(BASE + '/studio.html');
  await pg.waitForTimeout(600);
  if (await pg.locator('#newDlg').evaluate(d => d.open).catch(() => false)) await pg.click('#newStart');
  await pg.waitForTimeout(500);
  return { ctx, pg };
}
async function state(pg, dots) {
  await pg.waitForTimeout(1300);            // the save
  return pg.evaluate(async (dots) => {
    function sum(c) { var d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, h = 2166136261, i; for (i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619); } return h >>> 0; }
    var id = new URLSearchParams(location.search).get("id"), d = await QA.store.get(id);
    var P = QA.renderFinal(d), c = document.createElement("canvas"), ink = document.createElement("canvas"), x;
    c.width = ink.width = d.w; c.height = ink.height = d.h; P.render(c.getContext("2d")); x = ink.getContext("2d"); P.renderInk(x);
    var px = (dots || []).map(function (q) { return Array.prototype.slice.call(x.getImageData(q[0], q[1], 1, 1).data); });
    P.free();
    await new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); });
    return { log: d.log, w: d.w, h: d.h, same: sum(c) === sum(document.getElementById("view")), px: px };
  }, dots);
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
const tool = (pg, t) => pg.evaluate((t) => { document.querySelector('.tool[data-tool="' + t + '"]').click(); }, t);
const colour = (pg, c) => pg.evaluate((c) => { var e = document.getElementById('customColour'); e.value = c; e.dispatchEvent(new Event('input', { bubbles: true })); }, c);
const dot = (pg, id) => pg.evaluate((id) => { var e = document.getElementById(id), m = /(\d+), (\d+), (\d+)/.exec(e.style.background || ''); return e.classList.contains('none') ? 'none' : m ? [+m[1], +m[2], +m[3]].join(',') : ''; }, id);
const cap = (pg) => pg.locator('#areaCap').textContent();
const near = (p, r, g, b) => p[3] > 240 && Math.abs(p[0] - r) < 28 && Math.abs(p[1] - g) < 28 && Math.abs(p[2] - b) < 28;
(async () => {
  const b = await chromium.launch();
  let { ctx, pg } = await studio(b), s, op;
  await tool(pg, 'ink'); await colour(pg, '#d01010');
  await pg.click('#areaBtn'); await pg.click('#areaAll'); await pg.click('#areaFade');
  ok('Fade shows From and To, and the old tick box is gone', await pg.locator('#fadeFrom').isVisible() && await pg.locator('#fadeInto').isVisible() && !(await pg.locator('#fadeToSet').isVisible()));
  ok('From is the brush colour and To is nothing to begin with', await dot(pg, 'fadeFromDot') === '208,16,16' && await dot(pg, 'fadeIntoDot') === 'none' && await pg.locator('#fadeNone').isDisabled() && await pg.locator('#fadeSwap').isDisabled());
  await pg.click('#fadeInto');
  ok('A tap on To asks for a colour', /tap the colour it should end with/.test(await cap(pg)) && await pg.locator('#fadeInto').getAttribute('aria-pressed') === 'true', await cap(pg));
  await colour(pg, '#1030d0');
  ok('The colour tapped goes to To, and the brush keeps its own', await dot(pg, 'fadeIntoDot') === '16,48,208' && await dot(pg, 'fadeFromDot') === '208,16,16');
  if (SHOTS) await pg.screenshot({ path: SHOTS + '/fade2-1.png' });
  const w = await pg.evaluate(() => document.getElementById('view').width), h = await pg.evaluate(() => document.getElementById('view').height);
  const y = Math.round(h / 2), xa = Math.round(w * 0.1), xb = Math.round(w * 0.9), xm = Math.round(w / 2);
  await drag(pg, xa, y, xb, y);
  s = await state(pg, [[xa - 20, y + 40], [xb + 20, y + 40], [xm, y + 40]]); op = s.log[s.log.length - 1];
  ok('One "fill" with g, the brush colour and c2', op.k === 'fill' && op.g && op.g[0] === 1 && op.color === '#d01010' && op.c2 === '#1030d0', op);
  ok('Red where the drag began, blue where it ended, both in the middle, and the paper equals the drawing drawn fresh', near(s.px[0], 208, 16, 16) && near(s.px[1], 16, 48, 208) && s.px[2][0] > 70 && s.px[2][0] < 150 && s.px[2][2] > 70 && s.px[2][2] < 150 && s.px[2][3] > 240 && s.same, s.px);
  if (SHOTS) await pg.screenshot({ path: SHOTS + '/fade2-2.png' });
  // again: To is remembered, Swap turns them round
  await pg.click('#areaAll'); await pg.click('#areaFade');
  ok('To is remembered for the next fade, and From is chosen again', await dot(pg, 'fadeIntoDot') === '16,48,208' && await pg.locator('#fadeFrom').getAttribute('aria-pressed') === 'true');
  await pg.click('#fadeSwap');
  ok('Swap turns the two round', await dot(pg, 'fadeFromDot') === '16,48,208' && await dot(pg, 'fadeIntoDot') === '208,16,16');
  await colour(pg, '#10a030');
  ok('With From chosen a colour goes to the brush, and To stays', await dot(pg, 'fadeFromDot') === '16,160,48' && await dot(pg, 'fadeIntoDot') === '208,16,16');
  await pg.selectOption('#fadeKind', '2');
  await drag(pg, xm, y, xm + Math.round(w * 0.3), y);
  s = await state(pg, [[xm, y], [10, 10]]); op = s.log[s.log.length - 1];
  ok('A round fade: green in the middle, red far out', op.g[0] === 2 && op.color === '#10a030' && op.c2 === '#d01010' && near(s.px[0], 16, 160, 48) && near(s.px[1], 208, 16, 16) && s.same, s.px);
  // To nothing
  await pg.click('#areaAll'); await pg.click('#areaFade'); await pg.click('#fadeNone');
  ok('To nothing: the plain fade', await dot(pg, 'fadeIntoDot') === 'none' && /fades away/.test(await cap(pg)));
  await pg.evaluate(() => document.getElementById('undoBtn') && 0);
  await pg.selectOption('#fadeKind', '1');
  await drag(pg, xa, y, xb, y);
  s = await state(pg, []); op = s.log[s.log.length - 1];
  ok('A fade to nothing carries no second colour', op.k === 'fill' && op.g && op.c2 === undefined && s.same, op);
  // the rubber
  await pg.click('#areaAll'); await pg.click('#areaFade'); await pg.click('#fadeInto'); await colour(pg, '#1030d0');
  await pg.click('#areaCancel'); await pg.click('#areaBtn');
  await pg.click('#areaLoop');
  const p = [[xa, y - 200], [xb, y - 200], [xb, y + 200], [xa, y + 200], [xa, y - 200]];
  let q = await at(pg, p[0][0], p[0][1]); await pg.mouse.move(q[0], q[1]); await pg.mouse.down();
  for (let i = 1; i < p.length; i++) { q = await at(pg, p[i][0], p[i][1]); await pg.mouse.move(q[0], q[1], { steps: 6 }); }
  await pg.mouse.up(); await pg.waitForTimeout(200);
  await tool(pg, 'eraser'); await pg.click('#areaFade'); await pg.waitForTimeout(100);
  ok('With the rubber there are no colours to choose', !(await pg.locator('#fadeTwo').isVisible()) && await pg.locator('#fadeKind').isVisible());
  await drag(pg, xa, y, xb, y);
  s = await state(pg, []); op = s.log[s.log.length - 1];
  ok('A fade with the rubber rubs out, with no second colour', op.k === 'fill' && op.tool === 'eraser' && op.g && op.c2 === undefined && s.same, op);
  await pg.click('#areaCancel');
  await tool(pg, 'ink'); await colour(pg, '#222222');
  ok('Outside a fade a colour goes to the brush as ever', await pg.evaluate(() => document.getElementById('customColour').value) === '#222222');
  await ctx.close();

  // the switch off: the tick box as before
  ({ ctx, pg } = await studio(b, true));
  await tool(pg, 'ink'); await colour(pg, '#d01010'); await colour(pg, '#1030d0');
  await pg.click('#areaBtn'); await pg.click('#areaAll'); await pg.click('#areaFade');
  ok('Switch off: Into my last colour, and no From or To', await pg.locator('#fadeToSet').isVisible() && !(await pg.locator('#fadeTwo').isVisible()));
  await pg.check('#fadeTo');
  const w2 = await pg.evaluate(() => document.getElementById('view').width), h2 = await pg.evaluate(() => document.getElementById('view').height);
  await drag(pg, Math.round(w2 * 0.1), Math.round(h2 / 2), Math.round(w2 * 0.9), Math.round(h2 / 2));
  s = await state(pg, []); op = s.log[s.log.length - 1];
  ok('Switch off: the fade goes into the last colour, as before', op.k === 'fill' && op.color === '#1030d0' && op.c2 === '#d01010' && s.same, op);
  await ctx.close();

  console.log(pass + ' passed, ' + fail + ' failed');
  await b.close(); process.exit(fail ? 1 : 0);
})();
