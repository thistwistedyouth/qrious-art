/* QriousArt: AJ's sign-in page. The first time, it asks for her password to be chosen. After that it signs
 * her in, shows what she has hidden, and signs her out. The talking to the server is in js/aj.js. */
(function () {
  "use strict";
  var QA = window.QA;
  function $(id) { return document.getElementById(id); }
  if (!QA.isOn("signin")) { location.replace("index.html"); return; }

  QA.mountSettings($("settingsBox"));

  var PANES = ["paneWait", "paneFirst", "paneIn", "paneDone", "paneOff"];
  function show(name) {
    PANES.forEach(function (p) { $(p).hidden = p !== name; });
    var first = $(name).querySelector("input:not([hidden])");
    if (first) setTimeout(function () { first.focus(); }, 50);
  }
  function say(id, text) { $(id).textContent = text || ""; }
  function busy(form, on) {
    Array.prototype.forEach.call(form.querySelectorAll("button, input"), function (e) { e.disabled = on; });
  }
  function minutes(s) { var m = Math.ceil(s / 60); return m + " minute" + (m === 1 ? "" : "s"); }
  function cheer() {
    var c = $("card");
    c.classList.remove("yay"); void c.offsetWidth; c.classList.add("yay");
  }

  // The "Show" buttons beside each password.
  Array.prototype.forEach.call(document.querySelectorAll(".aj-show"), function (b) {
    b.addEventListener("click", function () {
      var input = $(b.getAttribute("data-for")), on = input.type === "password";
      input.type = on ? "text" : "password";
      b.textContent = on ? "Hide" : "Show";
      b.setAttribute("aria-pressed", on ? "true" : "false");
      input.focus();
    });
  });

  // ---------- the first time: choose the password ----------
  $("paneFirst").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var a = $("newPw").value, b = $("newPw2").value, form = this;
    if (a.length < 8) { say("firstMsg", "It needs at least 8 letters, numbers or spaces."); $("newPw").focus(); return; }
    if (a !== b) { say("firstMsg", "The two don't match. Try typing them again."); $("newPw2").value = ""; $("newPw2").focus(); return; }
    say("firstMsg", ""); busy(form, true);
    QA.aj.setup(a).then(function (r) {
      busy(form, false);
      if (r.ok) { $("newPw").value = $("newPw2").value = ""; done(true); return; }
      if (r.error === "ready") { show("paneIn"); say("inMsg", "A password has already been chosen. Sign in with it."); return; }
      if (r.error === "length") { say("firstMsg", "It needs at least 8 letters, numbers or spaces."); return; }
      say("firstMsg", r.status === 0 ? "The site can't be reached. Check the internet and try again." : "Something went wrong. Try again in a moment.");
    });
  });

  // ---------- signing in ----------
  $("paneIn").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var pw = $("pw").value, form = this;
    if (!pw) { say("inMsg", "Type your password first."); $("pw").focus(); return; }
    say("inMsg", "Checking."); busy(form, true);
    QA.aj.signIn(pw).then(function (r) {
      busy(form, false);
      if (r.ok) { $("pw").value = ""; say("inMsg", ""); done(true); return; }
      $("pw").select();
      if (r.error === "wrong") {
        say("inMsg", "That's not it. " + (r.left > 1 ? r.left + " more tries" : "One more try") + " before a short pause.");
      } else if (r.error === "paused") {
        say("inMsg", "Lots of tries, so the sign-in is having a rest. Try again in " + minutes(r.wait || 900) + ".");
      } else if (r.error === "not-ready") {
        show("paneFirst");
      } else {
        say("inMsg", r.status === 0 ? "The site can't be reached. Check the internet and try again." : "Something went wrong. Try again in a moment.");
      }
    });
  });

  // ---------- signed in ----------
  function done(fresh) {
    show("paneDone");
    if (fresh) cheer();
    listHidden();
    paintInvite();
  }

  // ---------- the sketchbook login's invite word (the switch `locker`) ----------
  // Signed in as AJ, this is where the invite word is set. Without one, nobody can make a sketchbook login.
  function paintInvite() {
    if (!QA.isOn("locker")) return;
    QA.aj.locker.state(true).then(function (s) {
      if (!s.ok) { say("inviteState", "The sketchbook login isn't answering just now."); return; }
      var n = s.count === null ? "" : (s.count === 0 ? " Nobody has a sketchbook login yet." : s.count === 1 ? " One sketchbook login exists." : " " + s.count + " sketchbook logins exist.");
      say("inviteState", (s.open
        ? "SIGN-UP IS OPEN: an invite word is set, and the next person to use it makes one sketchbook login."
        : "Sign-up is shut: no invite word is set, so nobody can make a sketchbook login.") + n);
      $("inviteShut").hidden = !s.open;
    });
  }
  function inviteAnswer(r, good) {
    busy($("inviteForm"), false);
    if (r.ok) { $("inviteWord").value = ""; say("inviteMsg", good); paintInvite(); return; }
    if (r.status === 401) { QA.toast("You've been signed out. Sign in again."); show("paneIn"); return; }
    say("inviteMsg", r.error === "length" ? "The invite word needs 6 to 60 letters or numbers."
      : r.status === 0 ? "The site can't be reached. Check the internet and try again." : "Something went wrong. Try again in a moment.");
  }
  $("inviteForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var w = $("inviteWord").value.replace(/\s+/g, " ").trim();
    if (w.length < 6) { say("inviteMsg", "The invite word needs at least 6 letters or numbers."); $("inviteWord").focus(); return; }
    say("inviteMsg", "Saving."); busy(this, true);
    QA.aj.locker.setInvite(w).then(function (r) { inviteAnswer(r, "Saved. Sign-up is open for one new sketchbook login."); });
  });
  $("inviteShut").addEventListener("click", function () {
    say("inviteMsg", "Shutting."); busy($("inviteForm"), true);
    QA.aj.locker.setInvite("").then(function (r) { inviteAnswer(r, "Sign-up is shut."); });
  });

  function listHidden() {
    var box = $("hiddenList");
    Promise.all([QA.aj.published("art", true), QA.aj.published("paper", true)]).then(function (r) {
      var items = [];
      r[0].forEach(function (p) { if (p.hidden) items.push({ kind: "art", p: p }); });
      r[1].forEach(function (p) { if (p.hidden) items.push({ kind: "paper", p: p }); });
      box.textContent = "";
      if (!items.length) { box.appendChild(QA.el("p", { class: "soft", text: "Nothing is hidden. Everything you have published is on show." })); return; }
      var ul = QA.el("ul", { class: "aj-list" });
      items.forEach(function (it) {
        var again = QA.el("button", { class: "btn small", type: "button", text: "Show again" });
        again.addEventListener("click", function () {
          again.disabled = true;
          QA.aj.show(it.kind, it.p.file).then(function (res) {
            if (res.ok) { QA.toast("“" + (it.p.title || "Untitled") + "” is on show again."); listHidden(); return; }
            again.disabled = false;
            if (res.status === 401) { QA.toast("You've been signed out. Sign in again."); show("paneIn"); return; }
            QA.toast("That didn't work. Try again in a moment.");
          });
        });
        ul.appendChild(QA.el("li", null, [
          QA.el("span", { class: "tag " + (it.kind === "paper" ? "paper" : "studio"), text: it.kind === "paper" ? "On paper" : "In the studio" }),
          QA.el("span", { class: "aj-name", text: String(it.p.title || "Untitled") }),
          again
        ]));
      });
      box.appendChild(ul);
    });
  }

  $("outBtn").addEventListener("click", function () {
    var b = this; b.disabled = true;
    QA.aj.signOut().then(function () {
      b.disabled = false;
      QA.toast("Signed out. See you soon, AJ.");
      show("paneIn");
    });
  });

  // ---------- where to start ----------
  function start() {
    show("paneWait");
    QA.aj.state(true).then(function (s) {
      if (!s.ok) { show("paneOff"); return; }
      if (!s.ready) { show("paneFirst"); return; }
      if (s.signedIn) { done(false); return; }
      show("paneIn");
    });
  }
  $("againBtn").addEventListener("click", start);
  start();
})();
