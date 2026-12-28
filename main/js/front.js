/* The front door of the main site (the run mainsite, 28 Dec 2026; docs/ideas/mainsite.md).
   It sends nothing anywhere and asks the server nothing. It reads two things from this address: the drawing it
   plays (art/, a file put in the project) and the list of drawings this device keeps (js/core.js, QA.store).
   It writes one thing: the look chosen, in the settings the site already keeps ("front"). */
(function () {
  "use strict";
  var QA = window.QA;
  var LOOKS = [["paper", "Paper"], ["ink", "Ink"], ["pop", "Pop"]];
  function look() {
    var l = QA.settings.get("front");
    return LOOKS.some(function (x) { return x[0] === l; }) ? l : "paper";
  }
  function applyLook() { document.documentElement.setAttribute("data-look", look()); }
  applyLook();

  // Where AJ's own site lives: at the main site, the address this copy says the first site moved to.
  var AJ = (QA.FRONT && QA.MOVED.to) || QA.ADDRESS;
  var WATCH_MS = 40000;
  function $(id) { return document.getElementById(id); }

  function mountLooks() {
    var box = $("looks");
    if (!box) return;
    LOOKS.forEach(function (x) {
      var b = QA.el("button", { type: "button", class: "l-" + x[0], "aria-label": x[1] + " look", title: x[1], "aria-pressed": String(look() === x[0]) });
      b.addEventListener("click", function () {
        QA.settings.set("front", x[0]);
        applyLook();
        Array.prototype.forEach.call(box.children, function (c) { c.setAttribute("aria-pressed", String(c === b)); });
      });
      box.appendChild(b);
    });
  }

  function mountLinks() {
    Array.prototype.forEach.call(document.querySelectorAll("a[data-aj]"), function (a) { a.href = AJ + "/"; });
    Array.prototype.forEach.call(document.querySelectorAll("a[data-mail]"), function (a) {
      var to = "info@" + QA.host();
      a.href = "mailto:" + to; a.textContent = to;
    });
    // The small print (leg 2, the switch `smallprint`): what points at it is hidden in the page and shown only when it is on.
    Array.prototype.forEach.call(document.querySelectorAll("[data-small]"), function (e) { e.hidden = !QA.isOn("smallprint"); });
    // The words about accounts (the run accounts, the switch `accounts`): where the small print would say something
    // different once accounts are open, it holds both wordings, and shows the one that is true.
    Array.prototype.forEach.call(document.querySelectorAll("[data-acct]"), function (e) { e.hidden = (e.getAttribute("data-acct") === "on") !== QA.isOn("accounts"); });
    // The words about memberships (the run paying, the switch `paying`, which only counts with `accounts`): the same
    // again. A wording marked data-pay="on" is shown only when both are on, one marked "off" is hidden then, and a
    // box marked "plan" stops looking like a plan.
    var pay = QA.isOn("accounts") && QA.isOn("paying");
    Array.prototype.forEach.call(document.querySelectorAll("[data-pay]"), function (e) {
      var v = e.getAttribute("data-pay");
      if (v === "plan") { if (pay) e.classList.remove("plan"); }
      else if ((v === "on") !== pay) e.hidden = true;
      else if (!e.hasAttribute("data-acct")) e.hidden = false;
    });
    // What leads to paying (the switch `payopen`, with the two above) is hidden in the page and shown only then.
    // What is marked "off" is what the page says today.
    var po = pay && QA.isOn("payopen");
    Array.prototype.forEach.call(document.querySelectorAll("[data-payopen]"), function (e) { e.hidden = (e.getAttribute("data-payopen") === "off") === po; });
    // The front door's two buttons, "Make a free account" and "Sign in" (the switch `joinopen`, with `accounts`):
    // hidden in the page, and shown only when both are on. They are plain links to the account page. Where the
    // front door's words would say something different once accounts are open, the page holds both wordings: the
    // one marked data-join="off" is what it says today, and is the one shown until both switches are on.
    Array.prototype.forEach.call(document.querySelectorAll("[data-join]"), function (e) { e.hidden = (e.getAttribute("data-join") === "off") === (QA.isOn("accounts") && QA.isOn("joinopen")); });
  }

  // ---------- the drawing that draws itself ----------
  // The finished picture shows first. Once in view it is drawn, in about 40 seconds, on a phone too.
  var player = null, canvas = null, docP = null, playedMs = 0, playedSince = 0, asked = 0;
  function gone() { return playedMs + (playedSince ? Date.now() - playedSince : 0); }
  function getDoc() {
    if (!docP) docP = fetch("art/dawg.qriousart.json").then(function (r) { if (!r.ok) throw new Error("none"); return r.json(); });
    docP.catch(function () { docP = null; });
    return docP;
  }
  function stop() {
    asked++;
    if (player) { player.destroy(); player = null; }
    playedMs = 0; playedSince = 0;
  }
  function pause() { if (!player || !playedSince) return; player.pause(); playedMs = gone(); playedSince = 0; $("heroWatch").textContent = "Carry on"; }
  function resume() { if (!player || playedSince) return; playedSince = Date.now(); player.play(); $("heroWatch").textContent = "Pause"; }
  function watch() {
    var box = $("heroBox"), btn = $("heroWatch");
    if (!QA.replayer) return;
    if (player) { if (playedSince) pause(); else resume(); return; }
    stop();
    var mine = asked;
    var note = QA.el("p", { class: "wait", role: "status", text: "Getting the drawing..." });
    box.appendChild(note);
    btn.disabled = true;
    getDoc().then(function (d) {
      if (mine !== asked) return;
      btn.disabled = false;
      if (!d || !QA.isDoc(d)) { note.textContent = "The drawing could not be opened. The picture is still here."; return; }
      var c = QA.el("canvas", { width: d.w, height: d.h, role: "img", "aria-label": "A dog in watercolour, being drawn" });
      var facts = QA.journeyFacts(d);
      if (canvas) canvas.width = 0;
      canvas = c;
      player = QA.replayer(d, c, {
        skip: true, speed: Math.max(1, facts.totalSkip / WATCH_MS), sound: false, snaps: 2, patch: true, rest: 1, zoom: 2, bare: true,
        onframe: function (pl) {
          if (pl.ended) return;
          var z = pl.slow ? pl.slow() : 0, left = pl.duration() - pl.clock - z, time = WATCH_MS - gone() - z;
          if (left > 0 && left / pl.speed > Math.max(time, 400)) pl.setSpeed(left / Math.max(time, 400));
        },
        onend: function () {
          if (mine !== asked) return;
          playedSince = 0; playedMs = 0;
          btn.textContent = "Watch it again";
          setTimeout(function () { if (mine === asked && player) { player.destroy(); player = null; } }, 0);
        }
      });
      box.textContent = "";
      box.appendChild(c);
      resume();
    }, function () {
      if (mine !== asked) return;
      btn.disabled = false;
      note.textContent = "The drawing could not be opened. The picture is still here.";
    });
  }
  function mountHero() {
    var btn = $("heroWatch");
    if (!btn) return;
    if (!QA.replayer) { btn.hidden = true; return; }
    btn.addEventListener("click", watch);
    document.addEventListener("visibilitychange", function () { if (document.hidden) pause(); });
    var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function go() { setTimeout(function () { if (!player && !document.hidden) watch(); }, 900); }
    if (calm) return;
    if (!window.IntersectionObserver) return go();
    new IntersectionObserver(function (e, o) {
      if (e[e.length - 1].isIntersecting) { o.disconnect(); go(); }
    }, { threshold: 0.5 }).observe($("heroBox"));
  }

  // ---------- carry on drawing: what this device keeps ----------
  function mountMine() {
    var sec = $("mine"), strip = $("mineStrip");
    if (!sec || !QA.store) return;
    QA.store.list().then(function (list) {
      strip.textContent = "";
      if (!list.length) { sec.hidden = true; return; }
      list.slice(0, 6).forEach(function (m) {
        var name = m.title || "Untitled";
        var pic = QA.el("span", { class: "pic" });
        if (m.thumb && /^data:image\//.test(m.thumb)) pic.appendChild(QA.el("img", { src: m.thumb, alt: "" }));
        strip.appendChild(QA.el("a", { class: "mine-item", href: "studio.html?id=" + encodeURIComponent(m.id), "aria-label": "Carry on with " + name }, [
          pic, QA.el("span", { class: "name", text: name })
        ]));
      });
      sec.hidden = false;
    }, function () { sec.hidden = true; });
  }

  document.addEventListener("DOMContentLoaded", function () {
    mountLooks(); mountLinks(); mountMine();
  });
  // The engine comes at the end of the page, so the words and the picture show before it is read.
  window.addEventListener("load", mountHero);
  window.addEventListener("pageshow", function (e) { if (e.persisted) mountMine(); });
})();
