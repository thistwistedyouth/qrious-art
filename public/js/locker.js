/* QriousArt: the sketchbook login page (the locker, 8 Dec 2026, behind the switch `locker`).
 * Leg 1: signing up with an invite word, signing in and signing out.
 * Leg 2 (the switch `lockerkeep`): once signed in, the page lists what is in the locker and can take a
 * drawing out. It never sends a drawing: only the button on "My timeline" does that.
 * The talking to the server is in js/aj.js. */
(function () {
  "use strict";
  var QA = window.QA;
  function $(id) { return document.getElementById(id); }
  if (!QA.isOn("locker")) { location.replace("index.html"); return; }

  QA.mountSettings($("settingsBox"));

  var PANES = ["paneWait", "paneIn", "paneJoin", "paneDone", "paneOff"];
  function show(name) {
    PANES.forEach(function (p) { $(p).hidden = p !== name; });
    var first = $(name).querySelector("input");
    if (first) setTimeout(function () { first.focus(); }, 50);
  }
  function say(id, text) { $(id).textContent = text || ""; }
  function busy(form, on) {
    Array.prototype.forEach.call(form.querySelectorAll("button, input"), function (e) { e.disabled = on; });
  }
  function minutes(s) { var m = Math.ceil(s / 60); return m + " minute" + (m === 1 ? "" : "s"); }
  function tries(n) { return n > 1 ? n + " more tries" : "One more try"; }
  function cheer() {
    var c = $("card");
    c.classList.remove("yay"); void c.offsetWidth; c.classList.add("yay");
  }
  function trouble(r) {
    return r.status === 0 ? "The site can't be reached. Check the internet and try again." : "Something went wrong. Try again in a moment.";
  }
  function tidy(name) { return name.replace(/\s+/g, " ").trim(); }
  function goodName(name) { return name.length <= 24 && /^[A-Za-z0-9][A-Za-z0-9 _-]*[A-Za-z0-9]$/.test(name); }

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

  // Is a new login on offer? Only while an invite word is open.
  function offer(open) {
    $("joinOffer").hidden = !open;
    $("joinShut").hidden = open;
  }

  // ---------- signing in ----------
  $("paneIn").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var name = tidy($("inName").value), pw = $("inPw").value, form = this;
    if (!name) { say("inMsg", "Type your sketchbook name first."); $("inName").focus(); return; }
    if (!pw) { say("inMsg", "Type your password first."); $("inPw").focus(); return; }
    say("inMsg", "Checking."); busy(form, true);
    QA.aj.locker.signIn(name, pw).then(function (r) {
      busy(form, false);
      if (r.ok) { $("inPw").value = ""; say("inMsg", ""); done(r.locker.name, true); return; }
      $("inPw").select();
      if (r.error === "wrong") {
        say("inMsg", "That name and password don't go together. " + tries(r.left) + " before a short pause.");
      } else if (r.error === "paused") {
        say("inMsg", "Lots of tries, so the login is having a rest. Try again in " + minutes(r.wait || 900) + ".");
      } else {
        say("inMsg", trouble(r));
      }
    });
  });

  // ---------- signing up ----------
  $("toJoin").addEventListener("click", function () { say("joinMsg", ""); show("paneJoin"); });
  $("toIn").addEventListener("click", function () { say("inMsg", ""); show("paneIn"); });

  $("paneJoin").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var invite = $("joinInvite").value.trim(), name = tidy($("joinName").value);
    var a = $("joinPw").value, b = $("joinPw2").value, form = this;
    if (!invite) { say("joinMsg", "Type the invite word you were given."); $("joinInvite").focus(); return; }
    if (!goodName(name)) { say("joinMsg", "The sketchbook name needs 2 to 24 letters, numbers, spaces or dashes."); $("joinName").focus(); return; }
    if (a.length < 8) { say("joinMsg", "The password needs at least 8 letters, numbers or spaces."); $("joinPw").focus(); return; }
    if (a !== b) { say("joinMsg", "The two passwords don't match. Try typing them again."); $("joinPw2").value = ""; $("joinPw2").focus(); return; }
    say("joinMsg", "Checking."); busy(form, true);
    QA.aj.locker.join(invite, name, a).then(function (r) {
      busy(form, false);
      if (r.ok) {
        $("joinInvite").value = $("joinPw").value = $("joinPw2").value = "";
        say("joinMsg", ""); offer(false); done(r.locker.name, true); return;
      }
      if (r.error === "invite") {
        say("joinMsg", "That's not the invite word. " + tries(r.left) + " before a short pause."); $("joinInvite").select();
      } else if (r.error === "paused") {
        say("joinMsg", "Lots of tries, so new logins are having a rest. Try again in " + minutes(r.wait || 900) + ".");
      } else if (r.error === "shut") {
        offer(false); show("paneIn"); say("inMsg", "No invite is open just now, so a new login can't be made.");
      } else if (r.error === "name") {
        say("joinMsg", "The sketchbook name needs 2 to 24 letters, numbers, spaces or dashes."); $("joinName").focus();
      } else if (r.error === "taken") {
        say("joinMsg", "That sketchbook name is taken. Try another one."); $("joinName").select();
      } else if (r.error === "length") {
        say("joinMsg", "The password needs at least 8 letters, numbers or spaces."); $("joinPw").focus();
      } else if (r.error === "same") {
        say("joinMsg", "The password can't be the invite word or the sketchbook name. Choose a different one."); $("joinPw").focus();
      } else if (r.error === "full") {
        say("joinMsg", "The locker is full. Ask whoever gave you the invite word.");
      } else {
        say("joinMsg", trouble(r));
      }
    });
  });

  // ---------- signed in ----------
  function done(name, fresh) {
    $("doneHi").textContent = "Hi " + name;
    show("paneDone");
    if (fresh) cheer();
    var keep = QA.isOn("lockerkeep");
    $("keepOff").hidden = keep; $("keepOn").hidden = !keep; $("mineLink").hidden = !keep || !QA.isOn("paper");
    if (keep) { $("boxCount").textContent = ""; $("boxList").textContent = ""; QA.aj.locker.box().then(showBox); }
  }

  // ---------- what is in the locker (leg 2) ----------
  function mb(n) { return n > 0 && n < 104858 ? Math.max(1, Math.round(n / 1024)) + " KB" : (Math.round(n / 104857.6) / 10) + " MB"; }
  function showBox(r) {
    var list = $("boxList");
    list.textContent = "";
    if (!r.ok) { say("boxCount", r.status === 401 ? "" : "The locker's list couldn't be read just now."); return; }
    var b = r.box;
    say("boxCount", b.items.length
      ? "In your locker: " + b.items.length + " of " + b.max.count + " drawings, " + mb(b.bytes) + " of " + mb(b.max.total) + "."
      : "Your locker is empty. It has room for " + b.max.count + " drawings.");
    b.items.forEach(function (it) {
      var take = QA.el("button", { class: "btn small", type: "button", text: "Take out" }), armed = false;
      take.addEventListener("click", function () {
        if (!armed) {
          armed = true; take.textContent = "Really take it out?"; take.classList.add("danger");
          setTimeout(function () { armed = false; take.textContent = "Take out"; take.classList.remove("danger"); }, 4000);
          return;
        }
        take.disabled = true;
        QA.aj.locker.take(it.id).then(function (t) {
          if (t.ok) { QA.toast("Taken out of your locker."); showBox(t); return; }
          take.disabled = false;
          QA.toast(t.status === 401 ? "You've been signed out. Sign in again." : "That didn't work. Try again in a moment.");
        });
      });
      list.appendChild(QA.el("li", null, [
        QA.el("span", { class: "lk-what" }, [
          QA.el("strong", { text: it.title || "Untitled" }),
          QA.el("span", { class: "soft", text: it.strokes + " stroke" + (it.strokes === 1 ? "" : "s") + ", " + mb(it.bytes) + ", kept on " + QA.fmtDate(it.sent * 1000) })
        ]),
        take
      ]));
    });
  }

  $("outBtn").addEventListener("click", function () {
    var b = this; b.disabled = true;
    QA.aj.locker.signOut().then(function (r) {
      b.disabled = false;
      if (!r.ok) { QA.toast("That didn't work. Try again in a moment."); return; }
      QA.toast("Signed out. See you soon.");
      offer(!!(r.locker && r.locker.open));
      show("paneIn");
    });
  });

  // ---------- where to start ----------
  function start() {
    show("paneWait");
    QA.aj.locker.state(true).then(function (s) {
      if (!s.ok) { show("paneOff"); return; }
      offer(s.open);
      if (s.signedIn) { done(s.name, false); return; }
      show("paneIn");
    });
  }
  $("againBtn").addEventListener("click", start);
  start();
})();
