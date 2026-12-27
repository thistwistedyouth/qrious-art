/* QriousArt: the sketchbook login page (the locker, 8 Dec 2026, behind the switch `locker`).
 * Leg 1: signing up with an invite word, signing in and signing out.
 * Leg 2 (the switch `lockerkeep`): once signed in, the page lists what is in the locker and can take a
 * drawing out. It never sends a drawing: only the button on "My timeline" does that.
 * Leg 3 (the switch `lockerback`): each drawing in the list has "Bring to this device". A drawing comes down
 * only by that tap, never by itself, and it never silently replaces what the device already has.
 * The talking to the server is in js/aj.js. */
(function () {
  "use strict";
  var QA = window.QA;
  function $(id) { return document.getElementById(id); }
  if (!QA.isOn("locker")) { location.replace("index.html"); return; }

  QA.mountSettings($("settingsBox"));

  // One login (16 Dec 2026, the switch `onelogin`): this is the sign-in page for everybody. The name AJ is AJ's
  // own sign-in; any other name is a sketchbook login. Signed in, drawings are saved to the server by themselves
  // and open on any device, so the locker's list and its buttons below are retired (kept for the switch off).
  var ONE = QA.isOn("onelogin") && QA.isOn("lockerkeep"), asAJ = false;
  if (ONE) {
    $("inTitle").textContent = "Sign in";
    $("inLead").textContent = "Type your name and your password. AJ: your name is AJ.";
    $("inNameWord").textContent = "Name";
    document.title = "Sign in \u00b7 QriousArt";
    $("footWords").textContent = "Signed in, your studio drawings are saved to your own sketchbook on the server, which only you can see, and you can ask AJ to show one to everyone. You don't need a login to use QriousArt: without one, your drawings stay in this browser on this device only.";
  }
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
    if (!name) { say("inMsg", ONE ? "Type your name first." : "Type your sketchbook name first."); $("inName").focus(); return; }
    if (!pw) { say("inMsg", "Type your password first."); $("inPw").focus(); return; }
    say("inMsg", "Checking."); busy(form, true);
    if (ONE && name.toLowerCase() === "aj") {   // AJ's own sign-in, with AJ's own password
      QA.aj.signIn(pw).then(function (r) {
        busy(form, false);
        if (r.ok) { $("inPw").value = ""; say("inMsg", ""); done("AJ", true, true); return; }
        $("inPw").select();
        if (r.error === "wrong") say("inMsg", "That name and password don't go together. " + tries(r.left) + " before a short pause.");
        else if (r.error === "paused") say("inMsg", "Lots of tries, so the login is having a rest. Try again in " + minutes(r.wait || 900) + ".");
        else if (r.error === "not-ready") say("inMsg", "AJ's password hasn't been chosen yet. That is done once, on AJ's own page: " + QA.host() + "/signin.html");
        else say("inMsg", trouble(r));
      });
      return;
    }
    QA.aj.locker.signIn(name, pw).then(function (r) {
      busy(form, false);
      if (r.ok) { $("inPw").value = ""; say("inMsg", ""); done(r.locker.name, true, false, r.locker.reset); return; }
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
  function done(name, fresh, aj, reset) {
    asAJ = !!aj;
    $("doneHi").textContent = "Hi " + name;
    show("paneDone");
    if (fresh) cheer();
    var keep = QA.isOn("lockerkeep");
    $("keepOff").hidden = keep; $("keepOn").hidden = !keep; $("mineLink").hidden = !keep || !QA.isOn("paper");
    if (ONE) {
      $("keepOn").hidden = true; $("oneOn").hidden = false; $("ajLink").hidden = !asAJ;
      $("doneLead").textContent = "You're signed in on this device.";
      $("oneWho").textContent = asAJ
        ? "Only you can see your timeline. On it, you choose which drawings everyone can see, and on which public timeline."
        : "Only you can see your timeline. To show a drawing to everyone, press Ask AJ to show this on it: AJ decides.";
      // AJ set a new password for this sketchbook: its owner is told, until they press OK.
      $("resetNote").hidden = !reset;
      if (reset) $("resetWords").textContent = "AJ set a new password for this sketchbook on " + QA.fmtDate(reset * 1000) + ". If you didn't ask her to, tell her.";
      return;
    }
    $("backOff").hidden = BACK; $("backOn").hidden = !BACK;
    if (keep) { $("boxCount").textContent = ""; $("boxList").textContent = ""; QA.aj.locker.box().then(showBox); }
  }

  // ---------- bringing a drawing down to this device (leg 3) ----------
  var BACK = QA.isOn("lockerkeep") && QA.isOn("lockerback"), LK = QA.aj.locker;
  // What this device has already: each drawing's card by id. null if this browser will not keep drawings.
  function onDevice() {
    return QA.store.list().then(function (list) {
      var m = {}; list.forEach(function (c) { m[c.id] = c; }); return m;
    }, function () { return null; });
  }
  // Puts a drawing from the locker into this device's sketchbook, as it was sent. If the device has an older
  // one under the same id, that one is kept first as an "Older version", so nothing is lost.
  function keepHere(d, had) {
    var P = QA.renderFinal(d), full = QA.el("canvas", { width: d.w, height: d.h }), strokes = 0;
    P.render(full.getContext("2d"));
    var t = QA.el("canvas", { width: 360, height: Math.round(360 * d.h / d.w) });
    t.getContext("2d").drawImage(full, 0, 0, t.width, t.height);
    d.log.forEach(function (op) { if (op.k === "s") strokes++; });
    var card = { id: d.id, title: String(d.title || ""), created: d.created, updated: d.updated, w: d.w, h: d.h,
      strokes: strokes, thumb: t.toDataURL("image/jpeg", 0.82), finished: QA.finished.ids().indexOf(d.id) !== -1 };
    return (had ? QA.store.snapshot(d.id) : Promise.resolve()).then(function () { return QA.store.save(d, card); });
  }
  function bringBtn(it, had) {
    var word = had ? "Bring the newer one" : "Bring to this device";
    var b = QA.el("button", { class: "btn small", type: "button", text: word });
    b.addEventListener("click", function () {
      b.disabled = true; b.textContent = "Bringing.";
      LK.get(it.id).then(function (r) {
        var d = r && r.doc;
        if (!r.ok || !QA.isDoc(d) || d.id !== it.id || d.kind || !d.log.length) {
          b.disabled = false; b.textContent = word;
          QA.toast(r.status === 401 ? "You've been signed out. Sign in again."
            : r.status === 404 ? "That drawing is no longer in your locker."
            : r.status === 0 ? "The site can't be reached. Check the internet and try again."
            : "That didn't work. Try again in a moment.");
          if (r.status === 404) LK.box().then(showBox);
          return;
        }
        return keepHere(d, had).then(function () {
          QA.toast(had ? "The newer one is on this device. The one that was here is kept as an older version." : "It's on this device now. Look on My timeline.");
          if (lastBox) showBox(lastBox);
        }, function () {
          b.disabled = false; b.textContent = word;
          QA.toast("This browser wouldn't keep the drawing. It is still safe in your locker.");
        });
      });
    });
    return b;
  }
  var lastBox = null;

  // ---------- what is in the locker (leg 2) ----------
  function mb(n) { return n > 0 && n < 104858 ? Math.max(1, Math.round(n / 1024)) + " KB" : (Math.round(n / 104857.6) / 10) + " MB"; }
  function showBox(r) {
    var list = $("boxList");
    list.textContent = "";
    if (!r.ok) { say("boxCount", r.status === 401 ? "" : "The locker's list couldn't be read just now."); return; }
    lastBox = r;
    if (!BACK) { fillBox(r.box, null); return; }
    onDevice().then(function (here) { if (lastBox === r) fillBox(r.box, here); });
  }
  function fillBox(b, here) {
    var list = $("boxList");
    list.textContent = "";
    say("boxCount", b.items.length
      ? "In your locker: " + b.items.length + " of " + b.max.count + " drawings, " + mb(b.bytes) + " of " + mb(b.max.total) + "."
      : "Your locker is empty. It has room for " + b.max.count + " drawings.");
    // Beside each drawing: is it on this device too, or can it be brought down?
    function back(it) {
      if (!BACK || !here) return null;
      var mine = here[it.id];
      if (!mine) return bringBtn(it, false);
      if ((mine.updated || 0) === it.updated) return QA.el("span", { class: "tag lk", text: "On this device too" });
      if ((mine.updated || 0) > it.updated) return QA.el("span", { class: "tag lk", text: "This device has a newer one" });
      return bringBtn(it, true);
    }
    if (BACK && !here && b.items.length) say("boxCount", $("boxCount").textContent + " This browser won't keep drawings, so none can be brought down here.");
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
        back(it),
        take
      ]));
    });
  }

  $("outBtn").addEventListener("click", function () {
    var b = this; b.disabled = true;
    (asAJ ? QA.aj.signOut() : QA.aj.locker.signOut()).then(function (r) {
      b.disabled = false;
      if (!r.ok) { QA.toast("That didn't work. Try again in a moment."); return; }
      QA.toast("Signed out. See you soon.");
      if (asAJ) { asAJ = false; start(); return; }
      offer(!!(r.locker && r.locker.open));
      show("paneIn");
    });
  });

  // ---------- an invitation's link (24 Dec 2026, the switch `invitecard`) ----------
  // AJ's page makes an invitation to paste into a message; its link is this page with #join=word-word-word-42 on
  // the end. The part after # is never sent to the server. It is read once, here, and taken out of the address
  // bar at once, so the word is not left in a bookmark or a shared address. Then the sign-up form opens with the
  // word typed in. Nothing else changes: the word is still checked by the server, once, like one typed by hand.
  var came = null;
  (function () {
    var m = QA.isOn("invitecard") && /^#join(?:=([A-Za-z0-9-]{1,80}))?$/.exec(location.hash);
    if (!m) return;
    came = (m[1] || "").replace(/-/g, " ").trim();
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
  })();
  function invited(s, name) {
    var word = came;
    came = null;
    if (name) { QA.toast("This device is already signed in as " + name + ". To use the invitation, sign out first, then open its link again."); return false; }
    if (!s.open) { say("inMsg", "That invitation can't be used just now: no invite word is open. Ask AJ for a new one."); return false; }
    $("joinInvite").value = word;
    $("joinHello").hidden = false;
    say("joinMsg", ""); show("paneJoin");
    if (word) setTimeout(function () { $("joinName").focus(); }, 60);
    return true;
  }

  // ---------- where to start ----------
  function start() {
    show("paneWait");
    Promise.all([QA.aj.locker.state(true), ONE ? QA.aj.state(true) : null]).then(function (r) {
      var s = r[0], aj = !!(r[1] && r[1].ok && r[1].signedIn);
      if (!s.ok) { show("paneOff"); return; }
      offer(s.open);
      if (came !== null && invited(s, aj ? "AJ" : s.signedIn ? s.name : "")) return;
      if (aj) { done("AJ", false, true); return; }
      if (s.signedIn) { done(s.name, false, false, s.reset); return; }
      show("paneIn");
    });
  }
  $("againBtn").addEventListener("click", start);
  $("resetSeen").addEventListener("click", function () {
    QA.aj.locker.seen().then(function (r) { if (r.ok) $("resetNote").hidden = true; else QA.toast("That didn't work. Try again in a moment."); });
  });
  start();
})();
