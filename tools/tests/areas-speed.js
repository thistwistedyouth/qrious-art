// Areas, measured: how long finding one takes, how big one is in the file, whether Gaps closes a break in a
// line, and what a fill and a stroke kept to an area cost. On a pretend slow device (the processor four times
// slower). Needs the site running on this computer and Playwright:  node tools/tests/areas-speed.js
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8791';
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage();
  pg.on('pageerror', e => console.log('PAGEERR', e.message));
  await pg.goto(BASE + '/replay.html');
  await pg.addScriptTag({ url: BASE + '/js/area.js' });
  const cdp = await pg.context().newCDPSession(pg);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const out = await pg.evaluate(() => {
    var W = 1600, H = 1200, res = [], seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    function ring(layer, cx, cy, r, gapAt, gapDots, tool, size) {     // a circle by hand, wobbly, with a break in it
      var p = [], n = 200, i, a, q, skip = gapDots / r;
      for (i = 0; i <= n; i++) {
        a = gapAt + skip / 2 + (6.2831853 - skip) * i / n; q = r + Math.sin(i * 0.37) * 4;
        p.push(Math.round((cx + Math.cos(a) * q) * 10), Math.round((cy + Math.sin(a) * q) * 10), 150, 8, 0);
      }
      return { k: "s", tool: tool, color: "#202028", size: size, layer: layer, mirror: 0, seed: 5, t: 0, p: p };
    }
    function dots(P) { var c = document.createElement("canvas"); c.width = W; c.height = H; var g = c.getContext("2d", { willReadFrequently: true }); P.renderInk(g); return g.getImageData(0, 0, W, H).data; }
    function time(f) { var t = performance.now(), v = f(); return [Math.round(performance.now() - t), v]; }
    var d = QA.newDoc("landscape", "white", "t"), P = new QA.Painting(d), i, t, A, r;
    // 1. a closed ink circle, a circle with a 7-dot break, a pencil circle
    P.apply(ring(1, 400, 400, 220, 0, 0, "ink", 5)); P.apply(ring(1, 1100, 400, 220, 1, 7, "ink", 5)); P.apply(ring(1, 400, 900, 180, 0, 0, "pencil", 4));
    var D = dots(P);
    [["closed ink circle, Gaps None", 400, 400, 0], ["closed ink circle, Gaps Big", 400, 400, 5], ["ink circle with a 7-dot break, Gaps None", 1100, 400, 0],
      ["ink circle with a 7-dot break, Gaps Small", 1100, 400, 2], ["ink circle with a 7-dot break, Gaps Big", 1100, 400, 5],
      ["pencil circle, Gaps None", 400, 900, 0], ["pencil circle, Gaps Small", 400, 900, 2], ["pencil circle, Gaps Big", 400, 900, 5], ["the open page round them, Gaps None", 800, 50, 0]].forEach(function (q) {
      t = time(function () { r = QA.area.inside(D, W, H, q[1], q[2], q[3]); return r.on ? QA.area.pack(r.on, W, H) : null; });
      A = t[1];
      res.push(q[0] + ": " + t[0] + " ms" + (A && !A.err ? ", " + Math.round(A.dots / (W * H) * 100) + "% of the page, " + JSON.stringify({ b: A.b, r: A.r }).length + " bytes in the file" : A ? ", too speckled" : ", on a line"));
    });
    // 2. what the engine pays: 40 fills, a watercolour stroke kept to an area and not, Undo of a fill
    d.areas = {};
    r = QA.area.inside(D, W, H, 400, 400, 0); d.areas[1] = QA.area.pack(r.on, W, H);
    r = QA.area.inside(D, W, H, 800, 50, 0); d.areas[2] = QA.area.pack(r.on, W, H);
    t = time(function () { for (i = 0; i < 40; i++) P.apply({ k: "fill", layer: 1, ar: 1 + i % 2, color: "#e02020", tool: i % 4 ? "ink" : "water", a: 40, un: 1 }); });
    res.push("40 fills (two areas in turn, one of them nearly the whole page): " + t[0] + " ms, " + Math.round(t[0] / 40) + " ms each");
    function wash(ar) { var p = [], k; for (k = 0; k < 120; k++) p.push(1000 + k * 100, 4000 + Math.round(Math.sin(k / 6) * 600), 160, 8, 0); var o = { k: "s", tool: "water", color: "#2040d0", size: 60, layer: 1, mirror: 0, seed: 9, t: 0, p: p }; if (ar) o.ar = ar; return o; }
    t = time(function () { for (i = 0; i < 10; i++) P.apply(wash(0)); }); res.push("10 watercolour strokes, not kept to an area: " + t[0] + " ms");
    t = time(function () { for (i = 0; i < 10; i++) P.apply(wash(1)); }); res.push("the same 10 strokes kept to an area: " + t[0] + " ms");
    P.apply({ k: "fill", layer: 1, ar: 2, color: "#108030" });
    t = time(function () { P.apply({ k: "undo" }); }); res.push("Undo of a fill: " + t[0] + " ms");
    t = time(function () { for (i = 0; i < 20; i++) P.apply({ k: "undo" }); }); res.push("20 more Undos (strokes and fills): " + t[0] + " ms");
    res.push("the two areas together in the file: " + JSON.stringify(d.areas).length + " bytes");
    P.free();
    return res;
  });
  console.log(out.join('\n'));
  await b.close();
})();
