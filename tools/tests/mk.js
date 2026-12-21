// Made-up drawings for the timing tests. Runs inside the page (window.mk).
window.mk = (function () {
  function rnd(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  // One stroke: a wandering line of n points.
  function stroke(r, layer, tool, size, color, t, n, W, H) {
    var x = 100 + r() * (W - 200), y = 100 + r() * (H - 200), a = r() * 6.28, p = [], i;
    for (i = 0; i < n; i++) {
      a += (r() - 0.5) * 0.5; x += Math.cos(a) * 9; y += Math.sin(a) * 9;
      x = Math.max(20, Math.min(W - 20, x)); y = Math.max(20, Math.min(H - 20, y));
      p.push(Math.round(x * 10), Math.round(y * 10), 120 + Math.floor(r() * 100), 16, 0);
    }
    return { k: "s", tool: tool, color: color, size: size, layer: layer, mirror: false, seed: Math.floor(r() * 1e6), t: t, p: p };
  }
  var TOOLS = [["pencil", 5], ["ink", 6], ["airbrush", 60], ["water", 50], ["marker", 24], ["charcoal", 30]];
  var COLS = ["#22313f", "#c0392b", "#2980b9", "#27ae60", "#f39c12", "#8e44ad"];
  function strokes(log, r, layer, count, t0) {
    for (var i = 0; i < count; i++) {
      var T = TOOLS[Math.floor(r() * TOOLS.length)];
      log.push(stroke(r, layer, T[0], T[1], COLS[Math.floor(r() * COLS.length)], t0.t += 900, 40 + Math.floor(r() * 50), 1600, 1200));
    }
  }
  function warp(layer, t) {
    var b = [200, 150, 1200, 900], w = [], gx, gy;
    for (gy = 0; gy < 3; gy++) for (gx = 0; gx < 3; gx++) {
      var x = b[0] + b[2] * gx / 2, y = b[1] + b[3] * gy / 2;
      if (gy === 0) { x = x * 0.8 + 160; y += 60; }
      w.push(Math.round(x * 10), Math.round(y * 10));
    }
    return { k: "shape", layer: layer, box: b, w: w, t: t };
  }
  // base strokes on layer 1, then "cycles" times: copy, warp the copy, a few strokes, merge down. Then "after" strokes.
  function doc(seed, base, cycles, after) {
    var d = QA.newDoc("landscape", "white", "made up"), r = rnd(seed), t0 = { t: 0 }, c, id;
    strokes(d.log, r, 1, base, t0);
    for (c = 0; c < cycles; c++) {
      id = d.nextLayer++;
      d.log.push({ k: "layer+", id: id, from: 1, t: t0.t += 500 });
      d.log.push(warp(id, t0.t += 500));
      strokes(d.log, r, id, 4, t0);
      d.log.push({ k: "merge", layer: 1, from: id, t: t0.t += 500 });
      strokes(d.log, r, 1, 3, t0);
    }
    strokes(d.log, r, 1, after, t0);
    return d;
  }
  function plain(seed, n, layers) {
    var d = QA.newDoc("landscape", "white", "plain"), r = rnd(seed), t0 = { t: 0 }, i, id;
    for (i = 1; i < layers; i++) { id = d.nextLayer++; d.log.push({ k: "layer+", id: id, t: t0.t += 500 }); }
    for (i = 0; i < n; i++) strokes(d.log, r, 1 + (i % layers), 1, t0);
    return d;
  }
  return { doc: doc, plain: plain, stroke: stroke, rnd: rnd };
})();
