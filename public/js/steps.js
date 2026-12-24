/* QriousArt step cards: a drawing cut into steps, each with a caption.
 *
 * Saved inside the drawing as steps:[{at, cap}] (the top of engine.js says what each part means).
 * Nothing here changes how a drawing replays. The cards, the lesson page and the ghost in the studio
 * are all made from the same recording the replay uses.
 */
(function () {
  "use strict";
  var QA = window.QA = window.QA || {};
  var ST = QA.steps = {};
  var STRIDE = QA.STRIDE || 5;

  ST.MAX = 24;          // the most steps one drawing can have
  ST.CAP = 200;         // the most letters in a caption
  var PAUSE = 5000;     // a gap this long between two strokes counts as a pause (thousandths of a second)
  var AUTO_MAX = 12;    // the most steps the site cuts by itself

  function isStroke(op) { return !!(op && op.k === "s" && Array.isArray(op.p)); }
  function strokeTime(op) { var d = 0; for (var j = 3; j < op.p.length; j += STRIDE) d += op.p[j]; return d; }

  // Where each stroke sits in the log, and how long the pencil was up before it.
  ST.strokes = function (doc) {
    var out = [], prevEnd = 0, log = (doc && doc.log) || [];
    for (var i = 0; i < log.length; i++) {
      var op = log[i], t = Number(op && op.t) || 0;
      if (isStroke(op)) {
        out.push({ i: i, gap: out.length ? Math.max(0, t - prevEnd) : 0, tool: op.tool });
        prevEnd = t + strokeTime(op);
      } else prevEnd = Math.max(prevEnd, t);
    }
    return out;
  };

  // Every mark in the log: a stroke, a fill, or a layer's picture moved or bent (24 Dec 2026, the switch
  // `choosesteps`). The step card maker lets a step end before any of these, so a drawing made of fills can be
  // cut too. The same shape as ST.strokes, which the site's own cuts still use.
  ST.marks = function (doc) {
    var out = [], prevEnd = 0, log = (doc && doc.log) || [];
    for (var i = 0; i < log.length; i++) {
      var op = log[i], t = Number(op && op.t) || 0;
      if (isStroke(op) || (op && (op.k === "fill" || op.k === "shape"))) {
        out.push({ i: i, gap: out.length ? Math.max(0, t - prevEnd) : 0, tool: op.tool });
        prevEnd = t + (isStroke(op) ? strokeTime(op) : 0);
      } else prevEnd = Math.max(prevEnd, t);
    }
    return out;
  };

  // A tidy list from whatever the drawing carries: in order, inside the log, the first at 0.
  ST.clean = function (doc) {
    var raw = doc && doc.steps, log = (doc && doc.log) || [], out = [], last = -1;
    if (!Array.isArray(raw) || !log.length) return out;
    for (var i = 0; i < raw.length && out.length < ST.MAX; i++) {
      var s = raw[i], at = s ? Math.round(Number(s.at)) : NaN;
      if (!(at >= 0) || at >= log.length || at <= last) continue;
      if (!out.length) at = 0;
      out.push({ at: at, cap: String(s.cap == null ? "" : s.cap).replace(/\s+/g, " ").trim().slice(0, ST.CAP) });
      last = at;
    }
    return out;
  };

  // The site's own cuts: wherever the artist paused or changed tool.
  ST.auto = function (doc) {
    var S = ST.strokes(doc), cuts = [], lastCut = 0, i;
    if (!S.length) return [];
    for (i = 1; i < S.length; i++) {
      var changed = S[i].tool !== S[i - 1].tool, paused = S[i].gap >= PAUSE;
      if (!changed && !paused) continue;
      if (i - lastCut < (changed ? 2 : 3)) continue;       // too soon after the last cut: a quick fix, not a new step
      cuts.push({ s: i, score: (changed ? 3 : 0) + Math.min(3, S[i].gap / PAUSE) });
      lastCut = i;
    }
    while (cuts.length > AUTO_MAX - 1) {                     // too many: let the weakest cuts go
      var worst = 0;
      for (i = 1; i < cuts.length; i++) if (cuts[i].score < cuts[worst].score) worst = i;
      cuts.splice(worst, 1);
    }
    if (!cuts.length && S.length >= 6) {                     // no pauses and one tool: cut it into even parts
      var parts = Math.min(6, Math.floor(S.length / 3));
      for (i = 1; i < parts; i++) cuts.push({ s: Math.round(S.length * i / parts) });
    }
    var out = [{ at: 0, cap: "" }];
    cuts.forEach(function (c) { out.push({ at: S[c.s].i, cap: "" }); });
    return out;
  };

  // The steps to show: the saved ones, or the site's own cuts when none are saved.
  ST.of = function (doc) {
    var saved = ST.clean(doc);
    return saved.length ? { steps: saved, saved: true } : { steps: ST.auto(doc), saved: false };
  };

  // For each step: where it starts and stops in the log, its strokes, and its times in a replay.
  ST.ranges = function (doc, steps) {
    var log = doc.log, tl = QA.timeline(log).steps, out = [];
    for (var k = 0; k < steps.length; k++) {
      var from = steps[k].at, to = k + 1 < steps.length ? steps[k + 1].at : log.length, n = 0;
      for (var i = from; i < to; i++) if (isStroke(log[i])) n++;
      var a = tl[from], b = tl[to - 1];
      out.push({
        from: from, to: to, strokes: n, cap: steps[k].cap || "",
        ts0: a ? a.ts : 0, ts1: b ? b.ts + b.dur : 0,      // with the pauses skipped
        tk0: a ? a.tk : 0, tk1: b ? b.tk + b.dur : 0       // with the pauses kept
      });
    }
    return out;
  };

  function canvas(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }

  // Draws the picture as it stands at the end of each step. each(k, smallCanvas) is called once a step.
  ST.pictures = function (doc, steps, width, each) {
    var P = new QA.Painting(doc), full = canvas(doc.w, doc.h), fx = full.getContext("2d");
    var h = Math.round(width * doc.h / doc.w), k = 0, log = doc.log;
    for (var i = 0; i < log.length; i++) {
      P.apply(log[i]);
      var end = k + 1 < steps.length ? steps[k + 1].at : log.length;
      if (i + 1 === end) {
        P.render(fx);
        var c = canvas(width, h);
        c.getContext("2d").drawImage(full, 0, 0, width, h);
        each(k, c);
        k++;
      }
    }
    P.free(); full.width = 0;
  };

  // The same pictures, drawn a little at a time (the switch `stepquick`, 16 Dec 2026; Clive: "see the steps for
  // the dog takes 10 seconds to load"). A big drawing has to be drawn again from its first stroke to make them,
  // and doing that in one go froze the page until the last one was ready. Here each turn draws for about 24 ms,
  // so each picture shows as soon as it is reached and the page answers meanwhile. `done` is called at the end.
  ST.picturesSlow = function (doc, steps, width, each, done) {
    var P = new QA.Painting(doc), full = canvas(doc.w, doc.h), fx = full.getContext("2d");
    var h = Math.round(width * doc.h / doc.w), k = 0, log = doc.log, i = 0, off = false;
    function turn() {
      if (off) return;
      var t = Date.now();
      while (i < log.length && Date.now() - t < 24) {
        P.apply(log[i]);
        var end = k + 1 < steps.length ? steps[k + 1].at : log.length;
        if (++i === end) {
          P.render(fx);
          var c = canvas(width, h);
          c.getContext("2d").drawImage(full, 0, 0, width, h);
          each(k, c);
          k++;
        }
      }
      if (i < log.length) { setTimeout(turn, 0); return; }
      P.free(); full.width = 0;
      if (done) done();
    }
    setTimeout(turn, 0);
    return function () { if (!off) { off = true; P.free(); full.width = 0; } };
  };

  // The ghost for one step, drawn onto a canvas the size of the drawing: the lines of this step show
  // strongly, the lines of the steps before it only faintly. mode "blue" turns them all one blue,
  // like an artist's blue pencil; "true" keeps their own colours.
  ST.ghost = function (doc, steps, k, target, mode) {
    var R = ST.ranges(doc, steps)[k], P = new QA.Painting(doc), log = doc.log, i;
    var before = canvas(doc.w, doc.h);
    for (i = 0; i < R.from; i++) P.apply(log[i]);
    P.renderInk(before.getContext("2d"));
    for (i = R.from; i < R.to; i++) P.apply(log[i]);
    target.width = doc.w; target.height = doc.h;
    var x = target.getContext("2d");
    P.renderInk(x);
    x.globalCompositeOperation = "destination-out"; x.globalAlpha = 0.72;
    x.drawImage(before, 0, 0);
    if (mode !== "true") {
      // Soft pencil lines would make a ghost too faint to follow, so the lines are laid down a second time
      // before they are turned blue.
      x.globalCompositeOperation = "source-over"; x.globalAlpha = 1;
      x.drawImage(target, 0, 0);
      x.globalCompositeOperation = "source-in";
      x.fillStyle = doc.paper === "black" ? "#8fd0ff" : "#1f6fe0";
      x.fillRect(0, 0, doc.w, doc.h);
    }
    x.globalCompositeOperation = "source-over"; x.globalAlpha = 1;
    P.free(); before.width = 0;
  };

  // ---------- where a lesson comes from ----------
  // kind "demo": the example made by code. "art": a published piece (ref is its file). "local": a drawing
  // on this device (ref is its id).
  var OK_FILE = /^[a-z0-9][a-z0-9._-]*\.json$/i;
  ST.fromQuery = function (q) {
    var art = q.get("art"), local = q.get("local");
    if (art && OK_FILE.test(art)) return { kind: "art", ref: art };
    if (local) return { kind: "local", ref: local };
    return { kind: "demo", ref: "" };
  };
  ST.query = function (src) {
    if (src.kind === "art") return "art=" + encodeURIComponent(src.ref);
    if (src.kind === "local") return "local=" + encodeURIComponent(src.ref);
    return "";
  };
  ST.load = function (src) {
    var p;
    if (src.kind === "art") {
      if (!OK_FILE.test(src.ref)) return Promise.reject(new Error("name"));
      p = fetch(QA.pieceUrl("art", src.ref)).then(function (r) { if (!r.ok) throw new Error("missing"); return r.json(); });
    } else if (src.kind === "local") p = QA.store.get(src.ref);
    else p = Promise.resolve(QA.demoDoc ? QA.demoDoc() : null);
    return p.then(function (d) { if (!QA.isDoc(d)) throw new Error("not a drawing"); return d; });
  };
  ST.by = function (src, doc) {
    if (src.kind === "art") return "by AJ.";
    if (src.kind === "demo" || (doc && doc.demo)) return "An example made by code. AJ's first lesson will go here.";
    return "A drawing on this device.";
  };
})();
