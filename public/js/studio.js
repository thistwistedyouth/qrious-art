/* QriousArt studio: turns pencil, finger and mouse movements into recorded strokes. */
(function () {
  "use strict";
  var QA = window.QA;
  function $(id) { return document.getElementById(id); }

  var stage = $("stage"), sheet = $("sheet"), view = $("view"), guides = $("guides"), cursor = $("cursor");
  var vctx = view.getContext("2d");
  var doc = null, P = null;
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
  function frame() {
    if (dirty && P) { P.render(vctx); dirty = false; }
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
  }

  // ---------- opening and saving ----------
  function open(d) {
    doc = d;
    if (!doc.nextLayer) doc.nextLayer = 2;
    view.width = guides.width = d.w; view.height = guides.height = d.h;
    sheet.style.width = d.w + "px"; sheet.style.height = d.h + "px";
    if (P) P.reset();
    P = new QA.Painting(d);
    var end = 0;
    d.log.forEach(function (op) {
      P.apply(op);
      var dur = 0;
      if (op.k === "s") for (var j = 3; j < op.p.length; j += QA.STRIDE) dur += op.p[j];
      end = Math.max(end, (op.t || 0) + dur);
    });
    clockBase = d.log.length ? end + 1500 : 0; sessionStart = performance.now();
    S.layer = P.layers[P.layers.length - 1].id;
    $("title").value = d.title || "";
    var tag = $("promptTag");
    tag.hidden = !d.prompt; tag.textContent = d.prompt ? "Today's prompt: " + d.prompt : "";
    fit(); drawGuides(); buildLayers(); updateButtons();
    dirty = true;
    try { history.replaceState(null, "", "studio.html?id=" + encodeURIComponent(d.id) + alongQuery(d.along)); } catch (e) {}
    setAlong();
  }

  function strokeCount() {
    var n = 0;
    for (var i = 0; i < doc.log.length; i++) if (doc.log[i].k === "s") n++;
    return n;
  }
  function thumb() {
    P.render(vctx); dirty = false;
    var tw = 360, th = Math.round(tw * doc.h / doc.w), c = document.createElement("canvas");
    c.width = tw; c.height = th;
    c.getContext("2d").drawImage(view, 0, 0, tw, th);
    try { return c.toDataURL("image/jpeg", 0.82); } catch (e) { return ""; }
  }
  function save() {
    clearTimeout(saveTimer);
    if (!doc || !doc.log.length) return Promise.resolve();
    var meta = {
      id: doc.id, title: doc.title, created: doc.created, updated: doc.updated, w: doc.w, h: doc.h,
      strokes: strokeCount(), thumb: thumb(), finished: QA.finished.ids().indexOf(doc.id) !== -1
    };
    if (doc.snapOf) meta.snapOf = doc.snapOf;   // an older version stays marked as one
    return QA.store.save(doc, meta).catch(function () {
      QA.toast("Couldn't save on this device. Use More, then Download drawing file, to keep it.");
    });
  }
  function scheduleSave() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 900); }

  function afterChange() {
    dirty = true; doc.updated = Date.now();
    ensureLayer(); updateButtons(); scheduleSave();
  }
  function record(op) { doc.log.push(op); P.apply(op); afterChange(); }

  function updateButtons() {
    $("undoBtn").disabled = !P.active.length;
    $("redoBtn").disabled = !P.redo.length;
    $("delLayer").disabled = P.layers.length <= 1;
    $("addLayer").disabled = P.layers.length >= 6;
  }

  // ---------- layers ----------
  function ensureLayer() {
    if (!P.layer(S.layer)) { S.layer = P.layers[P.layers.length - 1].id; }
    buildLayers();
  }
  function buildLayers() {
    var list = $("layerList");
    list.textContent = "";
    P.layers.slice().reverse().forEach(function (l) {
      var shown = P.isVisible(l.id);
      var row = QA.el("div", { class: "layer-row" + (l.id === S.layer ? " on" : "") }, [
        QA.el("button", { class: "lname", type: "button", text: "Layer " + l.id, "aria-pressed": l.id === S.layer ? "true" : "false",
          onclick: function () { S.layer = l.id; buildLayers(); } }),
        QA.el("button", { class: "eye", type: "button", text: shown ? "Shown" : "Hidden", "aria-label": "Layer " + l.id + (shown ? " is shown. Hide it." : " is hidden. Show it."),
          onclick: function () { record({ k: "vis", id: l.id, on: !shown, t: now() }); } })
      ]);
      list.appendChild(row);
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
  function undo() { if (!drawing && P.active.length) record({ k: "undo", t: now() }); }
  function redo() { if (!drawing && P.redo.length) record({ k: "redo", t: now() }); }
  $("undoBtn").addEventListener("click", undo);
  $("redoBtn").addEventListener("click", redo);

  // ---------- drawing input ----------
  var pointers = new Map(), drawing = null, gesture = null, penSeen = false, spaceDown = false;

  function tiltOf(e) {
    if (e.pointerType !== "pen") return 0;
    if (typeof e.altitudeAngle === "number" && e.altitudeAngle > 0) return Math.round(Math.max(0, 90 - e.altitudeAngle * 57.2958));
    return Math.round(Math.min(90, Math.max(Math.abs(e.tiltX || 0), Math.abs(e.tiltY || 0))));
  }
  function push(d, x, y, pr, tilt, dt) {
    var xr = Math.round(x * 10), yr = Math.round(y * 10), pb = Math.max(1, Math.min(255, Math.round(pr * 255)));
    d.op.p.push(xr, yr, pb, dt, tilt);
    P.strokePoint(xr / 10, yr / 10, pb / 255, tilt);   // drawn from the rounded numbers, so a replay matches exactly
    dirty = true;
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
    if (!P.beginStroke(op)) return false;
    var pen = e.pointerType === "pen";
    drawing = { id: e.pointerId, op: op, pen: pen, type: e.pointerType, sx: pt.x, sy: pt.y, rx: pt.x, ry: pt.y, lx: pt.x, ly: pt.y, lt: e.timeStamp || performance.now(), vp: 0.6, lp: 0.6 };
    drawing.lp = pen ? penPressure(e) : 0.6;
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
    var list = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
    if (list && list.length) for (var i = 0; i < list.length; i++) sample(list[i], drawing);
    else sample(e, drawing);
  }
  function endDraw() {
    var d = drawing;
    if (!d) return;
    // The steady hand trails behind the pencil, so finish the line to where the pencil really stopped.
    var dx = d.rx - d.lx, dy = d.ry - d.ly, dist = Math.sqrt(dx * dx + dy * dy);
    if (S.steady > 0 && dist > 1) {
      var n = Math.min(30, Math.ceil(dist / 4));
      for (var i = 1; i <= n; i++) push(d, d.lx + dx * i / n, d.ly + dy * i / n, d.lp * (1 - 0.5 * i / n), 0, 4);
    }
    P.endStroke();
    doc.log.push(d.op);
    drawing = null; QA.sound.stop();
    afterChange();
  }
  function cancelDraw() {
    if (!drawing) return;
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
    if (!doc) return;
    if (A && A.show) { stopShow(); e.preventDefault(); return; }   // a tap on the paper ends "Show me"
    var role = "ignore";
    if (e.pointerType === "pen") { penSeen = true; role = drawing ? "ignore" : "draw"; }
    else if (e.pointerType === "touch") {
      if (drawing && drawing.pen) role = "ignore";               // palm resting while the pencil draws
      else if (penSeen) role = "pan";                             // with a pencil, fingers move the paper
      else {
        var touches = 0;
        pointers.forEach(function (p) { if (p.type === "touch") touches++; });
        if (touches === 0 && !drawing) role = "draw";
        else {                                                    // a second finger: stop drawing, move the paper
          if (drawing && drawing.type === "touch") cancelDraw();
          pointers.forEach(function (p) { if (p.type === "touch") p.role = "pan"; });
          role = "pan";
        }
      }
    } else {
      if (e.button === 1 || (e.button === 0 && spaceDown)) role = "pan";
      else if (e.button === 0) role = drawing ? "ignore" : "draw";
    }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType, role: role });
    try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    if (role === "draw") { if (!startDraw(e)) pointers.get(e.pointerId).role = "ignore"; }
    else if (role === "pan") startGesture();
    e.preventDefault();
  });
  stage.addEventListener("pointermove", function (e) {
    var p = pointers.get(e.pointerId);
    if (e.pointerType !== "touch") showCursor(e);
    if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    if (p.role === "draw" && drawing && drawing.id === e.pointerId) moveDraw(e);
    else if (p.role === "pan") moveGesture();
  });
  function release(e, cancelled) {
    var p = pointers.get(e.pointerId);
    if (!p) return;
    pointers.delete(e.pointerId);
    if (p.role === "draw" && drawing && drawing.id === e.pointerId) { if (cancelled) cancelDraw(); else endDraw(); }
    else if (p.role === "pan") startGesture();
  }
  stage.addEventListener("pointerup", function (e) { release(e, false); });
  stage.addEventListener("pointercancel", function (e) { release(e, true); });
  stage.addEventListener("pointerleave", function () { cursor.style.display = "none"; });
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
  function setTool(tool) {
    S.tool = tool;
    Array.prototype.forEach.call(document.querySelectorAll(".tool"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-tool") === tool ? "true" : "false");
    });
    var T = QA.TOOLS[tool], sz = $("size");
    sz.min = T.min; sz.max = T.max; sz.value = S.sizes[tool];
    $("sizeOut").textContent = S.sizes[tool];
    $("trailBtn").hidden = tool !== "trail";
  }

  // ---------- the doodle trail: which doodles it leaves ----------
  var trailGroups = [];
  function trailKeep() {
    try { localStorage.setItem("qa-trail", JSON.stringify(S.trail.map(function (d) { return d.id; }))); } catch (e) {}
  }
  function loadTrail() {
    return QA.doodles.groups().then(function (groups) {
      trailGroups = groups;
      var byId = {}, want = [];
      groups.forEach(function (g) { g.list.forEach(function (d) { if (!byId[d.id]) byId[d.id] = d; }); });
      try { want = JSON.parse(localStorage.getItem("qa-trail") || "[]"); } catch (e) { want = []; }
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
  Array.prototype.forEach.call(document.querySelectorAll(".tool"), function (b) {
    b.addEventListener("click", function () { setTool(b.getAttribute("data-tool")); });
  });
  function setColour(c) {
    S.color = c; $("customColour").value = c;
    Array.prototype.forEach.call(document.querySelectorAll(".swatch"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-c") === c ? "true" : "false");
    });
    if (QA.TOOLS[S.tool].direct) setTool("pencil");   // the rubber and the blend tools have no colour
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
  window.addEventListener("resize", fit);

  document.addEventListener("keydown", function (e) {
    var tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" && e.target.type === "text") return;
    var mod = e.ctrlKey || e.metaKey, key = e.key.toLowerCase();
    if (mod && key === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
    else if (mod && key === "y") { e.preventDefault(); redo(); }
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
    doc.title = e.target.value.trim().slice(0, 60); doc.updated = Date.now(); scheduleSave();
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
    view.toBlob(function (b) { if (b) QA.download(QA.slug(doc.title) + ".png", b); }, "image/png");
  });
  $("fileBtn").addEventListener("click", function () {
    if (!doc) return;
    QA.download(QA.slug(doc.title) + ".qriousart.json", new Blob([JSON.stringify(doc)], { type: "application/json" }));
  });
  $("finishBtn").addEventListener("click", function () {
    if (!doc || !strokeCount()) { QA.toast("Draw something first, then finish."); return; }
    QA.finished.add(doc.id);
    save().then(function () { location.href = "replay.html?local=" + encodeURIComponent(doc.id) + "&done=1"; });
  });
  $("homeBtn").addEventListener("click", function (e) {
    if (!doc) return;
    e.preventDefault();
    save().then(function () { location.href = "index.html"; });
  });
  document.addEventListener("visibilitychange", function () { if (document.hidden) save(); });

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
    QA.store.get(id).then(function (d) {
      if (QA.isDoc(d)) open(d); else fresh();
    }, fresh);
  } else fresh();
})();
