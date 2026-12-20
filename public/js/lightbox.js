/* QriousArt: the lightbox (20 Dec 2026, the switch `tlbox`; Clive: "Now do the timeline lightbox and sharper
   pictures"). A finished picture shown large, with the next and the one before by the arrows, a sideways swipe or
   the arrow keys, going round. Used by the timeline page. Nothing is sent anywhere.
   QA.lightbox.open(items, at): each item is
     { title, by, links: [{ text, href, onclick }], src: a picture's address, or
       small: a small picture to show at once, and make: function () => Promise of a canvas or an address,
       for the full picture made on this device, or
       small and note: a small picture (or none) shown as it is, with a note, and nothing made }. */
(function () {
  "use strict";
  var QA = window.QA;
  if (!QA) return;
  var dlg = null, box, head, by, count, foot, back, next, list = [], at = 0, made = [];

  function build() {
    if (dlg) return;
    box = QA.el("div", { class: "pic-box" });
    back = QA.el("button", { class: "pic-arrow back", type: "button", "aria-label": "The picture before", text: "\u2039" });
    next = QA.el("button", { class: "pic-arrow next", type: "button", "aria-label": "The next picture", text: "\u203a" });
    head = QA.el("strong"); by = QA.el("span", { class: "soft" }); count = QA.el("span", { class: "soft" });
    foot = QA.el("span", { class: "pic-links" });
    var close = QA.el("button", { class: "btn small primary", type: "button", text: "Close" });
    dlg = QA.el("dialog", { class: "pic-dlg", "aria-label": "The finished picture" }, [
      QA.el("div", { class: "pic-stage" }, [box, back, next]),
      QA.el("div", { class: "pic-foot" }, [head, by, count, QA.el("span", { class: "spacer" }), foot, close])
    ]);
    document.body.appendChild(dlg);
    close.addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });   // a tap beside the picture
    dlg.addEventListener("close", function () { clear(); list = []; });
    back.addEventListener("click", function () { step(-1); });
    next.addEventListener("click", function () { step(1); });
    dlg.addEventListener("keydown", function (e) {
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
  }
  // A full picture made on this device is a big canvas: let it go as soon as it is not shown.
  function clear() {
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
    (it.links || []).forEach(function (l) {
      var a = QA.el("a", { class: "btn small", href: l.href, text: l.text });
      if (l.onclick) a.addEventListener("click", function (ev) { l.onclick(ev, a); });
      foot.appendChild(a);
    });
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
          if (!dlg.open || list[at] !== asked) { if (out && out.width) out.width = 0; return; }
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
    open: function (items, i) {
      if (!items || !items.length) return;
      build();
      list = items.slice(); at = Math.max(0, Math.min(items.length - 1, i || 0));
      show();
      if (dlg.showModal) { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute("open", "");
    },
    isOpen: function () { return !!(dlg && dlg.open); }
  };
})();
