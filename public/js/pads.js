/* QriousArt pad stage: four pads, each replaying a drawing, mixed on one stage.
 *
 * Every pad runs a replay that keeps time but draws nothing itself (a Player with no canvas, engine.js).
 * Each frame the stage lays the four drawings over one sheet of paper, each at its pad's strength, and then
 * the effect (plain, mirror or kaleidoscope) is made from that mix. Nothing is recorded or sent anywhere.
 * The set-up (which drawings, strengths, speeds, the effect) is remembered in "qa-pads" on this device.
 */
(function () {
  "use strict";
  var QA = window.QA;
  function $(id) { return document.getElementById(id); }
  if (!QA.isOn("pads")) { location.replace("index.html"); return; }

  QA.mountSettings($("settingsBox"));

  var stage = $("stage"), W = stage.width, H = stage.height, out = stage.getContext("2d");
  var mix = QA.el("canvas", { width: W, height: H }), mx = mix.getContext("2d");
  var S = { fx: "plain", slices: 8, turn: false, paper: "cream", loop: true };
  var paperSheet = null, phase = 0, dirty = true, lastT = 0, picking = null;
  var pads = [];

  // ---------- remembering the set-up ----------
  function keep() {
    var o = { fx: S.fx, slices: S.slices, turn: S.turn, paper: S.paper, loop: S.loop };
    o.pads = pads.map(function (p) { return p.src ? { kind: p.src.kind, ref: p.src.ref, level: p.level, speed: p.speed } : null; });
    try { localStorage.setItem("qa-pads", JSON.stringify(o)); } catch (e) {}
  }
  function kept() {
    try { var o = JSON.parse(localStorage.getItem("qa-pads") || "null"); return o && typeof o === "object" ? o : null; } catch (e) { return null; }
  }

  // ---------- one pad ----------
  function speedText(n) { var sp = Math.pow(2, n); return sp === 1 ? "Real speed" : sp + " times"; }
  function makePad(i) {
    var p = { i: i, src: null, doc: null, player: null, level: 1, speed: 3, on: false, timer: 0 };
    p.face = QA.el("canvas", { width: 320, height: 240 });
    p.state = QA.el("span", { class: "pad-state", text: "Empty" });
    p.btn = QA.el("button", { class: "pad-face", type: "button", "aria-pressed": "false" }, [
      p.face, QA.el("span", { class: "pad-num", text: String(i + 1) }), p.state
    ]);
    p.btn.addEventListener("click", function () { toggle(p); });
    p.name = QA.el("div", { class: "name", text: "Nothing on this pad yet" });
    var lv = "pad-level-" + i, sp = "pad-speed-" + i;
    p.levelIn = QA.el("input", { id: lv, type: "range", min: 0, max: 100, value: 100 });
    p.levelIn.addEventListener("input", function () { p.level = Number(p.levelIn.value) / 100; dirty = true; keep(); });
    p.speedIn = QA.el("input", { id: sp, type: "range", min: 0, max: 6, step: 1, value: 3 });
    p.speedOut = QA.el("output", { for: sp, text: speedText(3) });
    p.speedIn.addEventListener("input", function () {
      p.speed = Number(p.speedIn.value); p.speedOut.textContent = speedText(p.speed);
      if (p.player) p.player.setSpeed(Math.pow(2, p.speed));
      keep();
    });
    p.again = QA.el("button", { class: "btn small", type: "button", text: "From the start", disabled: true,
      onclick: function () { if (!p.player) return; clearTimeout(p.timer); p.player.seek(0); if (p.on) p.player.play(); dirty = true; label(p); } });
    p.clear = QA.el("button", { class: "btn small", type: "button", text: "Empty the pad", disabled: true,
      onclick: function () { empty(p); keep(); } });
    p.box = QA.el("div", { class: "pad" }, [
      p.btn, p.name,
      QA.el("label", { for: lv }, ["Strength ", p.levelIn]),
      QA.el("label", { for: sp }, ["Speed ", p.speedIn, p.speedOut]),
      QA.el("div", { class: "acts" }, [
        QA.el("button", { class: "btn small", type: "button", text: "Choose a drawing", onclick: function () { pick(p); } }),
        p.again, p.clear
      ])
    ]);
    $("pads").appendChild(p.box);
    return p;
  }
  function label(p) {
    var t = "Empty";
    if (p.player) t = p.player.playing ? "Drawing" : (p.player.ended ? "Finished" : (p.player.clock > 0 ? "Paused" : "Tap to play"));
    p.state.textContent = t;
    p.btn.setAttribute("aria-pressed", p.player && p.player.playing ? "true" : "false");
    p.btn.setAttribute("aria-label", "Pad " + (p.i + 1) + ": " + (p.doc ? (p.doc.title || "Untitled") + ". " + t + "." : "empty. Choose a drawing."));
    p.box.classList.toggle("on", !!(p.player && p.player.playing));
    p.again.disabled = p.clear.disabled = !p.player;
  }
  function empty(p) {
    clearTimeout(p.timer);
    if (p.player) { p.player.pause(); p.player.P.free(); }
    p.player = null; p.doc = null; p.src = null; p.on = false;
    p.name.textContent = "Nothing on this pad yet";
    dirty = true; label(p);
  }
  function load(p, src, quiet) {
    return QA.steps.load(src).then(function (d) {
      empty(p);
      p.src = src; p.doc = d;
      p.player = new QA.Player(d, null, {
        skip: true, speed: Math.pow(2, p.speed), sound: false,
        onend: function () {
          if (S.loop && p.on) {
            p.timer = setTimeout(function () { if (p.on && p.player) { p.player.seek(0); p.player.play(); label(p); } }, 1500);
          } else p.on = false;
          dirty = true; label(p);
        }
      });
      p.name.textContent = d.title || "Untitled drawing";
      dirty = true; label(p);
    }, function () {
      if (!quiet) QA.toast("That drawing couldn't be opened.");
    });
  }
  function toggle(p) {
    if (!p.player) { pick(p); return; }
    clearTimeout(p.timer);
    if (p.player.playing) { p.player.pause(); p.on = false; }
    else { p.on = true; p.player.play(); }
    dirty = true; label(p);
  }

  // ---------- choosing a drawing for a pad ----------
  var dlg = $("pickDlg");
  function closePick() { picking = null; if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); }
  function choose(src) {
    var p = picking;
    closePick();
    if (p) load(p, src).then(keep);
  }
  function pick(p) {
    picking = p;
    $("pickH").textContent = "Choose a drawing for pad " + (p.i + 1);
    var body = $("pickBody");
    body.textContent = "";
    var mine = QA.el("div", { class: "grid pick-grid" }), ajs = QA.el("div", { class: "choose-row" });
    body.appendChild(QA.el("h3", { text: "My sketchbook" }));
    body.appendChild(mine);
    body.appendChild(QA.el("h3", { text: "AJ's gallery" }));
    body.appendChild(ajs);
    body.appendChild(QA.el("h3", { text: "The example" }));
    body.appendChild(QA.el("div", { class: "choose-row" }, [
      QA.el("button", { class: "btn", type: "button", text: "An egg in the light", onclick: function () { choose({ kind: "demo", ref: "" }); } })
    ]));
    QA.store.list().then(function (list) {
      if (!list.length) { mine.appendChild(QA.el("p", { class: "empty", text: "Nothing in your sketchbook yet. Draw something in the studio and it will be here." })); return; }
      list.forEach(function (m) {
        var b = QA.el("button", { class: "piece pick", type: "button", onclick: function () { choose({ kind: "local", ref: m.id }); } }, [
          QA.el("span", { class: "thumb" }, [m.thumb && /^data:image\//.test(m.thumb) ? QA.el("img", { src: m.thumb, alt: "" }) : null]),
          QA.el("span", { class: "name", text: m.title || "Untitled" })
        ]);
        mine.appendChild(b);
      });
    }, function () { mine.appendChild(QA.el("p", { class: "empty", text: "This browser won't let QriousArt read its saved drawings." })); });
    published().then(function (list) {
      if (!list.length) { ajs.appendChild(QA.el("span", { class: "soft", text: "AJ's first pieces are on their way." })); return; }
      list.forEach(function (piece) {
        ajs.appendChild(QA.el("button", { class: "btn", type: "button", text: piece.title || "Untitled",
          onclick: function () { choose({ kind: "art", ref: piece.file }); } }));
      });
    });
    if (dlg.showModal) { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute("open", "");
  }
  $("pickCancel").addEventListener("click", closePick);
  dlg.addEventListener("close", function () { picking = null; });

  var pub = null;
  function published() {
    if (!pub) {
      pub = fetch("art/index.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error("none"); return r.json(); })
        .then(function (j) {
          return (j && Array.isArray(j.pieces) ? j.pieces : []).filter(function (x) { return x && typeof x.file === "string" && /^[a-z0-9][a-z0-9._-]*\.json$/i.test(x.file); });
        }).catch(function () { return []; });
    }
    return pub;
  }

  // ---------- the stage ----------
  function place(doc, w, h) {
    var s = Math.min(w / doc.w, h / doc.h);
    return { s: s, x: (w - doc.w * s) / 2, y: (h - doc.h * s) / 2 };
  }
  function compose() {
    var i, f;
    mx.setTransform(1, 0, 0, 1, 0, 0); mx.globalAlpha = 1;
    mx.clearRect(0, 0, W, H);
    for (i = 0; i < pads.length; i++) {
      var p = pads[i];
      if (!p.player || p.level <= 0) continue;
      f = place(p.doc, W, H);
      mx.setTransform(f.s, 0, 0, f.s, f.x, f.y);
      mx.globalAlpha = p.level;
      p.player.P.drawInk(mx);
    }
    out.setTransform(1, 0, 0, 1, 0, 0); out.globalAlpha = 1; out.globalCompositeOperation = "source-over";
    if (!paperSheet) paperSheet = QA.paperCanvas(W, H, S.paper);
    out.drawImage(paperSheet, 0, 0);
    if (S.fx === "mirror") {
      // The left half, and the left half again the other way round.
      out.drawImage(mix, 0, 0, W / 2, H, 0, 0, W / 2, H);
      out.save(); out.translate(W, 0); out.scale(-1, 1);
      out.drawImage(mix, 0, 0, W / 2, H, 0, 0, W / 2, H);
      out.restore();
    } else if (S.fx === "kaleido") {
      // One slice of the mix, cut from its middle, repeated all the way round, every other one flipped.
      var n = S.slices, a = Math.PI * 2 / n, R = Math.sqrt(W * W + H * H) / 2 + 2;
      for (i = 0; i < n; i++) {
        out.save();
        out.translate(W / 2, H / 2);
        if (i % 2) { out.rotate((i + 1) * a); out.scale(1, -1); } else out.rotate(i * a);
        out.beginPath(); out.moveTo(0, 0); out.arc(0, 0, R, -0.004, a + 0.004); out.closePath(); out.clip();
        out.rotate(-phase);
        out.drawImage(mix, -W / 2, -H / 2);
        out.restore();
      }
    } else out.drawImage(mix, 0, 0);
  }
  function face(p) {
    var c = p.face, x = c.getContext("2d");
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
    x.fillStyle = p.doc ? (QA.PAPERS[p.doc.paper] || QA.PAPERS.white).color : "#2a2c3a";
    x.fillRect(0, 0, c.width, c.height);
    if (!p.player) return;
    var f = place(p.doc, c.width, c.height);
    x.setTransform(f.s, 0, 0, f.s, f.x, f.y);
    p.player.P.drawInk(x);
  }
  function frame(now) {
    var dt = Math.min(250, now - (lastT || now)), busy = false, i;
    lastT = now;
    for (i = 0; i < pads.length; i++) if (pads[i].player && pads[i].player.playing) busy = true;
    if (S.fx === "kaleido" && S.turn) { phase = (phase + dt / 40000 * Math.PI * 2) % (Math.PI * 2); busy = true; }
    if (busy || dirty) {
      compose();
      for (i = 0; i < pads.length; i++) if (dirty || (pads[i].player && pads[i].player.playing)) face(pads[i]);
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
  $("stopAll").addEventListener("click", function () {
    pads.forEach(function (p) { clearTimeout(p.timer); if (p.player) p.player.pause(); p.on = false; label(p); });
    dirty = true;
  });
  $("pngBtn").addEventListener("click", function () {
    compose();
    stage.toBlob(function (b) { if (b) QA.download("pad-stage.png", b); }, "image/png");
  });
  document.addEventListener("keydown", function (e) {
    var tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "select" || tag === "textarea" || e.ctrlKey || e.metaKey || e.altKey || dlg.open) return;
    var n = "1234".indexOf(e.key);
    if (n !== -1 && e.key.length === 1) { e.preventDefault(); toggle(pads[n]); }
  });
  // A tab that is put away stops drawing, so nothing races ahead while nobody is watching.
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) { lastT = 0; return; }
    pads.forEach(function (p) { clearTimeout(p.timer); if (p.player && p.player.playing) { p.player.pause(); p.on = false; label(p); } });
  });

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
      if (!o || ["demo", "art", "local"].indexOf(o.kind) === -1) return;
      var p = pads[k];
      p.level = Math.max(0, Math.min(1, Number(o.level))); if (!(p.level >= 0)) p.level = 1;
      p.speed = Math.max(0, Math.min(6, Math.round(Number(o.speed)) || 0));
      p.levelIn.value = String(Math.round(p.level * 100)); p.speedIn.value = String(p.speed); p.speedOut.textContent = speedText(p.speed);
      load(p, { kind: o.kind, ref: String(o.ref || "") }, true);
    });
  } else {
    // A first visit: AJ's newest pieces go on the pads, or the example egg if she has none up yet.
    published().then(function (list) {
      if (!list.length) return load(pads[0], { kind: "demo", ref: "" }, true);
      return Promise.all(list.slice(0, 4).map(function (piece, k) { return load(pads[k], { kind: "art", ref: piece.file }, true); }));
    }).then(keep);
  }
})();
