/* QriousArt step card maker: adjust the cuts in a drawing on this device and caption each step. */
(function () {
  "use strict";
  var QA = window.QA, ST = QA.steps;
  function $(id) { return document.getElementById(id); }
  if (!QA.isOn("lessons")) { location.replace("index.html"); return; }

  QA.mountSettings($("settingsBox"));
  var id = new URLSearchParams(location.search).get("local");
  var doc = null, meta = null, steps = [], S = [], saveTimer = 0, drawTimer = 0;

  function fail(msg) {
    $("cards").textContent = "";
    $("cards").appendChild(QA.el("p", { class: "empty", text: msg }));
  }
  function state(msg) { $("sState").textContent = msg; }

  // ---------- saving ----------
  function save() {
    clearTimeout(saveTimer);
    doc.steps = steps.map(function (s) { return { at: s.at, cap: s.cap }; });
    doc.steps = ST.clean(doc);
    doc.updated = Date.now();
    var m = meta || { id: doc.id, title: doc.title || "", created: doc.created, w: doc.w, h: doc.h, strokes: S.length, thumb: "", finished: false };
    m.updated = doc.updated;
    return QA.store.save(doc, m).then(function () { state("Saved on this device."); },
      function () { state("Couldn't save on this device. Download the drawing file to keep your step cards."); });
  }
  function changed() { state("Saving."); clearTimeout(saveTimer); saveTimer = setTimeout(save, 500); }

  // ---------- moving the cuts ----------
  function pos(at) { for (var i = 0; i < S.length; i++) if (S[i].i >= at) return i; return S.length; }
  function join(k) {
    if (k < 1) return;
    if (!steps[k - 1].cap) steps[k - 1].cap = steps[k].cap;
    steps.splice(k, 1);
    build(); changed();
  }
  function cut(k) {
    if (steps.length >= ST.MAX) { QA.toast("A drawing can have up to " + ST.MAX + " steps."); return; }
    var a = pos(steps[k].at), b = k + 1 < steps.length ? pos(steps[k + 1].at) : S.length;
    if (b - a < 2) return;
    // Cut at the longest pause inside the step, or in the middle if there was no real pause.
    var best = a + 1, i;
    for (i = a + 2; i < b; i++) if (S[i].gap > S[best].gap) best = i;
    if (S[best].gap < 2000) best = a + Math.round((b - a) / 2);
    steps.splice(k + 1, 0, { at: S[best].i, cap: "" });
    build(); changed();
  }
  // Moves the end of step k by one stroke: -1 ends it a stroke sooner, 1 a stroke later.
  function nudge(k, by) {
    if (k + 1 >= steps.length) return;
    var a = pos(steps[k].at), p = pos(steps[k + 1].at), end = k + 2 < steps.length ? pos(steps[k + 2].at) : S.length;
    var np = p + by;
    if (np <= a || np >= end) return;
    steps[k + 1].at = S[np].i;
    build(); changed();
  }

  // ---------- the cards ----------
  function build() {
    var box = $("cards"), R = ST.ranges(doc, steps), thumbs = [];
    box.textContent = "";
    steps.forEach(function (s, k) {
      var c = QA.el("canvas", { width: 8, height: 6 }), capId = "cap-" + k;
      var thumb = QA.el("div", { class: "thumb" }, [c]);
      thumb.style.aspectRatio = doc.w + " / " + doc.h;
      thumbs.push(c);
      var a = pos(s.at), p = k + 1 < steps.length ? pos(steps[k + 1].at) : S.length;
      var end = k + 2 < steps.length ? pos(steps[k + 2].at) : S.length;
      var ta = QA.el("textarea", { id: capId, maxlength: ST.CAP, rows: 3, placeholder: "What to do in this step" });
      ta.value = s.cap;
      ta.addEventListener("input", function () { s.cap = ta.value; changed(); });
      var last = k + 1 >= steps.length;
      box.appendChild(QA.el("div", { class: "piece step-card" }, [
        thumb,
        QA.el("div", { class: "meta" }, [
          QA.el("div", { class: "name", text: "Step " + (k + 1) }),
          QA.el("div", { class: "when", text: R[k].strokes + (R[k].strokes === 1 ? " stroke" : " strokes") }),
          QA.el("label", { for: capId, class: "small", text: "Words for this step" }),
          ta,
          QA.el("div", { class: "acts" }, [
            k > 0 ? QA.el("button", { class: "btn small", type: "button", text: "Join with the step before", onclick: function () { join(k); } }) : null,
            QA.el("button", { class: "btn small", type: "button", text: "Cut in two", disabled: p - a < 2, onclick: function () { cut(k); } }),
            last ? null : QA.el("button", { class: "btn small", type: "button", text: "End a stroke sooner", disabled: p - 1 <= a, onclick: function () { nudge(k, -1); } }),
            last ? null : QA.el("button", { class: "btn small", type: "button", text: "End a stroke later", disabled: p + 1 >= end, onclick: function () { nudge(k, 1); } })
          ])
        ])
      ]));
    });
    // Pictures after the buttons, so a quick run of taps is not held up by drawing.
    clearTimeout(drawTimer);
    var list = steps.slice();
    drawTimer = setTimeout(function () {
      ST.pictures(doc, list, 480, function (k, pic) {
        var c = thumbs[k];
        if (c) { c.width = pic.width; c.height = pic.height; c.getContext("2d").drawImage(pic, 0, 0); }
        pic.width = 0;
      });
    }, 120);
  }

  // ---------- start ----------
  function start(d, m) {
    if (!QA.isDoc(d)) { fail("That drawing can't be found on this device. Open it from My sketchbook on the front page."); return; }
    doc = d; meta = m || null; S = ST.strokes(d);
    if (!S.length) { fail("There is nothing drawn in this one yet. Draw it first, then come back for its step cards."); return; }
    var got = ST.of(d);
    steps = got.steps;
    document.title = "Step cards: " + (d.title || "Untitled drawing") + " · QriousArt";
    $("sLead").textContent = "“" + (d.title || "Untitled drawing") + "”, cut into steps. Join steps, cut one in two, move where a step ends, and say in a few words what to do. Then anyone can draw along.";
    $("sActs").hidden = false;
    $("seeBtn").href = "lesson.html?local=" + encodeURIComponent(d.id);
    state(got.saved ? "" : "These are the site's own cuts. They are saved when you change something.");
    build();
  }

  $("seeBtn").addEventListener("click", function (e) {
    if (!doc) return;
    e.preventDefault();
    var go = $("seeBtn").href;
    save().then(function () { location.href = go; });
  });
  $("fileBtn").addEventListener("click", function () {
    if (!doc) return;
    save().then(function () {
      QA.download(QA.slug(doc.title) + ".qriousart.json", new Blob([JSON.stringify(doc)], { type: "application/json" }));
    });
  });
  var armed = false;
  $("againBtn").addEventListener("click", function () {
    if (!doc) return;
    var b = $("againBtn");
    if (!armed) {
      armed = true; b.textContent = "Really? Your words will go"; b.classList.add("danger");
      setTimeout(function () { armed = false; b.textContent = "Let the site cut it again"; b.classList.remove("danger"); }, 4000);
      return;
    }
    armed = false; b.textContent = "Let the site cut it again"; b.classList.remove("danger");
    steps = ST.auto(doc);
    build(); changed();
  });
  document.addEventListener("visibilitychange", function () { if (document.hidden && doc && saveTimer) save(); });

  if (!id) { fail("Choose a drawing first: on the front page, in My sketchbook, press Step cards on one of your drawings."); return; }
  Promise.all([QA.store.get(id), QA.store.list()]).then(function (r) {
    var m = null;
    (r[1] || []).forEach(function (x) { if (x.id === id) m = x; });
    start(r[0], m);
  }, function () { fail("This browser won't let QriousArt read its saved drawings."); });
})();
