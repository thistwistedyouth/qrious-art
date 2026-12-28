/* QriousArt studio: turns pencil, finger and mouse movements into recorded strokes. */
(function () {
  "use strict";
  var QA = window.QA;
  function $(id) { return document.getElementById(id); }

  var stage = $("stage"), sheet = $("sheet"), view = $("view"), guides = $("guides"), cursor = $("cursor");
  var vctx = view.getContext("2d");
  // doc is the level being drawn on. root is the drawing it belongs to (the first level), which is what is
  // saved, named and replayed. A drawing with no zoom has one level, and then doc and root are the same.
  var doc = null, P = null, root = null, chain = [], lv = 0, rootThumb = "";
  var zoomOn = QA.isOn("zoom");
  var Z = { pick: false, box: null, drag: null, chips: [], removeTimer: 0 };
  var S = { tool: "pencil", color: "#2b2b33", sizes: {}, steady: 20, mirror: false, guide: "none", layer: 1, trail: [] };
  Object.keys(QA.TOOLS).forEach(function (k) { S.sizes[k] = QA.TOOLS[k].def; });
  var V = { s: 1, x: 0, y: 0 };
  var dirty = false, saveTimer = 0, clockBase = 0, sessionStart = performance.now(), pendingPrompt = "";

  var COLOURS = [
    "#2b2b33", "#111114", "#ffffff",
    "#f6d7c3", "#e8b796", "#c98a65", "#9a6142", "#6b3f28", "#3f2619",   // skin tones, for faces
    "#c8324b", "#e8743b", "#f2c230", "#3f9a5f", "#1f8a9a", "#2b4bd8", "#7a3fc4", "#e16ba8", "#8b5a2b"
  ];

  function now() { return Math.round(clockBase + performance.now() - sessionStart); }

  // ---------- view ----------
  function applyView() {
    sheet.style.transform = "translate(" + V.x + "px," + V.y + "px) scale(" + V.s + ")";
    if (Z.pick) drawGuides();   // the box's corner stays the same size under a finger
    if (pose) drawPose();       // so do the handles of a layer being moved or bent
    else if (AR && AR.on) areaShow();   // and the look of an area
  }
  function fit() {
    if (!doc) return;
    var r = stage.getBoundingClientRect();
    var s = Math.min((r.width - 24) / doc.w, (r.height - 24) / doc.h);
    if (!(s > 0)) s = 0.5;
    V.s = s; V.x = (r.width - doc.w * s) / 2; V.y = (r.height - doc.h * s) / 2;
    applyView();
  }
  function zoomAt(px, py, f) {
    var s = Math.max(0.05, Math.min(12, V.s * f)), k = s / V.s;
    V.x = px - (px - V.x) * k; V.y = py - (py - V.y) * k; V.s = s;
    applyView();
  }
  function toDoc(e) {
    var r = stage.getBoundingClientRect();
    return { x: (e.clientX - r.left - V.x) / V.s, y: (e.clientY - r.top - V.y) / V.s };
  }
  // dirty is true when the whole paper must be shown again, and 1 when only a stroke's dabs are new (the
  // switch `swift`, 19 Dec 2026): then only the patches that changed are gone over (Painting.paint, js/engine.js).
  var swiftOn = QA.isOn("swift");
  function frame() {
    if (dirty && P) { if (dirty === 1) P.paint(vctx); else P.render(vctx); dirty = false; }
    requestAnimationFrame(frame);
  }

  function drawGuides() {
    if (!doc) return;
    var g = guides.getContext("2d"), w = doc.w, h = doc.h, i;
    g.clearRect(0, 0, w, h);
    g.lineWidth = 2;
    g.strokeStyle = doc.paper === "black" ? "rgba(140,200,255,.6)" : "rgba(30,110,220,.5)";
    function line(x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
    if (S.guide === "grid") {
      var cell = w / 8;
      for (i = 1; i * cell < w; i++) line(i * cell, 0, i * cell, h);
      for (i = 1; i * cell < h; i++) line(0, i * cell, w, i * cell);
    } else if (S.guide === "thirds") {
      for (i = 1; i < 3; i++) { line(w * i / 3, 0, w * i / 3, h); line(0, h * i / 3, w, h * i / 3); }
    } else if (S.guide === "cross") {
      line(w / 2, 0, w / 2, h); line(0, h / 2, w, h / 2);
    } else if (S.guide === "face") {
      // Head oval with the classic proportions: eyes halfway down, nose halfway from eyes to chin.
      var ry = Math.min(h * 0.42, w * 0.5), rx = ry * 0.72, cx = w / 2, cy = h / 2;
      g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 6.2832); g.stroke();
      line(cx, cy - ry, cx, cy + ry);
      [0, 0.5, 0.68].forEach(function (f) {
        var y = cy + ry * f, half = rx * Math.sqrt(Math.max(0, 1 - f * f));
        line(cx - half, y, cx + half, y);
      });
    }
    if (S.mirror) {
      g.setLineDash([14, 10]); g.strokeStyle = "rgba(220,60,120,.7)";
      line(w / 2, 0, w / 2, h); g.setLineDash([]);
    }
    if (!zoomOn) return;
    var u = 1 / Math.max(0.05, V.s), b;                              // one dot on the screen, in the page's units
    if (Z.pick) {
      b = Z.box; var bh = b.w * h / w;
      g.fillStyle = "rgba(10,12,30,.42)";                           // everything outside the box goes dim
      g.beginPath(); g.rect(0, 0, w, h); g.rect(b.x, b.y, b.w, bh); g.fill("evenodd");
      g.lineWidth = 5 * u; g.strokeStyle = "#ffffff"; g.strokeRect(b.x, b.y, b.w, bh);
      g.lineWidth = 2 * u; g.strokeStyle = "#1f6fe0"; g.strokeRect(b.x, b.y, b.w, bh);
      g.beginPath(); g.arc(b.x + b.w, b.y + bh, 13 * u, 0, 6.2832);
      g.fillStyle = "#1f6fe0"; g.fill(); g.lineWidth = 3 * u; g.strokeStyle = "#ffffff"; g.stroke();
    } else if ((b = QA.zoomBox(doc))) {
      // A level lies below this one: its box shows, faintly.
      g.setLineDash([10 * u, 8 * u]);
      g.lineWidth = 4 * u; g.strokeStyle = "rgba(255,255,255,.75)"; g.strokeRect(b.x, b.y, b.w, b.h);
      g.lineWidth = 2 * u; g.strokeStyle = "rgba(31,111,224,.85)"; g.strokeRect(b.x, b.y, b.w, b.h);
      g.setLineDash([]);
    }
  }

  // ---------- opening and saving ----------
  // pics: the pictures of the first level's layers kept at the last save (quick open, below), or nothing.
  function open(d, pics) {
    root = d; rootThumb = "";
    SV.id = d.id; SV.upd = d.updated || 0; SV.since = 0;   // as it was opened, it is as saved as it will ever be
    JR.id = ""; JR.n = null;                               // and until it is known to be in the store, its first save is a whole copy
    openedUpd = d.updated || 0;
    chain = zoomOn ? QA.allLevels(d) : [d];
    endPick();
    Z.chips = [];
    showLevel(0, pics);
    if (pubs) putPaint();
    try { history.replaceState(null, "", "studio.html?id=" + encodeURIComponent(d.id) + alongQuery(d.along)); } catch (e) {}
  }
  // Puts one level of the drawing on the paper. Each level is a drawing of its own, with its own undo.
  // Opening in short turns (19 Dec 2026, the switch `gentle`). Clive: "the image is not loading straight away at
  // all. It's just freezing." A drawing with no kept layer pictures (the first time on a device, or when they do
  // not match) is drawn again from its first stroke. That used to happen in one go with the page frozen, for as
  // long as it took, and closing the browser started it again from nothing. Now it is drawn a little each turn:
  // the picture grows on the paper, a note counts the strokes, and nothing can be tapped until it is whole.
  // `opening` is set while that goes on: no drawing, no undo, no save and no layer pictures are made meanwhile.
  var opening = null, showRun = 0;
  function curtain(on, text) {
    var c = $("openingCurtain");
    if (!c) return;
    c.hidden = !on;
    if (text) $("openingNote").textContent = text;
  }
  function showLevel(k, pics) {
    var d = chain[k], run = ++showRun;
    opening = null; curtain(false);
    lv = k; doc = d;
    if (!doc.nextLayer) doc.nextLayer = 2;
    view.width = guides.width = d.w; view.height = guides.height = d.h;
    sheet.style.width = d.w + "px"; sheet.style.height = d.h + "px";
    if (AR) areaClose();
    if (P) P.free();
    P = new QA.Painting(d);
    if (RECENT) usedFrom(d);
    var end = 0, strokes = 0, t0 = performance.now();
    var quick = !!(k === 0 && pics && pics.n === d.log.length && pics.sig === logSig(d) && P.adopt(d.log, pics));
    // Quicker opening (20 Dec 2026, the switches `catchup` and `standing`; Clive: "it always seems to load with
    // the stroke count"). The kept pictures are made a few seconds after a save, so leaving the studio straight
    // after a stroke left them one stroke behind, and then they were not used at all. Now pictures of an
    // earlier moment of this same drawing are laid down, and only the steps since then are done (from > 0).
    // With no pictures to use, only the steps left standing are drawn (Painting.standing, js/engine.js), not
    // every stroke that was later undone. why: the reason the pictures could not be used, said in the note.
    var from = 0, why = "";
    if (k !== 0) why = "pictures are kept of the first level only";
    else if (!pics) why = "no pictures of it are kept on this device yet";
    else if (!quick) {
      if (pics.n === d.log.length && pics.sig === logSig(d)) why = "the pictures kept of it did not fit";
      else if (QA.isOn("catchup") && pics.n > 0 && pics.n < d.log.length && pics.sig === logSig(d, pics.n) && P.adopt(d.log.slice(0, pics.n), pics)) from = pics.n;
      else why = "the pictures kept of it are of another version";
    }
    if (pics) [].concat(pics.layers || [], pics.snaps || []).forEach(function (l) { if (l.img && l.img.close) l.img.close(); });
    d.log.forEach(function (op) {
      var dur = 0;
      if (op.k === "s") { strokes++; for (var j = 3; j < op.p.length; j += QA.STRIDE) dur += op.p[j]; }
      end = Math.max(end, (op.t || 0) + dur);
    });
    clockBase = d.log.length ? end + 1500 : 0; sessionStart = performance.now();
    $("title").value = root.title || "";
    var tag = $("promptTag");
    tag.hidden = !root.prompt; tag.textContent = root.prompt ? "Today's prompt: " + root.prompt : "";
    // The drawing is whole: the rest of the studio is set up around it.
    function done() {
      S.layer = P.layers[P.layers.length - 1].id;
      buildLevels();
      fit(); drawGuides(); buildLayers(); updateButtons();
      dirty = true;
      setAlong();
      setZoomGuide();
      // Drawn the long way: keep its pictures now, so it opens quickly next time.
      if (k === 0 && !quick && d.log.length) keepSoon();   // (after catching up as well: the pictures are brought up to date)
      // for the test browser, and for a note: was it quick, when it was ready, and how long the drawing took
      // from: the kept pictures were this many steps old and the rest were done. why: why none could be used.
      // slow: the one step that took longest, if it took over a second (which step, what it was, how long).
      QA.lastOpen = { quick: quick, at: Math.round(performance.now()), ms: Math.round(performance.now() - t0), strokes: strokes, from: from, why: why, drawn: o ? o.n : 0, slow: o && o.slow ? o.slow : null };
    }
    var o = null;
    if (quick) { done(); return; }
    // todo: what is left to do. After kept pictures of an earlier moment: the steps since, done as they were
    // made. With nothing kept: the steps left standing, laid one by one.
    var todo = from ? d.log.slice(from) : QA.isOn("standing") ? P.standing(d.log) : d.log;
    var step = from || !QA.isOn("standing") ? function (op) { P.apply(op); } : function (op) { P.lay(op); };
    var total = 0;
    todo.forEach(function (op) { if (op.k === "s") total++; });
    if (!QA.isOn("gentle")) { todo.forEach(step); done(); return; }
    o = { i: 0, n: 0, shown: 0, save: false, slow: null };
    function turn(first) {
      if (run !== showRun) return;                       // another drawing or level was opened meanwhile
      var until = performance.now() + (first === true ? 80 : 50), t1, op, took;
      while (o.i < todo.length && (t1 = performance.now()) < until) {
        op = todo[o.i++];
        if (op.k === "s") o.n++;
        step(op);
        took = performance.now() - t1;
        if (took > 1000 && (!o.slow || took > o.slow.ms)) o.slow = { ms: Math.round(took), k: op.k, tool: op.tool || "", pts: op.p ? op.p.length / QA.STRIDE : 0, size: op.size || 0, stroke: o.n };
      }
      if (o.i < todo.length) {
        var t = performance.now();
        if (!opening) { opening = o; fit(); }
        if (t - o.shown > 300) {
          o.shown = t; dirty = true;
          curtain(true, from ? "Opening your drawing: catching up, " + o.n + " of " + total + " strokes." : "Opening your drawing: " + o.n + " of " + total + " strokes drawn. It opens faster next time.");
        }
        setTimeout(turn, 0);
        return;
      }
      var was = opening;
      opening = null; curtain(false);
      done();
      if (was) {
        var secs = Math.round((performance.now() - t0) / 1000);
        if (secs >= 3) {
          // In plain words, what took the time: something to read out when it is slow.
          var slow = o.slow ? " One step alone took " + Math.round(o.slow.ms / 100) / 10 + " seconds (" + (o.slow.k === "s" ? "stroke " + o.slow.stroke + ", " + ((QA.TOOLS[o.slow.tool] || {}).name || o.slow.tool) + ", size " + o.slow.size + ", " + o.slow.pts + " points" : o.slow.k === "undo" ? "an Undo after stroke " + o.slow.stroke : "a step after stroke " + o.slow.stroke) + ")." : "";
          QA.toast(from ? "Opened: " + total + " strokes done since its pictures were kept, in " + secs + " seconds." + slow
            : "Opened the long way: " + total + " strokes drawn again in " + secs + " seconds, because " + why + "." + slow + " Next time it should open at once.", 12000);
        }
        if (was.save) save();
      }
    }
    turn(true);
  }

  // The strokes of every level.
  function strokeCount() {
    var n = 0;
    chain.forEach(function (d) { for (var i = 0; i < d.log.length; i++) if (d.log[i].k === "s") n++; });
    return n;   // fills are not counted: "strokes" is how many lines were drawn
  }
  function thumb() {
    // The paper already shows the picture unless something is waiting to be shown (the switch `swift`).
    if (!swiftOn || dirty === true) P.render(vctx); else if (dirty) P.paint(vctx);
    dirty = false;
    var tw = 360, th = Math.round(tw * doc.h / doc.w), c = document.createElement("canvas");
    c.width = tw; c.height = th;
    c.getContext("2d").drawImage(view, 0, 0, tw, th);
    try { return c.toDataURL("image/jpeg", 0.82); } catch (e) { return ""; }
  }
  // ONE SAVE AT A TIME (the switch `stepsave`): a whole copy and the steps written after it must land in that
  // order, so a save asked for while one is going waits for it, and several asked for meanwhile become one.
  // force: a whole copy, not just the new steps (the buttons that leave the studio, the page going out of sight).
  var saveBusy = null, saveNext = null, nextForce = false;
  function save(force) {
    clearTimeout(saveTimer);
    if (!STEP) return saveNow(false);
    if (!saveBusy) {
      var mine = saveBusy = unstuck(saveNow(force === true)), over = function () { if (saveBusy === mine) saveBusy = null; };
      mine.then(over, over);
      return mine;
    }
    nextForce = nextForce || force === true;
    if (!saveNext) saveNext = saveBusy.then(function () { var f = nextForce; saveNext = null; nextForce = false; saveBusy = null; return save(f); });
    return saveNext;
  }
  // A save that has not answered in QA.SAVE_STUCK is given up on (it counts as not saved), so the next one can
  // go: one save that hangs for ever never holds up every save after it.
  QA.SAVE_STUCK = 45000;
  function unstuck(p) {
    return new Promise(function (res) {
      var t = setTimeout(function () { JR.n = null; res(false); }, QA.SAVE_STUCK);
      p.then(function (v) { clearTimeout(t); res(v); }, function () { clearTimeout(t); res(false); });
    });
  }
  function saveNow(force) {
    if (!root || (!root.log.length && chain.length < 2)) return Promise.resolve();
    if (opening) { opening.save = true; return Promise.resolve(); }   // the paper is not whole yet: saved when it is
    // The small picture of a drawing is its first level, whichever level is on the paper.
    // (the switch `savesafe`) THE DRAWING IS SAVED EVEN IF ITS SMALL PICTURE CANNOT BE MADE: an iPad that has run
    // out of room for pictures failed here, before the drawing was written, and nothing was said.
    // (the switch `moments`) every ten minutes of drawing a moment is noted: a time and how many steps there are.
    if (MOM && Date.now() - momentAt >= QA.moments.EVERY) { momentAt = Date.now(); QA.moments.note(root); }
    var t = "", r = root, at = Date.now(), upd = root.updated || 0;
    try {
      t = thumb();
      if (lv === 0) rootThumb = t;
      paintChip(lv);
    } catch (e) { if (!SAFE) throw e; t = t || lastThumb; }
    if (t) lastThumb = t;
    var meta = {
      id: root.id, title: root.title, created: root.created, updated: root.updated, w: root.w, h: root.h,
      strokes: strokeCount(), thumb: rootThumb || t, finished: QA.finished.ids().indexOf(root.id) !== -1
    };
    var deep = QA.levels(root).length;
    if (deep > 1) meta.levels = deep;                   // "zooms 3 deep" on the timeline
    if (MOM) { var em = QA.moments.list(root).length; if (em) meta.moments = em; }   // "Earlier moments" on the timeline
    if (root.snapOf) meta.snapOf = root.snapOf;   // an older version stays marked as one
    var saved;
    try {
      if (QA.area) chain.forEach(function (d) { QA.area.tidy(d, d === doc && AR ? AR.id : 0); });
      saved = STEP ? writeOut(meta, force, upd) : QA.store.save(root, meta);
    } catch (e) { if (!SAFE) throw e; saved = Promise.reject(e); }
    saved.then(function () { keepSoon(); slimCheck(); return true; }, function () { return false; }).then(function (ok) {
      // The locker kept up to date by itself (js/aj.js): a copy follows a little later, in the background.
      // (The switch `stepsend`: the new steps go from this page itself, so they go even when the device could not save.)
      if (QA.aj && root && !root.snapOf && (ok || SEND)) QA.aj.autoKeep(root.id);
    });
    if (!SAFE) return saved.catch(function () {
      QA.toast("Couldn't save on this device. Use More, then Download drawing file, to keep it.");
    });
    // Answers true when it is saved and false when it is not: a button that leaves the studio asks first.
    return saved.then(function () { if (r === root) savedOk(upd, at); return true; }, function (e) {
      if (e && e.elsewhere) return forked(r, meta);
      if (r === root) saveBad();
      return false;
    });
  }

  // ---------- a step at a time (21 Dec 2026, the switch `stepsave`; docs/ideas/step-save.md) ----------
  // After a stroke the studio writes only THE NEW STEPS (QA.store.step, js/core.js): a few KB where the whole
  // drawing can be many MB. A WHOLE COPY is still written: the first time, every QA.WHOLE_EVERY (half a minute
  // at first: it is lengthened only when this has proved itself), when a button leaves the studio, when the
  // page goes out of sight, and whenever the new steps cannot be said as parts or could not be written.
  // JR is what the store is known to hold of this drawing: how many steps of each level, each level's head,
  // when the last whole copy went, and the drawing's "updated" as this page last wrote it (seen).
  // A step that is slow to be written (QA.STEP_WAIT) or fails is not waited for: the whole copy is written at
  // once instead, as it always was, and whole copies only for the next QA.STEP_REST.
  QA.WHOLE_EVERY = 30000; QA.STEP_WAIT = 5000; QA.STEP_REST = 120000;
  // (the switch `stepsend`) js/aj.js asks this page which drawing is open, and takes its new steps from here.
  var SEND = QA.isOn("savesafe") && QA.isOn("stepsave") && QA.isOn("stepsend") && !!QA.parts, openedUpd = 0;
  var MOM = QA.isOn("moments") && !!QA.moments && !!QA.parts, momentAt = Date.now();
  if (SEND && QA.aj && QA.aj.live) QA.aj.live(function () { return root && !root.snapOf ? { doc: root, was: openedUpd } : null; });
  var STEP = QA.isOn("savesafe") && QA.isOn("stepsave") && !!QA.parts, JR = { id: "", n: null, heads: null, at: 0, seen: 0, rest: 0 };
  function inStore(d) { var st = QA.parts.state(d); JR.id = d.id; JR.n = st.n; JR.heads = st.heads; JR.at = Date.now(); JR.seen = d.updated || 0; }
  function writeOut(meta, force, upd) {
    var r = root, now = QA.parts.state(r), known = JR.id === r.id && !!JR.n, d = null;
    var whole = force || !known || Date.now() - JR.at > QA.WHOLE_EVERY || Date.now() - JR.rest < QA.STEP_REST;
    if (!whole) { d = QA.parts.diff(r, JR); if (!d || !d.parts.length) whole = true; }
    function bad(e) { if (r === root && !(e && e.elsewhere)) JR.n = null; throw e; }   // not sure what got through: a whole copy next
    function all() {
      return QA.store.save(r, meta, JR.id === r.id ? JR.seen : undefined).then(function () {
        if (r === root) { JR.id = r.id; JR.n = now.n; JR.heads = now.heads; JR.at = Date.now(); JR.seen = upd; }
      }, bad);
    }
    if (whole) return all();
    return new Promise(function (res, rej) {
      var done = false, t = setTimeout(function () { if (!done) { done = true; rej(new Error("slow")); } }, QA.STEP_WAIT);
      QA.store.step(r.id, { parts: d.parts, updated: upd }, meta, JR.seen).then(
        function () { clearTimeout(t); if (!done) { done = true; res(); } },
        function (e) { clearTimeout(t); if (!done) { done = true; rej(e); } });
    }).then(function () {
      if (r === root) { JR.n = now.n; JR.heads = now.heads; JR.seen = upd; }
    }, function (e) {
      if (e && e.elsewhere) throw e;
      JR.rest = Date.now();
      return all();
    });
  }
  // THE DRAWING WAS CHANGED SOMEWHERE ELSE (another tab or window, or a newer one brought down from the server)
  // since this page read it. This page's older copy is NOT written over the newer one. If something was drawn
  // here it is kept as a drawing of its own, "Name (copy)", and the studio carries on in that; if nothing was,
  // there is nothing to keep.
  var forking = false;
  function forked(r, meta) {
    if (r !== root || !unsaved()) return true;
    var copy = JSON.parse(JSON.stringify(r)), card = {}, k;
    for (k in meta) card[k] = meta[k];
    copy.id = QA.newDoc().id; delete copy.snapOf;
    copy.title = String(r.title || "Untitled").slice(0, 100) + " (copy)"; copy.updated = Date.now();
    card.id = copy.id; card.title = copy.title; card.updated = copy.updated; card.finished = false; delete card.snapOf;
    return QA.store.save(copy, card).then(function () {
      forking = true;                      // this page is going: it leaves no rescue copy of the older one behind
      QA.rescue.drop(r.id);
      try { sessionStorage.setItem("qa-elsewhere", copy.title); } catch (e) {}
      location.replace("studio.html?id=" + encodeURIComponent(copy.id));
      return new Promise(function () {});
    }, function () { saveBad(); return false; });
  }

  // ---------- is it saved? (21 Dec 2026, the switch `savesafe`) ----------
  // Clive: "she reloaded it and she lost an hours work ... it only seems to have saved an old state". The iPad
  // and the server both held the drawing as it was an hour before, and no message had been shown: for an hour
  // no save had gone through and the studio had not noticed. Now the studio knows whether the drawing on the
  // paper is the one in the device's store (SV.upd: the drawing's "updated" at the last save that went
  // through), says so beside the name (Saved, Saving, NOT SAVED), and when a save fails, OR NOTHING HAS BEEN
  // SAVED FOR A MINUTE WHATEVER THE REASON, shows a warning that stays until a save goes through, keeps a
  // rescue copy (QA.rescue, js/core.js) and keeps trying. Nothing is sent anywhere.
  var SAFE = QA.isOn("savesafe"), lastThumb = "";
  var SV = { id: "", upd: 0, since: 0, bad: false, kept: false, tried: 0, rescued: 0 };
  QA.SAVE_LATE = 60000;    // unsaved this long, with no save gone through: the warning comes
  QA.SAVE_SPARE = 8000;    // unsaved this long: a rescue copy is kept meanwhile
  function unsaved() { return !!(SAFE && root && SV.id === root.id && (root.updated || 0) > SV.upd && (root.log.length || chain.length > 1)); }
  function saveMark() {
    var m = $("saveMark");
    if (!m || !SAFE) return;
    var u = unsaved();
    m.hidden = !root;
    m.textContent = SV.bad ? "NOT SAVED" : u ? "Saving" : "Saved";
    m.className = "save-mark" + (SV.bad ? " bad" : u ? " busy" : "");
    var w = $("saveWarn");
    if (w.hidden === SV.bad) w.hidden = !SV.bad;
    if (SV.bad) $("saveWarnText").textContent = "This drawing is NOT being saved on this device. " +
      (SV.kept ? "A rescue copy is kept here and comes back when you open the drawing again. To be sure, " : "Do not close or reload this page yet: ") +
      "tap Download drawing file to keep everything you have drawn.";
  }
  function savedOk(upd, at) {
    if (upd > SV.upd) SV.upd = upd;
    SV.since = unsaved() ? at : 0;         // what is not saved yet was drawn since this save set off
    if (SV.bad) { SV.bad = false; QA.toast("Saved again. Everything you drew is safe on this device.", 6000); }
    if (!unsaved() && (SV.kept || SV.rescued)) { QA.rescue.drop(root.id); SV.kept = false; SV.rescued = 0; }
    saveMark();
  }
  function rescueSoon() {
    var r = root;
    if (forking) return;
    SV.rescued = Date.now();
    QA.rescue.put(r).then(function (ok) { if (r === root) { SV.kept = ok; saveMark(); } });
  }
  // The page is going out of sight with something not saved yet: a rescue copy at once, in case it never comes back.
  function spareNow() { if (!forking && unsaved() && QA.rescue.now(root)) { SV.kept = true; SV.rescued = Date.now(); } }
  function saveBad() {
    SV.bad = true; SV.tried = Date.now();
    saveMark();
    rescueSoon();
  }
  if (SAFE) setInterval(function () {
    if (!root || opening) return;
    var u = unsaved(), t = Date.now();
    if (!u) SV.since = 0; else if (!SV.since) SV.since = t;
    if (u && !SV.bad && t - SV.since > QA.SAVE_LATE) saveBad();          // nothing said it failed, and still it is not saved
    if (u && t - SV.since > QA.SAVE_SPARE && t - SV.rescued > 20000 && !drawing) rescueSoon();
    if (SV.bad && !drawing && t - SV.tried > 15000) { SV.tried = t; save(); }   // it keeps trying
    saveMark();
  }, 2000);
  // A button that leaves the studio: it saves first, and if that did not work it asks before anything is lost.
  function thenGo(go) {
    return save(true).then(function (ok) {
      if (ok === false && !window.confirm("This drawing could NOT be saved on this device.\n\nIf you leave now you may lose what you drew since it was last saved.\n\nTap Cancel to stay, then tap Download drawing file.\nTap OK to leave anyway.")) { saveMark(); return; }
      go();
    });
  }

  // ---------- quick open (15 Dec 2026, the switch `quickopen`) ----------
  // After a save, a picture of each layer of the first level is kept on the device (QA.layerPics, js/core.js),
  // with the undo's snapshots. Opening the drawing again lays those down instead of drawing every stroke,
  // and an undo redraws from strokes only what lies past them (QA.Painting.adopt, js/engine.js).
  // A sum of the log, so pictures kept for another version of the drawing are never used.
  // upto: only the first so many steps (for pictures kept at an earlier moment of the same drawing).
  function logSig(d, upto) {
    var s = 0, i, o, n = upto === undefined ? d.log.length : Math.min(upto, d.log.length);
    for (i = 0; i < n; i++) { o = d.log[i]; s = (s * 31 + (o.t || 0) + (o.p ? o.p.length : 0) + o.k.length) % 2147483647; }
    return s;
  }
  var lpTimer = 0, lpSeq = 0, lpSnaps = new Map();   // the snapshots' pictures already made: a snapshot never changes
  // One at a time (19 Dec 2026, the switch `gentle`): each layer's picture, kept until the layer changes (its
  // rev, js/engine.js), and each snapshot's. {id, n, blob}.
  var lpL = new Map(), lpS = new Map();
  function keepSoon() { clearTimeout(lpTimer); lpTimer = setTimeout(keepLayers, 2500); }
  function pngOf(c) {
    return new Promise(function (res) { c.toBlob(function (b) { c.width = 0; res(b); }, "image/png"); });
  }
  function keepLayers() {
    clearTimeout(lpTimer);
    if (!QA.isOn("quickopen") || !window.createImageBitmap || lv !== 0 || !P || P.live || drawing || opening || !root.log.length) return;
    var d = doc, seq = ++lpSeq;
    function copy(src) { var c = QA.el("canvas", { width: d.w, height: d.h }); c.getContext("2d").drawImage(src, 0, 0); return c; }
    var rec = { id: root.id, n: d.log.length, sig: logSig(d), w: d.w, h: d.h };
    if (QA.isOn("gentle")) {
      // The pictures used to be copied all at one moment: with six layers that is twelve more page-sized
      // pictures at once, which a tablet may not have room for, and then none was kept and every opening drew
      // the whole drawing again. Now one is copied and made into a file at a time, and only for a layer that
      // changed. They still match the log exactly: a layer is copied only while its rev is the one it had when
      // this began, and the lot is thrown away if anything was drawn meanwhile (the ones made stay for next time).
      var Pn = P, L = P.layers.map(function (l) { return { l: l, id: l.id, n: l.n, rev: l.rev }; }), Sn = P.snaps.slice();
      var hl = new Map(), hs = new Map(), todo = [];
      L.forEach(function (x) { if (lpL.has(x.rev)) hl.set(x.rev, lpL.get(x.rev)); else todo.push({ layer: x }); });
      Sn.forEach(function (x) { if (lpS.has(x)) hs.set(x, lpS.get(x)); else todo.push({ snap: x }); });
      lpL = hl; lpS = hs;
      var next = function () {
        if (seq !== lpSeq || P !== Pn || doc !== d || d.log.length !== rec.n || P.live || drawing || opening) return;
        var job = todo.shift(), src;
        if (!job) {
          rec.layers = L.map(function (x) { return lpL.get(x.rev); });
          rec.snaps = Sn.map(function (x) { return lpS.get(x); });
          if (rec.layers.concat(rec.snaps).every(function (x) { return x && x.blob; })) QA.layerPics.put(rec);
          return;
        }
        if (job.layer) { if (!job.layer.rev || job.layer.l.rev !== job.layer.rev) return; src = job.layer.l.canvas; }
        else { if (P.snaps.indexOf(job.snap) < 0) return; src = job.snap.canvas; }
        pngOf(copy(src)).then(function (b) {
          if (!b) return;                                // no room for it just now: tried again after the next save
          if (job.layer) lpL.set(job.layer.rev, { id: job.layer.id, n: job.layer.n, blob: b });
          else lpS.set(job.snap, { id: job.snap.id, n: job.snap.n, blob: b });
          next();
        });
      };
      next();
      return;
    }
    // Copied now, all at one moment, so the pictures match the log exactly; turned into files afterwards.
    var layers = P.layers.map(function (l) { return { id: l.id, n: l.n, b: pngOf(copy(l.canvas)) }; });
    var keep = new Map();
    P.snaps.forEach(function (s) { keep.set(s, lpSnaps.get(s) || { id: s.id, n: s.n, b: pngOf(copy(s.canvas)) }); });
    lpSnaps = keep;
    var all = layers.concat(Array.from(keep.values()));
    Promise.all(all.map(function (x) { return x.b; })).then(function (blobs) {
      if (seq !== lpSeq || blobs.some(function (b) { return !b; })) return;
      function line(x, i) { return { id: x.id, n: x.n, blob: blobs[i] }; }
      rec.layers = layers.map(line);
      rec.snaps = all.slice(layers.length).map(function (x, i) { return line(x, i + layers.length); });
      QA.layerPics.put(rec);
    });
  }
  // The kept pictures of a drawing, made ready to lay down: {n, sig, layers: [{id, n, img}], snaps}, or null.
  function loadPics(id) {
    if (!QA.isOn("quickopen") || !window.createImageBitmap) return Promise.resolve(null);
    return QA.layerPics.get(id).then(function (rec) {
      if (!rec || !Array.isArray(rec.layers)) return null;
      function bmp(x) { return createImageBitmap(x.blob).then(function (img) { return { id: x.id, n: x.n, img: img }; }); }
      return Promise.all([Promise.all(rec.layers.map(bmp)), Promise.all((rec.snaps || []).map(bmp))]).then(function (r) {
        return { n: rec.n, sig: rec.sig, layers: r[0], snaps: r[1] };
      });
    }).catch(function () { return null; });
  }
  function scheduleSave() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 900); }

  // part: only a stroke was laid down, so only its patch needs showing again.
  function afterChange(part) {
    if (!part || !swiftOn) dirty = true; else if (!dirty) dirty = 1;
    doc.updated = root.updated = Date.now();
    ensureLayer(); updateButtons(); scheduleSave();
    if (pubs) putPaint();
  }
  function record(op) {
    if (RR || opening) return;
    if (pose) endPose(true);       // a layer was being moved or bent: that is kept first, as its own step
    doc.log.push(op); P.apply(op); afterChange();
  }

  function updateButtons() {
    $("undoBtn").disabled = !P.active.length;
    $("redoBtn").disabled = !P.redo.length;
    $("delLayer").disabled = P.layers.length <= 1;
    $("addLayer").disabled = P.layers.length >= 6;
    if (LAYERPLUS) $("dupLayer").disabled = P.layers.length >= 6;
    var zb = $("zoomInto");
    zb.textContent = doc.deeper ? "Move the zoom box" : "Zoom into";
    zb.disabled = Z.pick || (!doc.deeper && chain.length >= QA.MAX_LEVELS);
  }

  // ---------- infinite zoom: levels (docs/ideas/infinite-zoom.md) ----------
  // ZOOM INTO puts a box on the paper. GO IN opens a new page of the same shape, with what was in the box lying
  // over it as a faint guide, made big. The new page is kept inside this level as deeper:{box, doc}.
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function round1(v) { return Math.round(v * 10) / 10; }
  function zoomGuideMode() {
    var m = "true";
    try { m = localStorage.getItem("qa-zoomguide") || "true"; } catch (e) {}
    return m === "blue" || m === "off" ? m : "true";
  }
  // The guide on a deeper level: the piece of the level above that was inside its box, made big.
  function setZoomGuide() {
    ghost.classList.remove("zoomguide");
    if (!zoomOn || lv === 0) return;
    var mode = zoomGuideMode();
    $("zoomGuide").value = mode;
    if (mode === "off") { ghost.hidden = true; return; }
    QA.zoomGuide(chain[lv - 1], ghost, { ink: true });
    if (mode === "blue") {
      var x = ghost.getContext("2d");
      x.drawImage(ghost, 0, 0);                      // laid down twice, so soft pencil is not too faint to follow
      x.globalCompositeOperation = "source-in";
      x.fillStyle = root.paper === "black" ? "#8fd0ff" : "#1f6fe0";
      x.fillRect(0, 0, ghost.width, ghost.height);
      x.globalCompositeOperation = "source-over";
    }
    ghost.classList.remove("showing"); ghost.classList.add("zoomguide");
    ghost.hidden = false;
  }
  // The small picture of a level on the strip. The level on the paper is copied from the paper itself.
  function paintChip(k) {
    var c = Z.chips[k];
    if (!c || k !== lv || !P || drawing || opening) return;
    P.render(vctx); dirty = false;
    c.getContext("2d").drawImage(view, 0, 0, c.width, c.height);
  }
  function buildLevels() {
    var bar = $("levelsBar"), strip = $("levelsStrip"), was = bar.hidden, n = chain.length;
    bar.hidden = !zoomOn || n < 2;
    if (bar.hidden !== was) fit();
    if (bar.hidden) return;
    $("levelsNum").textContent = "Level " + (lv + 1) + " of " + n;
    $("zoomGuideLab").hidden = lv === 0;
    // On the first level the button takes out the picture zoomed into (8 Dec 2026: it used to show only once
    // that picture was opened, so there seemed to be no way to remove one).
    var rm = $("levelRemove");
    rm.hidden = false; rm.textContent = removeWord(); clearTimeout(Z.removeTimer);
    strip.textContent = "";
    chain.forEach(function (d, k) {
      var c = Z.chips[k];
      if (!c) {
        c = Z.chips[k] = QA.el("canvas", { width: 104, height: Math.round(104 * d.h / d.w) });
        if (k !== lv) setTimeout(function () {       // drawn a little later, one at a time, so the page stays quick
          if (Z.chips[k] !== c || k === lv) return;
          var Pk = QA.renderFinal(d), full = QA.el("canvas", { width: d.w, height: d.h });
          Pk.render(full.getContext("2d"));
          c.getContext("2d").drawImage(full, 0, 0, c.width, c.height);
          Pk.free(); full.width = 0;
        }, 200 + k * 250);
      }
      strip.appendChild(QA.el("button", {
        class: "level-chip", type: "button", "aria-pressed": k === lv ? "true" : "false",
        "aria-label": "Level " + (k + 1) + (k === lv ? ", on the paper now" : ". Open it to draw on."),
        onclick: function () { goLevel(k); }
      }, [c, String(k + 1)]));
    });
    setTimeout(function () { paintChip(lv); }, 60);
  }
  function goLevel(k) {
    if (drawing || k === lv || !chain[k]) return;
    endPick();
    if (lv === 0) rootThumb = thumb(); else { P.render(vctx); dirty = false; }
    paintChip(lv);
    save();
    showLevel(k);
  }
  function startPick() {
    if (!zoomOn || !doc || drawing || RR) return;
    if (!doc.deeper && chain.length >= QA.MAX_LEVELS) { QA.toast("This drawing is as deep as it can go: " + QA.MAX_LEVELS + " levels."); return; }
    if (!doc.log.some(function (op) { return op.k === "s" || op.k === "fill"; })) { QA.toast("Draw something first, then zoom into it."); return; }
    areaClose();
    var b = QA.zoomBox(doc), r = stage.getBoundingClientRect(), w = doc.w * 0.25;
    if (b) Z.box = { x: b.x, y: b.y, w: b.w };
    else {
      // The box starts in the middle of what is on the screen.
      var cx = (r.width / 2 - V.x) / V.s, cy = (r.height / 2 - V.y) / V.s, h = w * doc.h / doc.w;
      Z.box = { x: round1(clamp(cx - w / 2, 0, doc.w - w)), y: round1(clamp(cy - h / 2, 0, doc.h - h)), w: w };
    }
    Z.pick = true; Z.drag = null;
    $("pickCap").textContent = b
      ? "Move the box, or pull its round corner to change its size. The level below may then not line up with its guide."
      : "Drag the box onto the part you want to zoom into. Pull its round corner to make it bigger or smaller.";
    $("pickGo").textContent = b ? "Keep the box here" : "Draw a new page";
    $("pickUse").hidden = !!b;   // a box that already has a level below is only being moved
    $("pickBar").hidden = false;
    fit(); drawGuides(); updateButtons();
  }
  function endPick() {
    if (!Z.pick) return;
    Z.pick = false; Z.drag = null; Z.box = null;
    $("pickBar").hidden = true;
    if (doc) { fit(); drawGuides(); updateButtons(); }
  }
  function pickDown(e) {
    var pt = toDoc(e), b = Z.box, bh = b.w * doc.h / doc.w, near = 26 / V.s;
    if (Math.abs(pt.x - (b.x + b.w)) < near && Math.abs(pt.y - (b.y + bh)) < near) Z.drag = { id: e.pointerId, size: true };
    else {
      if (pt.x < b.x || pt.x > b.x + b.w || pt.y < b.y || pt.y > b.y + bh) {   // a tap outside brings the box there
        b.x = round1(clamp(pt.x - b.w / 2, 0, doc.w - b.w)); b.y = round1(clamp(pt.y - bh / 2, 0, doc.h - bh));
      }
      Z.drag = { id: e.pointerId, ox: pt.x - b.x, oy: pt.y - b.y };
    }
    try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    drawGuides();
  }
  function pickMove(e) {
    var pt = toDoc(e), b = Z.box, W = doc.w, H = doc.h;
    if (Z.drag.size) {
      var most = Math.min(W * QA.BOX_MAX, W - b.x, (H - b.y) * W / H);
      b.w = round1(clamp(Math.max(pt.x - b.x, (pt.y - b.y) * W / H), W * QA.BOX_MIN, most));
    } else {
      var bh = b.w * H / W;
      b.x = round1(clamp(pt.x - Z.drag.ox, 0, W - b.w)); b.y = round1(clamp(pt.y - Z.drag.oy, 0, H - bh));
    }
    drawGuides();
  }
  function pickGo() {
    if (!Z.pick) return;
    var b = Z.box, box = [b.x, b.y, b.w], moved = !!doc.deeper;
    if (moved) {
      doc.deeper.box = box;
      endPick();
      doc.updated = root.updated = Date.now(); scheduleSave();
      QA.toast("The zoom box has moved. The level below may no longer line up with its guide.");
      return;
    }
    var nd = QA.newDoc(root.shape, root.paper, "", "");
    nd.shape = root.shape; nd.w = root.w; nd.h = root.h; nd.paper = root.paper;
    goIn(nd, "A new page. The faint picture is what was in the box, made big. Draw over it.");
  }
  // Puts a level below this one, inside the box that is being chosen, and opens it.
  function goIn(nd, say) {
    var b = Z.box, box = [b.x, b.y, b.w];
    if (lv === 0) rootThumb = thumb();
    paintChip(lv);
    doc.deeper = { box: box, doc: nd };
    chain = QA.allLevels(root);
    endPick();
    doc.updated = root.updated = Date.now();
    Z.chips.length = lv + 1;
    showLevel(lv + 1);
    save();
    QA.toast(say);
  }
  // "Use a drawing": a drawing already on this device, or one from AJ's gallery, becomes the level inside the
  // box. A COPY goes in, so the drawing it came from is not touched. It must be the same shape as this one; it is shown on this
  // drawing's paper. If it has levels of its own they come too, as far as the drawing may go deep.
  function closeUse() { var d = $("useDlg"); if (d.close) d.close(); else d.removeAttribute("open"); useRun++; }
  var useRun = 0, ajDocs = {};
  // AJ's published drawings (the project's and the shelf's), without any she has hidden. Read only: nothing is sent.
  function ajPieces() {
    var gone = fetch("api/hidden.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("none"); return r.json(); })
      .then(function (j) { return j && Array.isArray(j.art) ? j.art : []; }, function () { return []; });
    return Promise.all([QA.published("art"), gone]).then(function (r) {
      return r[0].filter(function (p) {
        return p && typeof p.file === "string" && /^[a-z0-9][a-z0-9._-]*\.json$/i.test(p.file) && r[1].indexOf(p.file) === -1;
      }).slice(0, 40);
    }, function () { return []; });
  }
  function ajDoc(piece) {
    if (ajDocs[piece.file]) return Promise.resolve(ajDocs[piece.file]);
    return fetch(QA.pieceUrl("art", piece.file)).then(function (r) { if (!r.ok) throw new Error("missing"); return r.json(); })
      .then(function (d) { if (!QA.isDoc(d)) throw new Error("not a drawing"); ajDocs[piece.file] = d; return d; });
  }
  function useEmpty() {
    if (!$("useMine").children.length && !$("useAj").children.length) {
      $("useNote").textContent = "There is nothing of this shape yet, on this device or in AJ's gallery. Press Cancel, then Draw a new page.";
    }
  }
  function openUse() {
    if (!Z.pick || doc.deeper) return;
    var run = ++useRun, mine = $("useMine"), aj = $("useAj"), d = $("useDlg");
    mine.textContent = ""; aj.textContent = "";
    $("useMineH").hidden = true; $("useAjH").hidden = true;
    $("useNote").textContent = "A copy of the drawing you pick goes inside the box, and the replay zooms into it. Only drawings of the same shape as this one are shown.";
    if (d.showModal) { if (!d.open) d.showModal(); } else d.setAttribute("open", "");
    var local = QA.store.list().then(function (metas) {
      if (run !== useRun) return;
      metas.filter(function (m) { return m.id !== root.id && m.w === root.w && m.h === root.h && (m.strokes || 0) > 0; })
        .slice(0, 60).forEach(function (m) {
          $("useMineH").hidden = false;
          mine.appendChild(QA.el("button", { class: "use-pick", type: "button", onclick: function () { useMine(m.id); } }, [
            m.thumb && /^data:image\//.test(m.thumb) ? QA.el("img", { src: m.thumb, alt: "" }) : QA.el("span", { class: "blank" }),
            m.title || "Untitled drawing"
          ]));
        });
    }, function () {});
    // AJ's gallery: each drawing is opened to find its shape and to draw its small picture, one at a time.
    var gallery = ajPieces().then(function (pieces) {
      var chain2 = Promise.resolve();
      pieces.forEach(function (piece) {
        chain2 = chain2.then(function () {
          if (run !== useRun) return;
          return ajDoc(piece).then(function (src) {
            if (run !== useRun || src.w !== root.w || src.h !== root.h) return;
            var c = QA.el("canvas", { width: 300, height: Math.round(300 * src.h / src.w) });
            var Pk = QA.renderFinal(src), full = QA.el("canvas", { width: src.w, height: src.h });
            Pk.render(full.getContext("2d"));
            c.getContext("2d").drawImage(full, 0, 0, c.width, c.height);
            Pk.free(); full.width = 0;
            $("useAjH").hidden = false;
            aj.appendChild(QA.el("button", { class: "use-pick", type: "button", onclick: function () { useDoc(src); } }, [
              c, (piece.title || src.title || "Untitled") + ", by AJ"
            ]));
          }, function () {});
        });
      });
      return chain2;
    });
    Promise.all([local, gallery]).then(function () { if (run === useRun) useEmpty(); });
  }
  function useMine(id) {
    QA.store.get(id).then(useDoc, function () { closeUse(); QA.toast("That drawing couldn't be opened."); });
  }
  function useDoc(src) {
    closeUse();
    if (!Z.pick || doc.deeper) return;
    if (!QA.isDoc(src) || src.w !== root.w || src.h !== root.h) { QA.toast("That drawing can't be used here."); return; }
    var nd = JSON.parse(JSON.stringify(src)), room = QA.MAX_LEVELS - (lv + 1), cut = false, d = nd, n = 1;
    nd.id = QA.newDoc(root.shape, root.paper, "", "").id;
    nd.title = ""; nd.prompt = "";
    delete nd.along; delete nd.steps; delete nd.snapOf; delete nd.demo;
    // Every level that comes in takes this drawing's paper, and no more levels come than there is room for.
    while (d) {
      d.paper = root.paper; d.shape = root.shape;
      if (d.deeper && n >= room) { delete d.deeper; cut = true; }
      d = d.deeper && d.deeper.doc; n++;
    }
    goIn(nd, cut ? "The drawing is in, but only as deep as this one may go (" + QA.MAX_LEVELS + " levels)."
      : "A copy of that drawing is inside the box now. You can draw on it here too.");
  }
  $("pickUse").addEventListener("click", openUse);
  $("useCancel").addEventListener("click", closeUse);
  function removeWord() { return lv === 0 ? "Remove the zoom picture" : "Remove this level"; }
  function removeLevel() {
    if (drawing || chain.length < 2) return;
    var rm = $("levelRemove"), from = Math.max(1, lv);   // on the first level: the level below it, and all below that
    if (rm.textContent !== "Really remove?") {
      rm.textContent = "Really remove?";
      clearTimeout(Z.removeTimer);
      Z.removeTimer = setTimeout(function () { rm.textContent = removeWord(); }, 4000);
      return;
    }
    var gone = chain.length - from;
    delete chain[from - 1].deeper;
    chain = QA.allLevels(root);
    Z.chips.length = chain.length;
    root.updated = Date.now();
    endPick();
    showLevel(chain.length - 1);
    save();
    QA.toast(gone === 1 ? "That level is removed." : "That level and the " + (gone - 1) + " below it are removed.");
  }
  $("zoomInto").addEventListener("click", startPick);
  $("pickGo").addEventListener("click", pickGo);
  $("pickCancel").addEventListener("click", endPick);
  $("levelRemove").addEventListener("click", removeLevel);
  $("zoomGuide").addEventListener("change", function (e) {
    try { localStorage.setItem("qa-zoomguide", e.target.value); } catch (err) {}
    setZoomGuide();
  });

  // ---------- layers ----------
  function ensureLayer() {
    if (!P.layer(S.layer)) { S.layer = P.layers[P.layers.length - 1].id; }
    buildLayers();
  }
  // Layer names (19 Dec 2026, the switch `layernames`; Clive: "We would also like the ability to label layers").
  // A level may carry names:{layer id: text}, 24 letters at most. A name is only a label in this list: it is
  // not a step, it is not replayed, and no page shows it to anyone else. No name means "Layer 3" as before.
  var namesOn = QA.isOn("layernames"), NAME_MAX = 24, naming = 0;
  function layerName(id) {
    var n = namesOn && doc.names && typeof doc.names[id] === "string" ? doc.names[id] : "";
    return n || "Layer " + id;
  }
  function nameLayer(id, text) {
    text = String(text || "").replace(/\s+/g, " ").trim().slice(0, NAME_MAX);
    var was = (doc.names && doc.names[id]) || "";
    naming = 0;
    if (text === "Layer " + id) text = "";
    if (text !== was) {
      if (text) { if (!doc.names || typeof doc.names !== "object") doc.names = {}; doc.names[id] = text; }
      else if (doc.names) { delete doc.names[id]; if (!Object.keys(doc.names).length) delete doc.names; }
      doc.updated = root.updated = Date.now();
      scheduleSave();
    }
    buildLayers();
  }
  // ---------- layers moved by dragging (24 Dec 2026, the switch `layerdrag`) ----------
  // Clive: "Could we have it so layers can be ordered by dragging them up and down?" Each row has a small picture
  // of its layer at its left end, and that picture is the handle: drag it up or down the list (finger, pencil or
  // mouse), or press the arrow keys on it, or press Move up or Move down for the layer chosen. Letting go keeps
  // ONE step, {k:"order", ids} (js/engine.js, the top): the replay shows the move, Undo puts the stack back, and
  // no layer is drawn again. A tap on the picture without a drag chooses the layer.
  // The small pictures are made a moment after a layer changes, only for the layer that changed, and only while
  // the list can be seen: nothing is added to the work of a stroke.
  var DRAG = QA.isOn("layerdrag"), lift = null, lpics = {}, lpicsOf = null, lpicTimer = 0;
  function stackIds() { return P.layers.map(function (l) { return l.id; }); }
  function restack(ids) {
    var was = stackIds();
    if (drawing || RR || opening || ids.length !== was.length || ids.join() === was.join()) return false;
    record({ k: "order", ids: ids, t: now() });
    return true;
  }
  // by: 1 is one place up the picture, -1 one place down.
  function nudgeLayer(id, by) {
    var ids = stackIds(), i = ids.indexOf(id), j = i + by;
    if (i < 0 || j < 0 || j >= ids.length) return false;
    ids.splice(i, 1); ids.splice(j, 0, id);
    return restack(ids);
  }
  function layerPic(l) {
    if (lpicsOf !== P) { lpics = {}; lpicsOf = P; }
    var k = lpics[l.id];
    if (!k) k = lpics[l.id] = { rev: 0, c: QA.el("canvas", { class: "lpic", width: 72, height: Math.max(8, Math.round(72 * P.h / P.w)) }) };
    if (k.rev !== l.rev) { clearTimeout(lpicTimer); lpicTimer = setTimeout(drawLayerPics, 350); }
    return k.c;
  }
  function drawLayerPics() {
    if (!P || lpicsOf !== P || !$("layerList").offsetWidth) return;
    P.layers.forEach(function (l) {
      var k = lpics[l.id], x;
      if (!k || k.rev === l.rev) return;
      x = k.c.getContext("2d");
      x.drawImage(P.paper, 0, 0, k.c.width, k.c.height);
      x.drawImage(l.canvas, 0, 0, k.c.width, k.c.height);
      k.rev = l.rev;
    });
  }
  // The handle of one row. While it is held the list is not rebuilt (buildLayers waits), and the OTHER rows are
  // moved round the held one, so the held one never leaves the page and keeps hold of the finger.
  function gripFor(l, name, row, list) {
    var grip = QA.el("button", { class: "lgrip", type: "button", title: "Drag up or down to move this layer",
      "aria-label": "Move " + name + ": drag it up or down the list, or press the up or down arrow key" }, [layerPic(l)]);
    grip.addEventListener("pointerdown", function (e) {
      if (lift || naming || drawing || RR || opening || (e.pointerType === "mouse" && e.button !== 0)) return;
      try { grip.setPointerCapture(e.pointerId); } catch (x) {}
      lift = { id: l.id, pid: e.pointerId, y: e.clientY, moved: false };
    });
    grip.addEventListener("pointermove", function (e) {
      if (!lift || lift.pid !== e.pointerId || lift.id !== l.id) return;
      if (!lift.moved && Math.abs(e.clientY - lift.y) < 6) return;
      if (!lift.moved) { lift.moved = true; row.classList.add("lifted"); }
      e.preventDefault();
      var others = Array.prototype.filter.call(list.children, function (r) { return r !== row; }), n = 0, i;
      others.forEach(function (r) { var b = r.getBoundingClientRect(); if (e.clientY > b.top + b.height / 2) n++; });
      if (Array.prototype.indexOf.call(list.children, row) === n) return;
      for (i = 0; i < n; i++) list.insertBefore(others[i], row);
      for (i = n; i < others.length; i++) list.appendChild(others[i]);
    });
    function drop(e, cancel) {
      if (!lift || lift.pid !== e.pointerId || lift.id !== l.id) return;
      var moved = lift.moved && !cancel;
      lift = null;
      // The list reads from the top of the picture down; the step is kept from the bottom up.
      var ids = Array.prototype.map.call(list.children, function (r) { return Number(r.getAttribute("data-layer")); }).reverse();
      if (!cancel) S.layer = l.id;
      if (moved && restack(ids)) QA.toast("Layer moved. Undo puts it back.");
      else buildLayers();
    }
    grip.addEventListener("pointerup", function (e) { drop(e, false); });
    grip.addEventListener("pointercancel", function (e) { drop(e, true); });
    // If the hold is lost with no word of its end (the page went out of sight mid-drag), the list is set free again.
    grip.addEventListener("lostpointercapture", function (e) { drop(e, true); });
    grip.addEventListener("click", function () { if (S.layer !== l.id && !lift) { S.layer = l.id; buildLayers(); } });
    grip.addEventListener("keydown", function (e) {
      var by = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0;
      if (!by) return;
      e.preventDefault(); e.stopPropagation();        // the arrows here move the layer; they are not the studio's shortcuts
      S.layer = l.id;
      if (!nudgeLayer(l.id, by)) buildLayers();
      var g = list.querySelector('[data-layer="' + l.id + '"] .lgrip');
      if (g) g.focus();
    });
    return grip;
  }
  if (DRAG) {
    $("layerUp").addEventListener("click", function () { nudgeLayer(S.layer, 1); });
    $("layerDown").addEventListener("click", function () { nudgeLayer(S.layer, -1); });
  }

  function buildLayers() {
    var list = $("layerList");
    if (naming && list.querySelector(".lname-edit")) return;   // a name is being typed: the list is left alone
    if (lift) return;                                          // a layer is being dragged: the list is left alone
    list.textContent = "";
    P.layers.slice().reverse().forEach(function (l) {
      var shown = P.isVisible(l.id), name = layerName(l.id), kids;
      if (naming === l.id) {
        var box = QA.el("input", { class: "lname-edit", type: "text", maxlength: String(NAME_MAX), value: doc.names && doc.names[l.id] ? doc.names[l.id] : "",
          placeholder: "Layer " + l.id, "aria-label": "Name for layer " + l.id, enterkeyhint: "done" });
        var settle = function () { if (naming === l.id) nameLayer(l.id, box.value); };
        box.addEventListener("keydown", function (e) {
          e.stopPropagation();                               // letters typed here are not the studio's shortcuts
          if (e.key === "Enter") settle();
          else if (e.key === "Escape") { naming = 0; buildLayers(); }
        });
        box.addEventListener("blur", settle);
        kids = [box];
      } else {
        // After the name, in a few letters: how strongly the layer is shown, and "inside" for colour inside only.
        var tag = [];
        if (LAYERPLUS && P.strength(l.id) < 100) tag.push(P.strength(l.id) + "%");
        if (lockedIn(l.id)) tag.push("inside");
        kids = [QA.el("button", { class: "lname", type: "button", text: name, "aria-pressed": l.id === S.layer ? "true" : "false",
          onclick: function () { S.layer = l.id; buildLayers(); } })];
        if (tag.length) kids.push(QA.el("span", { class: "ltag", text: tag.join(" \u00b7 ") }));
        if (namesOn) kids.push(QA.el("button", { class: "eye", type: "button", text: "Name", "aria-label": "Give " + name + " a name",
          onclick: function () { naming = l.id; buildLayers(); } }));
        kids.push(QA.el("button", { class: "eye", type: "button", text: shown ? "Shown" : "Hidden", "aria-label": name + (shown ? " is shown. Hide it." : " is hidden. Show it."),
          onclick: function () { record({ k: "vis", id: l.id, on: !shown, t: now() }); } }));
      }
      var row = QA.el("div", { class: "layer-row" + (namesOn ? " named" : "") + (l.id === S.layer ? " on" : "") + (DRAG ? " drag" : "") + (shown ? "" : " hid"), "data-layer": String(l.id) });
      (DRAG ? [gripFor(l, name, row, list), QA.el("div", { class: "lbody" }, kids)] : kids).forEach(function (k) { row.appendChild(k); });
      list.appendChild(row);
    });
    if (DRAG) {
      var at = P.layers.indexOf(P.layer(S.layer));
      $("layerUp").disabled = at < 0 || at >= P.layers.length - 1;
      $("layerDown").disabled = at < 1;
    }
    // Straight away, inside the tap itself: a tablet only brings its keyboard up that way.
    var eb = list.querySelector(".lname-edit");
    if (eb) { try { eb.focus(); eb.select(); } catch (e) {} }
    // The settings of the layer chosen, under the list.
    if (LAYERPLUS && !fading) { $("layerFade").value = P.strength(S.layer); $("layerFadeOut").textContent = P.strength(S.layer); }
    if (MERGE) $("mergeLayer").disabled = P.layers.indexOf(P.layer(S.layer)) < 1;   // the bottom layer has nothing below it
    if (INSIDE) $("layerLock").checked = lockedIn(S.layer);
  }
  // ---------- more for a layer (20 Dec 2026, the switches `layerplus` and `inside`; docs/ideas/handy.md) ----------
  // Strength: how strongly the whole layer is shown, kept in the drawing as the step {k:"fade", id, a}. While
  // the slider is dragged the paper follows it; the step is written once, when it is let go.
  // Copy this layer: the step {k:"layer+", id, from}. The copy takes the name (with "copy"), the strength and
  // the lock of the layer it was made from.
  // Colour inside only: doc.locks:{layer id: 1}. While it is on, each stroke of colour on that layer carries
  // in:1 and is laid only where the layer already has paint. The rubber and the blend tools are not changed.
  var LAYERPLUS = QA.isOn("layerplus"), INSIDE = QA.isOn("inside"), fading = 0;
  function lockedIn(id) { return !!(INSIDE && doc.locks && doc.locks[id]); }
  function setLock(id, on) {
    if (on) { if (!doc.locks || typeof doc.locks !== "object") doc.locks = {}; doc.locks[id] = 1; }
    else if (doc.locks) { delete doc.locks[id]; if (!Object.keys(doc.locks).length) delete doc.locks; }
    doc.updated = root.updated = Date.now();
    scheduleSave();
  }
  // Has this layer anything on it? (A stroke of its own, or it began as a copy, and it has not been wiped since.)
  function layerHasPaint(id) {
    var has = false;
    P.active.forEach(function (o) {
      if ((o.k === "s" && o.layer === id && !QA.TOOLS[o.tool].direct) || (o.k === "fill" && o.layer === id && o.tool !== "eraser") || (o.k === "layer+" && o.id === id && typeof o.from === "number") || (o.k === "merge" && o.layer === id)) has = true;
      else if (o.k === "clear" && o.layer === id) has = false;
    });
    return has;
  }
  if (LAYERPLUS) {
    $("layerFade").addEventListener("input", function (e) {
      if (!doc || RR || opening || drawing) return;
      var v = Number(e.target.value);
      if (!fading) fading = { id: S.layer, was: P.strength(S.layer) };
      $("layerFadeOut").textContent = v;
      P.fade[fading.id] = v; dirty = true;             // shown at once; written as a step when the slider is let go
    });
    $("layerFade").addEventListener("change", function (e) {
      var f = fading, v = Number(e.target.value);
      fading = 0;
      if (!doc || RR || opening) return;
      if (!f) f = { id: S.layer, was: P.strength(S.layer) };
      if (!P.layer(f.id)) return;
      P.fade[f.id] = f.was;
      if (v !== f.was) record({ k: "fade", id: f.id, a: v, t: now() }); else { dirty = true; buildLayers(); }
    });
    $("dupLayer").addEventListener("click", function () {
      if (P.layers.length >= 6 || drawing || RR || opening) return;
      var from = S.layer, id = doc.nextLayer++, name = layerName(from), a = P.strength(from), lock = lockedIn(from);
      record({ k: "layer+", id: id, from: from, t: now() });
      if (a < 100) record({ k: "fade", id: id, a: a, t: now() });
      if (namesOn) { if (!doc.names || typeof doc.names !== "object") doc.names = {}; doc.names[id] = (name.slice(0, NAME_MAX - 5) + " copy"); }
      if (lock) setLock(id, true);
      S.layer = id; buildLayers();
      QA.toast("Layer copied. The copy sits just above it. Undo takes it away.");
    });
  }
  if (INSIDE) {
    $("layerLock").addEventListener("change", function (e) {
      if (!doc) return;
      setLock(S.layer, e.target.checked);
      buildLayers();
      if (e.target.checked && !layerHasPaint(S.layer)) QA.toast("Colour inside only is on. This layer has nothing on it yet, so nothing can be coloured until it is switched off.");
    });
  }
  $("addLayer").addEventListener("click", function () {
    if (P.layers.length >= 6) return;
    var id = doc.nextLayer++;
    record({ k: "layer+", id: id, t: now() });
    S.layer = id; buildLayers();
  });
  $("clearLayer").addEventListener("click", function () {
    record({ k: "clear", layer: S.layer, t: now() });
    QA.toast("Layer wiped. Undo brings it back.");
  });
  $("delLayer").addEventListener("click", function () {
    if (P.layers.length <= 1) return;
    record({ k: "layer-", id: S.layer, t: now() });
    QA.toast("Layer deleted. Undo brings it back.");
  });
  $("layersBtn").addEventListener("click", function () { $("layersPanel").hidden = !$("layersPanel").hidden; if (DRAG) drawLayerPics(); });

  // ---------- shaping a layer (20 Dec 2026, the switches `merge`, `shape`, `warp`; docs/ideas/shape.md) ----------
  // MERGE DOWN: the step {k:"merge", layer, from, a}: the layer chosen is laid onto the one just below it, as
  // strongly as it was shown, and is gone. Undo brings both back.
  // MOVE OR RESIZE: a frame with handles round what is on the layer. Drag anywhere to move it, a corner to make
  // it bigger or smaller, a side to stretch it, the knob above to turn it. Nothing is written until Done:
  // then one step, {k:"shape", layer, m}. While it lasts the engine shows the layer through P.pose.
  // WARP: nine handles; the picture bends to follow them. The step {k:"shape", layer, box, w}. While a handle
  // is dragged a small quick picture is shown (QA.warpLook); the real one is made on Done.
  // While a layer is being shaped everything but the paper, the bar and the zoom buttons waits (body.posing).
  var MERGE = QA.isOn("merge"), SHAPE = QA.isOn("shape"), WARP = QA.isOn("warp");
  var pose = null, over = $("poseOver"), octx = over.getContext("2d");
  var GRAB = 24, LOOK_DRAG = 160000, LOOK_REST = 1000000;   // how near a handle a touch must be (screen dots); how many dots the quick look has
  // For each of the nine warp handles: how far the others go with it (handle number: share).
  var WARP_SHARE = [{ 1: 0.5, 3: 0.5, 4: 0.25 }, { 4: 0.5 }, { 1: 0.5, 5: 0.5, 4: 0.25 }, { 4: 0.5 }, {}, { 4: 0.5 }, { 3: 0.5, 7: 0.5, 4: 0.25 }, { 4: 0.5 }, { 5: 0.5, 7: 0.5, 4: 0.25 }];
  if (MERGE) $("mergeLayer").addEventListener("click", function () {
    if (!doc || drawing || RR || opening || pose) return;
    var i = P.layers.indexOf(P.layer(S.layer));
    if (i < 1) return;
    var from = S.layer, into = P.layers[i - 1].id, a = P.strength(from), low = P.strength(into), name = layerName(into);
    if (!P.isVisible(from) || !P.isVisible(into)) { QA.toast("Show both layers first, then merge them."); return; }
    var op = { k: "merge", layer: into, from: from, t: now() };
    if (a < 100) op.a = Math.max(1, a);
    S.layer = into;
    record(op);
    QA.toast("Merged into " + name + ". Undo brings both layers back." + (low < 100 ? " " + name + " is shown at " + low + "%, so what was merged is now shown that faintly too." : ""));
  });
  function rot(x, y, deg) {
    var q = ((deg % 360) + 360) % 360, c, s;
    if (q % 90 === 0) { c = [1, 0, -1, 0][q / 90]; s = [0, 1, 0, -1][q / 90]; }      // quarter turns are exact
    else { c = Math.cos(q * Math.PI / 180); s = Math.sin(q * Math.PI / 180); }
    return { x: x * c - y * s, y: x * s + y * c };
  }
  // The six numbers of the move so far. A plain move, a flip and a quarter turn land on whole dots.
  function poseM() {
    var b = pose.box, cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2, u = rot(pose.sx, 0, pose.r), v = rot(0, pose.sy, pose.r);
    var m = [u.x, u.y, v.x, v.y].map(function (n) { return Math.round(n * 1e6) / 1e6; });
    var e = pose.c.x - (m[0] * cx + m[2] * cy), f = pose.c.y - (m[1] * cx + m[3] * cy);
    var whole = m.every(function (n) { return n === Math.round(n); });
    m.push(whole ? Math.round(e) : Math.round(e * 100) / 100, whole ? Math.round(f) : Math.round(f * 100) / 100);
    return m;
  }
  function gridPts(b) {
    var out = [], i, j;
    for (j = 0; j < 3; j++) for (i = 0; i < 3; i++) out.push(b[0] + b[2] * i / 2, b[1] + b[3] * j / 2);
    return out;
  }
  // The step the pose would write, or null if nothing has been changed.
  function poseOp() {
    if (pose.mode === "warp") {
      var g = gridPts(pose.wbox), w = pose.pts.map(function (n) { return Math.round(n * 10); });
      if (!w.some(function (n, i) { return n !== Math.round(g[i] * 10); })) return null;
      return { k: "shape", layer: pose.id, box: pose.wbox.slice(), w: w };
    }
    var m = poseM();
    if (m[0] === 1 && m[1] === 0 && m[2] === 0 && m[3] === 1 && m[4] === 0 && m[5] === 0) return null;
    return { k: "shape", layer: pose.id, m: m };
  }
  // Where the handles are, in the page's units. Move: four corners, four sides and the knob. Warp: the nine points.
  function poseHandles() {
    var out = [], i;
    if (pose.mode === "warp") {
      for (i = 0; i < 9; i++) if (!pose.persp || i % 2 === 0 && i !== 4) out.push({ kind: "pt", i: i, x: pose.pts[i * 2], y: pose.pts[i * 2 + 1] });
      return out;
    }
    var hw = pose.box[2] / 2, hh = pose.box[3] / 2, c = pose.c, q;
    [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [1, 0], [0, 1], [-1, 0]].forEach(function (h) {
      q = rot(pose.sx * h[0] * hw, pose.sy * h[1] * hh, pose.r);
      out.push({ kind: h[0] && h[1] ? "corner" : "side", hx: h[0], hy: h[1], x: c.x + q.x, y: c.y + q.y });
    });
    q = rot(0, -(Math.abs(pose.sy) * hh + 46 / V.s), pose.r);
    out.push({ kind: "turn", x: c.x + q.x, y: c.y + q.y });
    return out;
  }
  // For the walks that try the studio with a pretend finger: where each handle is on the stage, in screen dots.
  QA.poseHandles = function () { return pose ? poseHandles().map(function (h) { return { kind: h.kind, x: h.x * V.s + V.x, y: h.y * V.s + V.y }; }) : []; };
  // The frame and the handles, drawn over the whole stage in the screen's own dots.
  function overFit() {           // the sheet over the stage, the stage's size, wiped
    var r = stage.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1), W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
    if (over.width !== W || over.height !== H) { over.width = W; over.height = H; }
    octx.setTransform(dpr, 0, 0, dpr, 0, 0);
    octx.clearRect(0, 0, r.width, r.height);
    return octx;
  }
  function drawPose() {
    var g = overFit(), hs = poseHandles(), i, j, a, p;
    function sx(x) { return x * V.s + V.x; }
    function sy(y) { return y * V.s + V.y; }
    function path(pts) { g.beginPath(); for (var k = 0; k < pts.length; k += 2) { if (k) g.lineTo(sx(pts[k]), sy(pts[k + 1])); else g.moveTo(sx(pts[k]), sy(pts[k + 1])); } }
    function line(pts, shut, faint) {
      path(pts); if (shut) g.closePath();
      g.lineWidth = 4; g.strokeStyle = faint ? "rgba(255,255,255,.5)" : "rgba(255,255,255,.9)"; g.stroke();
      g.lineWidth = 1.6; g.strokeStyle = faint ? "rgba(31,111,224,.6)" : "#1f6fe0"; g.stroke();
    }
    g.lineJoin = "round";
    if (pose.mode === "warp") {
      // The bent frame: each line of the three by three grid, as the smooth curve through its three points.
      var P9 = pose.pts, at = function (u, v) {
        var L = [2 * (u - 0.5) * (u - 1), -4 * u * (u - 1), 2 * u * (u - 0.5)], M = [2 * (v - 0.5) * (v - 1), -4 * v * (v - 1), 2 * v * (v - 0.5)], x = 0, y = 0, f;
        for (j = 0; j < 3; j++) for (i = 0; i < 3; i++) { f = L[i] * M[j]; x += f * P9[(j * 3 + i) * 2]; y += f * P9[(j * 3 + i) * 2 + 1]; }
        return [x, y];
      };
      [0, 0.5, 1].forEach(function (f) {
        var across = [], down = [];
        for (a = 0; a <= 24; a++) { across = across.concat(at(a / 24, f)); down = down.concat(at(f, a / 24)); }
        line(across, false, f === 0.5); line(down, false, f === 0.5);
      });
    } else {
      line([hs[0].x, hs[0].y, hs[1].x, hs[1].y, hs[2].x, hs[2].y, hs[3].x, hs[3].y], true, false);
      line([hs[4].x, hs[4].y, hs[8].x, hs[8].y], false, false);
    }
    for (i = 0; i < hs.length; i++) {
      p = hs[i];
      g.beginPath(); g.arc(sx(p.x), sy(p.y), p.kind === "side" ? 7 : 10, 0, 6.2832);
      g.fillStyle = p.kind === "turn" ? "#ffffff" : "#1f6fe0"; g.fill();
      g.lineWidth = 3; g.strokeStyle = p.kind === "turn" ? "#1f6fe0" : "#ffffff"; g.stroke();
    }
  }
  // Shows the layer as the pose has it. Move: the engine draws the layer through the six numbers. Warp: a
  // small picture of the layer, bent, takes its place until Done.
  function showPose(rest) {
    if (!pose) return;
    if (pose.mode === "warp") {
      var L = rest ? pose.fine : pose.quick, op = { box: pose.wbox, w: pose.pts.map(function (n) { return n * 10; }) };
      if (QA.warpLook(L.S, L.k, op, L.D)) { L.x.putImageData(L.D, 0, 0); P.pose = { id: pose.id, img: L.c }; }
    } else P.pose = { id: pose.id, m: poseM() };
    dirty = true;
    drawPose();
  }
  // A small copy of the layer for the quick look: about "dots" dots, and never bigger than the layer.
  function lookOf(dots) {
    var k = Math.min(1, Math.sqrt(dots / (doc.w * doc.h))), w = Math.max(1, Math.round(doc.w * k)), h = Math.max(1, Math.round(doc.h * k));
    var c = QA.el("canvas", { width: w, height: h }), x = c.getContext("2d");
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
    x.drawImage(P.layer(pose.id).canvas, 0, 0, w, h);
    var S = x.getImageData(0, 0, w, h);
    return { k: w / doc.w, c: c, x: x, S: S, D: x.createImageData(w, h) };
  }
  function freeLooks() {
    if (!pose) return;
    [pose.quick, pose.fine].forEach(function (L) { if (L) L.c.width = L.c.height = 0; });
    pose.quick = pose.fine = null;
  }
  function poseBar() {
    var warp = pose.mode === "warp";
    $("poseCap").textContent = warp && pose.persp ? "Drag a corner and the picture leans away, like a wall or a floor seen at a slant. Done keeps it." : warp
      ? "Drag any of the nine round handles and the picture bends to follow. Done keeps it."
      : "Drag to move it. A corner makes it bigger or smaller, a side stretches it, the knob on top turns it. Done keeps it.";
    $("poseMove").setAttribute("aria-pressed", warp ? "false" : "true");
    $("poseWarp").setAttribute("aria-pressed", warp && !pose.persp ? "true" : "false");
    $("posePersp").setAttribute("aria-pressed", warp && pose.persp ? "true" : "false");
    ["poseFlipX", "poseFlipY", "poseTurn"].forEach(function (id) { $(id).hidden = warp; });
  }
  // Sets a mode up afresh from what is on the layer now. false: the layer is bare.
  function setPoseMode(mode) {
    var b = P.bounds(pose.id);
    freeLooks();
    pose.drag = null;
    if (!b) return false;
    pose.mode = mode; pose.box = b;
    if (mode === "warp") {
      // The box is two dots bigger all round than the paint, so the rim of the bent picture is bare and stays soft.
      pose.wbox = [b[0] - 2, b[1] - 2, b[2] + 4, b[3] + 4];
      pose.pts = gridPts(pose.wbox);
      pose.quick = lookOf(LOOK_DRAG); pose.fine = lookOf(LOOK_REST);
      P.pose = null;                                 // nothing is bent yet: the layer itself shows
      dirty = true; drawPose();
    } else {
      pose.c = { x: b[0] + b[2] / 2, y: b[1] + b[3] / 2 }; pose.r = 0; pose.sx = 1; pose.sy = 1;
      showPose();
    }
    poseBar();
    return true;
  }
  function startPose(mode) {
    if (!doc || drawing || RR || opening || pose || Z.pick) return;
    if (A && A.show) stopShow();
    if (!P.isVisible(S.layer)) { QA.toast("This layer is hidden. Show it first."); return; }
    areaClose();
    pose = { id: S.layer };
    if (!setPoseMode(mode)) { pose = null; QA.toast("This layer has nothing on it yet."); return; }
    tap = null; clearTimeout(holdTimer); cursor.style.display = "none";
    if (BRUSHES) closeTray();
    if (window.matchMedia && matchMedia("(max-width: 900px)").matches) $("layersPanel").hidden = true;
    document.body.classList.add("posing");
    $("poseBar").hidden = false; over.hidden = false;
    fit(); drawPose();
  }
  // Writes what the pose has done as one step, if it has done anything. Answers true if it wrote one.
  function keepPose() {
    var op = poseOp();
    if (!op) return false;
    op.t = now();
    var p = pose;
    pose = null; P.pose = null;                       // record() must see no pose: the step is done on the layer itself
    record(op);
    pose = p;
    return true;
  }
  function endPose(keep) {
    if (!pose) return;
    var wrote = keep && keepPose(), warp = pose.mode === "warp";
    freeLooks();
    pose = null; P.pose = null;
    document.body.classList.remove("posing");
    $("poseBar").hidden = true; over.hidden = true; over.width = over.height = 0;
    dirty = true;
    fit();
    if (wrote) QA.toast(warp ? "Bent. Undo puts it back." : "Done. Undo puts it back.");
  }
  // From Move to Warp or back: what has been done so far is kept as a step first.
  // persp: Warp with the four corners only (Perspective, below).
  function switchPose(mode, persp) {
    if (!pose || (pose.mode === mode && !pose.persp === !persp) || pose.drag) return;
    keepPose();
    pose.persp = !!persp;
    if (!setPoseMode(mode)) { endPose(false); QA.toast("Nothing of this layer is left on the page. Undo brings it back."); }
  }
  // PERSPECTIVE (21 Dec 2026, the switch `persp`; AJ: "add a square and warp its perspective"): Warp with the four
  // corner handles only. The five points between go where a flat sheet seen at a slant would have them, so
  // straight sides stay straight. The step written is the same warp step as ever. Inside out: spread evenly.
  function perspFill(p) {
    var x0 = p[0], y0 = p[1], x1 = p[4], y1 = p[5], x2 = p[16], y2 = p[17], x3 = p[12], y3 = p[13];
    var ax = x1 - x2, bx = x3 - x2, cx = x0 - x1 + x2 - x3, ay = y1 - y2, by = y3 - y2, cy = y0 - y1 + y2 - y3;
    var den = ax * by - bx * ay, g = den ? (cx * by - bx * cy) / den : 0, h = den ? (ax * cy - cx * ay) / den : 0, i, u, v, w;
    if (!(1 + g > 0.2 && 1 + h > 0.2 && 1 + g + h > 0.2)) g = h = 0;
    for (i = 1; i < 8; i++) {
      if (i % 2 === 0 && i !== 4) continue;
      u = (i % 3) / 2; v = Math.floor(i / 3) / 2; w = g * u + h * v + 1;
      p[i * 2] = round1(g || h ? ((x1 - x0 + g * x1) * u + (x3 - x0 + h * x3) * v + x0) / w : x0 + (x1 - x0) * u + (x3 - x0) * v + cx * u * v);
      p[i * 2 + 1] = round1(g || h ? ((y1 - y0 + g * y1) * u + (y3 - y0 + h * y3) * v + y0) / w : y0 + (y1 - y0) * u + (y3 - y0) * v + cy * u * v);
    }
  }
  function poseDown(e) {
    var role = "ignore", d = pose.drag;
    if (e.pointerType === "touch") {
      if (fingersOn && e.isPrimary) dropTouches(e.pointerId);     // the first finger down: any other the list holds has gone
      d = pose.drag;
      var touches = 0;
      pointers.forEach(function (p) { if (p.type === "touch" && p.role !== "ignore") touches++; });
      if (d && d.type !== "touch") role = "ignore";               // a hand resting while the pencil or the mouse drags
      else if (!fingerDraws()) role = fingersOn && TOUCH.lock ? "ignore" : "pan";   // with a pencil, fingers move the paper
      else if (!touches && !d) role = "pose";
      else if (fingersOn && TOUCH.lock) role = "ignore";
      else {                                                      // a second finger: what the first began is put back, and the two move the paper
        if (d) endPoseDrag(true);
        pointers.forEach(function (p) { if (p.type === "touch" && p.role !== "ignore") p.role = "pan"; });
        role = "pan";
      }
    } else if (e.pointerType === "pen") { penSeen = true; role = d ? "ignore" : "pose"; }
    else if (e.button === 1 || (e.button === 0 && spaceDown)) role = "pan";
    else if (e.button === 0) role = d ? "ignore" : "pose";
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType, role: role });
    try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    if (role === "pose") startPoseDrag(e);
    else if (role === "pan") startGesture();
  }
  function startPoseDrag(e) {
    var pt = toDoc(e), hs = poseHandles(), best = null, bd = (e.pointerType === "mouse" ? 16 : GRAB) / V.s, i, dd;
    for (i = 0; i < hs.length; i++) {
      dd = Math.sqrt(Math.pow(hs[i].x - pt.x, 2) + Math.pow(hs[i].y - pt.y, 2));
      if (dd < bd) { bd = dd; best = hs[i]; }
    }
    var d = pose.drag = { id: e.pointerId, type: e.pointerType, h: best, p0: pt };
    // Off by how much the touch missed the handle, so the handle does not jump to the finger.
    d.ox = best ? pt.x - best.x : 0; d.oy = best ? pt.y - best.y : 0;
    if (pose.mode === "warp") d.was = pose.pts.slice();
    else d.was = { c: { x: pose.c.x, y: pose.c.y }, r: pose.r, sx: pose.sx, sy: pose.sy };
  }
  function movePoseDrag(e) {
    var d = pose.drag, pt = toDoc(e), h = d.h, w = d.was, x = pt.x - d.ox, y = pt.y - d.oy, i, q, o, k;
    if (pose.mode === "warp") {
      // A corner takes the middles of its two sides half as far and the middle a quarter as far, so the picture
      // stretches evenly and its sides stay straight. The middle of a side takes the middle half as far (the side
      // bows). The middle moves alone. Not on a handle: the whole thing moves.
      var share = h ? WARP_SHARE[h.i] : null;
      for (i = 0; i < 9; i++) {
        k = !h ? 1 : i === h.i ? 1 : pose.persp ? 0 : share[i] || 0;
        pose.pts[i * 2] = round1(w[i * 2] + (pt.x - d.p0.x) * k); pose.pts[i * 2 + 1] = round1(w[i * 2 + 1] + (pt.y - d.p0.y) * k);
      }
      if (pose.persp && h) perspFill(pose.pts);
      if (!d.raf) d.raf = requestAnimationFrame(function () { d.raf = 0; if (pose && pose.drag === d) showPose(false); });
      return;
    }
    var hw = pose.box[2] / 2, hh = pose.box[3] / 2;
    if (!h) {                                                     // anywhere else: move, by whole dots
      pose.c.x = w.c.x + Math.round(pt.x - d.p0.x); pose.c.y = w.c.y + Math.round(pt.y - d.p0.y);
    } else if (h.kind === "turn") {
      var deg = Math.atan2(y - pose.c.y, x - pose.c.x) * 180 / Math.PI + 90, near = Math.round(deg / 90) * 90;
      deg = Math.abs(deg - near) < 4 ? near : Math.round(deg * 10) / 10;                      // it clicks into each quarter turn
      pose.r = ((deg % 360) + 360) % 360;
    } else if (h.kind === "corner") {
      // The opposite corner stays where it is, and the shape is kept.
      o = rot(-w.sx * h.hx * hw, -w.sy * h.hy * hh, w.r); o.x += w.c.x; o.y += w.c.y;
      q = rot(x - o.x, y - o.y, -w.r);
      var gx = w.sx * h.hx * hw * 2, gy = w.sy * h.hy * hh * 2;
      k = Math.max(0.02, (q.x * gx + q.y * gy) / (gx * gx + gy * gy));
      pose.sx = w.sx * k; pose.sy = w.sy * k;
      q = rot(pose.sx * h.hx * hw, pose.sy * h.hy * hh, w.r);
      pose.c.x = o.x + q.x; pose.c.y = o.y + q.y;
    } else {
      // A side: the opposite side stays where it is, and only that way stretches. Pulled past it, it flips.
      o = rot(-w.sx * h.hx * hw, -w.sy * h.hy * hh, w.r); o.x += w.c.x; o.y += w.c.y;
      q = rot(x - o.x, y - o.y, -w.r);
      if (h.hx) { k = q.x / (h.hx * hw * 2); pose.sx = Math.abs(k) < 0.02 ? (w.sx < 0 ? -0.02 : 0.02) : k; }
      else { k = q.y / (h.hy * hh * 2); pose.sy = Math.abs(k) < 0.02 ? (w.sy < 0 ? -0.02 : 0.02) : k; }
      q = rot(pose.sx * h.hx * hw, pose.sy * h.hy * hh, w.r);
      pose.c.x = o.x + q.x; pose.c.y = o.y + q.y;
    }
    showPose();
  }
  // back: put the pose back as it was when this drag began (a second finger landed, or the tablet took the touch away).
  function endPoseDrag(back) {
    var d = pose && pose.drag;
    if (!d) return;
    pose.drag = null;
    if (d.raf) cancelAnimationFrame(d.raf);
    if (back) {
      if (pose.mode === "warp") pose.pts = d.was;
      else { pose.c = d.was.c; pose.r = d.was.r; pose.sx = d.was.sx; pose.sy = d.was.sy; }
    }
    showPose(true);                                   // at rest a warp is shown with more dots
  }
  if (SHAPE) {
    $("shapeLayer").addEventListener("click", function () { startPose("move"); });
    $("poseMove").addEventListener("click", function () { switchPose("move"); });
    $("poseFlipX").addEventListener("click", function () { if (pose && pose.mode === "move" && !pose.drag) { pose.r = (360 - pose.r) % 360; pose.sx = -pose.sx; showPose(); } });
    $("poseFlipY").addEventListener("click", function () { if (pose && pose.mode === "move" && !pose.drag) { pose.r = (360 - pose.r) % 360; pose.sy = -pose.sy; showPose(); } });
    $("poseTurn").addEventListener("click", function () { if (pose && pose.mode === "move" && !pose.drag) { pose.r = (pose.r + 90) % 360; showPose(); } });
  }
  if (WARP) {
    $("warpLayer").addEventListener("click", function () { startPose("warp"); });
    $("poseWarp").addEventListener("click", function () { switchPose("warp"); });
    $("posePersp").addEventListener("click", function () { switchPose("warp", true); });
  }
  if (SHAPE || WARP) {
    $("poseReset").addEventListener("click", function () { if (pose && !pose.drag) setPoseMode(pose.mode); });
    $("poseCancel").addEventListener("click", function () { endPose(false); });
    $("poseDone").addEventListener("click", function () { endPose(true); });
  }

  // ---------- neat lines and shapes (21 Dec 2026, the switch `neat`) ----------
  // AJ: "a straight line tool and some standard shape tools". On the strip, Draw: Freehand, Straight line, Box,
  // Oval, Triangle, and the tick Even (square, circle, even triangle; a line clicks level, upright or slanted).
  // Press and drag: a look of the shape follows, and lifting lays it with the brush chosen as an ORDINARY STROKE
  // (js/engine.js, the top), so it replays, undoes and mirrors like a line drawn by hand. Nothing is drawn on
  // the layer until the lift, so the drag costs next to nothing.
  var NEAT = QA.isOn("neat"), MORE = NEAT && QA.isOn("neatmore"), HOLDLINE = NEAT && QA.isOn("holdline");
  // More of them (21 Dec 2026, the switch `neatmore`): star, heart, arrow and a curved line, and the tick From
  // the middle. Still ordinary strokes. A curved line bends the way the drag wandered from the straight.
  var NEAT_N = { line: 1, rect: 2, oval: 3, tri: 4, star: 5, heart: 6, arrow: 7, curve: 8 }, CLOSED = { rect: 1, oval: 1, tri: 1, star: 1, heart: 1 };
  S.shape = ""; S.even = false; S.filled = false; S.mid = false;
  // Where the drag has got to, with Even and From the middle worked in.
  function neatTo(d, pt) {
    var ox = d.mid ? d.mx : d.x0, oy = d.mid ? d.my : d.y0, dx = pt.x - ox, dy = pt.y - oy, m, a;
    if (d.shape === "curve") d.path.push(pt.x, pt.y);
    if (S.even && !CLOSED[d.shape]) { a = Math.round(Math.atan2(dy, dx) * 4 / Math.PI) * Math.PI / 4; m = Math.sqrt(dx * dx + dy * dy); dx = Math.cos(a) * m; dy = Math.sin(a) * m; }
    else if (S.even) { m = Math.max(Math.abs(dx), Math.abs(dy)); dx = dx < 0 ? -m : m; dy = (dy < 0 ? -m : m) * (d.shape === "tri" ? 0.866 : 1); }
    if (d.mid) { d.x0 = ox - dx; d.y0 = oy - dy; }
    d.x1 = ox + dx; d.y1 = oy + dy;
  }
  // The points of the shape, a few dots apart: [x, y, x, y, ...].
  function neatPts(d) {
    var out = [], x0 = d.x0, y0 = d.y0, x1 = d.x1, y1 = d.y1, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, C, i, j, n, a, r, t;
    var w = Math.abs(x1 - x0), h = Math.abs(y1 - y0), top = Math.min(y0, y1);
    if (d.shape === "oval") {
      n = Math.max(24, Math.ceil(Math.PI * (w + h) / 12));
      for (i = 0; i <= n; i++) out.push(mx + w / 2 * Math.cos(i / n * 6.2831853), my + h / 2 * Math.sin(i / n * 6.2831853));
      return out;
    }
    if (d.shape === "star") {            // five points, upright, as wide and as tall as the drag
      for (C = [], i = 0; i <= 10; i++) { a = -1.5707963 + i * 0.62831853; r = i % 2 ? 0.42 : 1; C.push(mx + Math.cos(a) * r / 0.9510565 * w / 2, top + (Math.sin(a) * r + 1) / 1.809017 * h); }
    } else if (d.shape === "heart") {    // upright too: the dip at the top, the point at the bottom
      for (C = [], i = 0; i <= 48; i++) {
        t = i / 48 * 6.2831853;
        C.push(mx + Math.pow(Math.sin(t), 3) * w / 2, top + (11.98 - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))) / 28.98 * h);
      }
    } else if (d.shape === "arrow") {    // the line, then out to one barb, back to the tip, and out to the other
      a = Math.atan2(y1 - y0, x1 - x0); r = Math.min(Math.sqrt(w * w + h * h) * 0.35, Math.max(18, d.op.size * 3));
      C = [x0, y0, x1, y1, x1 - Math.cos(a - 0.5) * r, y1 - Math.sin(a - 0.5) * r, x1, y1, x1 - Math.cos(a + 0.5) * r, y1 - Math.sin(a + 0.5) * r];
    } else if (d.shape === "curve") {
      // The place where the drag was furthest from the straight line is where the curve passes, half way along.
      var lx = x1 - x0, ly = y1 - y0, len = Math.sqrt(lx * lx + ly * ly) || 1, far = 0, fx = mx, fy = my, q;
      for (i = 0; i < d.path.length; i += 2) {
        q = Math.abs((d.path[i] - x0) * ly - (d.path[i + 1] - y0) * lx) / len;
        if (q > far) { far = q; fx = d.path[i]; fy = d.path[i + 1]; }
      }
      if (far < 3) C = [x0, y0, x1, y1];
      else for (C = [], fx = 2 * fx - mx, fy = 2 * fy - my, i = 0; i <= 24; i++) { t = i / 24; C.push((1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * fx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * fy + t * t * y1); }
    } else C = d.shape === "line" ? [x0, y0, x1, y1] : d.shape === "tri" ? [mx, y0, x1, y1, x0, y1, mx, y0] : [x0, y0, x1, y0, x1, y1, x0, y1, x0, y0];
    out.push(C[0], C[1]);
    for (i = 2; i < C.length; i += 2) {
      n = Math.max(1, Math.ceil(Math.sqrt(Math.pow(C[i] - C[i - 2], 2) + Math.pow(C[i + 1] - C[i - 1], 2)) / 6));
      for (j = 1; j <= n; j++) out.push(C[i - 2] + (C[i] - C[i - 2]) * j / n, C[i - 1] + (C[i + 1] - C[i - 1]) * j / n);
    }
    return out;
  }
  // The look of it while the finger drags, on the sheet over the stage (the pose's), never on the layer.
  function neatLook(d) {
    var g = overFit(), p = neatPts(d), i, k, fill = FILL && S.filled && CLOSED[d.shape];
    over.hidden = false;
    g.lineJoin = g.lineCap = "round";
    for (k = 0; k < (d.op.mirror ? 2 : 1); k++) {
      g.beginPath();
      for (i = 0; i < p.length; i += 2) g.lineTo((k ? doc.w - p[i] : p[i]) * V.s + V.x, p[i + 1] * V.s + V.y);
      g.globalAlpha = 0.4; g.strokeStyle = g.fillStyle = QA.TOOLS[d.op.tool].direct ? "#888888" : d.op.color;
      if (fill) g.fill(); else { g.lineWidth = Math.max(1, d.op.size * V.s); g.stroke(); }
      g.globalAlpha = 1; g.lineWidth = 1.5; g.strokeStyle = "#1f6fe0"; g.stroke();
    }
  }
  function overOff() { over.hidden = true; over.width = over.height = 0; }
  function neatOff() { if (AR.on && AR.id) areaShow(); else overOff(); }
  function shNote(d) { return [NEAT_N[d.shape], d.x0, d.y0, d.x1, d.y1].map(function (n, j) { return j ? Math.round(n * 10) : n; }); }
  function neatEnd(d) {
    var p = neatPts(d), i;
    drawing = null; neatOff();
    if (Math.max(Math.abs(d.x1 - d.x0), Math.abs(d.y1 - d.y0)) < 3) { QA.toast("Press and drag across the paper to draw the shape."); return; }
    if (FILL && S.filled && CLOSED[d.shape]) { neatFill(d, p); return; }
    if (!P.beginStroke(d.op)) return;
    d.op.sh = shNote(d);
    for (i = 0; i < p.length; i += 2) push(d, p[i], p[i + 1], 0.6, 0, i ? 4 : 0);
    P.endStroke();
    doc.log.push(d.op);
    if (!QA.TOOLS[d.op.tool].direct) usedColour(d.op.color);
    afterChange(true);
  }
  // Filled (the switch `fill`): the shape is an area, and one "fill" step lays the colour over all of it, the
  // way the brush chosen lays colour. With the rubber, the shape is rubbed out. Kept to the area being painted in.
  function neatFill(d, p) {
    var W = doc.w, H = doc.h, on = QA.area.loop(p, W, H), i, q, m, A, id, op, tool = d.op.tool;
    if (d.op.mirror) {
      for (q = p.slice(), i = 0; i < q.length; i += 2) q[i] = W - q[i];
      for (m = QA.area.loop(q, W, H), i = 0; i < on.length; i++) if (m[i]) on[i] = 1;
    }
    if (AR.on && AR.keep && AR.dots) for (i = 0; i < on.length; i++) if (!AR.dots[i] === !AR.out) on[i] = 0;
    A = QA.area.pack(on, W, H);
    if (!A || A.err) { QA.toast("None of that shape is on the page where it can be filled."); return; }
    id = QA.area.keep(doc, A);
    if (!id) { QA.toast("This drawing already carries " + QA.area.MAX + " areas, which is the most it can."); return; }
    op = { k: "fill", layer: d.op.layer, ar: id, color: d.op.color, t: d.op.t, sh: shNote(d) };
    if (tool === "eraser") op.tool = tool;
    else if (!QA.TOOLS[tool].direct && tool !== "trail") { op.tool = tool; if (d.op.a) op.a = d.op.a; if (d.op.in) op.in = 1; }
    if (op.tool !== "eraser") usedColour(op.color);
    record(op);
  }
  // Hold still to straighten (the switch `holdline`): a line drawn by hand, held still at its end for a moment
  // before the lift, becomes a straight line from where it began. The end can still be moved before letting go.
  // OFF since 24 Dec 2026 (js/core.js): drawing slowly looked the same to it as holding still, so a careful line
  // was straightened. The code stays, behind its switch.
  function straighten(d) {
    if (drawing !== d || d.shape || d.area || !d.op.p.length) return;
    var x0 = d.op.p[0] / 10, y0 = d.op.p[1] / 10;
    if (Math.sqrt((d.rx - x0) * (d.rx - x0) + (d.ry - y0) * (d.ry - y0)) < 30) return;
    P.cancelStroke(); QA.sound.stop();
    d.op.p = []; d.shape = "line"; d.mid = false; d.path = [];
    d.x0 = x0; d.y0 = y0; d.x1 = d.rx; d.y1 = d.ry;
    dirty = true; neatLook(d);
  }
  function stillArm(e, d) {
    if (d.still && Math.abs(e.clientX - d.hx) + Math.abs(e.clientY - d.hy) <= 6) return;
    clearTimeout(d.still);
    d.hx = e.clientX; d.hy = e.clientY;
    d.still = setTimeout(function () { straighten(d); }, 650);
  }
  if (NEAT) {
    if (!MORE) Array.prototype.slice.call($("neat").options).forEach(function (o) { if (NEAT_N[o.value] > 4) $("neat").removeChild(o); });
    $("neat").value = "";
    $("neat").addEventListener("change", function (e) {
      S.shape = NEAT_N[e.target.value] ? e.target.value : "";
      $("neatEvenSet").hidden = !S.shape;
      $("neatFillSet").hidden = !(FILL && CLOSED[S.shape]);
      $("neatMidSet").hidden = !(MORE && S.shape && S.shape !== "curve");
    });
    $("neatEven").addEventListener("change", function (e) { S.even = e.target.checked; });
    $("neatFill").addEventListener("change", function (e) { S.filled = e.target.checked; });
    $("neatMid").addEventListener("change", function (e) { S.mid = e.target.checked; });
  }

  // ---------- areas: fill, fade, paint inside (21 Dec 2026, docs/ideas/areas.md) ----------
  // Clive: "an option to fill or draw only inside a freehand drawn shape so say if water colour you could colour
  // up to a freehand shape's internal boundaries". An AREA is a part of the page. It is made by a tap inside
  // her lines, by a line drawn round, or it is the whole page (js/area.js finds it, once, and the drawing
  // carries it). Then: Fill, Fade, or Paint inside (every stroke after that is kept to it, until Done).
  // Switches: `area` (the button and the bar), `fill`, `keepin` (Draw round it, Paint inside, Outside instead),
  // `grad` (Fade, Whole page). The area lights up first: nothing is laid until she chooses.
  var AREA = QA.isOn("area") && !!QA.area, FILL = AREA && QA.isOn("fill"), KEEPIN = AREA && QA.isOn("keepin"), GRAD = AREA && QA.isOn("grad");
  var AR = { on: false, pick: "tap", id: 0, whole: false, bare: false, out: false, keep: false, fade: false, dots: null, pic: null, picOf: "", pad: 0, note: "" };
  // A fade between two colours she chooses (24 Dec 2026, the switch `fade2`; Clive: AJ "would quite like a two
  // colour fade"). The drawing's format had it from the first day of fades (a "fill" with g and c2); what was
  // missing was a plain way to choose the two. From is the brush's own colour. To is kept here: "" means nothing
  // (the colour fades away). chip: which of the two the next colour she taps goes to.
  var FADE2 = QA.isOn("fade2") && QA.isOn("grad");
  AR.to = ""; AR.chip = "from";
  function fadeChips() {
    if (!FADE2) return;
    var rub = S.tool === "eraser", to = AR.to;
    $("fadeToSet").hidden = true;
    $("fadeTwo").hidden = rub;
    $("fadeFrom").setAttribute("aria-pressed", AR.chip === "from" ? "true" : "false");
    $("fadeInto").setAttribute("aria-pressed", AR.chip === "to" ? "true" : "false");
    $("fadeFromDot").style.background = S.color;
    $("fadeIntoDot").style.background = to || "";
    $("fadeIntoDot").classList.toggle("none", !to);
    $("fadeNone").disabled = !to;
    $("fadeSwap").disabled = !to;
  }
  function vis(id, on) { var el = $(id), sw = el.getAttribute("data-switch"); el.hidden = !on || (!!sw && !QA.isOn(sw)); }
  // What the sheet over the stage shows for the area: tinted while it is being chosen, only its edge while it
  // is painted in. extra(g): something more to draw over it (the loop or the fade being dragged).
  function areaShow(extra) {
    if (pose) return;
    var M = AR.on && AR.id ? P.areaSheet(AR.id) : null, kind = AR.keep ? "edge" : "tint", c, x, i, pad, g;
    if (!M && !extra) { overOff(); return; }
    if (M && AR.picOf !== kind + AR.id) {
      if (AR.pic) AR.pic.width = AR.pic.height = 0;
      pad = kind === "edge" ? 3 : 0;
      c = document.createElement("canvas"); c.width = M.w + pad * 2; c.height = M.h + pad * 2; x = c.getContext("2d");
      if (pad) {
        for (i = 0; i < 8; i++) x.drawImage(M.canvas, pad + Math.round(Math.cos(i * 0.7854) * pad), pad + Math.round(Math.sin(i * 0.7854) * pad));
        x.globalCompositeOperation = "destination-out"; x.drawImage(M.canvas, pad, pad);
      } else x.drawImage(M.canvas, 0, 0);
      x.globalCompositeOperation = "source-in"; x.fillStyle = pad ? "#1f6fe0" : "rgba(31,111,224,0.42)"; x.fillRect(0, 0, c.width, c.height);
      AR.pic = c; AR.picOf = kind + AR.id; AR.pad = pad;
    }
    g = overFit();
    over.hidden = false;
    if (M) g.drawImage(AR.pic, (M.x - AR.pad) * V.s + V.x, (M.y - AR.pad) * V.s + V.y, AR.pic.width * V.s, AR.pic.height * V.s);
    if (extra) extra(g);
  }
  // The bar's words and buttons, from where things stand.
  function areaBar() {
    var has = !!AR.id || AR.whole, cap;
    $("areaBar").hidden = !AR.on;
    $("areaBtn").setAttribute("aria-pressed", AR.on ? "true" : "false");
    document.body.classList.toggle("areaing", AR.on && !AR.keep);
    if (!AR.on) return;
    ["areaTap", "areaLoop", "areaAll", "areaGapSet", "areaOneSet", "areaFill", "areaFade", "areaKeep"].forEach(function (id) { vis(id, !AR.keep); });
    vis("fadeSet", AR.fade && !AR.keep);
    fadeChips();
    $("areaTap").setAttribute("aria-pressed", AR.pick === "tap" && !AR.whole ? "true" : "false");
    $("areaLoop").setAttribute("aria-pressed", AR.pick === "loop" && !AR.whole ? "true" : "false");
    $("areaAll").setAttribute("aria-pressed", AR.whole ? "true" : "false");
    $("areaFade").setAttribute("aria-pressed", AR.fade ? "true" : "false");
    $("areaOut").setAttribute("aria-pressed", AR.out ? "true" : "false");
    $("areaFill").disabled = $("areaFade").disabled = !has;
    $("areaKeep").disabled = $("areaOut").disabled = !AR.id;
    $("areaCancel").textContent = AR.keep ? "Done" : "Close";
    if (AR.keep) cap = "Painting " + (AR.out ? "outside" : "inside") + " the area: every brush, and the rubber, stays " + (AR.out ? "out of" : "inside") + " it. Done when you have finished.";
    else if (AR.fade && FADE2 && S.tool !== "eraser") cap = AR.chip === "to" ? "Fade: now tap the colour it should end with. Then press on the paper where From should be, and drag to where To should be."
      : AR.to ? "Fade from one colour to the other: press where From should be, and drag to where To should be. To change a colour, tap From or To, then a colour."
      : "Fade: press where the colour should be strongest, and drag to where it fades away. For two colours, tap To, then a colour.";
    else if (AR.fade) cap = "Fade: press where the colour should be strongest, and drag to where it fades away.";
    else if (AR.note) cap = AR.note;
    else if (has) cap = "Area chosen. Nothing is laid yet: choose Fill, Fade or Paint inside, or choose another.";
    else cap = AR.pick === "loop" ? "Draw a line round the part you want. It closes itself." : "Tap inside the lines of a shape. It lights up first: nothing is laid until you choose.";
    $("areaCap").textContent = cap;
  }
  // Lets go of the area chosen (one a step of the drawing uses stays in the drawing: js/area.js).
  function areaDrop() {
    AR.id = 0; AR.whole = false; AR.bare = false; AR.keep = false; AR.fade = false; AR.dots = null; AR.note = "";
    if (AR.pic) AR.pic.width = AR.pic.height = 0;
    AR.pic = null; AR.picOf = "";
    if (doc && QA.area) QA.area.tidy(doc, 0);
  }
  function areaOpen() {
    if (!AREA || AR.on || !doc || pose || RR || Z.pick || drawing || opening) return;
    if (A && A.show) stopShow();
    AR.on = true; AR.pick = "tap"; AR.out = false;
    areaDrop(); areaBar(); areaShow();
  }
  function areaClose() {
    if (!AR.on) return;
    if (drawing && drawing.area) drawing = null;
    AR.on = false; AR.out = false;
    areaDrop(); areaBar(); overOff();
  }
  // Takes the marked dots as the area chosen. bare: the tapped place had nothing on it.
  function areaSet(on, bare) {
    var A = QA.area.pack(on, doc.w, doc.h), id;
    if (!A) { QA.toast("Nothing on the page is inside that."); return; }
    if (A.err) { QA.toast("That area is too speckled to keep. Turn Gaps up, or use Draw round it."); return; }
    areaDrop();
    id = QA.area.keep(doc, A);
    if (!id) { QA.toast("This drawing already carries " + QA.area.MAX + " areas, which is the most it can."); areaBar(); areaShow(); return; }
    AR.id = id; AR.bare = !!bare; AR.dots = on;
    if (A.dots > doc.w * doc.h * 0.9) AR.note = "This covers nearly the whole page. If that is not what you meant, a line has a gap: turn Gaps up, or tap somewhere else.";
    areaBar(); areaShow();
  }
  // The area round a tap: the picture as it shows (or the layer chosen alone), read as dots, and spread from the tap.
  function areaFind(x, y) {
    if (!(x >= 0 && y >= 0 && x < doc.w && y < doc.h)) return;
    var c = document.createElement("canvas"), g, d, res, l = P.layer(S.layer);
    c.width = doc.w; c.height = doc.h; g = c.getContext("2d", { willReadFrequently: true });
    if ($("areaOne").checked && l) g.drawImage(l.canvas, 0, 0); else P.renderInk(g);
    try { d = g.getImageData(0, 0, doc.w, doc.h).data; } catch (err) { d = null; }
    c.width = c.height = 0;
    if (!d) { QA.toast("The picture could not be read on this device."); return; }
    res = QA.area.inside(d, doc.w, doc.h, x, y, Number($("areaGap").value) || 0);
    if (res.err) { QA.toast("That is on a line, or too close to one. Tap in the open part, or turn Gaps down."); return; }
    areaSet(res.on, res.bare);
  }
  // A "fill" step for the layer chosen, laid the way the brush chosen lays colour. null: it cannot be laid (said why).
  function fillOp(id) {
    var tool = S.tool, op = { k: "fill", layer: S.layer, color: S.color, t: now() };
    if (!P.isVisible(S.layer)) { QA.toast("This layer is hidden. Show it to fill on it."); return null; }
    if (id) op.ar = id;
    if (tool === "eraser") {
      if (!id) { QA.toast("With the rubber, Fill rubs an area out. Choose an area first, not the whole page."); return null; }
      op.tool = tool;
      return op;
    }
    if (!QA.TOOLS[tool].direct && tool !== "trail") { op.tool = tool; if (STRENGTH && strengthOf(tool) < 100) op.a = strengthOf(tool); }
    if (lockedIn(S.layer)) {
      if (!layerHasPaint(S.layer)) { QA.toast("Colour inside only is on for this layer, and it has nothing on it yet. Switch it off (Layers) to fill here."); return null; }
      op.in = 1;
    }
    return op;
  }
  // Fill, or (g: [kind, x0, y0, x1, y1]) Fade: one step. The area is let go afterwards, ready for the next.
  function areaFill(g) {
    if (!AR.on || !(AR.id || AR.whole)) return;
    var op = fillOp(AR.id), T;
    if (!op) return;
    T = QA.TOOLS[op.tool] || QA.TOOLS.ink;
    if (AR.out && AR.id) op.ao = 1;
    // Where she tapped was bare, so the colour goes UNDER what the layer has: it meets her lines without covering them.
    if (AR.bare && !op.ao && !op.in && op.tool !== "eraser" && T.blend === "source-over") op.un = 1;
    if (g) { op.g = g; if ((FADE2 ? AR.to : $("fadeTo").checked && S.prev) && op.tool !== "eraser") op.c2 = FADE2 ? AR.to : S.prev; }
    if (op.tool !== "eraser") { usedColour(op.color); if (op.c2) usedColour(op.c2); }
    record(op);
    areaDrop();
    AR.note = (op.tool === "eraser" ? "Rubbed out." : g ? "Faded." : "Filled.") + " Undo takes it back. Choose another area, or Close.";
    areaBar(); areaShow();
  }
  // A press on the paper while an area is being chosen (or a fade is being dragged): never a stroke.
  function areaDown(e) {
    var pt = toDoc(e);
    drawing = { id: e.pointerId, area: AR.fade ? "fade" : AR.pick === "loop" ? "loop" : "tap", pen: e.pointerType === "pen", type: e.pointerType,
      x0: pt.x, y0: pt.y, x1: pt.x, y1: pt.y, pts: [pt.x, pt.y], cx: e.clientX, cy: e.clientY, at: performance.now(), far: false };
    return true;
  }
  function areaMove(d, pt) {
    var n = d.pts.length;
    d.x1 = pt.x; d.y1 = pt.y;
    if (d.area === "tap") return;
    if (d.area === "loop" && Math.abs(pt.x - d.pts[n - 2]) + Math.abs(pt.y - d.pts[n - 1]) >= 2) d.pts.push(pt.x, pt.y);
    areaShow(function (g) {
      var i, r;
      function sx(x) { return x * V.s + V.x; }
      function sy(y) { return y * V.s + V.y; }
      g.lineJoin = g.lineCap = "round"; g.lineWidth = 2; g.strokeStyle = "#1f6fe0"; g.fillStyle = "rgba(31,111,224,0.2)";
      g.beginPath();
      if (d.area === "loop") {
        for (i = 0; i < d.pts.length; i += 2) g.lineTo(sx(d.pts[i]), sy(d.pts[i + 1]));
        g.closePath(); g.fill(); g.stroke();
        return;
      }
      r = Math.sqrt((d.x1 - d.x0) * (d.x1 - d.x0) + (d.y1 - d.y0) * (d.y1 - d.y0)) * V.s;
      if ($("fadeKind").value === "2") { g.arc(sx(d.x0), sy(d.y0), r, 0, 6.2832); g.stroke(); g.beginPath(); }
      g.moveTo(sx(d.x0), sy(d.y0)); g.lineTo(sx(d.x1), sy(d.y1)); g.stroke();
      g.beginPath(); g.fillStyle = S.color; g.arc(sx(d.x0), sy(d.y0), 7, 0, 6.2832); g.fill(); g.stroke();
      g.beginPath(); g.fillStyle = FADE2 && AR.to && S.tool !== "eraser" ? AR.to : "#ffffff"; g.arc(sx(d.x1), sy(d.y1), FADE2 && AR.to ? 7 : 5, 0, 6.2832); g.fill(); g.stroke();
    });
  }
  function areaUp(d) {
    var i, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    if (d.area === "tap") { areaFind(d.x0, d.y0); return; }
    if (d.area === "loop") {
      for (i = 0; i < d.pts.length; i += 2) { x0 = Math.min(x0, d.pts[i]); x1 = Math.max(x1, d.pts[i]); y0 = Math.min(y0, d.pts[i + 1]); y1 = Math.max(y1, d.pts[i + 1]); }
      if (d.pts.length < 8 || x1 - x0 < 4 || y1 - y0 < 4) { QA.toast("Draw a line round the part you want."); areaShow(); return; }
      areaSet(QA.area.loop(d.pts, doc.w, doc.h), false);
      areaShow();
      return;
    }
    if (Math.abs(d.x1 - d.x0) + Math.abs(d.y1 - d.y0) < 4) { QA.toast("Press where the colour should be strongest, and drag to where it fades away."); areaShow(); return; }
    areaFill([$("fadeKind").value === "2" ? 2 : 1, d.x0, d.y0, d.x1, d.y1].map(function (n, j) { return j ? Math.round(n * 10) : n; }));
  }
  if (AREA) {
    $("areaBtn").addEventListener("click", function () { if (AR.on) areaClose(); else areaOpen(); });
    $("areaCancel").addEventListener("click", areaClose);
    $("areaTap").addEventListener("click", function () { AR.pick = "tap"; areaDrop(); areaBar(); areaShow(); });
    $("areaLoop").addEventListener("click", function () { AR.pick = "loop"; areaDrop(); areaBar(); areaShow(); });
    $("areaAll").addEventListener("click", function () { areaDrop(); AR.whole = true; AR.note = "The whole page is chosen. Fill covers the layer; Fade fades across it."; areaBar(); areaShow(); });
    $("areaFill").addEventListener("click", function () { areaFill(null); });
    $("areaFade").addEventListener("click", function () { AR.fade = !AR.fade; AR.chip = "from"; areaBar(); });
    if (FADE2) {
      $("fadeFrom").addEventListener("click", function () { AR.chip = "from"; areaBar(); });
      $("fadeInto").addEventListener("click", function () { AR.chip = "to"; areaBar(); });
      $("fadeNone").addEventListener("click", function () { AR.to = ""; AR.chip = "from"; areaBar(); });
      $("fadeSwap").addEventListener("click", function () {
        if (!AR.to) return;
        var was = S.color;
        brushColour(AR.to); AR.to = was;
        areaBar();
      });
    }
    $("areaKeep").addEventListener("click", function () { if (!AR.id) return; AR.keep = true; AR.fade = false; AR.note = ""; areaBar(); areaShow(); });
    $("areaOut").addEventListener("click", function () { AR.out = !AR.out; areaBar(); });
  }

  // ---------- lighter and darker, and the colours used (21 Dec 2026, the switches `shades` and `recent`) ----------
  // Under the colours: two lighter and two darker shades of the colour chosen, and the six colours last laid
  // on this drawing (read from the drawing itself when it opens, so nothing more is kept on the device).
  var SHADES = QA.isOn("shades"), RECENT = QA.isOn("recent"), usedCols = [];
  function mixTo(c, to, k) {
    var m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(c) || [0, "80", "80", "80"], out = "#", i, v;
    for (i = 1; i <= 3; i++) { v = Math.round(parseInt(m[i], 16) * (1 - k) + to * k); out += (v < 16 ? "0" : "") + v.toString(16); }
    return out;
  }
  function chip(c, label) {
    return QA.el("button", { class: "swatch", type: "button", "data-c": c, style: "background:" + c, "aria-label": label + " " + c, "aria-pressed": c === S.color ? "true" : "false", onclick: function () { setColour(c); } });
  }
  function shadeRow() {
    if (!SHADES) return;
    var el = $("shades");
    el.textContent = "";
    [[255, 0.55, "Lighter"], [255, 0.28, "A little lighter"], [0, 0.22, "A little darker"], [0, 0.45, "Darker"]].forEach(function (q) { el.appendChild(chip(mixTo(S.color, q[0], q[1]), q[2])); });
  }
  function usedRow() {
    if (!RECENT) return;
    var el = $("recent");
    el.textContent = "";
    usedCols.forEach(function (c) { el.appendChild(chip(c, "Used colour")); });
    $("recentLabel").hidden = !usedCols.length;
  }
  function usedColour(c) {
    if (!RECENT || !/^#[0-9a-f]{6}$/i.test(c || "")) return;
    c = c.toLowerCase();
    if (usedCols[0] === c) return;
    usedCols = [c].concat(usedCols.filter(function (q) { return q !== c; })).slice(0, 6);
    usedRow();
  }
  function usedFrom(d) {
    var out = [], i, o, c;
    for (i = d.log.length - 1; i >= 0 && out.length < 6; i--) {
      o = d.log[i]; c = o && typeof o.color === "string" ? o.color.toLowerCase() : "";
      if (!c || !/^#[0-9a-f]{6}$/.test(c) || out.indexOf(c) >= 0) continue;
      if ((o.k === "s" && QA.TOOLS[o.tool] && !QA.TOOLS[o.tool].direct) || (o.k === "fill" && o.tool !== "eraser")) out.push(c);
    }
    usedCols = out; usedRow();
  }

  // ---------- undo ----------
  function undo() { if (!drawing && !RR && !pose && P.active.length) record({ k: "undo", t: now() }); }
  function redo() { if (!drawing && !RR && !pose && P.redo.length) record({ k: "redo", t: now() }); }
  $("undoBtn").addEventListener("click", undo);
  $("redoBtn").addEventListener("click", redo);

  // ---------- drawing input ----------
  var pointers = new Map(), drawing = null, gesture = null, penSeen = false, spaceDown = false;

  // ---------- fingers on a touch screen (19 Dec 2026, the switch `fingers`) ----------
  // Clive: "one finger drawing on the ipad zooms in". Three causes were found and mended here:
  // 1. A hand resting on the glass counted as a second finger, which threw the line away and zoomed the paper.
  //    Now two fingers move the paper only when they land together (the line is younger than PINCH_MS and has
  //    not moved). A touch that lands while a line is being drawn is left alone, and if the first touch has
  //    been lying still (a resting hand) the newcomer draws instead.
  // 2. A finger the tablet never said had lifted stayed in the list, so the next single finger was a pinch.
  //    Now the first finger down (isPrimary) clears every touch the list still holds, and so does the last
  //    finger up and the page going out of sight.
  // 3. Two quick taps on a button zoomed the whole page. The page's own zoom is off in the studio (css/site.css).
  // TOUCH is kept on the device (qa-fingers): lock (fingers never move or zoom the paper) and one (what one
  // finger does: "auto" draws until a pencil is used, as before; "draw" always draws; "pan" moves the paper).
  var fingersOn = QA.isOn("fingers"), TOUCH = { lock: false, one: "auto" }, PINCH_MS = 220, FAR = 14;
  if (fingersOn) {
    try {
      var tf = JSON.parse(localStorage.getItem("qa-fingers")) || {};
      TOUCH.lock = tf.lock === true;
      if (tf.one === "draw" || tf.one === "pan") TOUCH.one = tf.one;
    } catch (e) {}
    document.documentElement.classList.add("nozoom");
    // Safari's own pinch, where it still offers one.
    ["gesturestart", "gesturechange"].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }); });
  }
  function keepTouch() { try { localStorage.setItem("qa-fingers", JSON.stringify(TOUCH)); } catch (e) {} }
  function fingerDraws() { return fingersOn ? TOUCH.one === "draw" || (TOUCH.one === "auto" && !penSeen) : !penSeen; }
  // Forgets every touch in the list but keep. A line one of them was drawing is kept as it stands.
  function dropTouches(keep) {
    var gone = [];
    pointers.forEach(function (p, id) { if (p.type === "touch" && id !== keep) gone.push(id); });
    if (!gone.length) return;
    gone.forEach(function (id) {
      pointers.delete(id);
      if (drawing && drawing.id === id) endDraw();
      if (drop && drop.id === id) endDrop(false);
      if (pose && pose.drag && pose.drag.id === id) endPoseDrag(false);
    });
    if (tap) tap = null;
    startGesture();
  }

  // ---------- pick up a colour from the picture (20 Dec 2026, the switch `pick`; docs/ideas/handy.md) ----------
  // Two ways. The "Pick up" button under the colours: the next touch on the paper picks. Or hold still: a
  // finger (or the mouse) that starts a line and has not moved after HOLD_MS becomes the picker, and the dot
  // it began is thrown away. A ring above the finger shows the colour under it; lifting chooses that colour.
  // Nothing is drawn and nothing is written into the drawing. A pencil never picks by holding (it may rest
  // on the page), and a second finger landing ends a pick that began by holding.
  var PICK = QA.isOn("pick"), HOLD_MS = 550, HOLD_FAR = 8, drop = null, dropArmed = false, holdTimer = 0;
  function showNow() { if (dirty && P) { if (dirty === 1) P.paint(vctx); else P.render(vctx); dirty = false; } }
  function colourAt(e) {
    var pt = toDoc(e), x = Math.floor(pt.x), y = Math.floor(pt.y);
    if (!(x >= 0 && y >= 0 && x < doc.w && y < doc.h)) return "";
    var d;
    try { d = vctx.getImageData(x, y, 1, 1).data; } catch (err) { return ""; }
    return "#" + [d[0], d[1], d[2]].map(function (v) { return (v < 16 ? "0" : "") + v.toString(16); }).join("");
  }
  function moveDrop(e) {
    var r = stage.getBoundingClientRect(), ring = $("dropRing"), c = colourAt(e);
    drop.c = c;
    ring.style.background = c || "transparent";
    ring.style.transform = "translate(" + (e.clientX - r.left - 32) + "px," + Math.max(4, e.clientY - r.top - 104) + "px)";
  }
  function startDrop(e, id) {
    clearTimeout(holdTimer);
    showNow();                                    // the paper as it really is, without the dot just thrown away
    drop = { id: id, c: "" };
    $("dropRing").hidden = false; cursor.style.display = "none";
    moveDrop(e);
  }
  function endDrop(take) {
    var c = drop && drop.c;
    drop = null; $("dropRing").hidden = true;
    if (dropArmed) { dropArmed = false; $("dropBtn").setAttribute("aria-pressed", "false"); }
    if (take && c) { setColour(c); QA.toast("Colour picked up."); }
  }
  // After HOLD_MS: is that pointer still down, in the same place, and the only one at work? Then it picks.
  function armHold(id) {
    clearTimeout(holdTimer);
    if (!PICK) return;
    holdTimer = setTimeout(function () {
      var p = pointers.get(id), others = 0;
      if (!p || p.moved || drop || RR || opening) return;
      pointers.forEach(function (q, k) { if (k !== id && q.role !== "ignore") others++; });
      if (others) return;
      if (p.role === "draw" && drawing && drawing.id === id) cancelDraw();
      else if (p.role === "pan") gesture = null;
      else return;
      p.role = "drop";
      startDrop({ clientX: p.x, clientY: p.y }, id);
    }, HOLD_MS);
  }
  if (PICK) {
    $("dropBtn").addEventListener("click", function () {
      if (drop) return;
      dropArmed = !dropArmed;
      $("dropBtn").setAttribute("aria-pressed", dropArmed ? "true" : "false");
      if (dropArmed) QA.toast("Touch the picture where the colour you want is.");
    });
  }

  // ---------- two fingers tapped: Undo. Three: Redo (20 Dec 2026, the switch `taps`) ----------
  // A tap is two or three fingers that land together (within PINCH_MS of the first), stay where they landed
  // (TAP_FAR) and are all up again within TAP_MS. Anything a finger began meanwhile is thrown away, and the
  // paper is put back exactly where it was. A pencil touching the page during it means it was not a tap.
  var TAPS = QA.isOn("taps"), TAP_MS = 400, TAP_FAR = 12, tap = null;
  function tapDown(e) {
    var t = performance.now();
    if (!tap || !tap.down.size || e.isPrimary) tap = { t0: t, down: new Map(), n: 0, bad: !!(drawing && drawing.pen) || !!drop, V: { s: V.s, x: V.x, y: V.y } };
    else if (t - tap.t0 > PINCH_MS) tap.bad = true;
    tap.down.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (++tap.n > 3) tap.bad = true;
  }
  function tapMove(e) {
    var q = tap && !tap.bad && tap.down.get(e.pointerId);
    if (q && Math.abs(e.clientX - q.x) + Math.abs(e.clientY - q.y) > TAP_FAR) tap.bad = true;
  }
  // Is the finger that is lifting part of what may still be a tap?
  function tapping(id) { return !!(tap && !tap.bad && tap.n >= 2 && tap.down.has(id) && performance.now() - tap.t0 < TAP_MS); }
  function tapUp(id, was) {
    if (!tap || !tap.down.delete(id) || tap.down.size) return;
    var T = tap; tap = null;
    if (!was || drawing || RR || opening) return;
    V.s = T.V.s; V.x = T.V.x; V.y = T.V.y; applyView();
    var b = $(T.n === 2 ? "undoBtn" : "redoBtn");
    if (b.disabled) return;
    if (T.n === 2) undo(); else redo();
    b.classList.add("flash"); setTimeout(function () { b.classList.remove("flash"); }, 380);
  }

  function tiltOf(e) {
    if (e.pointerType !== "pen") return 0;
    if (typeof e.altitudeAngle === "number" && e.altitudeAngle > 0) return Math.round(Math.max(0, 90 - e.altitudeAngle * 57.2958));
    return Math.round(Math.min(90, Math.max(Math.abs(e.tiltX || 0), Math.abs(e.tiltY || 0))));
  }
  function push(d, x, y, pr, tilt, dt) {
    var xr = Math.round(x * 10), yr = Math.round(y * 10), pb = Math.max(1, Math.min(255, Math.round(pr * 255)));
    d.op.p.push(xr, yr, pb, dt, tilt);
    P.strokePoint(xr / 10, yr / 10, pb / 255, tilt);   // drawn from the rounded numbers, so a replay matches exactly
    if (!swiftOn) dirty = true; else if (!dirty) dirty = 1;
  }
  function penPressure(e) { return Math.pow(Math.max(0.03, e.pressure || 0.03), 0.75); }

  function startDraw(e) {
    if (AR.on && !AR.keep) return areaDown(e);     // an area is being chosen: the press chooses, it does not draw
    if (!P.isVisible(S.layer)) { QA.toast("This layer is hidden. Show it to draw on it."); return false; }
    var pt = toDoc(e), tool = S.tool;
    var op = {
      k: "s", tool: tool, color: S.color, size: S.sizes[tool], layer: S.layer, mirror: S.mirror ? 1 : 0,
      seed: Math.floor(Math.random() * 1e9), t: now(), p: []
    };
    if (tool === "trail") {
      if (!S.trail.length) { QA.toast("Choose some doodles for the trail first."); openTrail(); return false; }
      // The doodles go inside the drawing itself, so it replays anywhere, even after a doodle is deleted.
      if (!doc.stamps) doc.stamps = {};
      op.d = S.trail.map(function (d) {
        if (!doc.stamps[d.id]) doc.stamps[d.id] = { lines: d.lines };
        return d.id;
      });
    }
    // Blending with settings (the switch `blendset`): how strong, how crisp the rim, and whether edges are kept.
    if (BLENDSET && BSET[tool]) { op.bs = BSET[tool].s; op.bh = BSET[tool].h; if (BSET[tool].k) op.bk = 1; }
    // The handy tools (20 Dec 2026): how strongly the colour is laid, and colour inside only for a locked layer.
    if (!QA.TOOLS[tool].direct) {
      if (STRENGTH && strengthOf(tool) < 100) op.a = strengthOf(tool);
      if (lockedIn(S.layer)) {
        if (!layerHasPaint(S.layer)) { QA.toast("Colour inside only is on for this layer, and it has nothing on it yet. Switch it off (Layers) to draw here."); return false; }
        op.in = 1;
      }
    }
    if (AR.on && AR.keep) {      // painting inside an area: the stroke is kept to it (the top of js/engine.js)
      if (tool === "soften" || tool === "smudge") { QA.toast("The Blender and Smudge cannot be kept to an area yet. Tap Done on the bar first."); return false; }
      op.ar = AR.id;
      if (AR.out) op.ao = 1;
    }
    if (NEAT && S.shape) {       // a neat line or shape: nothing is laid until the lift (neatEnd)
      drawing = { id: e.pointerId, op: op, pen: e.pointerType === "pen", type: e.pointerType, shape: S.shape, x0: pt.x, y0: pt.y, x1: pt.x, y1: pt.y, cx: e.clientX, cy: e.clientY, at: performance.now(), far: false,
        mid: MORE && S.mid && S.shape !== "curve", mx: pt.x, my: pt.y, path: [pt.x, pt.y] };
      return true;
    }
    if (!P.beginStroke(op)) return false;
    var pen = e.pointerType === "pen";
    drawing = { id: e.pointerId, op: op, pen: pen, type: e.pointerType, sx: pt.x, sy: pt.y, rx: pt.x, ry: pt.y, lx: pt.x, ly: pt.y, lt: e.timeStamp || performance.now(), vp: 0.6, lp: 0.6 };
    drawing.lp = pen ? penPressure(e) : 0.6;
    drawing.cx = e.clientX; drawing.cy = e.clientY; drawing.at = performance.now(); drawing.far = false;
    QA.sound.start(tool);
    push(drawing, pt.x, pt.y, drawing.lp, tiltOf(e), 0);
    return true;
  }
  function sample(ev, d) {
    var raw = toDoc(ev), k = 1 - (S.steady / 100) * 0.93;
    d.rx = raw.x; d.ry = raw.y;
    d.sx += (raw.x - d.sx) * k; d.sy += (raw.y - d.sy) * k;
    var dx = d.sx - d.lx, dy = d.sy - d.ly, dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 0.7) return;
    var t = ev.timeStamp || performance.now(), dt = Math.max(1, Math.min(3000, Math.round(t - d.lt)));
    var speed = dist / dt, pr;
    if (d.pen) pr = penPressure(ev);
    else { d.vp += (Math.max(0.25, Math.min(1, 1.05 - speed * 0.3)) - d.vp) * 0.25; pr = d.vp; }
    d.lp = pr;
    push(d, d.sx, d.sy, pr, tiltOf(ev), dt);
    d.lx = d.sx; d.ly = d.sy; d.lt = t;
    QA.sound.move(speed, pr);
  }
  function moveDraw(e) {
    if (drawing.area) { areaMove(drawing, toDoc(e)); return; }
    if (drawing.shape) { neatTo(drawing, toDoc(e)); neatLook(drawing); return; }
    var list = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
    if (list && list.length) for (var i = 0; i < list.length; i++) sample(list[i], drawing);
    else sample(e, drawing);
    if (HOLDLINE) stillArm(e, drawing);
  }
  function endDraw() {
    var d = drawing;
    if (!d) return;
    clearTimeout(d.still);
    if (d.area) { drawing = null; areaUp(d); return; }
    if (d.shape) { neatEnd(d); return; }
    // The steady hand trails behind the pencil, so finish the line to where the pencil really stopped.
    var dx = d.rx - d.lx, dy = d.ry - d.ly, dist = Math.sqrt(dx * dx + dy * dy);
    if (S.steady > 0 && dist > 1) {
      var n = Math.min(30, Math.ceil(dist / 4));
      for (var i = 1; i <= n; i++) push(d, d.lx + dx * i / n, d.ly + dy * i / n, d.lp * (1 - 0.5 * i / n), 0, 4);
    }
    P.endStroke();
    doc.log.push(d.op);
    drawing = null; QA.sound.stop();
    if (!QA.TOOLS[d.op.tool].direct) usedColour(d.op.color);
    afterChange(true);
  }
  function cancelDraw() {
    if (!drawing) return;
    clearTimeout(drawing.still);
    if (drawing.area) { drawing = null; areaShow(); return; }
    if (drawing.shape) { drawing = null; neatOff(); return; }
    P.cancelStroke(); drawing = null; QA.sound.stop(); dirty = true;
  }

  function panPoints() {
    var r = stage.getBoundingClientRect(), out = [];
    pointers.forEach(function (p) { if (p.role === "pan") out.push({ x: p.x - r.left, y: p.y - r.top }); });
    return out;
  }
  function centre(pts) {
    var x = 0, y = 0;
    pts.forEach(function (p) { x += p.x; y += p.y; });
    return { x: x / pts.length, y: y / pts.length };
  }
  function spread(pts) {
    if (pts.length < 2) return 0;
    var dx = pts[0].x - pts[1].x, dy = pts[0].y - pts[1].y;
    return Math.sqrt(dx * dx + dy * dy);
  }
  function startGesture() {
    var pts = panPoints();
    gesture = pts.length ? { c0: centre(pts), d0: spread(pts), V0: { s: V.s, x: V.x, y: V.y } } : null;
  }
  function moveGesture() {
    var pts = panPoints();
    if (!gesture || !pts.length) return;
    var c = centre(pts), d = spread(pts);
    var s = gesture.d0 > 0 && d > 0 ? gesture.V0.s * d / gesture.d0 : gesture.V0.s;
    s = Math.max(0.05, Math.min(12, s));
    var k = s / gesture.V0.s;
    V.s = s; V.x = c.x - (gesture.c0.x - gesture.V0.x) * k; V.y = c.y - (gesture.c0.y - gesture.V0.y) * k;
    applyView();
  }

  stage.addEventListener("pointerdown", function (e) {
    // A layer's name being typed is settled by a tap on the paper (the paper keeps taps to itself, so the box would not notice).
    if (naming && document.activeElement && document.activeElement.blur) document.activeElement.blur();
    if (!doc || opening) return;
    if (RR) { e.preventDefault(); return; }   // a replay is playing over the paper: no drawing until "Back to drawing"
    if (A && A.show) { stopShow(); e.preventDefault(); return; }   // a tap on the paper ends "Show me"
    if (Z.pick) { if (!Z.drag) pickDown(e); e.preventDefault(); return; }   // choosing the zoom box: no drawing
    if (pose) { poseDown(e); e.preventDefault(); return; }                  // a layer is being moved or bent: no drawing
    clearTimeout(holdTimer);
    if (dropArmed) {                                              // "Pick up" was pressed: this touch picks a colour
      if (!drop) {
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType, role: "drop" });
        try { stage.setPointerCapture(e.pointerId); } catch (err) {}
        startDrop(e, e.pointerId);
      }
      e.preventDefault(); return;
    }
    if (drop) {                                                   // a pick that began by holding: another touch ends it
      var dp = pointers.get(drop.id);
      if (dp) dp.role = "ignore";
      endDrop(false);
    }
    if (TAPS && e.pointerType === "touch") tapDown(e);
    else if (tap && e.pointerType === "pen") tap.bad = true;
    var role = "ignore";
    if (e.pointerType === "pen") { penSeen = true; role = drawing ? "ignore" : "draw"; }
    else if (e.pointerType === "touch") {
      if (fingersOn && e.isPrimary) dropTouches(e.pointerId);     // the first finger down: any other the list holds has gone
      if (drawing && drawing.pen) role = "ignore";               // palm resting while the pencil draws
      else if (!fingerDraws()) role = fingersOn && TOUCH.lock ? "ignore" : "pan";   // with a pencil, fingers move the paper
      else {
        var touches = 0;
        pointers.forEach(function (p) { if (p.type === "touch" && !(fingersOn && p.role === "ignore")) touches++; });
        if (touches === 0 && !drawing) role = "draw";
        else if (fingersOn && drawing && drawing.type === "touch" && drawing.far) role = "ignore";   // a hand brushing the glass mid-line
        else if (fingersOn && drawing && drawing.type === "touch" && (TOUCH.lock || performance.now() - drawing.at > PINCH_MS)) {
          // The first touch has been lying still: a resting hand. The newcomer is the finger that draws.
          var still = pointers.get(drawing.id);
          cancelDraw();
          if (still) still.role = "ignore";
          role = "draw";
        }
        else if (fingersOn && TOUCH.lock) role = "ignore";
        else {                                                    // a second finger: stop drawing, move the paper
          if (drawing && drawing.type === "touch") cancelDraw();
          pointers.forEach(function (p) { if (p.type === "touch" && !(fingersOn && p.role === "ignore")) p.role = "pan"; });
          role = "pan";
        }
      }
    } else {
      if (e.button === 1 || (e.button === 0 && spaceDown)) role = "pan";
      else if (e.button === 0) role = drawing ? "ignore" : "draw";
    }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType, role: role });
    try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    if (role === "draw") { if (!startDraw(e)) pointers.get(e.pointerId).role = "ignore"; else if (e.pointerType !== "pen" && !drawing.shape && !drawing.area) armHold(e.pointerId); }
    else if (role === "pan") { startGesture(); if (e.pointerType === "touch") armHold(e.pointerId); }
    e.preventDefault();
  });
  stage.addEventListener("pointermove", function (e) {
    var p = pointers.get(e.pointerId);
    if (Z.drag) { if (Z.drag.id === e.pointerId) pickMove(e); return; }
    if (e.pointerType !== "touch") showCursor(e);
    if (!p) return;
    if (!p.moved) {
      if (p.x0 === undefined) { p.x0 = p.x; p.y0 = p.y; }
      if (Math.abs(e.clientX - p.x0) + Math.abs(e.clientY - p.y0) > HOLD_FAR) p.moved = true;
    }
    p.x = e.clientX; p.y = e.clientY;
    if (TAPS && e.pointerType === "touch") tapMove(e);
    if (p.role === "drop") { if (drop && drop.id === e.pointerId) moveDrop(e); return; }
    if (p.role === "pose") { if (pose && pose.drag && pose.drag.id === e.pointerId) movePoseDrag(e); return; }
    if (p.role === "draw" && drawing && drawing.id === e.pointerId) {
      if (!drawing.far && Math.abs(e.clientX - drawing.cx) + Math.abs(e.clientY - drawing.cy) > FAR) drawing.far = true;
      moveDraw(e);
    }
    else if (p.role === "pan") moveGesture();
  });
  function release(e, cancelled) {
    if (Z.drag && Z.drag.id === e.pointerId) { Z.drag = null; return; }
    var p = pointers.get(e.pointerId);
    if (!p) return;
    pointers.delete(e.pointerId);
    // Two or three fingers tapped (the switch `taps`): what a finger drew meanwhile is thrown away.
    var wasTap = TAPS && e.pointerType === "touch" && !cancelled && tapping(e.pointerId);
    if (tap && cancelled) tap.bad = true;
    if (p.role === "drop") { if (drop && drop.id === e.pointerId) endDrop(!cancelled); }
    else if (p.role === "pose") { if (pose && pose.drag && pose.drag.id === e.pointerId) endPoseDrag(cancelled); }
    else if (p.role === "draw" && drawing && drawing.id === e.pointerId) { if (cancelled || wasTap) cancelDraw(); else endDraw(); }
    else if (p.role === "pan") startGesture();
    if (TAPS && e.pointerType === "touch") tapUp(e.pointerId, wasTap);
  }
  stage.addEventListener("pointerup", function (e) { release(e, false); });
  stage.addEventListener("pointercancel", function (e) { release(e, true); });
  stage.addEventListener("pointerleave", function () { cursor.style.display = "none"; });
  if (fingersOn) {
    // The tablet's own count of fingers is the truth: when it says none are down, none are.
    ["touchend", "touchcancel"].forEach(function (n) {
      window.addEventListener(n, function (e) {
        if (e.touches && e.touches.length === 0) setTimeout(function () { dropTouches(-1); }, 0);
      }, { capture: true, passive: true });
    });
    window.addEventListener("blur", function () { dropTouches(-1); });
    window.addEventListener("pagehide", function () { dropTouches(-1); });
  }
  stage.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  stage.addEventListener("wheel", function (e) {
    e.preventDefault();
    var r = stage.getBoundingClientRect();
    zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015));
  }, { passive: false });

  function showCursor(e) {
    var r = stage.getBoundingClientRect(), dia = Math.max(4, S.sizes[S.tool] * V.s);
    cursor.style.display = "block";
    cursor.style.width = cursor.style.height = dia + "px";
    cursor.style.transform = "translate(" + (e.clientX - r.left - dia / 2) + "px," + (e.clientY - r.top - dia / 2) + "px)";
  }

  // ---------- tools, colours, sliders ----------
  // The last tool that lays colour (the switch `keeptool`, 19 Dec 2026): picking a colour while on the rubber or
  // a blend tool goes back to it, not always to the pencil.
  var lastPaint = "pencil";
  function setTool(tool) {
    S.tool = tool;
    if (FADE2 && AR.on) setTimeout(areaBar, 0);      // the rubber has no colours: From and To go while it is held
    if (!QA.TOOLS[tool].direct) lastPaint = tool;
    Array.prototype.forEach.call(document.querySelectorAll(".tool[data-tool]"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-tool") === tool ? "true" : "false");
    });
    var T = QA.TOOLS[tool], sz = $("size");
    sz.min = T.min; sz.max = T.max; sz.value = S.sizes[tool];
    $("sizeOut").textContent = S.sizes[tool];
    $("trailBtn").hidden = tool !== "trail";
    if (BRUSHES) {
      // The Brushes tile shows the tray brush last chosen, and is lit while that brush is the tool.
      if (T.set) { trayBrush = tool; try { localStorage.setItem(QA.bookKey("qa-brush"), tool); } catch (e) {} }
      $("brushBtn").setAttribute("aria-pressed", T.set ? "true" : "false");
      $("brushName").textContent = trayBrush ? QA.TOOLS[trayBrush].name : "Brushes";
    }
    if (BLENDSET) showBlendSet(tool);
    if (STRENGTH) showStrength(tool);
  }

  // ---------- the Brushes tray (the switch `brushes`, 20 Dec 2026): the dry set and the paint set ----------
  var BRUSHES = QA.isOn("brushes"), TRAY_SETS = [["dry", "Dry"], ["paint", "Paint"]];
  var TRAY_SIZE = { charcoal: 26, chalk: 26, crayon: 16, marker: 22, airbrush: 50, drybrush: 40, splatter: 56, neon: 11, drip: 13 };
  var DRIP = QA.isOn("drip");   // the drip brush (20 Dec 2026): off, it is not in the tray (a drawing that has it still draws)
  var trayBrush = "";
  try { trayBrush = localStorage.getItem(QA.bookKey("qa-brush")) || ""; } catch (e) {}
  if (!QA.TOOLS[trayBrush] || !QA.TOOLS[trayBrush].set || (trayBrush === "drip" && !DRIP)) trayBrush = "";
  function trayTools() {
    var out = [];
    TRAY_SETS.forEach(function (s) { Object.keys(QA.TOOLS).forEach(function (k) { if (QA.TOOLS[k].set === s[0] && (k !== "drip" || DRIP)) out.push(k); }); });
    return out;
  }
  // A little line drawn with each brush, in the colour chosen, on this drawing's paper: one small sheet, cut into strips.
  function traySamples(tools) {
    var W = 372, H = 92, d = QA.newDoc("square", doc ? doc.paper : "white", "", ""), out = {};
    d.w = W; d.h = H * tools.length;
    // The drip brush has the bottom strip of the sheet, so its drips run off the sheet and not into another's strip.
    var rows = tools.filter(function (t) { return t !== "drip"; });
    if (rows.length < tools.length) rows.push("drip");
    rows.forEach(function (tool, n) {
      var p = [], i, y0 = n * H + (tool === "drip" ? 26 : H / 2);
      for (i = 0; i <= 40; i++) p.push(Math.round((34 + i * 7.6) * 10), Math.round((y0 + Math.sin(i / 6.4) * 16) * 10), Math.round(70 + 150 * Math.sin(Math.PI * i / 40)), 8, 0);
      d.log.push({ k: "s", tool: tool, color: S.color, size: TRAY_SIZE[tool] || QA.TOOLS[tool].def, layer: 1, mirror: 0, seed: 7 + n, t: n, p: p });
    });
    var Pt = QA.renderFinal(d), all = document.createElement("canvas");
    all.width = d.w; all.height = d.h; Pt.render(all.getContext("2d")); Pt.free();
    rows.forEach(function (tool, n) {
      var c = document.createElement("canvas"); c.width = W; c.height = H;
      c.getContext("2d").drawImage(all, 0, n * H, W, H, 0, 0, W, H);
      out[tool] = c;
    });
    all.width = all.height = 0;
    return out;
  }
  function closeTray() {
    if (!BRUSHES) return;
    $("brushTray").hidden = true; $("brushBtn").setAttribute("aria-expanded", "false");
  }
  function openTray() {
    var tray = $("brushTray"), tools = trayTools(), pics = traySamples(tools);
    tray.textContent = "";
    TRAY_SETS.forEach(function (s) {
      tray.appendChild(QA.el("h2", { text: s[1] }));
      tools.forEach(function (tool) {
        if (QA.TOOLS[tool].set !== s[0]) return;
        tray.appendChild(QA.el("button", {
          class: "tray-brush", type: "button", "data-brush": tool, "aria-pressed": tool === S.tool ? "true" : "false",
          onclick: function () { setTool(tool); closeTray(); }
        }, [pics[tool], QA.el("span", { text: QA.TOOLS[tool].name })]));
      });
    });
    tray.hidden = false; $("brushBtn").setAttribute("aria-expanded", "true");
  }
  if (BRUSHES) {
    // One tap goes back to the brush last chosen and opens the tray to choose another. A second tap shuts it.
    $("brushBtn").addEventListener("click", function () {
      if (!$("brushTray").hidden) { closeTray(); return; }
      if (trayBrush && !QA.TOOLS[S.tool].set) setTool(trayBrush);
      openTray();
    });
    document.addEventListener("pointerdown", function (e) {
      if ($("brushTray").hidden || $("brushTray").contains(e.target) || $("brushBtn").contains(e.target)) return;
      closeTray();
    }, true);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeTray(); });
  }

  // ---------- blending with settings (the switch `blendset`, 20 Dec 2026) ----------
  // Kept on the device for each of the two tools: s how strong (1 to 100), h how crisp the rim (0 to 100),
  // k keep edges (colour is moved only where there is colour already).
  var BLENDSET = QA.isOn("blendset");
  var BSET = { soften: { s: 70, h: 40, k: 0 }, smudge: { s: 80, h: 40, k: 0 } };
  (function () {
    try {
      var m = JSON.parse(localStorage.getItem(QA.bookKey("qa-blendset"))) || {};
      Object.keys(BSET).forEach(function (t) {
        var o = m[t]; if (!o) return;
        if (o.s >= 1 && o.s <= 100) BSET[t].s = Math.round(o.s);
        if (o.h >= 0 && o.h <= 100) BSET[t].h = Math.round(o.h);
        BSET[t].k = o.k ? 1 : 0;
      });
    } catch (e) {}
  })();
  function blendKeep() { try { localStorage.setItem(QA.bookKey("qa-blendset"), JSON.stringify(BSET)); } catch (e) {} }
  function showBlendSet(tool) {
    var b = BSET[tool];
    $("blendSet").hidden = !b;
    if (!b) return;
    $("bStrength").value = b.s; $("bStrengthOut").textContent = b.s;
    $("bHard").value = b.h; $("bHardOut").textContent = b.h;
    $("bKeep").checked = !!b.k;
  }
  if (BLENDSET) {
    $("bStrength").addEventListener("input", function (e) { if (BSET[S.tool]) { BSET[S.tool].s = Number(e.target.value); $("bStrengthOut").textContent = e.target.value; blendKeep(); } });
    $("bHard").addEventListener("input", function (e) { if (BSET[S.tool]) { BSET[S.tool].h = Number(e.target.value); $("bHardOut").textContent = e.target.value; blendKeep(); } });
    $("bKeep").addEventListener("change", function (e) { if (BSET[S.tool]) { BSET[S.tool].k = e.target.checked ? 1 : 0; blendKeep(); } });
  }

  // ---------- how strongly a brush lays its colour (the switch `strength`, 20 Dec 2026) ----------
  // One number for each brush, 5 to 100, kept on the device. Under 100 it goes into the stroke as "a". The
  // rubber has none, and the blend tools have their own Strength (above).
  var STRENGTH = QA.isOn("strength"), STR = {};
  (function () {
    try {
      var m = JSON.parse(localStorage.getItem(QA.bookKey("qa-strength"))) || {};
      Object.keys(m).forEach(function (t) { if (QA.TOOLS[t] && !QA.TOOLS[t].direct && m[t] >= 5 && m[t] < 100) STR[t] = Math.round(m[t]); });
    } catch (e) {}
  })();
  function strengthOf(tool) { return STR[tool] >= 5 && STR[tool] < 100 ? STR[tool] : 100; }
  function showStrength(tool) {
    var on = !QA.TOOLS[tool].direct;
    $("strengthSet").hidden = !on;
    if (on) { $("strength").value = strengthOf(tool); $("strengthOut").textContent = strengthOf(tool); }
  }
  if (STRENGTH) {
    $("strength").addEventListener("input", function (e) {
      if (QA.TOOLS[S.tool].direct) return;
      var v = Number(e.target.value);
      if (v >= 100) delete STR[S.tool]; else STR[S.tool] = Math.max(5, Math.round(v));
      $("strengthOut").textContent = strengthOf(S.tool);
      try { localStorage.setItem(QA.bookKey("qa-strength"), JSON.stringify(STR)); } catch (err) {}
    });
  }

  // ---------- the doodle trail: which doodles it leaves ----------
  var trailGroups = [];
  function trailKeep() {
    try { localStorage.setItem(window.QA.bookKey("qa-trail"), JSON.stringify(S.trail.map(function (d) { return d.id; }))); } catch (e) {}
  }
  function loadTrail() {
    return QA.doodles.groups().then(function (groups) {
      trailGroups = groups;
      var byId = {}, want = [];
      groups.forEach(function (g) { g.list.forEach(function (d) { if (!byId[d.id]) byId[d.id] = d; }); });
      try { want = JSON.parse(localStorage.getItem(window.QA.bookKey("qa-trail")) || "[]"); } catch (e) { want = []; }
      S.trail = (Array.isArray(want) ? want : []).map(function (id) { return byId[id]; }).filter(Boolean);
      // Nothing chosen yet: my own doodles if there are any, or else AJ's, or else the starters.
      if (!S.trail.length) for (var i = 0; i < groups.length && !S.trail.length; i++) S.trail = groups[i].list.slice(0, 12);
    });
  }
  function buildTrail() {
    var box = $("trailGroups");
    box.textContent = "";
    trailGroups.forEach(function (g) {
      if (!g.list.length) return;
      box.appendChild(QA.el("h3", { text: g.name }));
      var grid = QA.el("div", { class: "choices doodle-choices" });
      g.list.forEach(function (d) {
        var c = QA.el("canvas", { width: 96, height: 96 }), id = "trail-" + g.key + "-" + d.id;
        QA.doodles.paint(c, d, "#2b2b33", "#fbfbf8");
        var box2 = QA.el("input", { type: "checkbox", id: id, checked: S.trail.some(function (o) { return o.id === d.id; }) });
        box2.addEventListener("change", function () {
          S.trail = S.trail.filter(function (o) { return o.id !== d.id; });
          if (box2.checked) {
            if (S.trail.length >= 12) { box2.checked = false; QA.toast("A trail holds up to 12 doodles."); return; }
            S.trail.push(d);
          }
          trailKeep();
        });
        grid.appendChild(QA.el("label", { class: "choice", for: id }, [box2, c, d.name || "Doodle"]));
      });
      box.appendChild(grid);
    });
  }
  function openTrail() {
    var dlgT = $("trailDlg");
    loadTrail().then(function () {
      buildTrail();
      if (dlgT.showModal) { if (!dlgT.open) dlgT.showModal(); } else dlgT.setAttribute("open", "");
    });
  }
  $("trailBtn").addEventListener("click", openTrail);
  $("trailDone").addEventListener("click", function () {
    var dlgT = $("trailDlg");
    if (dlgT.close) dlgT.close(); else dlgT.removeAttribute("open");
  });
  $("trailMake").addEventListener("click", function () {
    thenGo(function () { location.href = "doodles.html"; });
  });
  if (QA.isOn("doodles")) loadTrail();
  Array.prototype.forEach.call(document.querySelectorAll(".tool[data-tool]"), function (b) {
    b.addEventListener("click", function () { setTool(b.getAttribute("data-tool")); });
  });
  // While a fade's To is being chosen, the colour she taps goes to it and the brush keeps its own (switch fade2).
  function setColour(c) {
    if (FADE2 && AR.on && AR.fade && !AR.keep && AR.chip === "to" && S.tool !== "eraser") { AR.to = c; areaBar(); return; }
    brushColour(c);
    if (FADE2 && AR.on) fadeChips();
  }
  function brushColour(c) {
    if (c !== S.color) S.prev = S.color;      // "Into my last colour", for a fade
    S.color = c; $("customColour").value = c;
    Array.prototype.forEach.call(document.querySelectorAll(".swatch"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-c") === c ? "true" : "false");
    });
    if (QA.TOOLS[S.tool].direct) setTool(QA.isOn("keeptool") ? lastPaint : "pencil");   // the rubber and the blend tools have no colour
    shadeRow();
  }
  COLOURS.forEach(function (c) {
    $("swatches").appendChild(QA.el("button", {
      class: "swatch", type: "button", "data-c": c, style: "background:" + c, "aria-label": "Colour " + c, "aria-pressed": "false",
      onclick: function () { setColour(c); }
    }));
  });
  $("customColour").addEventListener("input", function (e) { setColour(e.target.value); });
  $("size").addEventListener("input", function (e) { S.sizes[S.tool] = Number(e.target.value); $("sizeOut").textContent = e.target.value; });
  $("steady").addEventListener("input", function (e) { S.steady = Number(e.target.value); $("steadyOut").textContent = e.target.value; });
  $("mirror").addEventListener("change", function (e) { S.mirror = e.target.checked; drawGuides(); });
  $("guide").addEventListener("change", function (e) { S.guide = e.target.value; drawGuides(); });
  $("zoomIn").addEventListener("click", function () { var r = stage.getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, 1.3); });
  $("zoomOut").addEventListener("click", function () { var r = stage.getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, 1 / 1.3); });
  $("zoomFit").addEventListener("click", fit);
  if (fingersOn) {
    var lockBtn = $("lockBtn"), fingerMode = $("fingerMode");
    var showLock = function () {
      lockBtn.setAttribute("aria-pressed", TOUCH.lock ? "true" : "false");
      lockBtn.textContent = TOUCH.lock ? "Locked" : "Lock";
    };
    lockBtn.addEventListener("click", function () {
      TOUCH.lock = !TOUCH.lock; keepTouch(); showLock();
      pointers.forEach(function (p) { if (p.type === "touch" && p.role === "pan") p.role = "ignore"; });
      startGesture();
      QA.toast(TOUCH.lock ? "The paper is locked. Fingers cannot move or zoom it. Use \u2212, Fit and + to move it." : "The paper is free. Two fingers together move and zoom it.");
    });
    fingerMode.value = TOUCH.one;
    fingerMode.addEventListener("change", function () {
      TOUCH.one = fingerMode.value === "draw" || fingerMode.value === "pan" ? fingerMode.value : "auto";
      keepTouch();
    });
    showLock();
  }
  window.addEventListener("resize", fit);

  document.addEventListener("keydown", function (e) {
    var tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" && e.target.type === "text") return;
    var mod = e.ctrlKey || e.metaKey, key = e.key.toLowerCase();
    if (pose) {                                    // a layer is being moved or bent: Esc cancels, Enter keeps
      if (key === "escape") endPose(false);
      else if (key === "enter" && tag !== "button") endPose(true);
      else if (key === " ") { spaceDown = true; if (tag !== "button" && tag !== "select") e.preventDefault(); }
      return;
    }
    if (mod && key === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
    else if (mod && key === "y") { e.preventDefault(); redo(); }
    else if (key === "escape" && Z.pick) endPick();
    else if (key === "escape" && AR.on) areaClose();
    else if (key === " ") { spaceDown = true; if (tag !== "button" && tag !== "select") e.preventDefault(); }
    else if (!mod && key === "p") setTool("pencil");
    else if (!mod && key === "i") setTool("ink");
    else if (!mod && key === "w") setTool("water");
    else if (!mod && key === "e") setTool("eraser");
    else if (!mod && key === "d" && QA.isOn("doodles")) setTool("trail");
    else if (!mod && key === "b" && QA.isOn("blend")) setTool("soften");
    else if (!mod && key === "s" && QA.isOn("blend")) setTool("smudge");
  });
  document.addEventListener("keyup", function (e) { if (e.key === " ") spaceDown = false; });

  // ---------- title, menu, downloads ----------
  $("title").addEventListener("change", function (e) {
    if (!doc) return;
    root.title = e.target.value.trim().slice(0, 60); root.updated = Date.now(); scheduleSave();
  });
  $("moreBtn").addEventListener("click", function (e) {
    var m = $("moreMenu"); m.hidden = !m.hidden;
    $("moreBtn").setAttribute("aria-expanded", m.hidden ? "false" : "true");
    e.stopPropagation();
  });
  document.addEventListener("click", function (e) {
    var m = $("moreMenu");
    if (!m.hidden && !m.contains(e.target)) { m.hidden = true; $("moreBtn").setAttribute("aria-expanded", "false"); }
  });
  $("pngBtn").addEventListener("click", function () {
    if (!doc) return;
    P.render(vctx);
    view.toBlob(function (b) { if (b) QA.download(QA.slug(root.title) + ".png", b); }, "image/png");
  });
  $("fileBtn").addEventListener("click", function () {
    if (!doc) return;
    // The file carries every level.
    QA.download(QA.slug(root.title) + ".qriousart.json", new Blob([JSON.stringify(root)], { type: "application/json" }));
  });
  $("finishBtn").addEventListener("click", function () {
    if (!doc || !strokeCount()) { QA.toast("Draw something first, then finish."); return; }
    QA.finished.add(root.id);
    thenGo(function () { location.href = "replay.html?local=" + encodeURIComponent(root.id) + "&done=1"; });
  });
  $("homeBtn").addEventListener("click", function (e) {
    if (!doc) return;
    e.preventDefault();
    thenGo(function () { location.href = "index.html"; });
  });
  // Going out of sight: saved, and if it is not saved yet a rescue copy is kept at once, in case the page never comes back.
  document.addEventListener("visibilitychange", function () { if (document.hidden) { if (fingersOn) dropTouches(-1); spareNow(); if (!STEP || unsaved()) save(true); keepLayers(); } });   // (a page with nothing new writes nothing: an old tab no longer overwrites a newer drawing)
  window.addEventListener("pagehide", spareNow);
  if (SAFE) {
    $("saveWarnFile").addEventListener("click", function () { $("fileBtn").click(); });
    $("saveWarnAgain").addEventListener("click", function () { SV.tried = Date.now(); QA.toast("Trying to save again."); save(); });
  }

  // ---------- "Put on my timeline" (15 Dec 2026, the switch `puton`): one tap, for AJ signed in ----------
  // The same as switching "On AJ's timeline" on, on My timeline. Only offered on a device signed in as AJ,
  // in the first sketchbook. The finished picture goes with it (QA.aj.post.publish, js/aj.js).
  // One login (16 Dec 2026, the switch `lines`): the one tap shows it on the Main timeline, and a drawing that is
  // already public stays on the timeline AJ chose for it.
  var PUT_LINES = QA.isOn("onelogin") && QA.isOn("lines"), PUT_WORD = PUT_LINES ? "Show on the Main timeline" : "Put on my timeline";
  var PO = QA.aj && !QA.book() && ["signin", "shelf", "post", "puton"].every(QA.isOn) ? QA.aj.post : null, pubs = null, putBtn = $("putBtn");
  function putPaint() {
    if (!pubs || !root) return;
    var it = pubs.items.filter(function (x) { return x.id === root.id; })[0];
    putBtn.hidden = !!root.snapOf;
    putBtn.disabled = !!(it && root.updated <= it.updated);
    putBtn.textContent = !it ? PUT_WORD : putBtn.disabled ? "Public" : "Show the newer one";
    return it;
  }
  if (PO && QA.aj.remembered()) QA.aj.state().then(function (s) {
    if (s.ok && s.signedIn) PO.list().then(function (r) { if (r.ok) { pubs = r.post; putPaint(); } });
  });
  putBtn.addEventListener("click", function () {
    if (!pubs || !root || RR) return;
    if (!strokeCount()) { QA.toast(PUT_LINES ? "Draw something first, then show it." : "Draw something first, then put it on your timeline."); return; }
    var it = putPaint(), c = new Date(root.created || Date.now()), day = c.getFullYear() + "-" + ("0" + (c.getMonth() + 1)).slice(-2) + "-" + ("0" + c.getDate()).slice(-2);
    putBtn.disabled = true; putBtn.textContent = "Putting it up";
    save().then(function () {
      var full = null;
      if (lv === 0) { full = QA.el("canvas", { width: doc.w, height: doc.h }); P.render(full.getContext("2d")); }
      return PO.publish(root, PUT_LINES ? (it ? it.line : "main") : it ? it.on : { timeline: true, feed: false }, day, full).then(function (r) { if (full) full.width = 0; return r; });
    }).then(function (r) {
      if (r.ok && r.noPics && QA.isOn("picwarn")) { pubs = r.post; QA.shelfAgain(); QA.toast("It is on show, but its pictures could not be made on this device, so phones show its name. On an iPad or a computer, open the Main timeline and tap Make sharp pictures.", 9000); }
      else if (r.ok) { pubs = r.post; QA.shelfAgain(); QA.toast(it ? "The newer one is public now." : PUT_LINES ? "It's on the Main timeline now. Everyone can see it." : "It's on your timeline now. Everyone can see it."); }
      else QA.toast(r.status === 401 ? "You've been signed out. Sign in again, then try." : r.status === 413 || r.error === "big" ? "This drawing is too big to put on show."
        : r.status === 403 && !r.error ? "The hosting company's guard turned this drawing away. Tell Clive: it is a setting at the host."
        : r.status === 0 ? "The site can't be reached. Try again in a moment." : "That didn't work (the site answered " + r.status + "). Try again in a moment.");
      putPaint();
    });
  });

  // ---------- Replay in the studio (15 Dec 2026, the switch `rerun`) ----------
  // The drawing plays itself on a canvas of its own, over the paper. The paper, the layers and the undo
  // underneath are not touched, so "Back to drawing" is exactly where she was, with nothing lost.
  var RR = null, rerun = $("rerun");
  function rrClock(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2); }
  function rrPaint(p) {
    if (!rrScrub) $("rrScrub").value = String(Math.round(1000 * p.clock / Math.max(1, p.duration())));
    $("rrClock").textContent = rrClock(p.clock) + " / " + rrClock(p.duration());
  }
  function rrStart() {
    if (RR || drawing || !root) return;
    if (!strokeCount()) { QA.toast("Draw something first, then watch it replay."); return; }
    if (A && A.show) stopShow();
    endPick();
    save();
    RR = QA.replayer(root, rerun, {
      speed: Number($("rrSpeed").value) || 64, skip: false, sound: true, back: true, keys: true, onframe: rrPaint,
      onend: function () { $("rrPlay").textContent = "Play"; }
    });
    areaClose();
    rerun.hidden = false; $("rerunBar").hidden = false; document.body.classList.add("rerunning"); $("undoBtn").disabled = $("redoBtn").disabled = true;
    $("rrPlay").textContent = "Pause";
    rrPaint(RR);
    RR.play();
  }
  function rrStop() {
    if (!RR) return;
    RR.destroy(); RR = null; rrScrub = false;
    rerun.hidden = true; rerun.width = rerun.height = 0;
    $("rerunBar").hidden = true; document.body.classList.remove("rerunning");
    dirty = true; updateButtons();
  }
  var rrScrub = false, rrTo = -1, rrRaf = 0;
  if (QA.isOn("rerun")) {
    $("rerunBtn").addEventListener("click", rrStart);
    $("rrBack").addEventListener("click", rrStop);
    $("rrPlay").addEventListener("click", function () {
      if (!RR) return;
      if (RR.playing) { RR.pause(); $("rrPlay").textContent = "Play"; } else { RR.play(); $("rrPlay").textContent = "Pause"; }
    });
    $("rrSpeed").addEventListener("change", function (e) { if (RR) RR.setSpeed(Number(e.target.value) || 1); });
    // The bar: redrawn once a frame at its latest place, as on the replay page.
    // Since 16 Dec 2026 (the switch `smooth`) a long jump is drawn a little each frame, and the replay waits meanwhile.
    var rrHeld = false, rrResume = false;
    function rrEnd() {
      if (rrHeld || rrTo >= 0) return;
      rrScrub = false;
      if (rrResume && RR) RR.play();
      rrResume = false;
    }
    function rrGo() {
      rrRaf = 0;
      if (!RR || rrTo < 0) { rrTo = -1; return; }
      if (RR.seek(RR.duration() * rrTo / 1000, 24) === false) { rrRaf = requestAnimationFrame(rrGo); return; }
      rrTo = -1; rrEnd();
    }
    $("rrScrub").addEventListener("input", function (e) {
      if (!RR) return;
      if (!rrScrub) { rrResume = RR.playing; if (rrResume) RR.pause(); }
      rrScrub = true; rrHeld = true; rrTo = Number(e.target.value);
      if (!rrRaf) rrRaf = requestAnimationFrame(rrGo);
    });
    $("rrScrub").addEventListener("change", function () { rrHeld = false; rrEnd(); });
  }

  // ---------- drawing along with a lesson ----------
  // The lesson's own lines lie over the paper as a ghost, one step at a time. The learner's drawing is an
  // ordinary drawing: it carries along:{kind, ref, title, step} so it opens at the same step next time.
  var A = null, ghost = $("ghost"), alongOn = QA.isOn("lessons") && !!QA.steps;
  function alongQuery(a) {
    if (!a || !alongOn) return "";
    return "&along=" + encodeURIComponent(a.kind) + (a.ref ? "&ref=" + encodeURIComponent(a.ref) : "");
  }
  function ghostMode() {
    var m = "blue";
    try { m = localStorage.getItem("qa-ghost") || "blue"; } catch (e) {}
    return m === "true" || m === "off" ? m : "blue";
  }
  function endAlong() {
    if (A && A.show) { A.show.pause(); A.show.P.free(); }
    A = null;
    ghost.hidden = true; ghost.width = ghost.height = 1;
    if (!$("alongBar").hidden) { $("alongBar").hidden = true; fit(); }
  }
  function setAlong() {
    endAlong();
    var a = doc && doc.along, mine = doc;
    if (!alongOn || !a || typeof a.kind !== "string") return;
    QA.steps.load({ kind: a.kind, ref: String(a.ref || "") }).then(function (L) {
      if (doc !== mine) return;                                   // another drawing was opened meanwhile
      var steps = QA.steps.of(L).steps;
      if (!steps.length || L.w !== doc.w || L.h !== doc.h) return;
      A = { doc: L, steps: steps, k: Math.max(0, Math.min(steps.length - 1, Math.round(Number(a.step)) || 0)), show: null };
      $("ghostMode").value = ghostMode();
      $("alongBar").hidden = false;
      fit();
      showStep();
    }, function () {
      if (doc === mine) QA.toast("The lesson this drawing follows can't be found, so there is no ghost. You can still draw.");
    });
  }
  function showStep() {
    if (!A) return;
    var n = A.steps.length, mode = ghostMode(), cap = A.steps[A.k].cap;
    $("alongNum").textContent = "Step " + (A.k + 1) + " of " + n;
    $("alongCap").textContent = cap || "Follow the " + (mode === "blue" ? "blue " : "") + "ghost lines. Press Show me to watch this step being drawn.";
    $("alongBack").disabled = A.k === 0;
    $("alongNext").disabled = A.k >= n - 1;
    $("alongNext").textContent = A.k >= n - 1 ? "Last step" : "Next step";
    $("alongShow").textContent = "Show me";
    ghost.classList.remove("showing");
    if (mode === "off") { ghost.hidden = true; return; }
    QA.steps.ghost(A.doc, A.steps, A.k, ghost, mode);
    ghost.hidden = false;
  }
  function goStep(k) {
    if (!A || k < 0 || k >= A.steps.length) return;
    if (A.show) stopShow();
    A.k = k;
    doc.along.step = k; doc.updated = Date.now(); scheduleSave();
    showStep();
    if (k === A.steps.length - 1) QA.toast("The last step. When you are happy with it, press Finish and replay.");
  }
  // "Show me": the paper is covered for a moment by the lesson drawing this one step, then the ghost comes back.
  function stopShow() {
    if (!A || !A.show) return;
    clearTimeout(A.showTimer);
    A.show.pause(); A.show.P.free(); A.show = null;
    showStep();
  }
  function showMe() {
    if (!A) return;
    if (A.show) { stopShow(); return; }
    var all = QA.steps.ranges(A.doc, A.steps), R = all[A.k], next = all[A.k + 1], done = false;
    // Stop exactly where the step ends, never a dab into the next one.
    var stopAt = next && next.ts0 <= R.ts1 ? R.ts1 - 0.01 : R.ts1;
    function finish() {
      if (done || !A || !A.show) return;
      done = true;
      var pl = A.show;
      pl.pause();
      if (pl.clock > stopAt) pl.seek(stopAt);
      A.showTimer = setTimeout(stopShow, 1100);
    }
    var pl = new QA.Player(A.doc, ghost, {
      skip: true, speed: Math.max(1, (R.ts1 - R.ts0) / 12000), sound: true,
      onframe: function (p) { if (p.clock >= stopAt) finish(); },
      onend: finish
    });
    A.show = pl;
    ghost.hidden = false; ghost.classList.add("showing");
    $("alongShow").textContent = "Stop";
    pl.seek(R.ts0);
    if (!done) pl.play();
  }
  $("alongBack").addEventListener("click", function () { if (A) goStep(A.k - 1); });
  $("alongNext").addEventListener("click", function () { if (A) goStep(A.k + 1); });
  $("alongShow").addEventListener("click", showMe);
  $("ghostMode").addEventListener("change", function (e) {
    try { localStorage.setItem("qa-ghost", e.target.value); } catch (err) {}
    if (A && A.show) stopShow(); else showStep();
  });
  // How strongly the ghost lines show (the switch `ghostfade`, 16 Dec 2026; Clive: "can we have a slider to set
  // the opacity of the draw along lines"). Kept on the device. "Show me" still plays at full strength.
  if (QA.isOn("ghostfade") && $("ghostFade")) (function () {
    var s = $("ghostFade"), v = 60;
    try { v = Number(localStorage.getItem("qa-ghost-fade")) || 60; } catch (e) {}
    v = Math.max(10, Math.min(100, v));
    function set(n) { ghost.style.setProperty("--ghost-o", String(n / 100)); }
    s.value = v; set(v);
    s.addEventListener("input", function () {
      set(Number(s.value));
      try { localStorage.setItem("qa-ghost-fade", s.value); } catch (e) {}
    });
  })();
  // A new drawing that follows a lesson: the same shape and paper as the lesson, ready at step 1.
  function newAlong(src) {
    return QA.steps.load(src).then(function (L) {
      if (!QA.steps.of(L).steps.length) throw new Error("nothing drawn");
      var d = QA.newDoc(L.shape, L.paper, ("Draw along: " + (L.title || "a lesson")).slice(0, 60), "");
      d.shape = L.shape || "landscape"; d.w = L.w; d.h = L.h;
      d.along = { kind: src.kind, ref: src.ref, title: String(L.title || "").slice(0, 80), step: 0 };
      open(d);
      setColour(d.paper === "black" ? "#ffffff" : "#2b2b33");
    });
  }

  // ---------- new drawing ----------
  var dlg = $("newDlg");
  function buildChoices() {
    var sc = $("shapeChoices"), pc = $("paperChoices");
    Object.keys(QA.SHAPES).forEach(function (k, i) {
      var s = QA.SHAPES[k];
      var box = QA.el("span", { class: "shape", style: "width:" + Math.round(s.w / 60) + "px;height:" + Math.round(s.h / 60) + "px" });
      sc.appendChild(QA.el("label", { class: "choice", for: "shape-" + k }, [
        QA.el("input", { type: "radio", name: "shape", id: "shape-" + k, value: k, checked: i === 0 }), box, s.name
      ]));
    });
    Object.keys(QA.PAPERS).forEach(function (k, i) {
      var p = QA.PAPERS[k];
      pc.appendChild(QA.el("label", { class: "choice", for: "paper-" + k }, [
        QA.el("input", { type: "radio", name: "paper", id: "paper-" + k, value: k, checked: i === 0 }),
        QA.el("span", { class: "chip", style: "background:" + p.color }), p.name
      ]));
    });
  }
  function picked(name) {
    var el = document.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : "";
  }
  // THE MAIN SITE (QA.FRONT, js/core.js; the run mainsite, 28 Dec 2026): until there are accounts, a device keeps
  // QA.FRONT_KEEP studio drawings there. A new one past that is not started, and nothing kept is touched or hidden.
  // It is a nudge on this device, not a lock: the real number is kept by the server when accounts come.
  // SIGNED IN TO A FREE ACCOUNT (the switch `accounts`): the three are the account's and this device's together,
  // so a drawing is not started that the account then has no room to keep. The server keeps the real number.
  var frontAcct = false;
  function frontRoom() {
    if (!QA.FRONT) return Promise.resolve(true);
    var A = QA.aj && QA.aj.acct, asked = A && A.on && QA.aj.locker.remembered() ? A.room().catch(function () { return null; }) : Promise.resolve(null);
    return Promise.all([QA.store.list(), asked]).then(function (r) {   // (the device's list is what My timeline shows)
      var ids = {};
      r[0].forEach(function (m) { ids[m.id] = true; });
      frontAcct = !!(r[1] && r[1].ok);
      if (frontAcct) r[1].items.forEach(function (it) { if (it.where !== "bin") ids[it.id] = true; });
      return Object.keys(ids).length < QA.FRONT_KEEP;
    }, function () { return true; });
  }
  function frontFull() {
    var d = $("frontDlg");
    if (!d) {
      d = QA.el("dialog", { id: "frontDlg", "aria-labelledby": "frontH" }, [
        QA.el("h2", { id: "frontH", text: "Three drawings are kept here for now" }),
        QA.el("p", { class: "soft", text: frontAcct
          ? "Your free account and this device are keeping " + QA.FRONT_KEEP + " drawings between them, which is as many as a free account keeps until memberships open. Carry on with one of them, or save one as a file and delete it to make room."
          : "This device is keeping " + QA.FRONT_KEEP + " drawings, which is as many as it keeps until memberships open. Carry on with one of them, or save one as a file and delete it to make room." }),
        QA.el("div", { class: "dlg-acts" }, [
          QA.el("a", { class: "btn", href: "index.html", text: "Back to the front door" }),
          QA.el("a", { class: "btn primary", href: "timeline.html?who=mine", text: "My drawings" })
        ])
      ]);
      document.body.appendChild(d);
      d.addEventListener("cancel", function (e) { if (!doc) { e.preventDefault(); location.href = "index.html"; } });
    }
    if (d.showModal) d.showModal(); else d.setAttribute("open", "");
  }
  // AJ AND HER FRIENDS ONLY (QA.FRIENDS_ONLY, js/core.js): where the site lives, once the main site is live, a new
  // drawing is started only for someone signed in. The server is asked only on a device that has signed in before
  // (QA.aj.me), and if it does not answer nobody is turned away. A drawing the device keeps is never held here.
  function friendRoom() {
    if (!QA.FRIENDS_ONLY || !QA.aj || !QA.aj.me) return Promise.resolve(true);
    return QA.aj.me().then(function (m) { return !m || !m.ok || !!m.signedIn; }, function () { return true; });
  }
  function friendOnly() {
    var d = $("onlyDlg"), main = QA.host(QA.MAIN);
    if (!d) {
      d = QA.el("dialog", { id: "onlyDlg", "aria-labelledby": "onlyH" }, [
        QA.el("h2", { id: "onlyH", text: "This studio is for AJ and her friends" }),
        QA.el("p", { class: "soft", text: "Anyone can draw at " + main + ", free, with the same pencils, inks and watercolours, and the same replay." }),
        QA.el("p", { class: "soft", text: "If AJ invited you, sign in first: the Sign in button is at the top of her front page. Drawings this device already keeps are still on My timeline." }),
        QA.el("div", { class: "dlg-acts" }, [
          QA.el("a", { class: "btn", href: "index.html", text: "AJ's front page" }),
          QA.el("a", { class: "btn", href: "timeline.html?who=mine", text: "My timeline" }),
          QA.el("a", { class: "btn primary", href: QA.MAIN + "/studio.html", text: "Draw at " + main })
        ])
      ]);
      document.body.appendChild(d);
      d.addEventListener("cancel", function (e) { if (!doc) { e.preventDefault(); location.href = "index.html"; } });
    }
    if (d.showModal) d.showModal(); else d.setAttribute("open", "");
  }
  function showNew() {
    if (QA.FRIENDS_ONLY && !showNew.friend) { friendRoom().then(function (ok) { if (!ok) { friendOnly(); return; } showNew.friend = true; showNew(); showNew.friend = false; }); return; }
    if (QA.FRONT && !showNew.asked) { frontRoom().then(function (ok) { if (!ok) { frontFull(); return; } showNew.asked = true; showNew(); showNew.asked = false; }); return; }
    $("newPrompt").textContent = pendingPrompt ? "Today's prompt: " + pendingPrompt : "Pick your paper. You can't change it once you start.";
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  }
  function closeNew() { if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); }
  $("newStart").addEventListener("click", function () {
    var title = pendingPrompt || "Drawing, " + QA.fmtDate(Date.now());
    var d = QA.newDoc(picked("shape") || "landscape", picked("paper") || "white", title.slice(0, 60), pendingPrompt);
    pendingPrompt = "";
    closeNew();
    var paper = d.paper;
    open(d);
    setColour(paper === "black" ? "#ffffff" : "#2b2b33");
  });
  $("newCancel").addEventListener("click", function () {
    closeNew();
    if (!doc) location.href = "index.html";
  });
  dlg.addEventListener("cancel", function (e) { if (!doc) { e.preventDefault(); location.href = "index.html"; } });
  $("newBtn").addEventListener("click", function () {
    $("moreMenu").hidden = true;
    thenGo(showNew);
  });

  // ---------- Save and close, Save as a copy (15 Dec 2026, Clive; the switch `saveas`) ----------
  // The studio saves by itself as she draws. Save and close saves now and goes to "My timeline". Save as a copy
  // saves this drawing as it is, then makes a second drawing from it, "Name (copy)", and carries on in the copy.
  $("saveCloseBtn").addEventListener("click", function () {
    $("moreMenu").hidden = true;
    if (RR) rrStop();
    thenGo(function () { keepLayers(); location.href = "timeline.html?who=mine"; });
  });
  $("saveCopyBtn").addEventListener("click", function () {
    $("moreMenu").hidden = true;
    if (RR) rrStop();
    if (!root || !root.log.length) { QA.toast("Draw something first, then it can be copied."); return; }
    save().then(function (ok) {
      if (ok === false) throw new Error("not saved");
      var copy = JSON.parse(JSON.stringify(root)), now = Date.now();
      copy.id = QA.newDoc().id; delete copy.snapOf;
      copy.title = String(root.title || "Untitled").slice(0, 100) + " (copy)"; copy.updated = now;
      var meta = { id: copy.id, title: copy.title, created: copy.created, updated: now, w: copy.w, h: copy.h,
        strokes: strokeCount(), thumb: rootThumb || thumb(), finished: false };
      var deep = QA.levels(copy).length;
      if (deep > 1) meta.levels = deep;
      return QA.store.save(copy, meta).then(function () {
        try { sessionStorage.setItem("qa-copied", copy.title); } catch (e) {}
        location.replace("studio.html?id=" + encodeURIComponent(copy.id));
      });
    }).catch(function () { QA.toast("The copy couldn't be saved on this device. Try again."); });
  });
  if (!QA.isOn("saveas")) { $("saveCloseBtn").hidden = true; $("saveCopyBtn").hidden = true; }

  // ---------- near the 10 MB limit (15 Dec 2026, the switch `slim`, js/slim.js) ----------
  // After a save, at most every 15 seconds, the drawing is measured the way the locker measures it (packed, since
  // the switch `packlimit`). At 80% of the limit the pop-up comes once, and once more if it goes over. A drawing
  // under 8 MB unpacked is under every limit, so only a bigger one is packed to measure it. "Make a smaller copy" in More opens it any time.
  var SLIM = QA.isOn("slim") && QA.slim ? QA.slim : null, slimAt = 0;
  function slimOpen() {
    if (RR) rrStop();
    slimAt = Date.now();
    save().then(function (ok) {
      if (ok === false) return;                          // the warning is showing: nothing is made from a drawing that is not saved
      SLIM.open(root, { saved: function (c) {
        try { sessionStorage.setItem("qa-slimmed", c.title); } catch (e) {}
        location.replace("studio.html?id=" + encodeURIComponent(c.id));
      } });
    });
  }
  function slimCheck() {
    if (!SLIM || !root || root.snapOf || RR || Date.now() - slimAt < 15000 || document.querySelector("dialog[open]")) return;
    slimAt = Date.now();
    var key = "qa-slim-told:" + root.id, id = root.id;
    if (SLIM.bytes(root) < SLIM.limit() * SLIM.NEAR) return;
    SLIM.measure(root).then(function (m) {
      if (!root || root.id !== id || !(m.over || m.near) || RR || document.querySelector("dialog[open]")) return;
      var was = "", now = m.over ? "over" : "near";
      try { was = sessionStorage.getItem(key) || ""; } catch (e) {}
      if (was === now || was === "over") return;
      try { sessionStorage.setItem(key, now); } catch (e) {}
      slimOpen();
    });
  }
  if (SLIM) $("slimBtn").addEventListener("click", function () {
    $("moreMenu").hidden = true;
    if (!root || !root.log.length) { QA.toast("Draw something first."); return; }
    slimOpen();
  });
  else $("slimBtn").hidden = true;
  (function () {   // the word on the smaller copy's own page
    var t = null;
    try { t = sessionStorage.getItem("qa-slimmed"); sessionStorage.removeItem("qa-slimmed"); } catch (e) {}
    if (t) setTimeout(function () { QA.toast("Saved a smaller copy. You're drawing on \u201c" + t + "\u201d now; the first one is as it was."); }, 600);
  })();
  (function () {   // the word after a drawing changed somewhere else became a copy (the switch `stepsave`)
    var t = null;
    try { t = sessionStorage.getItem("qa-elsewhere"); sessionStorage.removeItem("qa-elsewhere"); } catch (e) {}
    if (t) setTimeout(function () { QA.toast("This drawing was changed somewhere else while you were drawing here. What you drew here is kept as \u201c" + t + "\u201d, and you're drawing on that now.", 14000); }, 600);
  })();
  (function () {   // the word after Save as a copy, on the copy's own page
    var t = null;
    try { t = sessionStorage.getItem("qa-copied"); sessionStorage.removeItem("qa-copied"); } catch (e) {}
    if (t) setTimeout(function () { QA.toast("Saved as a copy. You're drawing on \u201c" + t + "\u201d now; the first one is as you left it."); }, 600);
  })();

  // ---------- start ----------
  QA.mountSettings($("settingsBox"));
  buildChoices();
  setTool("pencil"); setColour(S.color);
  requestAnimationFrame(frame);

  var q = new URLSearchParams(location.search), id = q.get("id"), pi = q.get("prompt"), along = q.get("along");
  if (pi !== null && QA.PROMPTS[Number(pi)]) pendingPrompt = QA.PROMPTS[Number(pi)];
  // With a lesson in the address and no saved drawing to open, a new drawing starts on that lesson.
  function fresh() {
    if (!along || !alongOn || ["demo", "art", "local"].indexOf(along) === -1) { showNew(); return; }
    if (QA.FRIENDS_ONLY && !fresh.friend) { friendRoom().then(function (ok) { if (!ok) { friendOnly(); return; } fresh.friend = true; fresh(); }); return; }
    if (QA.FRONT && !fresh.asked) { frontRoom().then(function (ok) { if (!ok) { frontFull(); return; } fresh.asked = true; fresh(); }); return; }
    newAlong({ kind: along, ref: q.get("ref") || "" }).catch(function () {
      QA.toast("That lesson couldn't be opened. Here is a new drawing instead.");
      showNew();
    });
  }
  if (id) {
    // (the switch `savesafe`) A rescue copy of this drawing, kept when a save could not go through, is used if it
    // is newer than what the device's store holds, and saved properly straight away.
    Promise.all([QA.store.get(id).catch(function (e) { if (!SAFE) throw e; return null; }), loadPics(id), QA.rescue.get(id)]).then(function (r) {
      var d = r[0], spare = r[2];
      if (spare && (!QA.isDoc(d) || (spare.updated || 0) > (d.updated || 0))) {
        open(spare, QA.isDoc(d) ? r[1] : null);
        SV.upd = QA.isDoc(d) ? d.updated || 0 : 0;       // the store holds the older one: this is not saved yet
        SV.kept = true;                                  // and the rescue copy is let go once it is
        QA.toast("The last save had not gone through. What you drew has been brought back from the rescue copy.", 12000);
        save();
        return;
      }
      if (spare) QA.rescue.drop(id);                     // the store already holds it, as new or newer
      // (the switch `moments`) a drawing opened again notes this moment: it is written with the next thing drawn.
      if (QA.isDoc(d)) { open(d, r[1]); if (STEP) inStore(d); if (MOM && !d.snapOf) { QA.moments.note(d); momentAt = Date.now(); } } else fresh();
    }, fresh);
  } else fresh();
})();
