// THE ORDER OF THE LAYERS (24 Dec 2026, the step "order", the switch `layerdrag`). Needs the site running on this
// computer and Playwright:  node tools/tests/order.js
// Made-up drawings where layers are added, copied, merged, deleted, wiped and RESTACKED, with runs of Undo and
// Redo. After every step the stack must be the one a plain reckoning gives (kept here, apart from the engine),
// and now and then the picture must equal the same steps drawn fresh. Then: opened quickly from kept pictures
// (adopt), drawn bit by bit by a replay that also jumps back, and what the engine as it was on 21 Dec 2026
// makes of such a drawing (it must not stop, and each layer's own picture must be the same).
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://127.0.0.1:8791';
const OLD = fs.readFileSync(__dirname + '/engine-was.js', 'utf8');
function inPage(old) {
  function sum(c) {
    var d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, h = 2166136261, i;
    for (i = 0; i < d.length; i += 1) { h ^= d[i]; h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
  }
  function pic(P) { var c = document.createElement("canvas"); c.width = P.w; c.height = P.h; P.render(c.getContext("2d")); return c; }
  function look(P) { return sum(pic(P)) + ":" + P.layers.map(function (l) { return l.id + "=" + sum(l.canvas); }).join(","); }
  function each(P) { return P.layers.map(function (l) { return l.id + "=" + sum(l.canvas); }).sort().join(","); }
  // The plain reckoning: the undo lists, then the stack they leave.
  function standing(log) {
    var act = [], redo = [];
    log.forEach(function (o) {
      if (o.k === "undo") { if (act.length) redo.push(act.pop()); }
      else if (o.k === "redo") { if (redo.length) act.push(redo.pop()); }
      else if (o.k !== "vis" && o.k !== "fade") { act.push(o); redo.length = 0; }
    });
    return act;
  }
  function stackOf(log) {
    var st = [1];
    standing(log).forEach(function (o) {
      var at;
      if (o.k === "layer+" && st.indexOf(o.id) < 0) { at = typeof o.from === "number" ? st.indexOf(o.from) : -1; if (at < 0) st.push(o.id); else st.splice(at + 1, 0, o.id); }
      else if (o.k === "layer-" && st.indexOf(o.id) >= 0) st.splice(st.indexOf(o.id), 1);
      else if (o.k === "merge" && st.indexOf(o.from) >= 0 && st.indexOf(o.layer) >= 0 && o.from !== o.layer) st.splice(st.indexOf(o.from), 1);
      else if (o.k === "order") {
        var want = o.ids.filter(function (id, i) { return st.indexOf(id) >= 0 && o.ids.indexOf(id) === i; });
        st = want.concat(st.filter(function (id) { return want.indexOf(id) < 0; }));
      }
    });
    return st;
  }
  var res = { drawings: [], bad: [] }, W = 1600, H = 1200;
  // 1. Which lies over which: two solid blobs on two layers that overlap in the middle of the page.
  (function () {
    var d = QA.newDoc("landscape", "white", "two blobs");
    function blob(layer, color, x) { var p = [], i; for (i = 0; i < 12; i++) p.push((x + i * 4) * 10, 6000, 255, 16, 0); return { k: "s", tool: "marker", color: color, size: 120, layer: layer, mirror: false, seed: 1, t: 0, p: p, a: 100 }; }
    d.log.push({ k: "layer+", id: 2 }, blob(1, "#ff0000", 760), blob(2, "#0000ff", 780));
    var P = new QA.Painting(d); d.log.forEach(function (o) { P.apply(o); });
    function mid() { var x = pic(P).getContext("2d").getImageData(800, 600, 1, 1).data; return x[0] > x[2] ? "red" : "blue"; }
    var a = mid(); P.apply({ k: "order", ids: [2, 1] }); var b = mid(); P.apply({ k: "undo" }); var c = mid(); P.apply({ k: "redo" }); var e = mid();
    res.blobs = [a, b, c, e].join(" ");
    if (!old && res.blobs !== "blue red blue red") res.bad.push("two blobs: " + res.blobs);
    P.free();
  })();
  // 2. Made-up drawings.
  for (var seed = 1; seed <= 8; seed++) {
    var r = mk.rnd(seed * 131), d = QA.newDoc("landscape", "white", "made up " + seed), log = d.log, next = 2, t = 0, i, j, n, st, id, a, b;
    var P = new QA.Painting(d), looks = 0, moves = 0;
    if (seed === 8) P.snapMax = 2;
    function push(o) {
      o.t = (t += 700); log.push(o); P.apply(o);
      var want = stackOf(log).join(), got = P.layers.map(function (l) { return l.id; }).join();
      if (!old && want !== got && res.bad.length < 8) res.bad.push("drawing " + seed + " step " + log.length + " (" + o.k + "): the stack is " + got + ", should be " + want);
    }
    for (i = 0; i < 110; i++) {
      st = stackOf(log); a = r();
      id = st[Math.floor(r() * st.length)];
      if (a < 0.5) push(mk.stroke(r, id, ["ink", "water", "marker", "pencil"][Math.floor(r() * 4)], 10 + Math.floor(r() * 50), ["#22313f", "#c0392b", "#2980b9", "#27ae60"][Math.floor(r() * 4)], 0, 30, W, H));
      else if (a < 0.58 && st.length < 6) push({ k: "layer+", id: next++ });
      else if (a < 0.64 && st.length < 6) push({ k: "layer+", id: next++, from: id });
      else if (a < 0.68 && st.length > 1) push({ k: "layer-", id: id });
      else if (a < 0.73 && st.indexOf(id) > 0) push({ k: "merge", layer: st[st.indexOf(id) - 1], from: id, a: r() < 0.5 ? 60 : undefined });
      else if (a < 0.76) push({ k: "clear", layer: id });
      else if (a < 0.79) { log.push({ k: "vis", id: id, on: r() < 0.5, t: t += 100 }); P.apply(log[log.length - 1]); }
      else if (a < 0.92 && st.length > 1) {
        // a new order: mostly every layer named, now and then one left out, one that is not there, or one twice
        b = st.slice(); for (j = b.length - 1; j > 0; j--) { n = Math.floor(r() * (j + 1)); id = b[j]; b[j] = b[n]; b[n] = id; }
        if (r() < 0.15) b.pop(); if (r() < 0.1) b.unshift(99); if (r() < 0.1) b.push(b[0]);
        push({ k: "order", ids: b }); moves++;
      } else {
        n = 1 + Math.floor(r() * (r() < 0.3 ? 9 : 3)); for (j = 0; j < n; j++) push({ k: "undo" });
        n = Math.floor(r() * (n + 1)); for (j = 0; j < n; j++) push({ k: "redo" });
      }
      if (i % 9 === 8 || i === 109) {
        var F = new QA.Painting(d), todo = F.standing(log); todo.forEach(function (op) { F.lay(op); });
        if (look(F) !== look(P) && res.bad.length < 8) res.bad.push("drawing " + seed + " after " + log.length + " steps: not the same as drawn fresh");
        F.free(); looks++;
      }
    }
    var last = look(P), out = { seed: seed, steps: log.length, moves: moves, looks: looks, stack: P.layers.map(function (l) { return l.id; }).join(), each: each(P) };
    if (!old) {
      // opened quickly: each layer's kept picture, and the count of its steps
      var G = new QA.Painting(d), pics = { layers: P.layers.map(function (l) { return { id: l.id, n: l.n, img: l.canvas }; }), snaps: [] };
      out.adopt = G.adopt(log, pics) && look(G) === last;
      if (!out.adopt) res.bad.push("drawing " + seed + ": opened from kept pictures it is not the same");
      // ... and an Undo and a Redo after that
      G.apply({ k: "undo" }); G.apply({ k: "redo" });
      out.adoptUndo = look(G) === last;
      if (!out.adoptUndo) res.bad.push("drawing " + seed + ": after quick opening, Undo and Redo change it");
      G.free();
      // a replay, bit by bit, then back to a third of the way and to the end again
      var cv = document.createElement("canvas"), pl = new QA.Player(d, cv, { keys: true }), total = pl.duration(), k;
      for (k = 1; k <= 40; k++) pl.seek(total * k / 40);
      var once = look(pl.P);
      pl.seek(total / 3); pl.seek(total);
      out.replay = once === last && look(pl.P) === last;
      if (!out.replay) res.bad.push("drawing " + seed + ": the replay does not end on the same picture");
      // three Undos with nothing kept, then three Redos
      P._dropPark(); P.snaps.forEach(function (s) { s.canvas.width = 0; }); P.snaps = [];
      for (j = 0; j < 3; j++) P.apply({ k: "undo" });
      for (j = 0; j < 3; j++) P.apply({ k: "redo" });
      out.again = look(P) === last;
      if (!out.again) res.bad.push("drawing " + seed + ": Undo and Redo with nothing kept change it");
    }
    res.drawings.push(out);
    P.free();
  }
  return res;
}
(async () => {
  const b = await chromium.launch();
  async function run(old) {
    const pg = await b.newPage();
    const errs = [];
    pg.on('pageerror', e => errs.push(e.message));
    if (old) await pg.route('**/js/engine.js*', r => r.fulfill({ contentType: 'text/javascript', body: OLD }));
    await pg.goto(BASE + '/replay.html');
    await pg.addScriptTag({ path: __dirname + '/mk.js' });
    const out = await pg.evaluate(inPage, old);
    out.errs = errs;
    await pg.close();
    return out;
  }
  const now = await run(false), was = await run(true);
  let bad = now.bad.length + now.errs.length + was.errs.length;
  console.log('Two blobs, which is on top (as made, restacked, Undo, Redo):', now.blobs);
  now.drawings.forEach((d, i) => {
    const w = was.drawings[i], sameEach = w.each === d.each;
    if (!sameEach) bad++;
    console.log('drawing' + d.seed, d.steps, 'steps,', d.moves, 'restacks,', d.looks, 'looks. Stack', d.stack + '.', 'Quick opening:', d.adopt && d.adoptUndo, 'Replay:', d.replay, 'Undo, Redo:', d.again,
      '| the engine as it was: each layer', sameEach ? 'the same' : 'DIFFERENT', '(its stack ' + w.stack + ')');
  });
  now.bad.concat(now.errs, was.errs).forEach(x => console.log('BAD', x));
  console.log(bad ? 'NOT RIGHT: ' + bad : 'ALL RIGHT');
  await b.close(); process.exit(bad ? 1 : 0);
})();
