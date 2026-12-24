// Areas in the real studio, by pretend mouse: Tap inside lines, Fill, Fade, Paint inside, Outside instead, Draw
// round it, Whole page, filled shapes, the extra shapes, a line by hand staying as drawn, the shades and used colours.
// Needs the site running on this computer (php -S 127.0.0.1:8791 -t public) and Playwright:  node tools/tests/areas.js
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8791';
let pass = 0, fail = 0;
function ok(what, good, extra) { console.log((good ? 'PASS  ' : 'FAIL  ') + what + (extra !== undefined ? '  (' + extra + ')' : '')); good ? pass++ : fail++; }
async function studio(b) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => { console.log('PAGEERR', e.message); fail++; });
  await pg.goto(BASE + '/studio.html');
  await pg.waitForTimeout(600);
  if (await pg.locator('#newDlg').evaluate(d => d.open).catch(() => false)) await pg.click('#newStart');
  await pg.waitForTimeout(500);
  return { ctx, pg };
}
// The drawing as saved on the device; whether the paper equals the drawing drawn fresh from its file; and the
// colour of some dots of the fresh picture with no paper under it ([x, y] in the drawing's own dots).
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
    return { log: d.log, areas: Object.keys(d.areas || {}).length, same: sum(c) === sum(document.getElementById("view")), px: px, bytes: JSON.stringify(d.areas || {}).length };
  }, dots);
}
// a place in the drawing's own dots, as a place on the screen
async function at(pg, x, y) {
  const box = await pg.locator('#view').boundingBox(), w = await pg.evaluate(() => document.getElementById('view').width);
  return [box.x + x * box.width / w, box.y + y * box.width / w];
}
async function drag(pg, x0, y0, x1, y1, mid, hold) {
  const a = await at(pg, x0, y0), b = await at(pg, x1, y1);
  await pg.mouse.move(a[0], a[1]); await pg.mouse.down();
  for (let i = 1; i <= 12; i++) await pg.mouse.move(a[0] + (b[0] - a[0]) * i / 12, a[1] + (b[1] - a[1]) * i / 12);
  let out; if (mid) out = await mid();
  if (hold) await pg.waitForTimeout(hold);
  await pg.mouse.up();
  return out;
}
async function path(pg, pts) {
  let p = await at(pg, pts[0][0], pts[0][1]);
  await pg.mouse.move(p[0], p[1]); await pg.mouse.down();
  for (let i = 1; i < pts.length; i++) { p = await at(pg, pts[i][0], pts[i][1]); await pg.mouse.move(p[0], p[1], { steps: 6 }); }
  await pg.mouse.up();
}
// A wavy line by hand. Its end is either held still for 0.9 s, or drawn very slowly: a dot every 0.2 s for 3 s.
async function wavy(pg, down, slow) {
  const a0 = await at(pg, 100, 1120 + down), a1 = await at(pg, 500, 1150 + down);
  await pg.mouse.move(a0[0], a0[1]); await pg.mouse.down();
  for (let i = 1; i <= 10; i++) await pg.mouse.move(a0[0] + (a1[0] - a0[0]) * i / 10, a0[1] + (a1[1] - a0[1]) * i / 10 + (i % 2 ? 8 : -8));
  if (slow) for (let i = 1; i <= 15; i++) { await pg.mouse.move(a1[0] + i, a1[1] + (i % 2 ? 1 : -1)); await pg.waitForTimeout(200); }
  else await pg.waitForTimeout(900);
  await pg.mouse.up();
}
async function tap(pg, x, y) { const p = await at(pg, x, y); await pg.mouse.move(p[0], p[1]); await pg.mouse.down(); await pg.mouse.up(); await pg.waitForTimeout(150); }
const tool = (pg, t) => pg.evaluate((t) => { document.querySelector('.tool[data-tool="' + t + '"]').click(); }, t);
const colour = (pg, c) => pg.evaluate((c) => { var e = document.getElementById('customColour'); e.value = c; e.dispatchEvent(new Event('input', { bubbles: true })); }, c);
const viewDot = (pg, x, y) => pg.evaluate(([x, y]) => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(Array.prototype.slice.call(document.getElementById('view').getContext('2d').getImageData(x, y, 1, 1).data))))), [x, y]);
const red = (p) => p[3] > 200 && p[0] > 180 && p[1] < 90 && p[2] < 90;
const dark = (p) => p[3] > 150 && p[0] + p[1] + p[2] < 240;
const bare = (p) => p[3] < 10;
const cap = (pg) => pg.locator('#areaCap').textContent();

(async () => {
  const b = await chromium.launch();
  let { ctx, pg } = await studio(b);
  ok('The Area button is on the strip and its bar is out of sight', await pg.locator('#areaBtn').isVisible() && !(await pg.locator('#areaBar').isVisible()));
  // an ink box to colour in, and an ink line outside it
  await tool(pg, 'ink');
  await pg.selectOption('#neat', 'rect'); await drag(pg, 300, 300, 700, 600);
  await pg.selectOption('#neat', '');     await drag(pg, 100, 500, 250, 500);
  let s = await state(pg);
  ok('A box and a line are drawn (two strokes)', s.log.length === 2 && s.same);

  // ---- Tap inside lines, then Fill
  await pg.click('#areaBtn');
  ok('Area opens its bar, on Tap inside lines, with Fill waiting', await pg.locator('#areaBar').isVisible() && await pg.locator('#areaTap').getAttribute('aria-pressed') === 'true' && await pg.locator('#areaFill').isDisabled());
  await tap(pg, 500, 450);
  s = await state(pg);
  ok('A tap inside lights the area up and lays nothing', s.log.length === 2 && !(await pg.locator('#poseOver').isHidden()) && !(await pg.locator('#areaFill').isDisabled()), await cap(pg));
  await colour(pg, '#e02020');
  await pg.click('#areaFill');
  s = await state(pg, [[500, 450], [200, 200], [300, 450], [320, 450], [710, 450], [304, 450], [305, 450], [306, 450], [307, 450]]);
  let op = s.log[s.log.length - 1];
  ok('Fill is one step: a "fill" on an area, laid under the lines', s.log.length === 3 && op.k === 'fill' && op.ar > 0 && op.un === 1 && op.tool === 'ink' && op.color === '#e02020', JSON.stringify(Object.assign({}, op, { t: 0 })));
  ok('Inside the box is red, outside is bare, and the line is still dark', red(s.px[0]) && bare(s.px[1]) && dark(s.px[2]) && red(s.px[3]) && bare(s.px[4]), JSON.stringify(s.px.slice(0, 5)));
  ok('No pale rim where the fill meets the line (every dot there is solid)', s.px.slice(5).every(p => p[3] > 240), s.px.slice(5).map(p => p[3]).join(','));
  ok('The paper equals the drawing drawn fresh from its file, and the file carries one area', s.same && s.areas === 1, s.bytes + ' bytes for the area');
  await pg.click('#undoBtn');
  s = await state(pg, [[500, 450]]);
  ok('One Undo takes the fill away', bare(s.px[0]) && s.same);
  await pg.click('#redoBtn');
  s = await state(pg, [[500, 450]]);
  ok('Redo brings it back', red(s.px[0]) && s.same);
  // a tap in the open page: nearly everything, and she is told
  await tap(pg, 1000, 150);
  ok('A tap on the open page says it covers nearly the whole page', /nearly the whole page/.test(await cap(pg)));
  await tap(pg, 300, 450);
  ok('A tap on a line chooses the line itself (so a line can be given another colour)', /Area chosen/.test(await cap(pg)));
  if (process.env.SHOTS) await pg.screenshot({ path: process.env.SHOTS + '/area-line.png' });

  // ---- Paint inside: watercolour kept to the red box
  await tap(pg, 500, 450);
  if (process.env.SHOTS) await pg.screenshot({ path: process.env.SHOTS + '/area-chosen.png' });
  await pg.click('#areaKeep');
  ok('Paint inside: the bar says so, and its button reads Done', /Painting inside/.test(await cap(pg)) && (await pg.locator('#areaCancel').textContent()) === 'Done');
  await tool(pg, 'water'); await colour(pg, '#2040d0');
  const live = await drag(pg, 100, 450, 900, 450, async () => [await viewDot(pg, 200, 450), await viewDot(pg, 500, 450)]);
  ok('While the brush is still down, nothing shows outside the area', live[0][0] > 235 && live[0][2] > 225 && live[1][0] < 225, JSON.stringify(live));
  s = await state(pg, [[200, 450], [500, 450], [800, 450]]); op = s.log[s.log.length - 1];
  ok('The stroke carries the area, and laid colour only inside it', op.k === 's' && op.ar > 0 && !op.ao && bare(s.px[0]) && bare(s.px[2]) && s.px[1][2] > s.px[1][1] && s.px[1][0] < 215 && s.same, JSON.stringify(s.px));
  // the rubber is kept inside too
  await tool(pg, 'eraser');
  await drag(pg, 100, 500, 900, 500);
  s = await state(pg, [[180, 500], [500, 500], [500, 450]]); op = s.log[s.log.length - 1];
  ok('The rubber, kept to the area, rubs inside and leaves the line outside alone', op.tool === 'eraser' && op.ar > 0 && dark(s.px[0]) && bare(s.px[1]) && !bare(s.px[2]) && s.same, JSON.stringify(s.px));
  await tool(pg, 'smudge');
  await drag(pg, 400, 400, 600, 400);
  s = await state(pg);
  ok('The Blender and Smudge are not used while painting inside (no step)', s.log[s.log.length - 1].tool === 'eraser');
  // outside instead
  await pg.click('#areaOut');
  await tool(pg, 'water');
  await drag(pg, 100, 380, 900, 380);
  s = await state(pg, [[200, 380], [500, 380]]); op = s.log[s.log.length - 1];
  ok('Outside instead: the stroke lays colour only outside the area', op.ao === 1 && !bare(s.px[0]) && red(s.px[1]) && s.same, JSON.stringify(s.px));
  if (process.env.SHOTS) await pg.screenshot({ path: process.env.SHOTS + '/area-painting.png' });
  await pg.click('#areaCancel');
  await drag(pg, 100, 700, 900, 700);
  s = await state(pg); op = s.log[s.log.length - 1];
  ok('Done: the bar is gone and the next stroke is an ordinary one', !(await pg.locator('#areaBar').isVisible()) && op.k === 's' && op.ar === undefined && s.same);

  // ---- Draw round it, and Fill with the rubber
  await pg.click('#areaBtn'); await pg.click('#areaLoop');
  await path(pg, [[820, 620], [1000, 640], [1010, 780], [830, 790], [800, 700]]);
  ok('Draw round it chooses the inside of the loop', !(await pg.locator('#areaFill').isDisabled()), await cap(pg));
  await tool(pg, 'eraser'); await pg.click('#areaFill');
  s = await state(pg, [[900, 700], [600, 700]]); op = s.log[s.log.length - 1];
  ok('Fill with the rubber rubs the loop out and nothing else', op.k === 'fill' && op.tool === 'eraser' && bare(s.px[0]) && !bare(s.px[1]) && s.same, JSON.stringify(s.px));

  // ---- Whole page, Fade
  await tool(pg, 'ink'); await colour(pg, '#108030');
  await pg.click('#areaAll'); await pg.click('#areaFade');
  ok('Fade asks for a drag, and shows its two choices', /Fade/.test(await cap(pg)) && await pg.locator('#fadeSet').isVisible());
  await drag(pg, 100, 900, 1300, 900);
  s = await state(pg, [[150, 1000], [1250, 1000], [700, 1000]]); op = s.log[s.log.length - 1];
  ok('Fade is one "fill" with g, strong where the drag began and faint where it ended', op.k === 'fill' && op.g && op.g[0] === 1 && op.ar === undefined && s.px[0][3] > 220 && s.px[1][3] < 40 && s.px[2][3] > 60 && s.px[2][3] < 200 && s.same, s.px.map(p => p[3]).join(','));
  await pg.click('#areaCancel');

  // ---- Filled shapes, the extra shapes, From the middle
  await pg.selectOption('#neat', 'oval');
  ok('Filled shows for a closed shape', await pg.locator('#neatFillSet').isVisible());
  await pg.check('#neatFill'); await colour(pg, '#e02020');
  await drag(pg, 900, 100, 1100, 260);
  s = await state(pg, [[1000, 180], [905, 105]]); op = s.log[s.log.length - 1];
  ok('A filled oval is one "fill" with the shape note, red in the middle and bare at the corner', op.k === 'fill' && op.sh && op.sh[0] === 3 && op.ar > 0 && red(s.px[0]) && !red(s.px[1]) && s.same, JSON.stringify(s.px));
  await pg.uncheck('#neatFill');
  for (const [shape, kind] of [['star', 5], ['heart', 6], ['arrow', 7], ['curve', 8]]) {
    await pg.selectOption('#neat', shape);
    if (shape === 'curve') await path(pg, [[1150, 300], [1250, 380], [1400, 330], [1500, 300]]); else await drag(pg, 1150, 300, 1500, 500);
    s = await state(pg); op = s.log[s.log.length - 1];
    ok(shape + ' is an ordinary stroke with sh kind ' + kind, op.k === 's' && op.sh && op.sh[0] === kind && op.p.length > 40 && s.same, (op.p.length / 5) + ' points');
  }
  await pg.selectOption('#neat', 'line');
  ok('Filled and From the middle: Filled hides for a line, From the middle shows', !(await pg.locator('#neatFillSet').isVisible()) && await pg.locator('#neatMidSet').isVisible());
  await pg.selectOption('#neat', 'rect'); await pg.check('#neatMid');
  await drag(pg, 1300, 800, 1400, 860);
  s = await state(pg); op = s.log[s.log.length - 1];
  ok('From the middle: the press is the middle of the box', Math.abs((op.sh[1] + op.sh[3]) / 2 - 13000) <= 2 && Math.abs((op.sh[2] + op.sh[4]) / 2 - 8000) <= 2, JSON.stringify(op.sh));
  await pg.uncheck('#neatMid'); await pg.selectOption('#neat', '');

  // ---- a line by hand stays as drawn (hold still to straighten, the switch `holdline`, is OFF since 24 Dec 2026:
  // a line drawn slowly was taken for one held still and was straightened)
  await tool(pg, 'ink');
  await path(pg, [[100, 1050], [200, 1075], [300, 1040], [400, 1080]]);
  s = await state(pg); op = s.log[s.log.length - 1];
  ok('A line by hand, let go at once, stays as drawn', op.k === 's' && !op.sh);
  await wavy(pg, 0);
  s = await state(pg); op = s.log[s.log.length - 1];
  ok('A line by hand, held still at its end, stays as drawn', op.k === 's' && !op.sh && op.p.length / 5 >= 8 && s.same, op.p.length / 5 + ' points');
  await wavy(pg, 40, true);
  s = await state(pg); op = s.log[s.log.length - 1];
  ok('A line by hand that ends very slowly stays as drawn', op.k === 's' && !op.sh && op.p.length / 5 >= 8 && s.same, op.p.length / 5 + ' points');

  if (process.env.SHOTS) await pg.screenshot({ path: process.env.SHOTS + '/area-end.png' });
  // ---- the colours
  ok('Under the colours: four shades, and the colours used on this drawing', await pg.locator('#shades .swatch').count() === 4 && await pg.locator('#recent .swatch').count() >= 3, (await pg.locator('#recent .swatch').count()) + ' used');

  // ---- the file, closed and opened again, and in a replay
  const before = s.log.length;
  s = await state(pg);
  const used = new Set(s.log.filter(o => typeof o.ar === 'number').map(o => o.ar)).size;
  ok('The file carries only the areas its steps use', s.areas === used, s.areas + ' areas, ' + s.bytes + ' bytes');
  await pg.reload(); await pg.waitForTimeout(2500);
  s = await state(pg);
  ok('Closed and opened again: the same steps, and the paper equals the file', s.log.length === before && s.same);
  await pg.click('#undoBtn'); await pg.click('#undoBtn'); await pg.click('#undoBtn');
  s = await state(pg);
  ok('Three Undos after opening again still match the file', s.same);
  const rep = await pg.evaluate(async () => {
    function sum(c) { var d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, h = 2166136261, i; for (i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619); } return h >>> 0; }
    var d = await QA.store.get(new URLSearchParams(location.search).get("id")), a = document.createElement("canvas"), c = document.createElement("canvas");
    a.width = c.width = d.w; a.height = c.height = d.h;
    var P = QA.renderFinal(d); P.render(a.getContext("2d")); P.free();
    var Q = new QA.Painting(d), i;                 // step by step, strokes drawn bit by bit, as a replay does
    for (i = 0; i < d.log.length; i++) {
      var o = d.log[i];
      if (o.k === "s" && Q.beginStroke(o)) { for (var j = 0; j + 5 <= o.p.length; j += 5) { Q.strokePoint(o.p[j] / 10, o.p[j + 1] / 10, o.p[j + 2] / 255, o.p[j + 4]); if (j % 50 === 0) Q.render(c.getContext("2d")); } Q.endStroke(); }
      else if (o.k !== "s") Q.apply(o);
    }
    Q.render(c.getContext("2d")); Q.free();
    return sum(a) === sum(c);
  });
  ok('Drawn step by step as a replay does, the picture is the same', rep);
  await ctx.close();

  // ---- the switches off
  const c3 = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const p3 = await c3.newPage();
  await p3.route('**/js/core.js*', async r => { const res = await r.fetch(); let body = await res.text(); for (const k of ['area', 'fill', 'keepin', 'grad', 'neatmore', 'holdline', 'shades', 'recent']) body = body.replace(new RegExp('\\b' + k + ': true,'), k + ': false,'); r.fulfill({ response: res, body }); });
  p3.on('pageerror', e => { console.log('PAGEERR', e.message); fail++; });
  await p3.goto(BASE + '/studio.html'); await p3.waitForTimeout(700);
  if (await p3.locator('#newDlg').evaluate(d => d.open).catch(() => false)) await p3.click('#newStart');
  await p3.waitForTimeout(400);
  const opts = await p3.locator('#neat option').count();
  await p3.selectOption('#neat', 'rect');
  ok('Switched off: no Area button, no Filled, no extra shapes, no shades or used colours', !(await p3.locator('#areaBtn').isVisible()) && !(await p3.locator('#neatFillSet').isVisible()) && !(await p3.locator('#neatMidSet').isVisible()) && opts === 5 && !(await p3.locator('#shades').isVisible()) && !(await p3.locator('#recent').isVisible()), opts + ' choices');
  await c3.close();
  // ---- the retired part, with its switch put back on for this test only: held still, the line is straightened
  const c4 = await b.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  const p4 = await c4.newPage();
  await p4.route('**/js/core.js*', async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace(/\bholdline: false,/, 'holdline: true,') }); });
  p4.on('pageerror', e => { console.log('PAGEERR', e.message); fail++; });
  await p4.goto(BASE + '/studio.html'); await p4.waitForTimeout(700);
  if (await p4.locator('#newDlg').evaluate(d => d.open).catch(() => false)) await p4.click('#newStart');
  await p4.waitForTimeout(400);
  await tool(p4, 'ink');
  await wavy(p4, -600);
  s = await state(p4); op = s.log[s.log.length - 1];
  ok('With holdline put on again (it is off on the site), a line held still at its end is straightened', op.k === 's' && op.sh && op.sh[0] === 1 && s.same, JSON.stringify(op.sh));
  await c4.close();
  console.log(fail ? 'FAILED ' + fail + ' of ' + (pass + fail) : 'all ' + pass + ' passed');
  await b.close();
  process.exit(fail ? 1 : 0);
})();
