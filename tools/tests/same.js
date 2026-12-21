// Same to the dot? (Kept in the project since 21 Dec 2026: engine-was.js is the engine as it was live that day,
// before areas. Needs the site running on this computer and Playwright:  node tools/tests/same.js)
// Same to the dot? Made-up drawings with copies, warps, merges, wipes and runs of Undo and Redo are drawn by the
// engine as it was (the last save) and as it is now. After every few steps the whole picture and every layer are
// summed, and the sums must match. The new engine is also checked against itself: after all the undoing, its
// picture must equal the same steps drawn fresh.
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://127.0.0.1:8791';
const OLD = fs.readFileSync(__dirname + '/engine-was.js', 'utf8');
async function run(b, old) {
  const pg = await b.newPage();
  pg.on('pageerror', e => console.log('PAGEERR', old ? 'old' : 'new', e.message));
  if (old) await pg.route('**/js/engine.js*', r => r.fulfill({ contentType: 'text/javascript', body: OLD }));
  await pg.goto(BASE + '/replay.html');
  await pg.addScriptTag({ path: __dirname + '/mk.js' });
  const out = await pg.evaluate(() => {
    function sum(c) {
      var d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, h = 2166136261, i;
      for (i = 0; i < d.length; i += 1) { h ^= d[i]; h = Math.imul(h, 16777619); }
      return (h >>> 0).toString(36);
    }
    function look(P) {
      var c = document.createElement("canvas"); c.width = P.w; c.height = P.h;
      P.render(c.getContext("2d"));
      return sum(c) + ":" + P.layers.map(function (l) { return l.id + "=" + sum(l.canvas); }).join(",");
    }
    var res = {};
    for (var seed = 1; seed <= 6; seed++) {
      var r = mk.rnd(seed * 97), d = mk.doc(seed, 24, 1 + seed % 3, 5), log = [], sums = [], P = new QA.Painting(d), i, j, n;
      if (seed === 6) { P.snapMax = 2; }                        // as a light replay keeps
      // the made-up steps, with runs of Undo and Redo, a wipe, a second copy, a merge of two other layers
      for (i = 0; i < d.log.length; i++) {
        log.push(d.log[i]);
        if (r() < 0.22) { n = 1 + Math.floor(r() * (r() < 0.3 ? 14 : 4)); for (j = 0; j < n; j++) log.push({ k: "undo" }); n = Math.floor(r() * (n + 1)); for (j = 0; j < n; j++) log.push({ k: "redo" }); }
        if (seed % 2 === 0 && i === Math.floor(d.log.length * 0.7)) {
          log.push({ k: "layer+", id: 50 }); log.push(mk.stroke(r, 50, "ink", 6, "#000000", 1, 30, 1600, 1200));
          log.push({ k: "layer+", id: 51, from: 50 }); log.push(mk.stroke(r, 51, "water", 50, "#2980b9", 1, 30, 1600, 1200));
          log.push({ k: "merge", layer: 50, from: 51, a: 60 }); log.push(mk.stroke(r, 1, "pencil", 5, "#000000", 1, 30, 1600, 1200));
          log.push({ k: "undo" }); log.push({ k: "clear", layer: 50 }); log.push(mk.stroke(r, 50, "marker", 20, "#27ae60", 1, 30, 1600, 1200));
          log.push({ k: "undo" }); log.push({ k: "undo" }); log.push({ k: "undo" }); log.push({ k: "redo" });
        }
      }
      for (i = 0; i < log.length; i++) {
        P.apply(log[i]);
        if (i % 7 === 6 || i === log.length - 1) sums.push(look(P));
      }
      // fresh: only what stands, drawn once
      var F = new QA.Painting(d), todo = F.standing(log);
      todo.forEach(function (op) { F.lay(op); });
      var fresh = look(F), last = sums[sums.length - 1];
      // and after a pretend close and open: nothing kept, then three Undos and three Redos
      P._dropPark(); P.snaps.forEach(function (s) { s.canvas.width = 0; }); P.snaps = [];
      for (j = 0; j < 3; j++) P.apply({ k: "undo" });
      var back3 = look(P);
      for (j = 0; j < 3; j++) P.apply({ k: "redo" });
      res["drawing" + seed] = { steps: log.length, looks: sums.length, sums: sums.join("|"), freshSame: fresh === last, back3: back3, again: look(P) === last };
      P.free(); F.free();
    }
    return res;
  });
  await pg.close();
  return out;
}
(async () => {
  const b = await chromium.launch();
  const [o, n] = [await run(b, true), await run(b, false)];
  let bad = 0;
  for (const k of Object.keys(n)) {
    const same = o[k].sums === n[k].sums && o[k].back3 === n[k].back3;
    if (!same || !n[k].freshSame || !n[k].again || !o[k].freshSame) bad++;
    console.log(k, 'steps', n[k].steps, 'looks', n[k].looks, same ? 'SAME as the old code' : 'DIFFERENT', 'fresh:', n[k].freshSame, '(old ' + o[k].freshSame + ')', 'after undo and redo:', n[k].again);
  }
  console.log(bad ? 'FAILED: ' + bad : 'ALL THE SAME');
  await b.close();
})();
