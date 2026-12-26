/* QriousArt: the lightbox (20 Dec 2026, the switch `tlbox`; Clive: "Now do the timeline lightbox and sharper
   pictures"). A finished picture shown large, with the next and the one before by the arrows, a sideways swipe or
   the arrow keys, going round. Used by the timeline page and the front page. Nothing is sent anywhere.
   QA.lightbox.open(items, at, opts): each item is
     { title, by, links: [{ text, href, onclick }], src: a picture's address, or
       small: a small picture to show at once, and make: function () => Promise of a canvas or an address,
       for the full picture made on this device, or
       small and note: a small picture (or none) shown as it is, with a note, and nothing made;
       and, any of them, watch: function () => Promise of the drawing, to draw it here (the switch `boxwatch`) }.
   opts: { play: true to start drawing the first one at once, onclose: function }.
   Full screen (the switch `fullbox`, 20 Dec 2026; Clive: "can light box cover whole page and could see it being
   drawn load in the light box?"): the picture as big as the screen allows, the buttons along the bottom.
   Drawing here (the switch `boxwatch`): "Watch it being drawn" plays the drawing in the box, in about 30 seconds,
   lightly (the front page's way: 2 pictures kept for going back, only what changed shown, a rest after each
   frame). Its memory is let go as soon as it is closed or another picture is shown. */
(function () {
  "use strict";
  var QA = window.QA;
  if (!QA) return;
  var FULL = QA.isOn("fullbox"), WATCH = QA.isOn("boxwatch") && !!QA.replayer;
  var WATCH_MS = 28000;
  var dlg = null, box, head, by, count, foot, back, next, watchBtn, list = [], at = 0, made = [], onclose = null;
  var player = null, playCanvas = null, watchAsk = 0, playedMs = 0, playedSince = 0;

  function build() {
    if (dlg) return;
    box = QA.el("div", { class: "pic-box" });
    back = QA.el("button", { class: "pic-arrow back", type: "button", "aria-label": "The picture before", text: "\u2039" });
    next = QA.el("button", { class: "pic-arrow next", type: "button", "aria-label": "The next picture", text: "\u203a" });
    head = QA.el("strong"); by = QA.el("span", { class: "soft" }); count = QA.el("span", { class: "soft" });
    foot = QA.el("span", { class: "pic-links" });
    watchBtn = QA.el("button", { class: "btn small primary", type: "button", text: "Watch it being drawn" });
    var close = QA.el("button", { class: "btn small" + (FULL ? "" : " primary"), type: "button", text: "Close" });
    dlg = QA.el("dialog", { class: "pic-dlg" + (FULL ? " pic-full" : ""), "aria-label": "The finished picture" }, [
      QA.el("div", { class: "pic-stage" }, [box, back, next]),
      QA.el("div", { class: "pic-foot" }, [
        QA.el("span", { class: "pic-names" }, [head, by, count]),
        QA.el("span", { class: "spacer" }), watchBtn, foot, close])
    ]);
    document.body.appendChild(dlg);
    close.addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });   // a tap beside the picture
    dlg.addEventListener("close", function () {
      clear(); list = [];
      if (FULL) document.documentElement.classList.remove("pic-open");
      var f = onclose; onclose = null;
      if (f) f();
    });
    back.addEventListener("click", function () { step(-1); });
    next.addEventListener("click", function () { step(1); });
    watchBtn.addEventListener("click", function () {
      if (player && !player.ended) { if (player.playing) pausePlay(); else resumePlay(); return; }
      watch();
    });
    // The arrow keys work wherever the keyboard is while it is open (a button that was switched off a moment, while
    // a drawing came, leaves the keyboard on the page behind).
    document.addEventListener("keydown", function (e) {
      if (!dlg.open || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowLeft") { step(-1); e.preventDefault(); }
      else if (e.key === "ArrowRight") { step(1); e.preventDefault(); }
    });
    // A swipe: one finger, mostly sideways, at least 40 px, not while the page is pinched bigger.
    var sx = 0, sy = 0, st = 0, one = false;
    dlg.addEventListener("touchstart", function (e) {
      one = e.touches.length === 1;
      if (one) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); }
    }, { passive: true });
    dlg.addEventListener("touchmove", function (e) { if (e.touches.length > 1) one = false; }, { passive: true });
    dlg.addEventListener("touchend", function (e) {
      if (!one || e.touches.length) return;
      one = false;
      var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (window.visualViewport && window.visualViewport.scale > 1.05) return;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5 || Date.now() - st > 900) return;
      step(dx < 0 ? 1 : -1);
    }, { passive: true });
    document.addEventListener("visibilitychange", function () { if (document.hidden && player && player.playing) pausePlay(); });
  }

  // ---------- drawing it here (the switch `boxwatch`) ----------
  function stopPlay() {
    watchAsk++;
    if (player) { player.destroy(); player = null; }
    if (playCanvas) { playCanvas.width = 0; playCanvas = null; }
    playedMs = 0; playedSince = 0;
  }
  function gone() { return playedMs + (playedSince ? Date.now() - playedSince : 0); }
  function pausePlay() { if (!player) return; player.pause(); playedMs = gone(); playedSince = 0; watchBtn.textContent = "Carry on"; }
  function resumePlay() { if (!player) return; playedSince = Date.now(); player.play(); watchBtn.textContent = "Pause"; }
  function watchWords() {
    var it = list[at];
    watchBtn.hidden = !(WATCH && it && it.watch);
    watchBtn.textContent = "Watch it being drawn";
  }
  function watch() {
    var it = list[at];
    if (!WATCH || !it || !it.watch) return;
    stopPlay();
    var asked = watchAsk, pic = box.firstChild;
    var note = QA.el("p", { class: "pic-wait", role: "status", text: "Getting the drawing..." });
    box.appendChild(note);
    watchBtn.disabled = true;
    Promise.resolve().then(function () { return it.watch(); }).then(function (d) {
      if (asked !== watchAsk || !dlg.open || list[at] !== it) return;
      watchBtn.disabled = false;
      if (!d || !QA.isDoc(d)) { note.textContent = "This drawing could not be opened."; return; }
      var c = QA.el("canvas", { width: d.w, height: d.h, role: "img", "aria-label": (it.title || "The drawing") + ", being drawn" });
      var tl = QA.journeyFacts(d);
      playCanvas = c;
      player = QA.replayer(d, c, {
        skip: true, speed: Math.max(1, tl.totalSkip / WATCH_MS), sound: false,
        snaps: 2, patch: true, rest: 1,
        // About 30 seconds whatever its length: a slow device that falls behind is caught up a little each frame.
        onframe: function (pl) {
          if (pl.ended) return;
          var left = pl.duration() - pl.clock, time = WATCH_MS - gone();
          if (left > 0 && left / pl.speed > Math.max(time, 400)) pl.setSpeed(left / Math.max(time, 400));
        },
        onend: function () {
          if (asked !== watchAsk) return;
          playedSince = 0;
          watchBtn.textContent = "Watch it again";
          // The drawing is let go; the finished picture stays on the canvas.
          setTimeout(function () { if (asked === watchAsk && player) { player.destroy(); player = null; } }, 0);
        }
      });
      if (pic && pic.parentNode === box) box.removeChild(pic);
      note.remove();
      box.insertBefore(c, box.firstChild);
      Array.prototype.slice.call(box.querySelectorAll("p")).forEach(function (p) { p.remove(); });
      resumePlay();
    }, function () {
      if (asked !== watchAsk) return;
      watchBtn.disabled = false;
      note.textContent = "This drawing could not be opened.";
    });
  }

  // A full picture made on this device is a big canvas: let it go as soon as it is not shown.
  function clear() {
    stopPlay();
    made.forEach(function (c) { if (c && c.width) c.width = 0; });
    made = [];
    box.textContent = "";
  }
  function show(from) {
    var it = list[at], many = list.length > 1;
    clear();
    box.className = "pic-box" + (from ? " from-" + from : "");
    head.textContent = it.title || "Untitled";
    by.textContent = it.by || "";
    back.hidden = next.hidden = count.hidden = !many;
    count.textContent = many ? (at + 1) + " of " + list.length : "";
    foot.textContent = "";
    watchBtn.disabled = false;
    watchWords();
    (it.links || []).forEach(function (l) {
      var a = QA.el("a", { class: "btn small", href: l.href, text: l.text });
      if (l.onclick) a.addEventListener("click", function (ev) { l.onclick(ev, a); });
      foot.appendChild(a);
    });
    var sh = it.share && QA.share ? QA.share.one(it.share) : null;   // a drawing on show only (js/share.js)
    if (sh) foot.appendChild(sh);
    if (it.src) { box.appendChild(QA.el("img", { src: it.src, alt: it.title || "" })); }
    else if (!it.make) {
      if (it.small) box.appendChild(QA.el("img", { src: it.small, alt: it.title || "" }));
      box.appendChild(QA.el("p", { class: it.small ? "pic-wait" : "soft", text: it.note || "There is no picture of this one yet." }));
    }
    else {
      var first = it.small ? QA.el("img", { src: it.small, alt: it.title || "", class: "pic-soft" }) : QA.el("p", { class: "soft", text: "Getting the picture ready..." });
      box.appendChild(first);
      var note = it.small ? QA.el("p", { class: "pic-wait", text: "Making it sharp..." }) : null;
      if (note) box.appendChild(note);
      var asked = list[at];
      setTimeout(function () {
        if (!dlg.open || list[at] !== asked) return;
        Promise.resolve().then(function () { return it.make ? it.make() : null; }).then(function (out) {
          if (!dlg.open || list[at] !== asked || player) { if (out && out.width) out.width = 0; return; }
          if (!out) { if (note) note.remove(); else first.textContent = "This picture could not be opened."; return; }
          var el = typeof out === "string" ? QA.el("img", { src: out, alt: it.title || "" }) : out;
          if (el.tagName === "CANVAS") { el.setAttribute("role", "img"); el.setAttribute("aria-label", it.title || ""); made.push(el); }
          box.textContent = "";
          box.appendChild(el);
        }, function () {
          if (list[at] !== asked) return;
          if (note) note.textContent = "Only the small picture could be shown."; else first.textContent = "This picture could not be opened.";
        });
      }, 60);
    }
    // The pictures either side are asked for now, so a swipe shows the next one at once.
    if (many) [at - 1, at + 1].forEach(function (k) {
      var p = list[(k + list.length) % list.length];
      if (p && p.src) new Image().src = p.src;
    });
  }
  function step(dir) {
    if (list.length < 2) return;
    at = (at + dir + list.length) % list.length;
    show(dir > 0 ? "right" : "left");
  }
  QA.lightbox = {
    open: function (items, i, opts) {
      if (!items || !items.length) return;
      build();
      list = items.slice(); at = Math.max(0, Math.min(items.length - 1, i || 0));
      onclose = opts && opts.onclose || null;
      show();
      if (dlg.showModal) { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute("open", "");
      if (FULL) document.documentElement.classList.add("pic-open");
      if (opts && opts.play) watch();
    },
    isOpen: function () { return !!(dlg && dlg.open); }
  };
})();
