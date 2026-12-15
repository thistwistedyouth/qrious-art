/* QriousArt: a smaller copy of a big drawing (15 Dec 2026, the switch `slim`).
 * Clive asked: when a drawing is near the 10 MB limit, a pop-up with a slider; moving it to the left keeps less
 * detail for the replay, and shows the size before she chooses to save.
 *
 * The size shown is the size that counts, worked out, not guessed, by js/aj.js (QA.aj.sizeOf) exactly as it
 * measures before sending: since 15 Dec 2026 (the switch `packlimit`) that is the drawing packed, as it is sent,
 * 10 MB at most, and it may unpack to 40 MB at most. With that switch off, the unpacked size, 10 MB at most.
 *
 * Saving makes a NEW drawing, "Name (smaller)". The first one is never changed. The copy is an ordinary drawing in
 * the same format as every other (engine.js), so it replays anywhere, today and later.
 *
 * The slider, from the right (as it is) to the left:
 *   10      as it is.
 *   9       leaves out the strokes that were undone and never brought back. The picture is exactly the same;
 *           the replay no longer shows those strokes being drawn and undone.
 *   8 to 0  also leaves out pen points that lie on the line between their neighbours, a little more at each
 *           step to the left: under a quarter of a pixel off the line at 8, up to 6 pixels at 0. Further left the
 *           curves get straighter. The time a left-out point took goes to the next point, so the replay keeps its
 *           pace. The first and last point of every stroke always stay.
 * The preview is the copy itself, drawn by the same code that replays it, and is compared with the original
 * pixel by pixel, so "Looks the same" is measured, not promised.
 */
(function () {
  "use strict";
  var QA = window.QA = window.QA || {};
  var STRIDE = 5, NEAR = 0.8, LEVELS = 10;
  var TOL = [6, 4.5, 3, 2, 1.5, 1, 0.6, 0.35, 0.2];   // pixels off the line, for slider steps 0 to 8

  function limit() { return (QA.aj && QA.aj.locker && QA.aj.locker.ONE) || 10485760; }
  function bytes(doc) { try { return new Blob([JSON.stringify(doc)]).size; } catch (e) { return Infinity; } }
  function mb(n) { return (n / 1048576).toFixed(n < 1048576 ? 2 : 1).replace(/\.0$/, "") + " MB"; }

  // The log with the undone strokes left out: the same lists the studio keeps (Painting.adopt in engine.js).
  // Answers the kept log and, for each old place in the log, the new place.
  function dropUndone(log) {
    var act = [], redo = [], keep = [], i, op;
    for (i = 0; i < log.length; i++) {
      op = log[i];
      if (!op || typeof op !== "object") continue;
      if (op.k === "undo") { if (act.length) redo.push(act.pop()); }
      else if (op.k === "redo") { if (redo.length) act.push(redo.pop()); }
      else if (op.k === "vis") keep[i] = true;
      else { act.push(i); redo.length = 0; }
    }
    act.forEach(function (j) { keep[j] = true; });
    var out = [], at = [];
    for (i = 0; i < log.length; i++) { at[i] = out.length; if (keep[i]) out.push(log[i]); }
    at[log.length] = out.length;
    return { log: out, at: at };
  }

  // One stroke's points with those that make no difference left out (see the top). tol in pixels.
  function thin(op, tol) {
    var p = op.p, n = Array.isArray(p) ? Math.floor(p.length / STRIDE) : 0;
    if (n < 3 || p.length !== n * STRIDE) return p;
    var size = Number(op.size) || 4, lim = tol * 10 * (1 + size / 40);   // points are kept in tenths of a pixel
    var kp = size / 51, kt = size * 0.23;   // a change of pressure, or of tilt, as a change at the edge, in tenths
    var keep = new Uint8Array(n), stack = [0, n - 1], a, b, i, best, at, ax, ay, dx, dy, len2, t, d, e;
    keep[0] = 1; keep[n - 1] = 1;
    while (stack.length) {
      b = stack.pop(); a = stack.pop();
      if (b - a < 2) continue;
      ax = p[a * STRIDE]; ay = p[a * STRIDE + 1];
      dx = p[b * STRIDE] - ax; dy = p[b * STRIDE + 1] - ay; len2 = dx * dx + dy * dy;
      best = -1; at = -1;
      for (i = a + 1; i < b; i++) {
        var x = p[i * STRIDE] - ax, y = p[i * STRIDE + 1] - ay;
        t = len2 ? Math.max(0, Math.min(1, (x * dx + y * dy) / len2)) : 0;
        d = Math.sqrt(Math.pow(x - t * dx, 2) + Math.pow(y - t * dy, 2));
        e = Math.abs(p[i * STRIDE + 2] - (p[a * STRIDE + 2] + (p[b * STRIDE + 2] - p[a * STRIDE + 2]) * t)) * kp;
        if (e > d) d = e;
        e = Math.abs(p[i * STRIDE + 4] - (p[a * STRIDE + 4] + (p[b * STRIDE + 4] - p[a * STRIDE + 4]) * t)) * kt;
        if (e > d) d = e;
        if (d > best) { best = d; at = i; }
      }
      if (best > lim) { keep[at] = 1; stack.push(a, at, at, b); }
    }
    var out = [], wait = 0;
    for (i = 0; i < n; i++) {
      var ms = Number(p[i * STRIDE + 3]) || 0;
      if (!keep[i]) { wait += ms; continue; }
      out.push(p[i * STRIDE], p[i * STRIDE + 1], p[i * STRIDE + 2], Math.min(65535, Math.round(ms + wait)), p[i * STRIDE + 4]);
      wait = 0;
    }
    return out;
  }

  // A new drawing from doc at slider step v (0 to 10). doc itself is never changed.
  function make(doc, v) {
    var c = JSON.parse(JSON.stringify(doc));
    shrink(c, v);
    return c;
  }
  function shrink(d, v) {
    if (!d || !Array.isArray(d.log) || v >= LEVELS) return;
    var r = dropUndone(d.log);
    d.log = r.log;
    if (Array.isArray(d.steps) && d.steps.length) {
      // Step cards point at places in the log: they move with it. A step left with nothing in it goes.
      var s = d.steps.map(function (x) { return { at: r.at[Math.max(0, Math.min(r.at.length - 1, Number(x.at) || 0))], cap: x.cap }; });
      s = s.filter(function (x, k) { return (k + 1 < s.length ? s[k + 1].at : d.log.length) > x.at; });
      if (s.length) { s[0].at = 0; d.steps = s; } else delete d.steps;
    }
    if (v <= 8) {
      var tol = TOL[Math.max(0, v)];
      d.log.forEach(function (op) { if (op && op.k === "s") op.p = thin(op, tol); });
    }
    if (d.deeper && d.deeper.doc) shrink(d.deeper.doc, v);
  }

  // The finished picture of a drawing, width across, drawn a few steps at a time so the page keeps moving.
  // gone(): true once a newer picture is wanted, which stops this one.
  function picture(doc, width, gone) {
    return new Promise(function (ok, no) {
      var P, i = 0;
      try { P = new QA.Painting(doc); } catch (e) { no(e); return; }
      (function more() {
        if (gone && gone()) { P.free(); no(new Error("gone")); return; }
        var until = performance.now() + 25;
        try {
          while (i < doc.log.length && performance.now() < until) P.apply(doc.log[i++]);
        } catch (e) { P.free(); no(e); return; }
        if (i < doc.log.length) { setTimeout(more, 0); return; }
        var full = document.createElement("canvas"); full.width = doc.w; full.height = doc.h;
        P.render(full.getContext("2d")); P.free();
        var c = shrunk(full, width);
        full.width = 0;
        ok(c);
      })();
    });
  }
  function shrunk(src, width) {
    var c = document.createElement("canvas"), x = c.getContext("2d");
    c.width = width; c.height = Math.max(1, Math.round(width * src.height / src.width));
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
    x.drawImage(src, 0, 0, c.width, c.height);
    return c;
  }
  // How much of the picture changed: the share of it that differs by more than a hair, measured on a copy a
  // quarter the size. That evens out the pencil's grain (each dab is a little random, and leaving out a point moves
  // the dabs along) but keeps every change of shape a person would see. Tried on 15 Dec 2026 against the pictures
  // themselves, side by side: what this calls the same looked the same.
  function changed(a0, b0) {
    var a = shrunk(a0, Math.max(40, a0.width >> 2)), b = shrunk(b0, a.width);
    var x = a.getContext("2d").getImageData(0, 0, a.width, a.height).data, y = b.getContext("2d").getImageData(0, 0, b.width, b.height).data;
    var n = 0, i;
    for (i = 0; i < x.length; i += 4) {
      if (Math.abs(x[i] - y[i]) > 16 || Math.abs(x[i + 1] - y[i + 1]) > 16 || Math.abs(x[i + 2] - y[i + 2]) > 16) n++;
    }
    return n / (x.length / 4);
  }

  var WORDS = [
    "Leaves out many pen points. Curves get straighter: look at the picture before saving.",
    "Leaves out many pen points. Curves get straighter: look at the picture before saving.",
    "Leaves out many pen points. Curves get straighter: look at the picture before saving.",
    "Leaves out more pen points. Lines may get a touch smoother.",
    "Leaves out more pen points. Lines may get a touch smoother.",
    "Leaves out more pen points. Lines may get a touch smoother.",
    "Leaves out the undone strokes, and pen points you can't see.",
    "Leaves out the undone strokes, and pen points you can't see.",
    "Leaves out the undone strokes, and pen points you can't see.",
    "Leaves out the strokes that were undone. The picture is the same; the replay no longer shows them.",
    "As it is now."
  ];

  // A drawing measured as js/aj.js measures it before sending, or by its unpacked size where that is not loaded.
  function measure(doc) {
    if (QA.aj && QA.aj.sizeOf) return QA.aj.sizeOf(doc).then(function (m) { return m || plain(doc); }, function () { return plain(doc); });
    return Promise.resolve(plain(doc));
  }
  function plain(doc) {
    var u = bytes(doc), max = limit();
    return { sent: u, unpacked: u, max: max, top: max, over: u > max, near: u <= max && u >= max * NEAR };
  }

  // The pop-up. doc: the drawing. opts.why: "near", "over" or "ask" (opened from a menu). opts.saved(copy) is
  // called once the copy is saved on this device. Answers nothing; everything happens in the pop-up.
  function open(doc, opts) {
    return measure(doc).then(function (m0) { build(doc, opts, m0); });
  }
  function build(doc, opts, m0) {
    opts = opts || {};
    var was = m0.sent, max = m0.max, v = LEVELS, want = 0, orig = null, cur = null, copy = doc, m = m0, sizeAsk = 0;
    var W = Math.min(480, Math.max(240, window.innerWidth - 80));
    var dlg = QA.el("dialog", { class: "slim", "aria-labelledby": "slimH" });
    var head = m0.over ? "This drawing is over the " + mb(max) + " limit"
      : m0.near ? "This drawing is near the " + mb(max) + " limit" : "Make a smaller copy";
    var why = m0.over ? "It can't go to your locker or on show until it is smaller."
      : m0.near ? "Soon it won't fit in your locker or on show."
      : "A smaller copy is quicker to send and to replay.";
    var now = " It is " + mb(was) + " to send now" + (m0.unpacked > m0.top ? " (" + mb(m0.unpacked) + " unpacked, and the most is " + mb(m0.top) + ")" : "") + ".";
    var pic = QA.el("div", { class: "slim-pic" }), note = QA.el("p", { class: "slim-note", role: "status" });
    var hold = QA.el("button", { class: "btn small", type: "button", text: "Hold to see the original" });
    var slider = QA.el("input", { type: "range", min: "0", max: String(LEVELS), step: "1", value: String(LEVELS), id: "slimR",
      "aria-describedby": "slimWhat" });
    var what = QA.el("p", { class: "soft", id: "slimWhat", text: WORDS[LEVELS] });
    var sizeP = QA.el("p", { class: "slim-size", role: "status" });
    var saveB = QA.el("button", { class: "btn primary", type: "button", text: "Save a smaller copy", disabled: "disabled" });
    var notB = QA.el("button", { class: "btn", type: "button", text: "Not now" });
    [QA.el("h2", { id: "slimH", text: head }),
      QA.el("p", { class: "soft", text: why + now + " Move the slider to the left to keep less detail for the replay. The drawing you have stays exactly as it is: saving makes a new copy." }),
      pic, QA.el("div", { class: "slim-row" }, [note, hold]),
      QA.el("label", { for: "slimR", class: "slim-lab", text: "Detail kept for the replay" }),
      QA.el("div", { class: "slim-ends soft" }, [QA.el("span", { text: "Smaller" }), QA.el("span", { text: "As it is" })]),
      slider, what, sizeP,
      QA.el("div", { class: "slim-row" }, [saveB, notB])
    ].forEach(function (x) { dlg.appendChild(x); });
    document.body.appendChild(dlg);
    dlg.showModal();
    function close() { want++; dlg.close(); dlg.remove(); }
    notB.addEventListener("click", close);
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); close(); });

    function show(c) { pic.textContent = ""; if (c) pic.appendChild(c); }
    function sayed() {
      if (!m) { sizeP.textContent = "Working out the size"; sizeP.classList.remove("over"); return; }
      var over = m.over;
      sizeP.textContent = "Size to send: " + mb(m.sent) + " of " + mb(max) + (v < LEVELS ? " (" + Math.max(0, Math.round(100 - m.sent / was * 100)) + "% smaller)" : "") +
        (over ? ". Still too big to send." : ".");
      sizeP.classList.toggle("over", over);
      saveB.disabled = v >= LEVELS;
    }
    sayed();
    note.textContent = "Drawing the picture";
    picture(doc, W, function () { return !dlg.isConnected; }).then(function (c) {
      orig = c; cur = c; show(c.cloneNode(false)); pic.firstChild.getContext("2d").drawImage(c, 0, 0);
      note.textContent = "As it is now.";
    }, function () { note.textContent = "The picture couldn't be drawn here."; });

    var timer = null;
    slider.addEventListener("input", function () {
      v = Number(slider.value);
      what.textContent = WORDS[v];
      copy = v >= LEVELS ? doc : make(doc, v);
      var ask = ++sizeAsk;
      m = v >= LEVELS ? m0 : null;
      sayed();
      if (v < LEVELS) measure(copy).then(function (r) { if (ask === sizeAsk) { m = r; sayed(); } });
      clearTimeout(timer);
      var mine = ++want;
      note.textContent = "Drawing the picture";
      saveB.disabled = true;
      timer = setTimeout(function () {
        if (v >= LEVELS) { if (orig) { cur = orig; show(orig.cloneNode(false)); pic.firstChild.getContext("2d").drawImage(orig, 0, 0); } note.textContent = "As it is now."; sayed(); return; }
        picture(copy, W, function () { return mine !== want; }).then(function (c) {
          cur = c; show(c);
          if (!orig) { note.textContent = ""; sayed(); return; }
          var f = changed(orig, c);
          note.textContent = f < 0.001 ? "Looks the same as the original." : f < 0.02 ? "Small changes (" + (f * 100).toFixed(1) + "% of the picture). Look closely before saving."
            : "The picture has changed (" + Math.round(f * 100) + "% of it). Hold the button to compare.";
          note.className = "slim-note" + (f < 0.001 ? "" : f < 0.02 ? " some" : " lots");
          sayed();
        }, function () {});
      }, 250);
    });
    function peek(on) {
      if (!orig || !cur) return;
      var c = on ? orig : cur, d = c.cloneNode(false);
      d.getContext("2d").drawImage(c, 0, 0); show(d);
    }
    ["pointerdown", "keydown"].forEach(function (t) { hold.addEventListener(t, function (e) { if (t === "keydown" && e.key !== " " && e.key !== "Enter") return; peek(true); }); });
    ["pointerup", "pointerleave", "pointercancel", "keyup", "blur"].forEach(function (t) { hold.addEventListener(t, function () { peek(false); }); });

    saveB.addEventListener("click", function () {
      if (v >= LEVELS) return;
      saveB.disabled = true; saveB.textContent = "Saving";
      var c = copy, now = Date.now(), thumbC = document.createElement("canvas");
      c.id = QA.newDoc().id; delete c.snapOf;
      c.title = String(doc.title || "Untitled").slice(0, 100) + " (smaller)"; c.created = now; c.updated = now;
      var src = cur || orig;
      thumbC.width = 360; thumbC.height = Math.round(360 * c.h / c.w);
      if (src) thumbC.getContext("2d").drawImage(src, 0, 0, thumbC.width, thumbC.height);
      var meta = { id: c.id, title: c.title, created: now, updated: now, w: c.w, h: c.h,
        strokes: c.log.filter(function (o) { return o && o.k === "s"; }).length,
        thumb: src ? thumbC.toDataURL("image/jpeg", 0.82) : "", finished: false };
      var deep = QA.levels ? QA.levels(c).length : 1;
      if (deep > 1) meta.levels = deep;
      QA.store.save(c, meta).then(function () {
        close();
        if (opts.saved) opts.saved(c);
        else QA.toast("Saved a smaller copy, “" + c.title + "”. The first one is as it was.");
      }, function () {
        saveB.disabled = false; saveB.textContent = "Save a smaller copy";
        QA.toast("The copy couldn't be saved on this device. Make some room and try again.");
      });
    });
  }

  QA.slim = { bytes: bytes, measure: measure, picture: picture, make: make, open: open, limit: limit, NEAR: NEAR, LEVELS: LEVELS, _thin: thin, _dropUndone: dropUndone };
})();
