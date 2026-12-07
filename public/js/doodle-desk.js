/* QriousArt doodle desk: draw tiny doodles, keep them on this device, use them in the doodle brush. */
(function () {
  "use strict";
  var QA = window.QA, DD = QA.doodles;
  function $(id) { return document.getElementById(id); }
  if (!QA.isOn("doodles")) { location.replace("index.html"); return; }

  QA.mountSettings($("settingsBox"));

  var pad = $("pad"), ctx = pad.getContext("2d");
  var PAPER = "#fbfbf8", INK = "#2b2b33";
  var lines = [], live = null, width = 44, editing = null, dirty = false;

  DD.EGG.forEach(function (name, i) { $("fEgg").appendChild(QA.el("option", { value: String(i), text: name })); });

  // ---------- drawing ----------
  function ghost() {
    // The stage of the egg before this one, drawn faintly so the next stage lines up with it.
    var v = $("fEgg").value;
    if (v === "" || Number(v) < 1) return null;
    var want = Number(v) - 1, list = DD.mine(), found = null;
    list.forEach(function (d) { if (d.egg === want && (!editing || d.id !== editing)) found = d; });
    return found;
  }
  function paint() {
    var w = pad.width;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, w, w);
    // a soft frame so the edge of the doodle's square can be seen
    ctx.strokeStyle = "rgba(43,75,216,.18)"; ctx.lineWidth = 2;
    ctx.strokeRect(w * 0.05, w * 0.05, w * 0.9, w * 0.9);
    var g = ghost();
    if (g) { ctx.strokeStyle = "rgba(43,75,216,.28)"; QA.drawDoodle(ctx, g, w / 2, w / 2, w, 0, false); }
    ctx.strokeStyle = INK;
    QA.drawDoodle(ctx, { lines: live ? lines.concat([live]) : lines }, w / 2, w / 2, w, 0, false);
    $("undoBtn").disabled = !lines.length; $("clearBtn").disabled = !lines.length;
  }
  function at(e) {
    var r = pad.getBoundingClientRect();
    return [
      Math.max(0, Math.min(1000, Math.round((e.clientX - r.left) / r.width * 1000))),
      Math.max(0, Math.min(1000, Math.round((e.clientY - r.top) / r.height * 1000)))
    ];
  }
  pad.addEventListener("pointerdown", function (e) {
    if (live || (e.pointerType === "mouse" && e.button !== 0)) return;
    if (lines.length >= DD.MAX_LINES) { QA.toast("That is a lot of lines for a tiny doodle. Wipe some, or save and start another."); return; }
    var p = at(e);
    live = { w: width, p: [p[0], p[1]], id: e.pointerId };
    try { pad.setPointerCapture(e.pointerId); } catch (err) {}
    e.preventDefault(); paint();
  });
  pad.addEventListener("pointermove", function (e) {
    if (!live || live.id !== e.pointerId) return;
    var list = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
    if (!list || !list.length) list = [e];
    for (var i = 0; i < list.length; i++) {
      var p = at(list[i]), n = live.p.length, dx = p[0] - live.p[n - 2], dy = p[1] - live.p[n - 1];
      if (dx * dx + dy * dy < 49 || n >= DD.MAX_POINTS * 2) continue;
      live.p.push(p[0], p[1]);
    }
    paint();
  });
  function lift(e, keep) {
    if (!live || live.id !== e.pointerId) return;
    var L = live; live = null;
    if (keep) { lines.push({ w: L.w, p: L.p }); dirty = true; }
    paint();
  }
  pad.addEventListener("pointerup", function (e) { lift(e, true); });
  pad.addEventListener("pointercancel", function (e) { lift(e, false); });

  Array.prototype.forEach.call(document.querySelectorAll(".seg [data-w]"), function (b) {
    b.addEventListener("click", function () {
      width = Number(b.getAttribute("data-w"));
      Array.prototype.forEach.call(document.querySelectorAll(".seg [data-w]"), function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
    });
  });
  $("undoBtn").addEventListener("click", function () { if (lines.length) { lines.pop(); dirty = true; paint(); } });
  $("clearBtn").addEventListener("click", function () { if (lines.length) { lines = []; dirty = true; paint(); } });
  $("fEgg").addEventListener("change", function () {
    // A stage of the egg is not usually wanted in the brush, so the tick comes off. It can be put back.
    if ($("fEgg").value !== "") $("fBrush").checked = false;
    dirty = true; paint();
  });
  ["fName", "fBrush"].forEach(function (id) { $(id).addEventListener("input", function () { dirty = true; }); });
  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && (e.target.tagName || "").toLowerCase() !== "input") { e.preventDefault(); $("undoBtn").click(); }
  });

  // ---------- keeping ----------
  function startNew() {
    lines = []; live = null; editing = null; dirty = false;
    $("fName").value = ""; $("fBrush").checked = true; $("fEgg").value = "";
    $("formHead").textContent = "A new doodle"; $("saveBtn").textContent = "Save doodle";
    paint();
  }
  function openDoodle(d) {
    lines = d.lines.map(function (L) { return { w: L.w, p: L.p.slice() }; });
    live = null; editing = d.id; dirty = false;
    $("fName").value = d.name; $("fBrush").checked = d.brush; $("fEgg").value = d.egg == null ? "" : String(d.egg);
    $("formHead").textContent = "Changing a doodle"; $("saveBtn").textContent = "Save changes";
    paint();
    pad.scrollIntoView({ block: "center" });
  }
  $("form").addEventListener("submit", function (e) {
    e.preventDefault();
    if (!lines.length) { QA.toast("Draw something first."); return; }
    var list = DD.mine();
    var egg = $("fEgg").value === "" ? null : Number($("fEgg").value);
    // A changed doodle gets a new id, so drawings that used the old one stay as they were.
    var d = DD.clean({ id: DD.newId(), name: $("fName").value || (egg != null ? DD.EGG[egg] : "Doodle"), brush: $("fBrush").checked, egg: egg, lines: lines });
    if (!d) { QA.toast("Draw something first."); return; }
    var at = -1;
    list.forEach(function (o, i) { if (o.id === editing) at = i; });
    if (at === -1 && list.length >= DD.MAX) { QA.toast("This device holds " + DD.MAX + " doodles. Delete one to make room."); return; }
    // Only one doodle can be each stage of the egg: the newest one wins.
    if (egg != null) list.forEach(function (o, i) { if (o.egg === egg && i !== at) o.egg = null; });
    if (at === -1) list.unshift(d); else list[at] = d;
    if (!DD.saveMine(list)) { QA.toast("This browser won't save doodles here. Use Download my doodles to keep them."); return; }
    QA.toast(at === -1 ? "Doodle saved on this device." : "Changes saved.");
    buildMine();
    startNew();
  });
  var newArmed = false;
  $("newBtn").addEventListener("click", function () {
    var b = $("newBtn");
    if (dirty && lines.length && !newArmed) {
      newArmed = true; b.textContent = "Really? This one isn't saved"; b.classList.add("danger");
      setTimeout(function () { newArmed = false; b.textContent = "New doodle"; b.classList.remove("danger"); }, 4000);
      return;
    }
    newArmed = false; b.textContent = "New doodle"; b.classList.remove("danger");
    startNew();
  });

  $("dlBtn").addEventListener("click", function () {
    var list = DD.mine();
    if (!list.length) { QA.toast("Save a doodle first."); return; }
    QA.download("my-doodles.qriousdoodles.json", DD.toBlob(list));
  });
  $("importFile").addEventListener("change", function (e) {
    var f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    f.text().then(function (txt) {
      var j = JSON.parse(txt);
      if (!DD.isFile(j)) throw new Error("not doodles");
      var mine = DD.mine(), have = {}, added = 0;
      mine.forEach(function (d) { have[d.id] = true; });
      DD.cleanList(j.doodles, 60).forEach(function (d) {
        if (have[d.id] || mine.length >= DD.MAX) return;
        if (d.egg != null && mine.some(function (o) { return o.egg === d.egg; })) d.egg = null;
        mine.push(d); have[d.id] = true; added++;
      });
      if (!DD.saveMine(mine)) throw new Error("full");
      QA.toast(added ? added + (added === 1 ? " doodle added." : " doodles added.") : "Those doodles are already here.");
      buildMine(); paint();
    }).catch(function () { QA.toast("That file isn't a QriousArt doodles file."); });
  });

  // ---------- the lists ----------
  function card(d, acts) {
    var c = QA.el("canvas", { width: 240, height: 240 });
    DD.paint(c, d, INK, PAPER);
    var bits = [];
    if (d.egg != null) bits.push(DD.EGG[d.egg]);
    if (d.brush) bits.push("in the brush");
    return QA.el("div", { class: "piece" }, [
      QA.el("div", { class: "thumb square" }, [c]),
      QA.el("div", { class: "meta" }, [
        QA.el("div", { class: "name", text: d.name || "Doodle" }),
        QA.el("div", { class: "when", text: bits.join(" · ") }),
        acts && acts.length ? QA.el("div", { class: "acts" }, acts) : null
      ])
    ]);
  }
  function buildMine() {
    var box = $("mine"), list = DD.mine();
    box.textContent = "";
    $("mineCount").textContent = list.length ? list.length + " of " + DD.MAX + ", saved on this device only." : "Saved on this device only.";
    if (!list.length) {
      box.appendChild(QA.el("p", { class: "empty", text: "Nothing here yet. Draw a doodle above and save it. Until then the doodle brush uses a few starter doodles." }));
      return;
    }
    list.forEach(function (d) {
      var del = QA.el("button", { class: "btn small", type: "button", text: "Delete" }), armed = false;
      del.addEventListener("click", function () {
        if (!armed) {
          armed = true; del.textContent = "Really delete?"; del.classList.add("danger");
          setTimeout(function () { armed = false; del.textContent = "Delete"; del.classList.remove("danger"); }, 4000);
          return;
        }
        DD.saveMine(DD.mine().filter(function (o) { return o.id !== d.id; }));
        if (editing === d.id) startNew();
        buildMine(); paint();
      });
      box.appendChild(card(d, [
        QA.el("button", { class: "btn small", type: "button", text: "Change", onclick: function () { openDoodle(d); } }),
        del
      ]));
    });
  }
  function buildAJ() {
    DD.published().then(function (list) {
      var box = $("aj");
      box.textContent = "";
      if (list.length) {
        $("ajNote").textContent = "Drawn by AJ. They are in everyone's doodle brush.";
        list.forEach(function (d) { box.appendChild(card(d, null)); });
      } else {
        $("ajNote").textContent = "AJ's own doodles are on their way. Until then, these starter doodles were made by code.";
        DD.starters.forEach(function (d) { box.appendChild(card(d, null)); });
      }
    });
  }

  window.addEventListener("beforeunload", function (e) { if (dirty && lines.length) { e.preventDefault(); e.returnValue = ""; } });

  startNew(); buildMine(); buildAJ();
})();
