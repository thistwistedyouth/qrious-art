/* QriousArt pad stage: four pads, mixed on one stage.
 *
 * A pad can hold one of four things (since 8 Dec 2026; before that, a drawing only):
 *   a drawing     it draws itself, by a replay that keeps time but draws nothing itself (a Player with no
 *                 canvas, engine.js)
 *   a paper piece its timelapse pictures, one melting into the next
 *   words         typed by the visitor, written out letter by letter
 *   a beat        made by code, heard through the speakers and seen as a ring that jumps
 *   the camera    what the device's camera sees, live, switched on only by a tap on its pad (8 Dec 2026,
 *                 behind the switch 'camera')
 * Each frame the stage lays what the pads hold over one sheet of paper, each at its pad's strength: paper
 * pieces and the camera at the bottom, then drawings, then beats, then words. The effect (plain, mirror or kaleidoscope)
 * is made from that mix, and "Shatter" breaks the result into pieces that fly apart and come back.
 * Nothing is recorded or sent anywhere. The set-up is remembered in "qa-pads" on this device: one line for
 * each pad, {what:"draw"|"paper"|"words"|"beat"|"camera", level, speed} and what it holds (a line with no "what" is a
 * drawing, as first saved).
 */
(function () {
  "use strict";
  var QA = window.QA, PP = QA.paper;
  function $(id) { return document.getElementById(id); }
  if (!QA.isOn("pads")) { location.replace("index.html"); return; }

  QA.mountSettings($("settingsBox"));

  var stage = $("stage"), W = stage.width, H = stage.height, out = stage.getContext("2d");
  var mix = QA.el("canvas", { width: W, height: H }), mx = mix.getContext("2d");   // what the pads hold, laid together
  var pic = QA.el("canvas", { width: W, height: H }), px = pic.getContext("2d");   // the mix after the effect
  var S = { fx: "plain", slices: 8, turn: false, paper: "cream", loop: true };
  var paperSheet = null, phase = 0, dirty = true, lastT = 0, picking = null, shat = null;
  var pads = [];
  var FONT = "sans-serif", paperOn = !!PP && QA.isOn("paper");
  try { FONT = getComputedStyle(document.body).fontFamily || FONT; } catch (e) {}
  var OK_FILE = /^[a-z0-9][a-z0-9._-]*\.json$/i;

  function place(iw, ih, w, h) {
    var s = Math.min(w / iw, h / ih);
    return { s: s, x: (w - iw * s) / 2, y: (h - ih * s) / 2 };
  }
  function inkColour(onStage) { return onStage && S.paper === "black" ? "#f4f4f8" : "#2b2b33"; }

  // ---------- what a pad can hold ----------
  // Every kind answers the same questions: playing(), ended(), begun(), play(), pause(), restart(),
  // setSpeed(n) and speedText(n) for the pad's speed slider (0 to 6), draw(ctx, w, h, onStage), free(),
  // and, if it keeps its own time, tick(dt), which says whether it needs drawing again.
  // "layer" is where it lies on the stage (0 at the bottom) and "keep" is what is remembered about it.

  function drawingItem(doc, src, done) {
    var pl = new QA.Player(doc, null, { skip: true, speed: 8, sound: false, onend: done });
    return {
      what: "draw", layer: 1, title: doc.title || "Untitled drawing", verb: "Drawing",
      bg: (QA.PAPERS[doc.paper] || QA.PAPERS.white).color, keep: { kind: src.kind, ref: src.ref },
      playing: function () { return pl.playing; }, ended: function () { return pl.ended; }, begun: function () { return pl.clock > 0; },
      play: function () { pl.play(); }, pause: function () { pl.pause(); }, restart: function () { pl.seek(0); },
      setSpeed: function (n) { pl.setSpeed(Math.pow(2, n)); },
      speedText: function (n) { var sp = Math.pow(2, n); return sp === 1 ? "Real speed" : sp + " times"; },
      draw: function (ctx, w, h) {
        var f = place(doc.w, doc.h, w, h);
        ctx.setTransform(f.s, 0, 0, f.s, f.x, f.y);
        pl.P.drawInk(ctx);
      },
      free: function () { pl.pause(); pl.P.free(); }
    };
  }

  function paperItem(piece, images, src, done) {
    var pos = 0, on = false, over = false, hold = 500, n = images.length;
    return {
      what: "paper", layer: 0, title: piece.title || "Paper piece", verb: "Playing", bg: "#2a2c3a", keep: { kind: src.kind, ref: src.ref },
      playing: function () { return on; }, ended: function () { return over; }, begun: function () { return pos > 0; },
      play: function () { if (over) { pos = 0; over = false; } on = true; }, pause: function () { on = false; },
      restart: function () { pos = 0; over = false; },
      setSpeed: function (k) { hold = 4000 / Math.pow(2, k); },
      speedText: function (k) { var per = Math.pow(2, k) / 4; return per >= 1 ? per + " a second" : "1 in " + (1 / per) + " s"; },
      tick: function (dt) {
        if (!on) return false;
        pos += dt / hold;
        if (pos >= n - 1) { pos = n - 1; on = false; over = true; done(); }
        return true;
      },
      draw: function (ctx, w, h, onStage) {
        if (onStage && !on && !over && pos === 0) return;           // not on the stage until it has been set going
        var i = Math.floor(pos), fr = pos - i, f = place(piece.w, piece.h, w, h), a = ctx.globalAlpha;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        if (images[i]) ctx.drawImage(images[i], f.x, f.y, piece.w * f.s, piece.h * f.s);
        if (fr > 0 && images[i + 1]) {
          ctx.globalAlpha = a * fr;
          ctx.drawImage(images[i + 1], f.x, f.y, piece.w * f.s, piece.h * f.s);
          ctx.globalAlpha = a;
        }
      },
      free: function () { on = false; images.length = 0; }
    };
  }

  function tidyWords(t) {
    return String(t == null ? "" : t).replace(/\r/g, "").split("\n")
      .map(function (l) { return l.replace(/\s+/g, " ").trim(); }).filter(Boolean).slice(0, 6).join("\n").slice(0, 140);
  }
  function wordsItem(text, done) {
    var total = Array.from(text).length, pos = 0, on = false, over = false, rate = 8, laid = {};
    // The biggest letters that fit, and where the lines break, for a canvas of this size.
    function layout(ctx, w, h) {
      var key = w + "x" + h;
      if (laid[key]) return laid[key];
      var size = Math.round(h * 0.17), lines = [], least = Math.max(9, Math.round(h * 0.045));
      for (; size >= least; size -= 2) {
        ctx.font = "700 " + size + "px " + FONT;
        lines = [];
        text.split("\n").forEach(function (para) {
          var line = "";
          para.split(" ").forEach(function (word) {
            var tryLine = line ? line + " " + word : word;
            if (line && ctx.measureText(tryLine).width > w * 0.84) { lines.push(line); line = word; } else line = tryLine;
          });
          if (line) lines.push(line);
        });
        var widest = 0;
        lines.forEach(function (l) { widest = Math.max(widest, ctx.measureText(l).width); });
        if (lines.length * size * 1.25 <= h * 0.84 && widest <= w * 0.9) break;
      }
      var count = 0;
      lines.forEach(function (l) { count += Array.from(l).length + 1; });
      return (laid[key] = { size: Math.max(size, least), lines: lines, count: count });
    }
    return {
      what: "words", layer: 3, title: text.replace(/\n/g, " / ").slice(0, 40), verb: "Writing", bg: "#fbfbf8", keep: { text: text },
      playing: function () { return on; }, ended: function () { return over; }, begun: function () { return pos > 0; },
      play: function () { if (over) { pos = 0; over = false; } on = true; }, pause: function () { on = false; },
      restart: function () { pos = 0; over = false; },
      setSpeed: function (k) { rate = Math.pow(2, k); },
      speedText: function (k) { return Math.pow(2, k) + " a second"; },
      tick: function (dt) {
        if (!on) return false;
        pos += dt / 1000 * rate;
        if (pos >= total) { pos = total; on = false; over = true; done(); }
        return true;
      },
      draw: function (ctx, w, h, onStage) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        var L = layout(ctx, w, h), lh = L.size * 1.25, y = h / 2 - (L.lines.length - 1) * lh / 2;
        var left = total ? Math.round(pos / total * L.count) : 0;
        ctx.font = "700 " + L.size + "px " + FONT;
        ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillStyle = inkColour(onStage);
        for (var i = 0; i < L.lines.length && left > 0; i++) {
          var chars = Array.from(L.lines[i]);
          // Each line starts where the finished line will start, so the words do not slide about as they grow.
          ctx.fillText(chars.slice(0, left).join(""), w / 2 - ctx.measureText(L.lines[i]).width / 2, y + i * lh);
          left -= chars.length + 1;
        }
      },
      free: function () { on = false; }
    };
  }

  // The beats are made by code: a low thump and short taps of hiss. Eight steps to the bar.
  var K = "kick", T = "tap", HH = "hat";
  var BEATS = {
    heart: { name: "Heartbeat", steps: [[[K, 1]], [[K, 0.6]], [], [], [], [], [], []] },
    walk: { name: "Walking beat", steps: [[[K, 0.9], [HH, 0.14]], [[HH, 0.1]], [[T, 0.5, 1800]], [[HH, 0.1]], [[K, 0.9]], [[K, 0.5]], [[T, 0.5, 1800]], [[HH, 0.14]]] },
    rain: { name: "Rain taps", steps: [[[T, 0.35, 2600]], [[T, 0.2, 3400]], [], [[T, 0.3, 2200]], [[T, 0.25, 3000]], [], [[T, 0.2, 3800]], [[T, 0.3, 2400]]] }
  };
  var BPM = [60, 72, 84, 96, 112, 128, 144];
  var AC = null, hiss = null;
  function audio() {
    if (AC) return AC;
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try {
      AC = new C();
      var len = AC.sampleRate, d;
      hiss = AC.createBuffer(1, len, AC.sampleRate); d = hiss.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { AC = null; }
    return AC;
  }
  function strike(hit, t, to) {
    var g = AC.createGain(), vol = hit[1];
    g.connect(to);
    if (hit[0] === K) {
      var o = AC.createOscillator();
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      o.connect(g); o.start(t); o.stop(t + 0.26);
    } else {
      var s = AC.createBufferSource(), f = AC.createBiquadFilter(), len = hit[0] === HH ? 0.04 : 0.09;
      s.buffer = hiss;
      f.type = hit[0] === HH ? "highpass" : "bandpass"; f.frequency.value = hit[0] === HH ? 6000 : (hit[2] || 1800); f.Q.value = 1.2;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
      s.connect(f); f.connect(g); s.start(t, Math.random() * 0.5); s.stop(t + len + 0.02);
    }
  }
  function beatItem(key) {
    var B = BEATS[key], on = false, step = 0, at = 0, next = 0, timer = 0, queue = [], pulse = 0, shown = -1;
    var gain = null, level = 1, stepLen = 60 / BPM[3] / 2, silent = 0;
    function loud() { if (gain) gain.gain.value = QA.settings.get("sound") ? level * 0.7 : 0; }
    function plan() {
      // A little ahead of time, so the beat stays even when the page is busy drawing.
      while (next < AC.currentTime + 0.14) {
        var hits = B.steps[step];
        for (var i = 0; i < hits.length; i++) strike(hits[i], next, gain);
        queue.push({ t: next, s: step, v: hits.length ? Math.min(1, hits[0][1] + 0.3) : 0 });
        next += stepLen; step = (step + 1) % 8;
      }
    }
    return {
      what: "beat", layer: 2, title: B.name, verb: "Playing", bg: "#fbfbf8", keep: { beat: key },
      playing: function () { return on; }, ended: function () { return false; }, begun: function () { return false; },
      play: function () {
        if (on) return;
        on = true; step = 0; queue = []; silent = 0;
        if (audio()) {
          if (AC.state === "suspended") { try { AC.resume(); } catch (e) {} }
          if (!gain) { gain = AC.createGain(); gain.connect(AC.destination); }
          loud();
          next = AC.currentTime + 0.06;
          plan(); timer = setInterval(plan, 25);
        }
      },
      pause: function () { on = false; clearInterval(timer); queue = []; shown = -1; },
      restart: function () { if (on) { this.pause(); this.play(); } },
      setSpeed: function (k) { stepLen = 60 / BPM[k] / 2; },
      speedText: function (k) { return BPM[k] + " a minute"; },
      setLevel: function (v) { level = v; loud(); },
      tick: function (dt) {
        if (on) {
          loud();
          if (AC) {
            while (queue.length && queue[0].t <= AC.currentTime) { var q = queue.shift(); shown = q.s; if (q.v) pulse = q.v; }
          } else {                                              // no sound on this device: the ring still keeps time
            silent += dt / 1000;
            while (silent >= stepLen) { silent -= stepLen; shown = at; var hs = B.steps[at]; if (hs.length) pulse = Math.min(1, hs[0][1] + 0.3); at = (at + 1) % 8; }
          }
        }
        var was = pulse;
        pulse *= Math.exp(-dt / 170);
        if (pulse < 0.01) pulse = 0;
        return on || was > 0;
      },
      draw: function (ctx, w, h, onStage) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        var m = Math.min(w, h), cx = w / 2, cy = h / 2, r = m * (0.2 + 0.07 * pulse), i;
        ctx.strokeStyle = ctx.fillStyle = inkColour(onStage);
        ctx.lineWidth = m * (0.008 + 0.016 * pulse);
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.2832); ctx.stroke();
        for (i = 0; i < 8; i++) {                               // the eight steps of the bar, round the ring
          var a = -1.5708 + i * 0.7854, big = B.steps[i].length ? 0.018 : 0.007;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * m * 0.36, cy + Math.sin(a) * m * 0.36, m * (big + (i === shown ? 0.014 : 0)), 0, 6.2832);
          ctx.fill();
        }
      },
      free: function () { this.pause(); if (gain) { try { gain.disconnect(); } catch (e) {} gain = null; } }
    };
  }

  // The camera pad shows what the device's camera sees, live. The camera is asked for only when the pad is
  // tapped, and every way of stopping the pad switches it off again. Nothing it sees is kept or sent: each
  // frame is drawn on the stage and forgotten.
  var camOK = QA.isOn("camera") && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  function cameraItem(changed) {
    var on = false, stream = null, video = null, live = false, go = 0;
    function off() {
      on = false; live = false; go++;
      if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }   // the camera goes off here
      if (video) { try { video.pause(); } catch (e) {} video.srcObject = null; video = null; }
    }
    function failed(msg) { off(); QA.toast(msg); changed(); }
    return {
      what: "camera", layer: 0, title: "The camera, live", verb: "Live", bg: "#2a2c3a", keep: {}, noSpeed: true,
      playing: function () { return on; }, ended: function () { return false; }, begun: function () { return false; },
      state: function () { return on ? (live ? "Live" : "Starting") : "Tap to switch on"; },
      play: function () {
        if (on) return;
        on = true;
        var mine = ++go;
        navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false })
          .then(function (s) {
            if (mine !== go || !on) { s.getTracks().forEach(function (t) { t.stop(); }); return; }   // stopped while it was starting
            stream = s;
            s.getTracks().forEach(function (t) { t.addEventListener("ended", function () { if (stream === s) { off(); changed(); } }); });
            video = document.createElement("video");
            video.muted = true; video.playsInline = true; video.setAttribute("playsinline", "");
            video.srcObject = s;
            var v = video;
            v.addEventListener("playing", function () { if (video === v) { live = true; changed(); } });
            var pr = v.play();
            if (pr && pr.catch) pr.catch(function () { if (video === v) failed("The camera's picture couldn't be shown."); });
          }, function () {
            if (mine !== go) return;
            failed("The camera was not switched on. You can allow it for this site in the browser's settings.");
          });
      },
      pause: off, restart: function () {},
      setSpeed: function () {}, speedText: function () { return "Live"; },
      tick: function () { return live; },
      draw: function (ctx, w, h, onStage) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        if (live && video && video.videoWidth) {
          // The camera's picture fills the space, cut at the edges if its shape is different.
          var s = Math.max(w / video.videoWidth, h / video.videoHeight), dw = video.videoWidth * s, dh = video.videoHeight * s;
          ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
          ctx.drawImage(video, (w - dw) / 2, (h - dh) / 2, dw, dh);
          ctx.restore();
        } else if (!onStage) {                                    // on the pad's own face: a small camera, switched off
          var m = Math.min(w, h), cx = w / 2, cy = h / 2;
          ctx.strokeStyle = ctx.fillStyle = "#c9cbe0"; ctx.lineWidth = m * 0.03; ctx.lineJoin = "round";
          ctx.strokeRect(cx - m * 0.26, cy - m * 0.15, m * 0.52, m * 0.34);
          ctx.fillRect(cx - m * 0.1, cy - m * 0.22, m * 0.2, m * 0.07);
          ctx.beginPath(); ctx.arc(cx, cy + m * 0.02, m * 0.09, 0, 6.2832); ctx.stroke();
        }
      },
      free: off
    };
  }

  // ---------- remembering the set-up ----------
  function keep() {
    var o = { fx: S.fx, slices: S.slices, turn: S.turn, paper: S.paper, loop: S.loop };
    o.pads = pads.map(function (p) {
      if (!p.item) return null;
      var line = { what: p.item.what, level: p.level, speed: p.speed }, k;
      for (k in p.item.keep) line[k] = p.item.keep[k];
      return line;
    });
    try { localStorage.setItem(window.QA.bookKey("qa-pads"), JSON.stringify(o)); } catch (e) {}
  }
  function kept() {
    try { var o = JSON.parse(localStorage.getItem(window.QA.bookKey("qa-pads")) || "null"); return o && typeof o === "object" ? o : null; } catch (e) { return null; }
  }

  // ---------- one pad ----------
  function makePad(i) {
    var p = { i: i, item: null, level: 1, speed: 3, on: false, timer: 0 };
    p.face = QA.el("canvas", { width: 320, height: 240 });
    p.state = QA.el("span", { class: "pad-state", text: "Empty" });
    p.btn = QA.el("button", { class: "pad-face", type: "button", "aria-pressed": "false" }, [
      p.face, QA.el("span", { class: "pad-num", text: String(i + 1) }), p.state
    ]);
    p.btn.addEventListener("click", function () { toggle(p); });
    p.name = QA.el("div", { class: "name", text: "Nothing on this pad yet" });
    var lv = "pad-level-" + i, sp = "pad-speed-" + i;
    p.levelIn = QA.el("input", { id: lv, type: "range", min: 0, max: 100, value: 100 });
    p.levelIn.addEventListener("input", function () {
      p.level = Number(p.levelIn.value) / 100;
      if (p.item && p.item.setLevel) p.item.setLevel(p.level);
      dirty = true; keep();
    });
    p.speedIn = QA.el("input", { id: sp, type: "range", min: 0, max: 6, step: 1, value: 3 });
    p.speedOut = QA.el("output", { for: sp, text: "" });
    p.speedIn.addEventListener("input", function () {
      p.speed = Number(p.speedIn.value);
      if (p.item) { p.item.setSpeed(p.speed); p.speedOut.textContent = p.item.speedText(p.speed); }
      keep();
    });
    p.again = QA.el("button", { class: "btn small", type: "button", text: "From the start", disabled: true,
      onclick: function () { if (!p.item) return; clearTimeout(p.timer); p.item.restart(); if (p.on) p.item.play(); dirty = true; label(p); } });
    p.clear = QA.el("button", { class: "btn small", type: "button", text: "Empty the pad", disabled: true,
      onclick: function () { empty(p); keep(); } });
    p.box = QA.el("div", { class: "pad" }, [
      p.btn, p.name,
      QA.el("label", { for: lv }, ["Strength ", p.levelIn]),
      QA.el("label", { for: sp }, ["Speed ", p.speedIn, p.speedOut]),
      QA.el("div", { class: "acts" }, [
        QA.el("button", { class: "btn small", type: "button", text: "Choose", "aria-label": "Choose what pad " + (i + 1) + " holds", onclick: function () { pick(p); } }),
        p.again, p.clear
      ])
    ]);
    $("pads").appendChild(p.box);
    return p;
  }
  function label(p) {
    var it = p.item, t = "Empty";
    if (it) t = it.state ? it.state() : (it.playing() ? it.verb : (it.ended() ? "Finished" : (it.begun() ? "Paused" : "Tap to play")));
    p.state.textContent = t;
    p.btn.setAttribute("aria-pressed", it && it.playing() ? "true" : "false");
    p.btn.setAttribute("aria-label", "Pad " + (p.i + 1) + ": " + (it ? it.title + ". " + t + "." : "empty. Choose something for it."));
    p.box.classList.toggle("on", !!(it && it.playing()));
    p.again.disabled = p.clear.disabled = !it;
  }
  function empty(p) {
    clearTimeout(p.timer);
    if (p.item) p.item.free();
    p.item = null; p.on = false;
    p.name.textContent = "Nothing on this pad yet"; p.speedOut.textContent = ""; p.speedIn.disabled = false;
    dirty = true; label(p);
  }
  function put(p, item) {
    empty(p);
    p.item = item;
    item.setSpeed(p.speed);
    if (item.setLevel) item.setLevel(p.level);
    p.name.textContent = item.title; p.speedOut.textContent = item.speedText(p.speed); p.speedIn.disabled = !!item.noSpeed;
    dirty = true; label(p);
  }
  // What a pad does when the thing on it reaches its end.
  function atEnd(p) {
    return function () {
      if (S.loop && p.on) {
        p.timer = setTimeout(function () { if (p.on && p.item) { p.item.restart(); p.item.play(); label(p); } }, 1500);
      } else p.on = false;
      dirty = true; label(p);
    };
  }
  // Puts on a pad what one remembered line (or one choice in the chooser) says.
  function fill(p, o, quiet) {
    var what = o.what || "draw", job;
    if (what === "words") {
      var t = tidyWords(o.text);
      job = t ? Promise.resolve(wordsItem(t, atEnd(p))) : Promise.reject(new Error("no words"));
    } else if (what === "beat") {
      job = BEATS[o.beat] ? Promise.resolve(beatItem(o.beat)) : Promise.reject(new Error("no beat"));
    } else if (what === "camera") {
      // Putting the camera on a pad does not switch it on. Only a tap on the pad does.
      job = camOK ? Promise.resolve(cameraItem(function () { if (p.item && !p.item.playing()) p.on = false; dirty = true; label(p); })) : Promise.reject(new Error("no camera"));
    } else if (what === "paper") {
      if (!paperOn) job = Promise.reject(new Error("off"));
      else {
        job = (o.kind === "local" ? PP.store.get(String(o.ref || ""))
          : (PP.okFile(o.ref) ? fetch(QA.pieceUrl("paper", o.ref)).then(function (r) { if (!r.ok) throw new Error("missing"); return r.json(); }) : Promise.reject(new Error("name"))))
          .then(function (piece) {
            if (!PP.isPiece(piece)) throw new Error("not a paper piece");
            return PP.loadFrames(piece).then(function (images) { return paperItem(piece, images, { kind: o.kind === "local" ? "local" : "pub", ref: o.ref }, atEnd(p)); });
          });
      }
    } else {
      var src = { kind: o.kind, ref: String(o.ref || "") };
      job = QA.steps.load(src).then(function (d) { return drawingItem(d, src, atEnd(p)); });
    }
    return job.then(function (item) { put(p, item); }, function () {
      if (!quiet) QA.toast("That couldn't be opened.");
    });
  }
  function toggle(p) {
    var it = p.item;
    if (!it) { pick(p); return; }
    clearTimeout(p.timer);
    if (it.playing()) { it.pause(); p.on = false; }
    else {
      p.on = true; it.play();
      if (it.what === "beat" && !QA.settings.get("sound")) QA.toast("Drawing sounds are switched off in Settings, so the beat is silent.");
    }
    dirty = true; label(p);
  }
  function stopAll() {
    pads.forEach(function (p) { clearTimeout(p.timer); if (p.item) p.item.pause(); p.on = false; label(p); });
    dirty = true;
  }

  // ---------- choosing what a pad holds ----------
  var dlg = $("pickDlg");
  function closePick() { picking = null; if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); }
  function choose(o) {
    var p = picking;
    closePick();
    if (p) fill(p, o).then(keep);
  }
  function thumbCard(title, img, o) {
    return QA.el("button", { class: "piece pick", type: "button", onclick: function () { choose(o); } }, [
      QA.el("span", { class: "thumb" }, [img ? QA.el("img", { src: img, alt: "", loading: "lazy" }) : null]),
      QA.el("span", { class: "name", text: title || "Untitled" })
    ]);
  }
  function pick(p) {
    picking = p;
    $("pickH").textContent = "Choose what pad " + (p.i + 1) + " holds";
    var body = $("pickBody");
    body.textContent = "";

    // drawings
    var mine = QA.el("div", { class: "grid pick-grid" }), ajs = QA.el("div", { class: "choose-row" });
    body.appendChild(QA.el("h3", { text: "A drawing from my sketchbook" }));
    body.appendChild(mine);
    body.appendChild(QA.el("h3", { text: "A drawing from AJ's gallery" }));
    body.appendChild(ajs);
    ajs.appendChild(QA.el("button", { class: "btn", type: "button", text: "The example egg", onclick: function () { choose({ what: "draw", kind: "demo", ref: "" }); } }));
    QA.store.list().then(function (list) {
      if (!list.length) { mine.appendChild(QA.el("p", { class: "empty", text: "Nothing in your sketchbook yet. Draw something in the studio and it will be here." })); return; }
      list.forEach(function (m) {
        mine.appendChild(thumbCard(m.title, m.thumb && /^data:image\//.test(m.thumb) ? m.thumb : "", { what: "draw", kind: "local", ref: m.id }));
      });
    }, function () { mine.appendChild(QA.el("p", { class: "empty", text: "This browser won't let QriousArt read its saved drawings." })); });
    published("art").then(function (list) {
      list.forEach(function (piece) {
        ajs.appendChild(QA.el("button", { class: "btn", type: "button", text: piece.title || "Untitled",
          onclick: function () { choose({ what: "draw", kind: "art", ref: piece.file }); } }));
      });
    });

    // paper pieces
    if (paperOn) {
      var papers = QA.el("div", { class: "grid pick-grid" });
      body.appendChild(QA.el("h3", { text: "A paper piece" }));
      body.appendChild(papers);
      Promise.all([PP.store.list().catch(function () { return []; }), published("paper")]).then(function (r) {
        r[0].forEach(function (m) {
          papers.appendChild(thumbCard(m.title, m.thumb && /^data:image\//.test(m.thumb) ? m.thumb : "", { what: "paper", kind: "local", ref: m.id }));
        });
        r[1].forEach(function (x) {
          var img = typeof x.thumb === "string" && /^[a-z0-9][a-z0-9._-]*\.jpg$/i.test(x.thumb) ? QA.pieceUrl("paper", x.thumb) : "";
          papers.appendChild(thumbCard((x.title || "Untitled") + ", by AJ", img, { what: "paper", kind: "pub", ref: x.file }));
        });
        if (!r[0].length && !r[1].length) papers.appendChild(QA.el("p", { class: "empty", text: "No paper pieces yet. The paper desk turns a video of a paper drawing into one." }));
      });
    }

    // words
    var ta = QA.el("textarea", { id: "pickWords", maxlength: 140, rows: 3, placeholder: "A line of a poem, a title, a wish" });
    var held = picking.item && picking.item.what === "words" ? picking.item.keep.text : "";
    ta.value = held;
    body.appendChild(QA.el("h3", { text: "Words" }));
    body.appendChild(QA.el("label", { for: "pickWords", class: "small", text: "Your words are written out on the stage, letter by letter. They stay on this device." }));
    body.appendChild(ta);
    body.appendChild(QA.el("div", { class: "choose-row", style: "margin-top:8px" }, [
      QA.el("button", { class: "btn", type: "button", text: "Put these words on the pad", onclick: function () {
        var t = tidyWords(ta.value);
        if (!t) { QA.toast("Type some words first."); return; }
        choose({ what: "words", text: t });
      } })
    ]));

    // beats
    body.appendChild(QA.el("h3", { text: "A beat" }));
    var beats = QA.el("div", { class: "choose-row" });
    Object.keys(BEATS).forEach(function (k) {
      beats.appendChild(QA.el("button", { class: "btn", type: "button", text: BEATS[k].name, onclick: function () { choose({ what: "beat", beat: k }); } }));
    });
    body.appendChild(beats);

    // the camera
    if (camOK) {
      body.appendChild(QA.el("h3", { text: "The camera" }));
      body.appendChild(QA.el("p", { class: "small soft", style: "margin:0 0 8px", text: "Shows what this device's camera sees, live, mixed with the rest. The camera is switched on only when you tap the pad, and off again when you stop it. Nothing it sees is saved or sent." }));
      body.appendChild(QA.el("div", { class: "choose-row" }, [
        QA.el("button", { class: "btn", type: "button", text: "Put the camera on the pad", onclick: function () { choose({ what: "camera" }); } })
      ]));
    }

    if (dlg.showModal) { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute("open", "");
  }
  $("pickCancel").addEventListener("click", closePick);
  dlg.addEventListener("close", function () { picking = null; });

  var pub = {};
  function published(folder) {
    if (!pub[folder]) {
      // AJ's published pieces, with any she has hidden left out (js/aj.js).
      pub[folder] = (QA.aj ? QA.aj.published(folder) : Promise.reject(new Error("none")))
        .then(function (list) {
          return list.filter(function (x) { return x && typeof x.file === "string" && OK_FILE.test(x.file); });
        }).catch(function () { return []; });
    }
    return pub[folder];
  }

  // ---------- shatter and rebuild ----------
  // The picture on the stage is cut into triangles. They fly apart, hang for a moment, and come back.
  var SH_OUT = 900, SH_HOLD = 1100, SH_BACK = 1000;
  function shatter() {
    if (shat) return;
    var cols = 8, rows = 6, r = QA.rng(Math.floor(Math.random() * 1e9)), pts = [], i, j, shards = [];
    for (j = 0; j <= rows; j++) {
      pts.push([]);
      for (i = 0; i <= cols; i++) {
        pts[j].push([
          i * W / cols + (i > 0 && i < cols ? (r() - 0.5) * W / cols * 0.6 : 0),
          j * H / rows + (j > 0 && j < rows ? (r() - 0.5) * H / rows * 0.6 : 0)
        ]);
      }
    }
    function shard(a, b, c) {
      var cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3;
      // Each piece is a hair bigger than its triangle, so no cracks show before it moves.
      function grow(q) { var dx = q[0] - cx, dy = q[1] - cy, d = Math.sqrt(dx * dx + dy * dy) || 1; return [q[0] + dx / d, q[1] + dy / d]; }
      shards.push({
        a: grow(a), b: grow(b), c: grow(c), cx: cx, cy: cy,
        ang: Math.atan2(cy - H / 2, cx - W / 2) + (r() - 0.5) * 0.9, dist: (0.08 + r() * 0.3) * W, rot: (r() - 0.5) * 2.6
      });
    }
    for (j = 0; j < rows; j++) for (i = 0; i < cols; i++) {
      var a = pts[j][i], b = pts[j][i + 1], c = pts[j + 1][i + 1], d = pts[j + 1][i];
      if (r() < 0.5) { shard(a, b, c); shard(a, c, d); } else { shard(a, b, d); shard(b, c, d); }
    }
    shat = { t: 0, shards: shards };
    $("shatterBtn").disabled = true;
  }
  function apart(t) {
    var u;
    if (t < SH_OUT) { u = 1 - t / SH_OUT; return 1 - u * u * u; }
    if (t < SH_OUT + SH_HOLD) return 1 + 0.05 * Math.sin((t - SH_OUT) / SH_HOLD * Math.PI);
    u = Math.min(1, (t - SH_OUT - SH_HOLD) / SH_BACK);
    return 1 - (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  }
  function drawShards(from) {
    var e = apart(shat.t), L = shat.shards;
    for (var i = 0; i < L.length; i++) {
      var s = L[i];
      out.save();
      out.translate(s.cx + Math.cos(s.ang) * s.dist * e, s.cy + Math.sin(s.ang) * s.dist * e);
      out.rotate(s.rot * e);
      out.translate(-s.cx, -s.cy);
      out.beginPath(); out.moveTo(s.a[0], s.a[1]); out.lineTo(s.b[0], s.b[1]); out.lineTo(s.c[0], s.c[1]); out.closePath(); out.clip();
      out.drawImage(from, 0, 0);
      out.restore();
    }
  }

  // ---------- the stage ----------
  function compose() {
    var i, layer;
    mx.setTransform(1, 0, 0, 1, 0, 0); mx.globalAlpha = 1;
    mx.clearRect(0, 0, W, H);
    for (layer = 0; layer < 4; layer++) {
      for (i = 0; i < pads.length; i++) {
        var p = pads[i];
        if (!p.item || p.level <= 0 || p.item.layer !== layer) continue;
        mx.globalAlpha = p.level;
        p.item.draw(mx, W, H, true);
        mx.setTransform(1, 0, 0, 1, 0, 0);
      }
    }
    mx.globalAlpha = 1;

    var from = mix;
    if (S.fx !== "plain") {
      from = pic;
      px.setTransform(1, 0, 0, 1, 0, 0); px.globalAlpha = 1;
      px.clearRect(0, 0, W, H);
      if (S.fx === "mirror") {
        // The left half, and the left half again the other way round.
        px.drawImage(mix, 0, 0, W / 2, H, 0, 0, W / 2, H);
        px.save(); px.translate(W, 0); px.scale(-1, 1);
        px.drawImage(mix, 0, 0, W / 2, H, 0, 0, W / 2, H);
        px.restore();
      } else {
        // One slice of the mix, cut from its middle, repeated all the way round, every other one flipped.
        var n = S.slices, a = Math.PI * 2 / n, R = Math.sqrt(W * W + H * H) / 2 + 2;
        for (i = 0; i < n; i++) {
          px.save();
          px.translate(W / 2, H / 2);
          if (i % 2) { px.rotate((i + 1) * a); px.scale(1, -1); } else px.rotate(i * a);
          px.beginPath(); px.moveTo(0, 0); px.arc(0, 0, R, -0.004, a + 0.004); px.closePath(); px.clip();
          px.rotate(-phase);
          px.drawImage(mix, -W / 2, -H / 2);
          px.restore();
        }
      }
    }

    out.setTransform(1, 0, 0, 1, 0, 0); out.globalAlpha = 1; out.globalCompositeOperation = "source-over";
    if (!paperSheet) paperSheet = QA.paperCanvas(W, H, S.paper);
    out.drawImage(paperSheet, 0, 0);
    if (shat) drawShards(from); else out.drawImage(from, 0, 0);
  }
  function face(p) {
    var c = p.face, x = c.getContext("2d");
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
    x.fillStyle = p.item ? p.item.bg : "#2a2c3a";
    x.fillRect(0, 0, c.width, c.height);
    if (!p.item) return;
    p.item.draw(x, c.width, c.height, false);
    x.setTransform(1, 0, 0, 1, 0, 0);
  }
  function frame(now) {
    var dt = Math.min(250, now - (lastT || now)), busy = false, live = [], i;
    lastT = now;
    for (i = 0; i < pads.length; i++) {
      var it = pads[i].item, moving = false;
      if (it) {
        if (it.tick && it.tick(dt)) moving = true;
        if (it.playing()) moving = true;
      }
      live.push(moving);
      if (moving) busy = true;
    }
    if (S.fx === "kaleido" && S.turn) { phase = (phase + dt / 40000 * Math.PI * 2) % (Math.PI * 2); busy = true; }
    if (shat) {
      shat.t += dt; busy = true;
      if (shat.t >= SH_OUT + SH_HOLD + SH_BACK) { shat = null; $("shatterBtn").disabled = false; }
    }
    if (busy || dirty) {
      compose();
      for (i = 0; i < pads.length; i++) if (dirty || live[i]) face(pads[i]);
      dirty = false;
    }
    requestAnimationFrame(frame);
  }

  // ---------- the effect bar ----------
  function showFx() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-fx]"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-fx") === S.fx ? "true" : "false");
    });
    $("slicesRow").hidden = $("turnRow").hidden = S.fx !== "kaleido";
    $("slices").value = String(S.slices); $("turn").checked = S.turn;
    $("stagePaper").value = S.paper; $("loop").checked = S.loop;
    dirty = true;
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-fx]"), function (b) {
    b.addEventListener("click", function () { S.fx = b.getAttribute("data-fx"); showFx(); keep(); });
  });
  $("slices").addEventListener("change", function (e) { S.slices = Number(e.target.value) || 8; dirty = true; keep(); });
  $("turn").addEventListener("change", function (e) { S.turn = e.target.checked; dirty = true; keep(); });
  $("loop").addEventListener("change", function (e) { S.loop = e.target.checked; keep(); });
  Object.keys(QA.PAPERS).forEach(function (k) { $("stagePaper").appendChild(QA.el("option", { value: k, text: QA.PAPERS[k].name })); });
  $("stagePaper").addEventListener("change", function (e) {
    S.paper = QA.PAPERS[e.target.value] ? e.target.value : "cream";
    if (paperSheet) paperSheet.width = 0;
    paperSheet = null; dirty = true; keep();
  });
  $("shatterBtn").addEventListener("click", shatter);
  $("stopAll").addEventListener("click", stopAll);
  $("pngBtn").addEventListener("click", function () {
    compose();
    stage.toBlob(function (b) { if (b) QA.download("pad-stage.png", b); }, "image/png");
  });
  document.addEventListener("keydown", function (e) {
    var tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "select" || tag === "textarea" || e.ctrlKey || e.metaKey || e.altKey || dlg.open) return;
    var n = "1234".indexOf(e.key);
    if (n !== -1 && e.key.length === 1) { e.preventDefault(); toggle(pads[n]); }
    else if (e.key === "s" || e.key === "S") shatter();
  });
  // A tab that is put away goes quiet and stops drawing, so nothing races ahead while nobody is watching.
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) { lastT = 0; return; }
    stopAll();
  });
  window.addEventListener("pagehide", stopAll);                  // leaving the page switches the camera and the beat off

  // ---------- start ----------
  for (var i = 0; i < 4; i++) pads.push(makePad(i));
  pads.forEach(label);
  var old = kept();
  if (old) {
    if (["plain", "mirror", "kaleido"].indexOf(old.fx) !== -1) S.fx = old.fx;
    if ([6, 8, 12, 16].indexOf(old.slices) !== -1) S.slices = old.slices;
    S.turn = !!old.turn; S.loop = old.loop !== false;
    if (QA.PAPERS[old.paper]) S.paper = old.paper;
  }
  showFx();
  requestAnimationFrame(frame);

  if (old && Array.isArray(old.pads)) {
    old.pads.slice(0, 4).forEach(function (o, k) {
      if (!o || typeof o !== "object") return;
      var p = pads[k];
      p.level = Math.max(0, Math.min(1, Number(o.level))); if (!(p.level >= 0)) p.level = 1;
      p.speed = Math.max(0, Math.min(6, Math.round(Number(o.speed)) || 0));
      p.levelIn.value = String(Math.round(p.level * 100)); p.speedIn.value = String(p.speed);
      fill(p, o, true);
    });
  } else {
    // A first visit: AJ's newest pieces go on the pads, or the example egg if she has none up yet.
    published("art").then(function (list) {
      if (!list.length) return fill(pads[0], { what: "draw", kind: "demo", ref: "" }, true);
      return Promise.all(list.slice(0, 4).map(function (piece, k) { return fill(pads[k], { what: "draw", kind: "art", ref: piece.file }, true); }));
    }).then(keep);
  }
})();
