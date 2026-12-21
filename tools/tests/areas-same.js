// Areas, same to the dot with themselves: made-up drawings with fills (plain, watercolour, charcoal, the rubber,
// fades, under, outside), strokes and rubbing kept to areas, copies, merges and runs of Undo and Redo. Done step
// by step, the picture must equal the same steps drawn fresh; and after a pretend close and open, three Undos
// and three Redos must bring it back. Needs the site running and Playwright:  node tools/tests/areas-same.js
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8791';
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage();
  pg.on('pageerror', e => console.log('PAGEERR', e.message));
  await pg.goto(BASE + '/replay.html');
  await pg.addScriptTag({ path: __dirname + '/mk.js' });
  await pg.addScriptTag({ url: BASE + '/js/area.js' });
  const out = await pg.evaluate(() => {
    function sum(c) { var d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, h = 2166136261, i; for (i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
    function look(P) { var c = document.createElement("canvas"); c.width = P.w; c.height = P.h; P.render(c.getContext("2d")); return sum(c) + ":" + P.layers.map(function (l) { return l.id + "=" + sum(l.canvas); }).join(","); }
    var res = {}, W = 1600, H = 1200, TOOLS = ["ink", "water", "charcoal", "marker", "eraser", "pencil", ""];
    for (var seed = 1; seed <= 5; seed++) {
      var r = mk.rnd(seed * 131), d = mk.doc(seed, 18, 1 + seed % 2, 4), log = [], i, j, n, k, o, P, F, fills = 0, kept = 0;
      d.areas = {};
      for (k = 1; k <= 4; k++) {       // four areas: loops of a few corners, here and there
        var pts = [], cx = 300 + r() * 1000, cy = 250 + r() * 700, m = 5 + Math.floor(r() * 5);
        for (j = 0; j < m; j++) pts.push(cx + Math.cos(j / m * 6.283) * (120 + r() * 260), cy + Math.sin(j / m * 6.283) * (100 + r() * 200));
        o = QA.area.pack(QA.area.loop(pts, W, H), W, H);
        d.areas[k] = { b: o.b, r: o.r };
      }
      var ids = [1], q;     // the layers there are at this point of the log (the studio never draws on one that is not there)
      for (i = 0; i < d.log.length; i++) {
        q = d.log[i]; log.push(q);
        if (q.k === "layer+" && ids.indexOf(q.id) < 0) ids.push(q.id);
        if ((q.k === "merge" && ids.indexOf(q.from) >= 0) || (q.k === "layer-" && ids.indexOf(q.id) >= 0)) ids.splice(ids.indexOf(q.k === "merge" ? q.from : q.id), 1);
        var L = ids[Math.floor(r() * ids.length)];
        if (r() < 0.3) {
          o = { k: "fill", layer: L, color: "#" + ("00000" + Math.floor(r() * 16777215).toString(16)).slice(-6) }; fills++;
          n = TOOLS[Math.floor(r() * TOOLS.length)]; if (n) o.tool = n;
          if (r() < 0.85 || n === "eraser") o.ar = 1 + Math.floor(r() * 4);
          if (o.ar && r() < 0.2) o.ao = 1;
          if (r() < 0.4) o.a = 10 + Math.floor(r() * 85);
          if (r() < 0.3) o.un = 1;
          if (r() < 0.15) o.in = 1;
          if (r() < 0.35) { o.g = [r() < 0.5 ? 1 : 2, Math.round(r() * 16000), Math.round(r() * 12000), Math.round(r() * 16000), Math.round(r() * 12000)]; if (r() < 0.5) o.c2 = "#2040d0"; }
          log.push(o);
        }
        if (r() < 0.3) {
          o = mk.stroke(r, L, ["ink", "water", "eraser", "charcoal", "airbrush"][Math.floor(r() * 5)], 10 + r() * 60, "#b03060", 1, 30, W, H); kept++;
          o.ar = 1 + Math.floor(r() * 4); if (r() < 0.25) o.ao = 1; if (r() < 0.3) o.mirror = 1; if (r() < 0.2) o.un = 1;
          log.push(o);
        }
        if (r() < 0.2) { n = 1 + Math.floor(r() * 5); for (j = 0; j < n; j++) log.push({ k: "undo" }); n = Math.floor(r() * (n + 1)); for (j = 0; j < n; j++) log.push({ k: "redo" }); }
      }
      P = new QA.Painting(d);
      if (seed === 5) P.snapMax = 2;
      for (i = 0; i < log.length; i++) P.apply(log[i]);
      var last = look(P);
      F = new QA.Painting(d); F.standing(log).forEach(function (op) { F.lay(op); });
      var fresh = look(F) === last;
      // bit by bit, as a replay draws a stroke
      var B = new QA.Painting(d), c = document.createElement("canvas"); c.width = W; c.height = H;
      for (i = 0; i < log.length; i++) {
        o = log[i];
        if (o.k === "s" && B.beginStroke(o)) { for (j = 0; j + 5 <= o.p.length; j += 5) { B.strokePoint(o.p[j] / 10, o.p[j + 1] / 10, o.p[j + 2] / 255, o.p[j + 4]); if (j % 40 === 0) B.paint(c.getContext("2d")); } B.endStroke(); }
        else if (o.k !== "s") B.apply(o);
      }
      var bit = look(B) === last;
      P._dropPark(); P.snaps.forEach(function (s) { s.canvas.width = 0; }); P.snaps = [];
      for (j = 0; j < 3; j++) P.apply({ k: "undo" });
      for (j = 0; j < 3; j++) P.apply({ k: "redo" });
      res["drawing" + seed] = { steps: log.length, fills: fills, kept: kept, fresh: fresh, bit: bit, again: look(P) === last };
      P.free(); F.free(); B.free();
    }
    return res;
  });
  let bad = 0;
  for (const k of Object.keys(out)) { const o = out[k]; if (!o.fresh || !o.bit || !o.again) bad++; console.log(k, 'steps', o.steps, 'fills', o.fills, 'strokes kept to an area', o.kept, 'fresh:', o.fresh, 'bit by bit:', o.bit, 'after undo and redo:', o.again); }
  console.log(bad ? 'FAILED: ' + bad : 'ALL THE SAME');
  await b.close();
  process.exit(bad ? 1 : 0);
})();
