/* QriousArt step card maker: adjust the cuts in a drawing on this device and caption each step. */
(function () {
  "use strict";
  var QA = window.QA, ST = QA.steps;
  function $(id) { return document.getElementById(id); }
  if (!QA.isOn("lessons")) { location.replace("index.html"); return; }

  QA.mountSettings($("settingsBox"));
  var id = new URLSearchParams(location.search).get("local");
  var doc = null, meta = null, steps = [], S = [], saveTimer = 0, drawTimer = 0, drawOff = null, mine = false;
  // Choosing the steps herself (24 Dec 2026, the switch `choosesteps`; Clive: "have this automatic breakdown but
  // also have a button that says select steps ... slide through the replay and click generate step at each point").
  // With it on, a step may end before any mark (a stroke, a fill, a moved layer), not only before a stroke.
  var CHOOSE = QA.isOn("choosesteps");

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
  function changed() { mine = true; state("Saving."); clearTimeout(saveTimer); saveTimer = setTimeout(save, 500); }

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
          QA.el("div", { class: "when", text: (CHOOSE ? p - a : R[k].strokes) + ((CHOOSE ? p - a : R[k].strokes) === 1 ? " stroke" : " strokes") }),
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
    if (drawOff) { drawOff(); drawOff = null; }
    var list = steps.slice();
    drawTimer = setTimeout(function () {
      function each(k, pic) {
        var c = thumbs[k];
        if (c) { c.width = pic.width; c.height = pic.height; c.getContext("2d").drawImage(pic, 0, 0); }
        pic.width = 0;
      }
      // While she chooses, the pictures are drawn a little at a time, so the next press is answered at once.
      if (CHOOSE && ST.picturesSlow) drawOff = ST.picturesSlow(doc, list, 480, each, function () { drawOff = null; });
      else ST.pictures(doc, list, 480, each);
    }, 120);
    if (CH.open) chSay();
  }

  // ---------- choosing the steps herself ----------
  // n: how many marks are drawn where the slider stands (a mark that has begun counts: a step ends on a whole
  // stroke). A step made here ends before mark n, so its `at` is that mark's place in the log, as every cut is.
  var CH = { open: false, pl: null, tl: null, n: 0, hist: [], old: null, to: -1, raf: 0, armed: false };
  function chEnd(n) { if (n <= 0) return 0; var e = CH.tl[S[n - 1].i]; return e.ts + e.dur; }
  function chCount(T) {
    var lo = 0, hi = S.length, m;
    while (lo < hi) { m = (lo + hi) >> 1; if (CH.tl[S[m].i].ts <= T) lo = m + 1; else hi = m; }
    return lo;
  }
  function chAt() { return CH.n > 0 && CH.n < S.length ? S[CH.n].i : -1; }
  function hasCut(at) { for (var k = 0; k < steps.length; k++) if (steps[k].at === at) return true; return false; }
  function chSay() {
    var at = chAt(), n = CH.n, say, can = false, before = 0, k;
    if (n <= 0) say = "Nothing is drawn yet here. Slide along, or press Play, then make a step where one should end.";
    else if (n >= S.length) say = "This is the finished picture. The last step always ends here, by itself.";
    else if (hasCut(at)) say = "Stroke " + n + " of " + S.length + ". A step already ends here.";
    else if (steps.length >= ST.MAX) say = "Stroke " + n + " of " + S.length + ". A drawing can have up to " + ST.MAX + " steps, and this one has them all.";
    else {
      for (k = 0; k < steps.length; k++) if (steps[k].at < at) before = Math.max(before, pos(steps[k].at));
      can = true;
      say = "Stroke " + n + " of " + S.length + ". A step made here would hold " + (n - before) + (n - before === 1 ? " stroke." : " strokes.");
    }
    $("chSay").textContent = say + " " + steps.length + (steps.length === 1 ? " step so far." : " steps so far.");
    $("chMake").disabled = !can;
    $("chBack").disabled = n <= 0; $("chOn").disabled = n >= S.length;
    $("chUndo").disabled = !CH.hist.some(hasCut);
    $("chOld").hidden = !CH.old;
  }
  function chNow() {
    CH.raf = 0;
    if (!CH.pl || CH.to < 0) return;
    if (CH.pl.seek(CH.to, 24) === false) { CH.raf = requestAnimationFrame(chNow); return; }
    CH.to = -1;
  }
  function chSeek(T) { chPause(); CH.to = T; if (!CH.raf) CH.raf = requestAnimationFrame(chNow); }
  function chPause() { if (CH.pl && CH.pl.playing) CH.pl.pause(); $("chPlay").textContent = "Play"; }
  function chGo(n) {
    CH.n = Math.max(0, Math.min(S.length, n));
    var T = CH.n >= S.length ? CH.pl.duration() : chEnd(CH.n);
    $("chScrub").value = String(Math.round(1000 * T / Math.max(1, CH.pl.duration())));
    chSeek(T); chSay();
  }
  function chClear() {
    CH.old = steps.map(function (s) { return { at: s.at, cap: s.cap }; });
    steps = [{ at: 0, cap: "" }]; CH.hist = [];
    build(); changed();
  }
  function chOpen() {
    if (!doc || CH.open) return;
    CH.open = true;
    $("chooser").hidden = false; $("chooseBtn").setAttribute("aria-expanded", "true");
    if (!CH.pl) {
      $("chView").style.aspectRatio = doc.w + " / " + doc.h;
      CH.pl = new QA.Player(doc, $("chView"), { skip: true, keys: true, speed: 4,
        onframe: function (p) {
          if (!p.playing) return;
          $("chScrub").value = String(Math.round(1000 * p.clock / Math.max(1, p.duration())));
          CH.n = chCount(p.clock); chSay();
        },
        onend: function () { CH.n = S.length; $("chPlay").textContent = "Play"; chSay(); } });
      CH.tl = CH.pl.tl.steps;
    }
    // The site's own cuts, with no words typed, are cleared straight away: there is nothing of hers to lose, and
    // Let the site cut it again brings them back. Steps she made or wrote on stay until she clears them herself.
    if (!mine && !steps.some(function (s) { return s.cap; })) chClear();
    chGo(0);
    $("chooser").scrollIntoView({ block: "start", behavior: "smooth" });
  }
  function chClose() {
    if (!CH.open) return;
    chPause(); CH.open = false;
    $("chooser").hidden = true; $("chooseBtn").setAttribute("aria-expanded", "false");
  }
  if (CHOOSE) {
    $("chooseBtn").addEventListener("click", function () { if (CH.open) chClose(); else chOpen(); });
    $("chDone").addEventListener("click", chClose);
    $("chScrub").addEventListener("input", function (e) {
      if (!CH.pl) return;
      var v = Number(e.target.value), T = CH.pl.duration() * v / 1000;
      CH.n = v <= 0 ? 0 : v >= 1000 ? S.length : chCount(T);
      chSeek(T); chSay();
    });
    $("chBack").addEventListener("click", function () { if (CH.pl) chGo(CH.n - 1); });
    $("chOn").addEventListener("click", function () { if (CH.pl) chGo(CH.n + 1); });
    $("chPlay").addEventListener("click", function () {
      if (!CH.pl) return;
      if (CH.pl.playing) { chPause(); return; }
      CH.to = -1;
      if (CH.n >= S.length) { CH.n = 0; CH.pl.seek(0); }
      CH.pl.play(); $("chPlay").textContent = "Pause";
    });
    $("chMake").addEventListener("click", function () {
      var at = chAt(), k;
      if (at < 0 || hasCut(at)) return;
      if (steps.length >= ST.MAX) { QA.toast("A drawing can have up to " + ST.MAX + " steps."); return; }
      for (k = 0; k < steps.length && steps[k].at < at; k++) {}
      steps.splice(k, 0, { at: at, cap: "" });
      CH.hist.push(at);
      build(); changed();
      QA.toast("Step " + k + " made. Its card is below.");
    });
    $("chUndo").addEventListener("click", function () {
      var at, k;
      while (CH.hist.length) {
        at = CH.hist.pop();
        for (k = 1; k < steps.length; k++) if (steps[k].at === at) { join(k); return; }
      }
      chSay();
    });
    $("chClear").addEventListener("click", function () {
      var b = $("chClear");
      if (!CH.armed && steps.some(function (s) { return s.cap; })) {
        CH.armed = true; b.textContent = "Really? Your words will go"; b.classList.add("danger");
        setTimeout(function () { CH.armed = false; b.textContent = "Clear all the steps"; b.classList.remove("danger"); }, 4000);
        return;
      }
      CH.armed = false; b.textContent = "Clear all the steps"; b.classList.remove("danger");
      chClear();
    });
    $("chOld").addEventListener("click", function () {
      if (!CH.old) return;
      steps = CH.old; CH.old = null; CH.hist = [];
      build(); changed();
    });
  }

  // ---------- start ----------
  function start(d, m) {
    if (!QA.isDoc(d)) { fail("That drawing can't be found on this device. Open it from My sketchbook on the front page."); return; }
    doc = d; meta = m || null; S = CHOOSE ? ST.marks(d) : ST.strokes(d);
    if (!S.length) { fail("There is nothing drawn in this one yet. Draw it first, then come back for its step cards."); return; }
    var got = ST.of(d);
    steps = got.steps; mine = got.saved;
    if (!steps.length) steps = [{ at: 0, cap: "" }];       // nothing but fills: the site's own cuts find no stroke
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
    if (!steps.length) steps = [{ at: 0, cap: "" }];
    CH.hist = []; CH.old = null;
    build(); changed();
    mine = false;                                          // the site's own cuts again: Choose clears them unasked
  });
  document.addEventListener("visibilitychange", function () { if (document.hidden && doc && saveTimer) save(); });

  if (!id) { fail(QA.FRONT ? "Choose a drawing first: on My timeline press Replay on one of your drawings, then Step cards, then Change the step cards."   // (the main site has no sketchbook on its front page)
    : "Choose a drawing first: on the front page, in My sketchbook, press Step cards on one of your drawings."); return; }
  Promise.all([QA.store.get(id), QA.store.list()]).then(function (r) {
    var m = null;
    (r[1] || []).forEach(function (x) { if (x.id === id) m = x; });
    start(r[0], m);
  }, function () { fail("This browser won't let QriousArt read its saved drawings."); });
})();
