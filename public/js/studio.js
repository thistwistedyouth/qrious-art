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
  var S = { tool: "pencil", color: "#2b2b33", sizes: {}, steady: 20, mirror: false, guide: "none", layer: 1, trail: [],
    round: false, roundN: 12, rc: null, rcDoc: null, circle: false, oval: false, base: "#2b2b33" };
  // Eyes (20 Dec 2026, docs/ideas/eyes.md): the round mirror, the circle tool, the shine, shades, quick sizes, the eye guide.
  var ROUND = QA.isOn("roundmirror"), CIRCLE = QA.isOn("circle"), SHINE = QA.isOn("shine"), SHADES = QA.isOn("shades");
  var QUICK = QA.isOn("quicksizes"), EYEGUIDE = QA.isOn("eyeguide");
  // The round mirror's middle: where it was put for this drawing's level, or the middle of the page.
  function rc() {
    if (!S.rc || S.rcDoc !== doc) { S.rc = { x: doc.w / 2, y: doc.h / 2 }; S.rcDoc = doc; }
    return S.rc;
  }
  function tenth(v) { return Math.round(v * 10) / 10; }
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
    } else if (S.guide === "eye" && EYEGUIDE) {
      // An eye with its lids, the iris and the pupil, in the middle of the page. A guide only: never saved.
      var ea = Math.min(w, h) * 0.34, eb = ea * 0.42, ex = w / 2, ey = h / 2;
      g.beginPath(); g.moveTo(ex - ea, ey);
      g.quadraticCurveTo(ex, ey - eb * 2, ex + ea, ey);
      g.quadraticCurveTo(ex, ey + eb * 1.4, ex - ea, ey);
      g.stroke();
      g.beginPath(); g.arc(ex, ey, eb * 0.98, 0, 6.2832); g.stroke();
      g.beginPath(); g.arc(ex, ey, eb * 0.4, 0, 6.2832); g.stroke();
      g.beginPath(); g.arc(ex + eb * 0.3, ey - eb * 0.32, eb * 0.13, 0, 6.2832); g.stroke();   // where the shine goes
    }
    var su = 1 / Math.max(0.05, V.s);                                 // one dot on the screen, in the page's units
    if (ROUND && S.round) {
      // The round mirror's middle (drag it to move it), and a short spoke for every copy.
      var m = rc(), k, a;
      g.save();
      g.strokeStyle = "rgba(220,60,120,.75)"; g.lineWidth = 2 * su;
      g.setLineDash([6 * su, 6 * su]);
      for (k = 0; k < S.roundN; k++) {
        a = 6.2832 * k / S.roundN - 1.5708;
        line(m.x + Math.cos(a) * 18 * su, m.y + Math.sin(a) * 18 * su, m.x + Math.cos(a) * 60 * su, m.y + Math.sin(a) * 60 * su);
      }
      g.setLineDash([]); g.lineWidth = 3 * su;
      g.beginPath(); g.arc(m.x, m.y, 14 * su, 0, 6.2832); g.stroke();
      line(m.x - 8 * su, m.y, m.x + 8 * su, m.y); line(m.x, m.y - 8 * su, m.x, m.y + 8 * su);
      g.restore();
    }
    if (drawing && drawing.circle) {
      var cs = circleOf(drawing);
      g.save();
      g.strokeStyle = "rgba(220,60,120,.85)"; g.lineWidth = 2 * su; g.setLineDash([8 * su, 6 * su]);
      g.beginPath(); g.ellipse(cs.cx, cs.cy, Math.max(0.5, cs.rx), Math.max(0.5, cs.ry), 0, 0, 6.2832); g.stroke();
      g.restore();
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
    if (P) P.free();
    P = new QA.Painting(d);
    var end = 0, strokes = 0, t0 = performance.now();
    var quick = !!(k === 0 && pics && pics.n === d.log.length && pics.sig === logSig(d) && P.adopt(d.log, pics));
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
      if (k === 0 && !quick && d.log.length) keepSoon();
      // for the test browser, and for a note: was it quick, when it was ready, and how long the drawing took
      QA.lastOpen = { quick: quick, at: Math.round(performance.now()), ms: Math.round(performance.now() - t0), strokes: strokes };
    }
    if (quick) { done(); return; }
    if (!QA.isOn("gentle")) { d.log.forEach(function (op) { P.apply(op); }); done(); return; }
    var o = { i: 0, n: 0, shown: 0, save: false };
    function turn(first) {
      if (run !== showRun) return;                       // another drawing or level was opened meanwhile
      var until = performance.now() + (first === true ? 80 : 50);
      while (o.i < d.log.length && performance.now() < until) { if (d.log[o.i].k === "s") o.n++; P.apply(d.log[o.i++]); }
      if (o.i < d.log.length) {
        var t = performance.now();
        if (!opening) { opening = o; fit(); }
        if (t - o.shown > 300) {
          o.shown = t; dirty = true;
          curtain(true, "Opening your drawing: " + o.n + " of " + strokes + " strokes drawn. It opens faster next time.");
        }
        setTimeout(turn, 0);
        return;
      }
      var was = opening;
      opening = null; curtain(false);
      done();
      if (was) {
        var secs = Math.round((performance.now() - t0) / 1000);
        if (secs >= 3) QA.toast("Opened: " + strokes + " strokes drawn again in " + secs + " seconds. Leave the studio open a few seconds and it opens at once next time.");
        if (was.save) save();
      }
    }
    turn(true);
  }

  // The strokes of every level.
  function strokeCount() {
    var n = 0;
    chain.forEach(function (d) { for (var i = 0; i < d.log.length; i++) if (d.log[i].k === "s") n++; });
    return n;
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
  function save() {
    clearTimeout(saveTimer);
    if (!root || (!root.log.length && chain.length < 2)) return Promise.resolve();
    if (opening) { opening.save = true; return Promise.resolve(); }   // the paper is not whole yet: saved when it is
    // The small picture of a drawing is its first level, whichever level is on the paper.
    var t = thumb();
    if (lv === 0) rootThumb = t;
    paintChip(lv);
    var meta = {
      id: root.id, title: root.title, created: root.created, updated: root.updated, w: root.w, h: root.h,
      strokes: strokeCount(), thumb: rootThumb || t, finished: QA.finished.ids().indexOf(root.id) !== -1
    };
    var deep = QA.levels(root).length;
    if (deep > 1) meta.levels = deep;                   // "zooms 3 deep" on the timeline
    if (root.snapOf) meta.snapOf = root.snapOf;   // an older version stays marked as one
    var saved = QA.store.save(root, meta);
    saved.then(function () {
      keepSoon(); slimCheck();
      // The locker kept up to date by itself (js/aj.js): a copy follows a little later, in the background.
      if (QA.aj && !root.snapOf) QA.aj.autoKeep(root.id);
    }, function () {});
    return saved.catch(function () {
      QA.toast("Couldn't save on this device. Use More, then Download drawing file, to keep it.");
    });
  }

  // ---------- quick open (15 Dec 2026, the switch `quickopen`) ----------
  // After a save, a picture of each layer of the first level is kept on the device (QA.layerPics, js/core.js),
  // with the undo's snapshots. Opening the drawing again lays those down instead of drawing every stroke,
  // and an undo redraws from strokes only what lies past them (QA.Painting.adopt, js/engine.js).
  // A sum of the log, so pictures kept for another version of the drawing are never used.
  function logSig(d) {
    var s = 0, i, o;
    for (i = 0; i < d.log.length; i++) { o = d.log[i]; s = (s * 31 + (o.t || 0) + (o.p ? o.p.length : 0) + o.k.length) % 2147483647; }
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
  function record(op) { if (RR || opening) return; doc.log.push(op); P.apply(op); afterChange(); }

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
    if (!doc.log.some(function (op) { return op.k === "s"; })) { QA.toast("Draw something first, then zoom into it."); return; }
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
  function buildLayers() {
    var list = $("layerList");
    if (naming && list.querySelector(".lname-edit")) return;   // a name is being typed: the list is left alone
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
      list.appendChild(QA.el("div", { class: "layer-row" + (namesOn ? " named" : "") + (l.id === S.layer ? " on" : "") }, kids));
    });
    // Straight away, inside the tap itself: a tablet only brings its keyboard up that way.
    var eb = list.querySelector(".lname-edit");
    if (eb) { try { eb.focus(); eb.select(); } catch (e) {} }
    // The settings of the layer chosen, under the list.
    if (LAYERPLUS && !fading) { $("layerFade").value = P.strength(S.layer); $("layerFadeOut").textContent = P.strength(S.layer); }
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
      if ((o.k === "s" && o.layer === id && !QA.TOOLS[o.tool].direct) || (o.k === "layer+" && o.id === id && typeof o.from === "number")) has = true;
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
  $("layersBtn").addEventListener("click", function () { $("layersPanel").hidden = !$("layersPanel").hidden; });

  // ---------- undo ----------
  function undo() { if (!drawing && !RR && P.active.length) record({ k: "undo", t: now() }); }
  function redo() { if (!drawing && !RR && P.redo.length) record({ k: "redo", t: now() }); }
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

  // Is this touch on the round mirror's middle (within about 30 dots on the screen)?
  function nearMiddle(e) {
    var q = toDoc(e), m = rc(), dx = q.x - m.x, dy = q.y - m.y;
    return Math.sqrt(dx * dx + dy * dy) * V.s <= 30;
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
    if (tool === "shine") op.color = "#ffffff";                    // the shine is always white
    if (ROUND && S.round && !QA.TOOLS[tool].direct) { var m = rc(); op.rm = { cx: tenth(m.x), cy: tenth(m.y), n: S.roundN }; }
    if (CIRCLE && S.circle && !QA.TOOLS[tool].direct) {
      // The circle tool: nothing is drawn until the finger lifts; meanwhile a dotted ring shows the circle.
      drawing = { circle: true, id: e.pointerId, op: op, pen: e.pointerType === "pen", type: e.pointerType, ox: pt.x, oy: pt.y, ex: pt.x, ey: pt.y,
        cx: e.clientX, cy: e.clientY, at: performance.now(), far: false };
      drawGuides();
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
  // The circle being dragged out: the middle is where the finger went down, the size where it is now.
  function circleOf(d) {
    var dx = d.ex - d.ox, dy = d.ey - d.oy, r = Math.sqrt(dx * dx + dy * dy);
    return S.oval ? { c: "e", cx: d.ox, cy: d.oy, rx: Math.abs(dx), ry: Math.abs(dy) } : { c: "o", cx: d.ox, cy: d.oy, rx: r, ry: r };
  }
  // Lays the circle as an ordinary stroke: points at even steps round it, the same even pressure all the way.
  function endCircle(d) {
    var c = circleOf(d);
    if (c.rx < 2 || c.ry < 2) { drawing = null; drawGuides(); QA.toast("Drag out from the middle to make a circle."); return; }
    var op = d.op, n = Math.max(24, Math.min(720, Math.ceil(Math.PI * (c.rx + c.ry) / 3))), i, a;
    op.sh = { c: c.c, cx: tenth(c.cx), cy: tenth(c.cy), rx: tenth(c.rx), ry: tenth(c.ry) };
    if (!P.beginStroke(op)) { drawing = null; drawGuides(); return; }
    for (i = 0; i <= n; i++) {
      a = 6.283185307179586 * i / n - Math.PI / 2;
      push(d, c.cx + Math.cos(a) * c.rx, c.cy + Math.sin(a) * c.ry, 128 / 255, 0, i ? 6 : 0);
    }
    P.endStroke();
    doc.log.push(op);
    drawing = null; drawGuides();
    afterChange(true);
  }
  function moveDraw(e) {
    if (drawing.circle) { var q = toDoc(e); drawing.ex = q.x; drawing.ey = q.y; drawGuides(); return; }
    var list = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
    if (list && list.length) for (var i = 0; i < list.length; i++) sample(list[i], drawing);
    else sample(e, drawing);
  }
  function endDraw() {
    var d = drawing;
    if (!d) return;
    if (d.circle) { endCircle(d); return; }
    // The steady hand trails behind the pencil, so finish the line to where the pencil really stopped.
    var dx = d.rx - d.lx, dy = d.ry - d.ly, dist = Math.sqrt(dx * dx + dy * dy);
    if (S.steady > 0 && dist > 1) {
      var n = Math.min(30, Math.ceil(dist / 4));
      for (var i = 1; i <= n; i++) push(d, d.lx + dx * i / n, d.ly + dy * i / n, d.lp * (1 - 0.5 * i / n), 0, 4);
    }
    P.endStroke();
    doc.log.push(d.op);
    drawing = null; QA.sound.stop();
    afterChange(true);
  }
  function cancelDraw() {
    if (!drawing) return;
    if (drawing.circle) { drawing = null; drawGuides(); return; }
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
    if (ROUND && S.round && !drawing && !pointers.size && nearMiddle(e)) {
      // The round mirror's middle is picked up and moved; nothing is drawn.
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType, role: "middle" });
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault(); return;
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
    if (role === "draw") { if (!startDraw(e)) pointers.get(e.pointerId).role = "ignore"; else if (e.pointerType !== "pen") armHold(e.pointerId); }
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
    if (p.role === "middle") {
      var q = toDoc(e);
      S.rc = { x: Math.max(0, Math.min(doc.w, q.x)), y: Math.max(0, Math.min(doc.h, q.y)) }; S.rcDoc = doc;
      drawGuides(); return;
    }
    if (TAPS && e.pointerType === "touch") tapMove(e);
    if (p.role === "drop") { if (drop && drop.id === e.pointerId) moveDrop(e); return; }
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
    if (!QA.TOOLS[tool].direct) lastPaint = tool;
    Array.prototype.forEach.call(document.querySelectorAll(".tool[data-tool]"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-tool") === tool ? "true" : "false");
    });
    var T = QA.TOOLS[tool], sz = $("size");
    sz.min = T.min; sz.max = T.max; sz.value = S.sizes[tool];
    $("sizeOut").textContent = S.sizes[tool];
    if (QUICK) showQuick();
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
  var TRAY_SIZE = { charcoal: 26, chalk: 26, crayon: 16, marker: 22, airbrush: 50, drybrush: 40, splatter: 56, neon: 11, drip: 13, shine: 16 };
  var DRIP = QA.isOn("drip");   // the drip brush (20 Dec 2026): off, it is not in the tray (a drawing that has it still draws)
  var trayBrush = "";
  try { trayBrush = localStorage.getItem(QA.bookKey("qa-brush")) || ""; } catch (e) {}
  if (!QA.TOOLS[trayBrush] || !QA.TOOLS[trayBrush].set || (trayBrush === "drip" && !DRIP) || (trayBrush === "shine" && !SHINE)) trayBrush = "";
  function trayTools() {
    var out = [];
    TRAY_SETS.forEach(function (s) { Object.keys(QA.TOOLS).forEach(function (k) { if (QA.TOOLS[k].set === s[0] && (k !== "drip" || DRIP) && (k !== "shine" || SHINE)) out.push(k); }); });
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
      // The shine is white, so its little line is shown on a grey band.
      if (tool === "shine") d.log.push({ k: "s", tool: "marker", color: "#6b6f7a", size: 44, layer: 1, mirror: 0, seed: 5, t: n, p: p.slice() });
      d.log.push({ k: "s", tool: tool, color: tool === "shine" ? "#ffffff" : S.color, size: TRAY_SIZE[tool] || QA.TOOLS[tool].def, layer: 1, mirror: 0, seed: 7 + n, t: n, p: p });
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
    save().then(function () { location.href = "doodles.html"; });
  });
  if (QA.isOn("doodles")) loadTrail();
  Array.prototype.forEach.call(document.querySelectorAll(".tool[data-tool]"), function (b) {
    b.addEventListener("click", function () { setTool(b.getAttribute("data-tool")); });
  });
  function setColour(c, shade) {
    S.color = c; $("customColour").value = c;
    if (!shade) S.base = c;
    if (SHADES) showShades();
    Array.prototype.forEach.call(document.querySelectorAll(".swatch"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-c") === c ? "true" : "false");
    });
    if (QA.TOOLS[S.tool].direct) setTool(QA.isOn("keeptool") ? lastPaint : "pencil");   // the rubber and the blend tools have no colour
  }
  COLOURS.forEach(function (c) {
    $("swatches").appendChild(QA.el("button", {
      class: "swatch", type: "button", "data-c": c, style: "background:" + c, "aria-label": "Colour " + c, "aria-pressed": "false",
      onclick: function () { setColour(c); }
    }));
  });
  $("customColour").addEventListener("input", function (e) { setColour(e.target.value); });
  $("size").addEventListener("input", function (e) { S.sizes[S.tool] = Number(e.target.value); $("sizeOut").textContent = e.target.value; if (QUICK) showQuick(); });
  $("steady").addEventListener("input", function (e) { S.steady = Number(e.target.value); $("steadyOut").textContent = e.target.value; });
  $("mirror").addEventListener("change", function (e) { S.mirror = e.target.checked; drawGuides(); });
  // ---------- eyes (20 Dec 2026): the round mirror, the circle tool, shades, quick sizes, the eye guide ----------
  if (ROUND) {
    $("round").addEventListener("change", function (e) {
      S.round = e.target.checked; $("roundN").hidden = !S.round;
      if (S.round) QA.toast("Every line now goes round the middle. Drag the middle to move it.");
      drawGuides();
    });
    $("roundN").addEventListener("change", function (e) { S.roundN = Number(e.target.value) || 12; drawGuides(); });
  }
  if (CIRCLE) {
    $("circle").addEventListener("change", function (e) {
      S.circle = e.target.checked; $("ovalSet").hidden = !S.circle;
      if (S.circle) QA.toast("Press where the middle goes, then drag out.");
    });
    $("oval").addEventListener("change", function (e) { S.oval = e.target.checked; });
  }
  if (EYEGUIDE) $("guide").appendChild(QA.el("option", { value: "eye", text: "Eye guide" }));
  // Five shades of the colour last chosen from the colours: two lighter, itself, two darker.
  function mix(c, to, f) {
    var a = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(c || "");
    if (!a) return c;
    return "#" + [1, 2, 3].map(function (i) {
      var v = Math.round(parseInt(a[i], 16) + (to - parseInt(a[i], 16)) * f);
      return ("0" + v.toString(16)).slice(-2);
    }).join("");
  }
  function showShades() {
    var box = $("shades"), list = [mix(S.base, 255, 0.6), mix(S.base, 255, 0.3), S.base.toLowerCase(), mix(S.base, 0, 0.3), mix(S.base, 0, 0.55)];
    box.textContent = "";
    list.forEach(function (c, i) {
      box.appendChild(QA.el("button", {
        class: "shade", type: "button", style: "background:" + c, "aria-pressed": c === S.color.toLowerCase() ? "true" : "false",
        "aria-label": ["Much lighter", "Lighter", "The colour itself", "Darker", "Much darker"][i],
        onclick: function () { setColour(c, true); }
      }));
    });
  }
  // Quick sizes for the brush chosen: the ones it can be, one tap each.
  function showQuick() {
    var box = $("quickSizes"), T = QA.TOOLS[S.tool];
    box.textContent = "";
    [2, 5, 10, 20, 40].forEach(function (v) {
      if (v < T.min || v > T.max) return;
      box.appendChild(QA.el("button", {
        class: "btn small", type: "button", text: String(v), "aria-pressed": S.sizes[S.tool] === v ? "true" : "false",
        "aria-label": "Size " + v,
        onclick: function () { S.sizes[S.tool] = v; $("size").value = v; $("sizeOut").textContent = v; showQuick(); }
      }));
    });
  }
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
    if (mod && key === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
    else if (mod && key === "y") { e.preventDefault(); redo(); }
    else if (key === "escape" && Z.pick) endPick();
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
    save().then(function () { location.href = "replay.html?local=" + encodeURIComponent(root.id) + "&done=1"; });
  });
  $("homeBtn").addEventListener("click", function (e) {
    if (!doc) return;
    e.preventDefault();
    save().then(function () { location.href = "index.html"; });
  });
  document.addEventListener("visibilitychange", function () { if (document.hidden) { if (fingersOn) dropTouches(-1); save(); keepLayers(); } });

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
      if (r.ok) { pubs = r.post; QA.shelfAgain(); QA.toast(it ? "The newer one is public now." : PUT_LINES ? "It's on the Main timeline now. Everyone can see it." : "It's on your timeline now. Everyone can see it."); }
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
  function showNew() {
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
    save().then(showNew);
  });

  // ---------- Save and close, Save as a copy (15 Dec 2026, Clive; the switch `saveas`) ----------
  // The studio saves by itself as she draws. Save and close saves now and goes to "My timeline". Save as a copy
  // saves this drawing as it is, then makes a second drawing from it, "Name (copy)", and carries on in the copy.
  $("saveCloseBtn").addEventListener("click", function () {
    $("moreMenu").hidden = true;
    if (RR) rrStop();
    save().then(function () { keepLayers(); location.href = "timeline.html?who=mine"; });
  });
  $("saveCopyBtn").addEventListener("click", function () {
    $("moreMenu").hidden = true;
    if (RR) rrStop();
    if (!root || !root.log.length) { QA.toast("Draw something first, then it can be copied."); return; }
    save().then(function () {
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
    save().then(function () {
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
    newAlong({ kind: along, ref: q.get("ref") || "" }).catch(function () {
      QA.toast("That lesson couldn't be opened. Here is a new drawing instead.");
      showNew();
    });
  }
  if (id) {
    Promise.all([QA.store.get(id), loadPics(id)]).then(function (r) {
      if (QA.isDoc(r[0])) open(r[0], r[1]); else fresh();
    }, fresh);
  } else fresh();
})();
