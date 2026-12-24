/* QriousArt: AJ's sign-in page. The first time, it asks for her password to be chosen. After that it signs
 * her in, shows what she has hidden, and signs her out. The talking to the server is in js/aj.js.
 * Added 8 Dec 2026 (the switch `post`): the list "What is public", every drawing AJ has put on show from
 * "My timeline", where it shows and the day it went up, each with Take down. Nothing is put on show from here. */
(function () {
  "use strict";
  var QA = window.QA;
  function $(id) { return document.getElementById(id); }
  if (!QA.isOn("signin")) { location.replace("index.html"); return; }

  QA.mountSettings($("settingsBox"));
  // One login (16 Dec 2026): everybody signs in on the one sign-in page, AJ too (her name there is AJ). This page
  // keeps the very first choosing of her password, and everything she looks after once she is signed in.
  var ONE = QA.isOn("onelogin") && QA.isOn("lockerkeep") && QA.isOn("locker");
  var LINES = ONE && QA.isOn("lines"), NAMES = ONE && QA.isOn("names");
  if (ONE) {
    document.title = "AJ's page \u00b7 QriousArt";
    $("doneLead").textContent = "You're signed in on this device. Your studio drawings are saved on the server and open on any device you sign in on. On My timeline, each drawing has \u201cWho can see it\u201d: Only me, or one of your public timelines.";
    $("tlLink").href = "timeline.html?who=mine";
    $("footWords").textContent = "This page is only for AJ. Everyone else can draw and replay with no login at all, or sign in with a sketchbook login AJ invited them to make.";
  }
  if (LINES) $("postHint").textContent = "Every drawing that everyone can see, and the timeline it is on. Take down removes one from public view. The drawing itself stays safe on its owner's own timeline.";

  var PANES = ["paneWait", "paneFirst", "paneIn", "paneDone", "paneOff"];
  function show(name) {
    if (ONE && name === "paneIn") { location.replace("locker.html"); return; }   // the one sign-in page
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
    listPublic();
    listNames();
  }

  // A button that asks "Really?" first, and does the thing on the second tap within 4 seconds.
  function twice(word, really, go) {
    var b = QA.el("button", { class: "btn small", type: "button", text: word }), armed = false;
    b.addEventListener("click", function () {
      if (armed) { b.disabled = true; go(); return; }
      armed = true; b.textContent = really; b.classList.add("danger");
      setTimeout(function () { armed = false; b.textContent = word; b.classList.remove("danger"); }, 4000);
    });
    return b;
  }

  // ---------- what is public (the switch `post`) ----------
  var PO = QA.isOn("shelf") && QA.isOn("post") ? QA.aj.post : null;
  function lineWords(it, post) {
    var n = "";
    post.lines.forEach(function (l) { if (l.id === it.line) n = l.name; });
    return "On the " + (n || "Main timeline") + (it.by ? ", by " + it.by : "");
  }
  function whereWords(on) { return on.timeline && on.feed ? "On your timeline and the main feed" : on.timeline ? "On your timeline" : on.feed ? "On the main feed" : "Nowhere"; }
  function paintPublic(post) {
    var box = $("postList");
    box.textContent = "";
    paintLines(post);
    if (!post.items.length) { box.appendChild(QA.el("p", { class: "soft", text: LINES ? "Nothing is public yet. On My timeline, choose a public timeline under a drawing and it will be listed here." : "Nothing is public yet. Switch a drawing on from My timeline and it will be listed here." })); return; }
    var ul = QA.el("ul", { class: "aj-list" });
    post.items.forEach(function (it) {
      var take = twice("Take down", "Really take it down?", function () {
        PO.take(it.id).then(function (r) {
          if (r.ok) { QA.shelfAgain(); QA.toast("“" + it.title + "” is taken down. Nobody else can see it now."); paintPublic(r.post); listHidden(); return; }
          take.disabled = false;
          if (r.status === 401) { QA.toast("You've been signed out. Sign in again."); show("paneIn"); return; }
          QA.toast(r.status === 0 ? "The site can't be reached. Check the internet and try again." : "That didn't work. Try again in a moment.");
        });
      });
      ul.appendChild(QA.el("li", null, [
        QA.el("span", { class: "aj-name" }, [
          QA.el("a", { href: "replay.html?art=" + encodeURIComponent(it.file), text: it.title }),
          QA.el("span", { class: "soft aj-sub", text: (LINES ? lineWords(it, post) : whereWords(it.on)) + (it.up ? ". Went up on " + QA.fmtDate(it.up * 1000) : "") })
        ]),
        take
      ]));
    });
    box.appendChild(ul);
    box.appendChild(QA.el("p", { class: "soft aj-hint", text: post.items.length + " of " + post.max.count + " public drawings." }));
  }
  // ---------- the public timelines (the switch `lines`) ----------
  // Main and Community are always there. AJ can make more, give any of them a new name, and drop one she made
  // once nothing is on it. Each answer carries the whole list again, so the page always shows what the server has.
  function lineOff(r, msg) {
    if (r.status === 401) { QA.toast("You've been signed out. Sign in again."); show("paneIn"); return; }
    var m = r.error === "name" ? "A timeline's name needs 2 to " + (r.max || 30) + " letters, numbers or spaces."
      : r.error === "full" ? "You have " + (r.max || 10) + " public timelines, the most there can be. Drop one you no longer need first."
      : r.error === "used" ? "That timeline still has drawings on it. Move them or take them off first."
      : r.error === "gone" ? "That timeline is no longer there."
      : r.status === 0 ? "The site can't be reached. Check the internet and try again." : "That didn't work. Try again in a moment.";
    if (msg) say("lineMsg", m); else QA.toast(m);
  }
  function paintLines(post) {
    $("linesBox").hidden = !(LINES && PO);
    if (!LINES || !PO) return;
    var box = $("linesList"), ul = QA.el("ul", { class: "aj-list" }), count = {};
    post.items.forEach(function (it) { count[it.line] = (count[it.line] || 0) + 1; });
    box.textContent = "";
    post.lines.forEach(function (l) {
      var n = count[l.id] || 0, own = l.id !== "main" && l.id !== "community";
      var li = QA.el("li", null, [QA.el("span", { class: "aj-name" }, [
        QA.el("a", { href: "timeline.html?line=" + encodeURIComponent(l.id), text: l.name }),
        QA.el("span", { class: "soft aj-sub", text: (n === 0 ? "Nothing on it yet" : n === 1 ? "1 drawing" : n + " drawings") +
          (l.id === "main" ? ". The front page shows the newest from here." : l.id === "community" ? ". Where your friends' drawings go unless you choose another." : ".") +
          (l.by && QA.isOn("suggest") ? " Suggested by " + l.by + ": its top says so." : "") })
      ])]);
      // A timeline a friend suggested (24 Dec 2026, the switch `suggest`): AJ can take the "suggested by" off.
      if (l.by && QA.isOn("suggest")) {
        var un = twice("Take \u201csuggested by\u201d off", "Really take it off?", function () {
          PO.lineUnby(l.id, l.name).then(function (r) {
            if (r.ok) { QA.shelfAgain(); QA.toast("Taken off. The timeline stays."); paintPublic(r.post); return; }
            un.disabled = false; lineOff(r);
          });
        });
        li.appendChild(un);
      }
      var rn = QA.el("button", { class: "btn small", type: "button", text: "Rename" });
      rn.addEventListener("click", function () {
        var old = li.querySelector("form");
        if (old) { old.remove(); return; }
        var inp = QA.el("input", { type: "text", maxlength: String(post.max.name), "aria-label": "A new name for " + l.name }), ok = QA.el("button", { class: "btn small primary", type: "submit", text: "Save" });
        inp.value = l.name;
        var f = QA.el("form", { class: "aj-rename" }, [inp, ok]);
        f.addEventListener("submit", function (ev) {
          ev.preventDefault();
          var name = inp.value.replace(/\s+/g, " ").trim();
          if (name.length < 2) { QA.toast("A timeline's name needs at least 2 letters."); inp.focus(); return; }
          ok.disabled = true;
          PO.lineName(l.id, name).then(function (r) {
            if (r.ok) { QA.shelfAgain(); QA.toast("Renamed. Everyone sees the new name."); paintPublic(r.post); return; }
            ok.disabled = false; lineOff(r);
          });
        });
        li.appendChild(f); inp.focus(); inp.select();
      });
      li.appendChild(rn);
      if (own && n === 0) {
        var drop = twice("Drop", "Really drop it?", function () {
          PO.lineDrop(l.id).then(function (r) {
            if (r.ok) { QA.shelfAgain(); QA.toast("Dropped."); paintPublic(r.post); return; }
            drop.disabled = false; lineOff(r);
            if (r.error === "used" || r.error === "gone") listPublic();
          });
        });
        li.appendChild(drop);
      }
      ul.appendChild(li);
    });
    box.appendChild(ul);
    box.appendChild(QA.el("p", { class: "soft aj-hint", text: post.lines.length + " of " + post.max.lines + " public timelines. One you made can be dropped once nothing is on it." }));
    $("lineForm").hidden = post.lines.length >= post.max.lines;
  }
  $("lineForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var name = $("lineName").value.replace(/\s+/g, " ").trim(), form = this;
    if (name.length < 2) { say("lineMsg", "Give it a name first, such as Animals."); $("lineName").focus(); return; }
    say("lineMsg", "Making."); busy(form, true);
    PO.lineMake(name).then(function (r) {
      busy(form, false);
      if (r.ok) { say("lineMsg", ""); $("lineName").value = ""; QA.shelfAgain(); QA.toast("Made. It has its own tab on the timeline page once a drawing is on it."); paintPublic(r.post); return; }
      lineOff(r, true);
    });
  });

  // ---------- the sketchbook logins by name, and a new password for one (the switch `names`) ----------
  // AJ sees names, when each was made and how many drawings it holds: never a password, never a drawing.
  // A new password is typed twice, sent once, and kept nowhere on this page.
  function paintNames(names) {
    var box = $("namesList");
    box.textContent = "";
    var ul = QA.el("ul", { class: "aj-list" });
    names.forEach(function (n) {
      var sub = n.aj ? "This is you. Your drawings: " + n.drawings + "."
        : "Made " + day(n.made) + ". " + (n.drawings === 1 ? "1 drawing" : n.drawings + " drawings") + " saved." +
          (n.reset ? " You set a new password on " + day(n.reset) + ", and they have not signed in and seen the note yet." : "");
      var li = QA.el("li", null, [QA.el("span", { class: "aj-name" }, [QA.el("span", { text: n.name }), QA.el("span", { class: "soft aj-sub", text: sub })])]);
      if (!n.aj) {
        var b = QA.el("button", { class: "btn small", type: "button", text: "Set a new password" });
        b.addEventListener("click", function () {
          var old = li.querySelector("form");
          if (old) { old.remove(); return; }
          li.appendChild(resetForm(n));
          li.querySelector("input").focus();
        });
        li.appendChild(b);
      }
      ul.appendChild(li);
    });
    if (!names.length) box.appendChild(QA.el("p", { class: "soft", text: "Nobody has a sketchbook login yet." }));
    else box.appendChild(ul);
  }
  function resetForm(n) {
    var a = QA.el("input", { type: "password", autocomplete: "new-password", maxlength: "200", "aria-label": "A new password for " + n.name }),
      b = QA.el("input", { type: "password", autocomplete: "new-password", maxlength: "200", "aria-label": "The new password again" }),
      ok = QA.el("button", { class: "btn small primary", type: "submit", text: "Save the new password" }),
      msg = QA.el("p", { class: "aj-msg", role: "alert" });
    var f = QA.el("form", { class: "aj-reset" }, [
      QA.el("label", null, ["New password for " + n.name + " ", a]), QA.el("label", null, ["Type it again ", b]), ok, msg,
      QA.el("p", { class: "soft aj-hint", text: "At least 8 letters, numbers or spaces. Their old password stops working at once." })]);
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (a.value.length < 8) { msg.textContent = "It needs at least 8 letters, numbers or spaces."; a.focus(); return; }
      if (a.value !== b.value) { msg.textContent = "The two don't match. Try typing them again."; b.value = ""; b.focus(); return; }
      msg.textContent = "Saving."; ok.disabled = true;
      LK.reset(n.name, a.value).then(function (r) {
        a.value = b.value = "";
        if (r.ok && Array.isArray(r.names)) { QA.toast("Done. Tell " + n.name + " the new password yourself. They are signed out everywhere."); paintNames(r.names); return; }
        ok.disabled = false;
        if (r.status === 401) { QA.toast("You've been signed out. Sign in again."); show("paneIn"); return; }
        msg.textContent = r.error === "length" ? "It needs at least " + (r.min || 8) + " letters, numbers or spaces."
          : r.error === "same" ? "The password can't be the same as the name."
          : r.error === "gone" ? "That login is no longer there."
          : r.status === 0 ? "The site can't be reached. Check the internet and try again." : "That didn't work. Try again in a moment.";
      });
    });
    return f;
  }
  function listNames() {
    $("namesBox").hidden = !NAMES;
    if (!NAMES) return;
    LK.names().then(function (r) {
      if (r.ok && Array.isArray(r.names)) { paintNames(r.names); return; }
      $("namesList").textContent = "";
      $("namesList").appendChild(QA.el("p", { class: "soft", text: r.status === 401 ? "Sign in again to see the logins." : "The list isn't answering just now. Try again in a little while." }));
    });
  }

  function listPublic() {
    $("postBox").hidden = !PO;
    $("postHow").hidden = !PO || LINES;
    if (!PO) return;
    PO.list().then(function (r) {
      if (r.ok) { paintPublic(r.post); return; }
      $("postList").textContent = "";
      $("postList").appendChild(QA.el("p", { class: "soft", text: r.status === 401 ? "Sign in again to see what is public." : "The list isn't answering just now. Try again in a little while." }));
    });
  }

  // ---------- the sketchbook login's invite word (the switch `locker`) ----------
  // Signed in as AJ, this is where the invite word is set. Without one, nobody can make a sketchbook login.
  function paintInvite() {
    if (!QA.isOn("locker")) return;
    if (WORDS) { listWords(); return; }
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

  // ---------- AJ's invite words (15 Dec 2026, the switch `invites`) ----------
  // Several open at once, each with a note. The server makes each word and tells it once, in the answer to
  // "Make an invite word"; it is shown here until "Done" and kept nowhere on the device. The list shows notes only.
  var WORDS = QA.isOn("invites"), LK = QA.aj.locker;
  $("inviteForm").hidden = WORDS; $("wordsBox").hidden = !WORDS;
  function off(r) {
    if (r.status === 401) { QA.toast("You've been signed out. Sign in again."); hideWord(); show("paneIn"); return; }
    QA.toast(r.status === 0 ? "The site can't be reached. Check the internet and try again." : "That didn't work. Try again in a moment.");
  }
  function day(s) { return QA.fmtDate(s * 1000); }
  function paintWords(b) {
    var n = b.count === 1 ? " One sketchbook login exists." : " " + (b.count || "No") + " sketchbook logins exist.";
    say("inviteState", (b.open ? (b.open === 1 ? "ONE INVITE WORD IS OPEN" : b.open + " INVITE WORDS ARE OPEN") + ". One word makes one sketchbook login."
      : "No invite word is open, so nobody can make a sketchbook login.") + n);
    var box = $("wordList"); box.textContent = "";
    if (!b.items.length) { box.appendChild(QA.el("p", { class: "soft", text: "None yet. Make one above." })); return; }
    var ul = QA.el("ul", { class: "aj-list" });
    b.items.forEach(function (w) {
      var sub = "Made " + day(w.made) + ". " + (w.state === "used" ? "Claimed by " + w.by + " on " + day(w.at) + "."
        : w.state === "cancelled" ? "Cancelled on " + day(w.at) + "." : "Not claimed yet."), kids = [
        QA.el("span", { class: "aj-name" }, [QA.el("span", { text: w.note || "No note" }), QA.el("span", { class: "soft aj-sub", text: sub })])];
      if (w.state === "open") {
        var c = twice("Cancel", "Really cancel it?", function () {
          LK.cancelInvite(w.id).then(function (r) {
            if (r.ok) { QA.toast("Cancelled. Nobody can use that word now."); paintWords(r.invites); return; }
            c.disabled = false;
            if (r.error === "used") { QA.toast("Too late: that word has just been claimed."); listWords(); return; }
            off(r);
          });
        });
        kids.push(c);
      }
      ul.appendChild(QA.el("li", { class: "aj-" + w.state }, kids));
    });
    box.appendChild(ul);
  }
  function listWords() {
    LK.invites().then(function (r) {
      if (r.ok) { paintWords(r.invites); return; }
      say("inviteState", r.status === 401 ? "Sign in again to see your invite words." : "The invite words aren't answering just now.");
    });
  }
  function hideWord() { $("wordShow").textContent = $("wordFor").textContent = ""; $("wordCardText").value = ""; $("wordNew").hidden = true; }
  // The invitation (24 Dec 2026, the switch `invitecard`; Clive: "could we have the invite link copy the sign up
  // address secret words and an invitation of what they are joining"). Words to paste into a private message: what
  // QriousArt is, what the friend gets, the address and the word. The address ends #join= and the word with dashes
  // for its spaces: the part after # is never sent to any server, and the sign-up page (js/locker.js) types the
  // word in from it and takes it out of the address bar. It is made here, from the one answer that tells the
  // word, and like the word it is kept nowhere: "Done, hide it" clears it.
  var CARD = QA.isOn("invitecard");
  function invitation(word) {
    var where = location.origin + "/locker.html#join=" + word.replace(/ /g, "-");
    var can = QA.isOn("lines") ? "the Community timeline or another of her timelines" : "the main gallery";
    return ["AJ has invited you to QriousArt, her drawing studio, where every drawing can draw itself again.",
      "",
      "You get your own sketchbook and your own timeline, which only you can see. When a drawing is finished you can ask AJ to show it to everyone on " + can
        + (QA.isOn("suggest") && QA.isOn("lines") ? ", and you can suggest a new timeline for it" : "") + ". AJ decides.",
      "",
      "To join, open this link:",
      where,
      "",
      "Your invite word is: " + word,
      "It works once and it is for you only, so please don't pass it on. Make up a sketchbook name (not your real name) and choose a password. You need to be 13 or over. No email, nothing to pay."
    ].join("\n");
  }
  $("wordCard").addEventListener("click", function () {
    var box = $("wordCardText");
    function pick() { box.focus(); box.select(); QA.toast("It's selected. Copy it from your device's menu."); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(box.value).then(function () { QA.toast("Copied. Paste it into a message to your friend only."); }, pick);
    else pick();
  });
  $("wordForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var note = $("wordNote").value.replace(/\s+/g, " ").trim(), form = this;
    if (!note) { say("wordMsg", "Write who it is for first, such as \"for Sam\"."); $("wordNote").focus(); return; }
    say("wordMsg", "Making."); busy(form, true);
    LK.makeInvite(note).then(function (r) {
      busy(form, false);
      if (!r.ok) {
        var m = r.error === "open-full" ? "You have " + r.max + " words open, the most at once. Cancel one you no longer need first."
          : r.error === "list-full" ? "The list is full. Ask Clive to make room." : r.error === "note" ? "Keep the note to " + r.max + " letters or fewer." : "";
        say("wordMsg", m);
        if (!m) off(r);
        return;
      }
      say("wordMsg", ""); $("wordNote").value = "";
      $("wordFor").textContent = "Your new invite word (" + note + "):";
      $("wordShow").textContent = r.word; $("wordNew").hidden = false;
      if (CARD) $("wordCardText").value = invitation(r.word);
      else $("wordCopy").textContent = "Copy";
      paintWords(r.invites); cheer();
    });
  });
  $("wordCopy").addEventListener("click", function () {
    var w = $("wordShow").textContent;
    function pick() { var g = document.createRange(); g.selectNodeContents($("wordShow")); getSelection().removeAllRanges(); getSelection().addRange(g); QA.toast("It's selected. Copy it from your device's menu."); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(w).then(function () { QA.toast("Copied."); }, pick);
    else pick();
  });
  $("wordDone").addEventListener("click", hideWord);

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
    hideWord();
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
