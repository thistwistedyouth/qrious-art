/* The example drawing shown on the front page until AJ's own art is added to the art folder.
   It is made by code: an egg, shaded with the light coming from the top left.
   Since 7 Dec 2026 it is also the example lesson, about shading and light, until AJ's first lesson is added:
   it carries its own step cards, with captions written for the example. */
(function () {
  "use strict";
  var QA = window.QA = window.QA || {};

  QA.demoDoc = function () {
    var d = QA.newDoc("landscape", "cream", "Example: an egg in the light", "");
    d.id = "demo"; d.demo = true; d.created = d.updated = 0;
    var rnd = QA.rng(77), seed = 500, t = 300;
    var cx = 800, cy = 600, a = 250, b = 330;
    d.steps = [];
    function step(cap) { d.steps.push({ at: d.log.length, cap: cap }); }

    function stroke(tool, color, size, pts, pace, rest) {
      var p = [];
      for (var i = 0; i < pts.length; i++) {
        p.push(Math.round(pts[i][0] * 10), Math.round(pts[i][1] * 10), Math.round(pts[i][2] * 255), i ? pace : 0, 0);
      }
      d.log.push({ k: "s", tool: tool, color: color, size: size, layer: 1, mirror: 0, seed: seed++, t: Math.round(t), p: p });
      t += pts.length * pace + (rest == null ? 300 + rnd() * 500 : rest);
    }
    function egg(th, grow, wob) {
      var s = Math.sin(th), w = 1 + 0.18 * s;
      return [cx + a * grow * w * Math.cos(th) + wob * (rnd() - 0.5), cy + b * grow * s + wob * (rnd() - 0.5)];
    }
    function inside(x, y) {
      var ny = (y - cy) / b; if (ny < -1 || ny > 1) return false;
      var nx = (x - cx) / (a * (1 + 0.18 * ny));
      return nx * nx + ny * ny <= 0.97;
    }
    function outline(from, to, grow, wob, pr) {
      var pts = [], n = Math.round(Math.abs(to - from) * 34);
      for (var i = 0; i <= n; i++) {
        var th = from + (to - from) * i / n, q = egg(th, grow, wob);
        pts.push([q[0], q[1], pr * (0.75 + 0.5 * Math.sin(Math.PI * i / n))]);
      }
      return pts;
    }

    // 1. light, loose searching lines
    step("Start light. Find the egg shape with soft, loose lines. Wobbly is fine, and don't press yet.");
    stroke("pencil", "#3a3a44", 3, outline(-2.2, 1.3, 1.02, 5, 0.28), 9);
    stroke("pencil", "#3a3a44", 3, outline(1.0, 4.4, 0.99, 5, 0.28), 9);
    // 2. a line that goes wrong, then undo (replays show everything)
    step("A line went wrong? Undo it. Then go over your best lines, pressing a little harder.");
    var bad = [];
    for (var i = 0; i < 40; i++) bad.push([cx + 150 + i * 7, cy - 300 + Math.sin(i / 3) * 26 + i * 3, 0.5]);
    stroke("pencil", "#3a3a44", 4, bad, 8, 700);
    d.log.push({ k: "undo", t: Math.round(t) }); t += 700;
    // 3. the firm outline
    stroke("pencil", "#2b2b33", 4, outline(-1.6, 1.7, 1, 1.6, 0.62), 10);
    stroke("pencil", "#2b2b33", 4, outline(1.6, 4.8, 1, 1.6, 0.62), 10);
    // 4. a warm wash over the whole egg
    step("Pick the watercolour brush and a warm colour. Wash it over the whole egg in long, easy rows.");
    for (var row = 0; row < 8; row++) {
      var wash = [];
      for (i = 0; i <= 44; i++) {
        var wx = cx - 290 + i * 13, wy = cy - 262 + row * 75 + Math.sin(i / 6 + row) * 10;
        var wny = (wy - cy) / b, wnx = (wx - cx) / (a * (1 + 0.18 * wny));
        if (wnx * wnx + wny * wny <= 0.78) wash.push([wx, wy, 0.55]);
      }
      if (wash.length > 3) stroke("water", "#e6b25f", 104, wash, 16, 240);
    }
    // 5. shadow on the ground
    step("The light comes from the top left, so the shadow falls on the ground, low and to the right. Paint it in a cool grey.");
    var sh = [];
    for (i = 0; i <= 46; i++) sh.push([cx - 120 + i * 12, cy + b + 22 + Math.sin(i / 46 * Math.PI) * 10, 0.55 + 0.35 * Math.sin(i / 46 * Math.PI)]);
    stroke("water", "#6f7f9a", 70, sh, 16);
    stroke("water", "#6f7f9a", 46, sh.slice(8, 34).map(function (q) { return [q[0] + 40, q[1] + 6, q[2]]; }), 16);
    // 6. hatching on the side away from the light
    step("Back to the pencil. Shade the side away from the light with lots of light lines, side by side. Cross them where it is darkest.");
    function hatch(step, limit, pr, dir) {
      for (var c = -520; c <= 520; c += step) {
        var run = [];
        for (var s = -520; s <= 520; s += 6) {
          var x = cx + (dir > 0 ? (s + c) : (s - c)) * 0.7071, y = cy + (dir > 0 ? (c - s) : (s + c)) * 0.7071;
          var shade = (x - cx) * 0.75 + (y - cy) * 0.62;
          if (inside(x, y) && shade > limit + (rnd() - 0.5) * 30) run.push([x + (rnd() - 0.5) * 1.5, y + (rnd() - 0.5) * 1.5, pr * (0.8 + 0.4 * rnd())]);
          else if (run.length) { if (run.length > 3) stroke("pencil", "#2b2b33", 3, run, 7, 90); run = []; }
        }
        if (run.length > 3) stroke("pencil", "#2b2b33", 3, run, 7, 90);
      }
    }
    hatch(15, 40, 0.34, 1);
    t += 500;
    hatch(19, 150, 0.46, -1);
    // 7. the crack, in ink
    step("Add one sharp detail with the ink pen. This egg has a crack.");
    var crack = [], zig = [[-6, -200], [22, -160], [-14, -118], [26, -74], [-4, -34], [34, 6], [8, 44]];
    for (i = 0; i < zig.length - 1; i++) for (var k = 0; k < 9; k++) {
      crack.push([cx + 30 + zig[i][0] + (zig[i + 1][0] - zig[i][0]) * k / 9, cy + zig[i][1] + (zig[i + 1][1] - zig[i][1]) * k / 9, 0.75 - i * 0.07]);
    }
    stroke("ink", "#1d1d24", 5, crack, 14);
    stroke("ink", "#1d1d24", 3, [[cx + 52, cy - 160, 0.6], [cx + 70, cy - 150, 0.5], [cx + 84, cy - 156, 0.3]], 30);
    // 8. rub out a highlight
    step("Last, the highlight. With the rubber, lift a small patch where the light hits first.");
    var hi = [];
    for (i = 0; i <= 14; i++) hi.push([cx - 110 + i * 3, cy - 150 + i * 6 - Math.sin(i / 14 * Math.PI) * 14, 0.5]);
    stroke("eraser", "#000000", 34, hi, 22);
    return d;
  };
})();
