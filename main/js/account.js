/* The account page of the main site (the run accounts, the switch `accounts`; docs/ideas/mainsite.md, THE CONTRACT).
   Signing in, making a free account (an address, a password, two ticks, then a code from a letter), getting back
   in, and, signed in: choosing up to three of this device's drawings to keep in the account, the sketchbook's
   made-up name, the tick about memberships, a new password, a new address, closing the account. With the switch
   `paying` on (the run paying): the membership, the family's sketchbooks, and a family's device.
   IT ASKS THE SERVER NOTHING ITSELF: every question goes through the site's one sign-in script (QA.aj.acct), each
   by a tap. A password is held only until the question that needs it has gone, in this page's memory, and is
   written nowhere. Nothing on the device is removed or changed by this page. */
(function () {
  "use strict";
  var QA = window.QA, A = QA.aj && QA.aj.acct, LK = QA.aj && QA.aj.locker;
  function $(id) { return document.getElementById(id); }
  if (!A || !A.on) { location.replace("index.html"); return; }

  var VIEWS = { "in": ["vIn", "Sign in"], join: ["vJoin", "Make a free account"], code: ["vCode", "Type the code"], forgot: ["vForgot", "Get back in"],
    fresh: ["vNew", "Choose a new password"], me: ["vMe", "Your account"], fam: ["vFam", "Whose sketchbook?"], kid: ["vKid", "Your sketchbook"] };
  var open = true;          // is sign-up open (the server says)
  var held = null;          // a sign-up waiting for its code: {email, pw}. In memory only, let go as soon as it is used.
  var backMail = "";        // the address a get-back-in code was asked for

  function says(text, bad) {
    var p = $("acSays");
    p.hidden = !text; p.textContent = text || ""; p.classList.toggle("bad", !!bad);
    if (text) p.scrollIntoView({ block: "nearest" });
  }
  function show(view, keepSays) {
    Object.keys(VIEWS).forEach(function (k) { $(VIEWS[k][0]).hidden = k !== view; });
    $("acWait").hidden = true;
    $("acTitle").textContent = VIEWS[view][1];
    document.title = VIEWS[view][1] + ": QriousArt";
    if (!keepSays) says("");
    if (view !== "code") held = null;   // a sign-up's password is let go as soon as its page is left
    if (view === "in") { $("joinOffer").hidden = !open; $("joinShut").hidden = open; }
    if (view === "join" && !$("jnName").value) $("jnName").value = idea();
    try { $("acTitle").focus({ preventScroll: true }); window.scrollTo(0, 0); } catch (e) {}
  }
  // A made-up name, suggested by the page: two plain words.
  function idea() {
    var a = ["Blue", "Red", "Green", "Amber", "Silver", "Golden", "Purple", "Orange", "Quiet", "Bright", "Misty", "Sunny"];
    var b = ["Fox", "Otter", "Heron", "Robin", "Badger", "Hare", "Wren", "Owl", "Finch", "Newt", "Swift", "Moth"];
    return a[Math.floor(Math.random() * a.length)] + " " + b[Math.floor(Math.random() * b.length)];
  }
  function mins(secs) { var m = Math.max(1, Math.ceil((Number(secs) || 60) / 60)); return m + (m === 1 ? " minute" : " minutes"); }
  // What the server said, in plain words. what: "in", "code", "join", "mail", or nothing.
  function why(r, what) {
    r = r || {};
    if (r.status === 0) return "The site can't be reached. Check the internet and try again.";
    if (r.error === "paused") return "Too many wrong tries. Wait about " + mins(r.wait) + ", then try again.";
    if (r.error === "slow") return "Too many codes have been asked for just now. Wait an hour, then try again.";
    if (r.error === "wrong") return (what === "in" ? "That address and password do not match." : "That is not your password.") + left(r);
    if (r.error === "code") return "That code is not right, or it has run out." + left(r);
    if (r.error === "email") return "That does not look like an email address we can send to. Check it and try again.";
    if (r.error === "length") return "A password needs at least " + (r.min || 8) + " letters.";
    if (r.error === "same") return what === "mail" ? "That is the address your account already has." : "Choose a password that is not your email address.";
    if (r.error === "ticks") return "Both boxes need a tick: 18 or over, and the small print.";
    if (r.error === "name") return "A name needs 2 to " + (r.max || 30) + " letters.";
    if (r.error === "full" && r.status === 403) return "Every free place is taken for now. More will open.";
    if (r.error === "have") return "That address already has an account. Sign in with its password, or press \"I forgot my password\".";
    if (r.error === "post") return "The letter could not be sent. Try again in a few minutes.";
    if (r.error === "signed-out") return "You've been signed out. Sign in again.";
    return "That didn't work. Try again in a moment.";
  }
  function left(r) { return typeof r.left === "number" && r.left > 0 ? " " + r.left + (r.left === 1 ? " more try" : " more tries") + " before a 15 minute rest." : ""; }
  // A form at work: its button waits, so one tap is one question.
  function busy(form, on) {
    Array.prototype.forEach.call(form.querySelectorAll("button"), function (b) { b.disabled = !!on; });
  }
  function on(form, go) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var p = go();
      if (!p) return;
      busy(form, true);
      p.then(function () { busy(form, false); }, function () { busy(form, false); says("That didn't work. Try again in a moment.", true); });
    });
  }
  function val(id) { return String($(id).value || ""); }
  function clear() { Array.prototype.forEach.call(arguments, function (id) { $(id).value = ""; }); }
  function signedIn(r) { return !!(r && r.ok && r.acct && r.acct.signedIn); }

  // ---------- not signed in ----------
  Array.prototype.forEach.call(document.querySelectorAll("[data-to]"), function (b) {
    b.addEventListener("click", function () { show(b.getAttribute("data-to")); });
  });
  $("toJoin").addEventListener("click", function () { show("join"); });
  $("toForgot").addEventListener("click", function () { $("fgMail").value = val("inMail"); show("forgot"); });
  $("jnAnother").addEventListener("click", function () { $("jnName").value = idea(); });

  on($("fIn"), function () {
    var mail = val("inMail").trim(), pw = val("inPass");
    if (!mail || !pw) { says("Type your email address and your password.", true); return null; }
    return A.signIn(mail, pw).then(function (r) {
      clear("inPass");
      if (!signedIn(r)) { says(why(r, "in"), true); return; }
      me("You're signed in.");
    });
  });

  on($("fJoin"), function () {
    var mail = val("jnMail").trim(), pw = val("jnPass");
    if (!mail) { says("Type your email address.", true); return null; }
    if (pw.length < 8) { says("A password needs at least 8 letters.", true); return null; }
    if (!$("jnAdult").checked || !$("jnTerms").checked) { says("Both boxes need a tick: 18 or over, and the small print.", true); return null; }
    return A.join(mail, pw, { adult: true, terms: true, name: val("jnName").trim(), tell: $("jnTell").checked, web: val("jnWeb") }).then(function (r) {
      if (!r.ok || !r.sent) { says(why(r, "join"), true); return; }
      held = { email: mail, pw: pw };
      clear("jnPass", "cdCode");
      $("cdMail").textContent = mail;
      show("code");
    });
  });

  on($("fCode"), function () {
    if (!held) { show("join"); says("Please start again: this page no longer has the sign-up it was waiting for.", true); return null; }
    var code = val("cdCode").replace(/\s+/g, "");
    if (!/^[0-9]{6}$/.test(code)) { says("The code is six numbers. Type it as it is in the letter.", true); return null; }
    return A.code(held.email, code, held.pw).then(function (r) {
      if (signedIn(r)) { held = null; clear("cdCode", "jnMail", "jnName"); me("Your account is made, and you're signed in."); return; }
      if (r.error === "have") { $("inMail").value = held.email; held = null; show("in"); says(why(r), true); return; }
      says(why(r), true);
    });
  });

  on($("fForgot"), function () {
    var mail = val("fgMail").trim();
    if (!mail) { says("Type the email address of your account.", true); return null; }
    return A.forgot(mail, val("fgWeb")).then(function (r) {
      if (!r.ok || !r.sent) { says(why(r), true); return; }
      backMail = mail;
      $("nwMail").textContent = mail;
      clear("nwCode", "nwPass");
      show("fresh");
    });
  });

  on($("fNew"), function () {
    var code = val("nwCode").replace(/\s+/g, ""), pw = val("nwPass");
    if (!/^[0-9]{6}$/.test(code)) { says("The code is six numbers. Type it as it is in the letter.", true); return null; }
    if (pw.length < 8) { says("A password needs at least 8 letters.", true); return null; }
    return A.fresh(backMail, code, pw).then(function (r) {
      clear("nwPass");
      if (!signedIn(r)) { says(why(r), true); return; }
      clear("nwCode");
      me("Your new password is set, and you're signed in. Your other devices were signed out.");
    });
  });

  // ---------- signed in ----------
  function me(words) {
    return A.state().then(function (s) {
      if (!s.ok || !s.signedIn) { show("in"); return; }
      $("meName").textContent = s.name;
      $("meMail").textContent = s.email;
      $("meNewName").value = s.name;
      $("meTell").checked = !!s.tell;
      $("fMailCode").hidden = true;
      closeAsk(false);
      show("me");
      if (words) says(words);
      drawings();
      pay(0);
    });
  }

  $("meOut").addEventListener("click", function () {
    var b = $("meOut");
    b.disabled = true;
    A.signOut().then(function (r) {
      b.disabled = false;
      if (!r || !r.ok) { says(why(r), true); return; }
      if (r.acct && r.acct.fam) { first(); return; }      // a family's device: back to the names
      show("in"); says("You're signed out on this device.");
    });
  });

  // The drawings the account keeps, and the ones on this device that it does not: up to three are CHOSEN to go up.
  var saving = 0;
  function drawings() {
    var box = $("chooseBox"), list = $("chooseList"), go = $("chooseGo");
    return Promise.all([A.room(), QA.store.list().catch(function () { return []; })]).then(function (r) {
      var room = r[0], here = r[1];
      if (!room.ok) { $("keepWords").textContent = "The list of your drawings could not be fetched just now. Try again in a moment."; box.hidden = true; return; }
      var inAcct = {};
      room.items.forEach(function (it) { inAcct[it.id] = true; });
      $("keepWords").textContent = "Your account is keeping " + room.kept + " of " + room.keep + " drawings" +
        (room.binned ? ", and " + room.binned + " more in its recycle bin" : "") + ". They open on any device you sign in on.";
      var fresh = here.filter(function (m) { return m && !inAcct[m.id] && (Number(m.strokes) || 0) > 0; });
      box.hidden = !fresh.length;
      if (!fresh.length) return;
      $("chooseWords").textContent = room.room
        ? (fresh.length === 1 ? "One drawing on this device is not in your account. Tick it if you want your account to keep it too."
          : fresh.length + " drawings on this device are not in your account. Tick the ones you want your account to keep too" +
            (fresh.length > room.room ? ": it has room for " + (room.room === 1 ? "one more." : room.room + " more.") : "."))
        : "Your account is keeping as many drawings as a free account keeps. To keep a different one, move one to the recycle bin on My drawings first. These are on this device only:";
      list.textContent = "";
      var ticks = [];
      function count() {
        var n = ticks.filter(function (t) { return t.checked; }).length;
        ticks.forEach(function (t) { t.disabled = !!saving || (!t.checked && n >= room.room); });
        go.disabled = !!saving || !n;
        go.hidden = !room.room;
      }
      fresh.forEach(function (m) {
        var t = QA.el("input", { type: "checkbox", value: m.id });
        t.addEventListener("change", count);
        ticks.push(t);
        var img = /^data:image\//.test(m.thumb || "") ? QA.el("img", { src: m.thumb, alt: "" }) : "";
        list.appendChild(QA.el("li", null, [QA.el("label", null, [img, QA.el("span", null, [room.room ? t : "", " ", String(m.title || "Untitled")])])]));
      });
      count();
      go.onclick = function () {
        var ids = ticks.filter(function (t) { return t.checked; }).map(function (t) { return t.value; });
        if (!ids.length || !LK) return;
        saving = LK.keepMany(ids);
        count();
        says("Saving " + (ids.length === 1 ? "one drawing" : ids.length + " drawings") + " to your account, one at a time. Keep this page open until it says they are saved.");
        watch(ids);
      };
    });
  }
  // The chosen drawings go up one at a time (the site's own line of copies, js/aj.js). This only looks at how they fare.
  function watch(ids) {
    var t0 = Date.now();
    (function look() {
      var states = ids.map(function (id) { return LK.autoState(id); });
      var done = states.every(function (s) { return s && (s.ok || (s.err && /^(out|big|full)$/.test(s.err))); });
      if (!done && Date.now() - t0 < 600000) { setTimeout(look, 1200); return; }
      saving = 0;
      var good = states.filter(function (s) { return s && s.ok; }).length, bad = ids.length - good;
      drawings().then(function () {
        if (!bad) { says(good === 1 ? "Saved. Your account keeps that drawing now." : "Saved. Your account keeps those " + good + " drawings now."); return; }
        var s = states.filter(function (x) { return !x || !x.ok; })[0] || {};
        says((good ? good + " saved. " : "") + (bad === 1 ? "One drawing was" : bad + " drawings were") + " not saved: " +
          (s.err === "full" ? "your account is keeping as many as a free account keeps." : s.err === "big" ? "it is too big for the server." :
            s.err === "out" ? "this device was signed out. Sign in and try again." : "the site could not be reached. It will try again by itself."), true);
      });
    })();
  }

  on($("fName"), function () {
    return A.name(val("meNewName").trim()).then(function (r) {
      if (!signedIn(r)) { says(why(r), true); return; }
      $("meName").textContent = r.acct.name; $("meNewName").value = r.acct.name;
      says("The sketchbook is called " + r.acct.name + " now.");
    });
  });

  $("meTell").addEventListener("change", function () {
    var t = $("meTell"), want = t.checked;
    t.disabled = true;
    A.tell(want).then(function (r) {
      t.disabled = false;
      if (!signedIn(r)) { t.checked = !want; says(why(r), true); return; }
      t.checked = !!r.acct.tell;
      says(r.acct.tell ? "We will write to you once, when memberships open." : "We will not write to you about memberships.");
    });
  });

  on($("fPass"), function () {
    var now = val("pwNow"), next = val("pwNext");
    if (!now) { says("Type your password as it is now.", true); return null; }
    if (next.length < 8) { says("A password needs at least 8 letters.", true); return null; }
    return A.pass(now, next).then(function (r) {
      clear("pwNow", "pwNext");
      if (!signedIn(r)) { says(why(r), true); return; }
      says("Your password is changed. Your other devices were signed out.");
    });
  });

  on($("fMail"), function () {
    var mail = val("mlMail").trim(), pw = val("mlPass");
    if (!mail || !pw) { says("Type the new address and your password.", true); return null; }
    return A.mail(pw, mail).then(function (r) {
      clear("mlPass");
      if (!r.ok || !r.sent) { says(why(r, "mail"), true); return; }
      $("mlTo").textContent = mail;
      clear("mlCode");
      $("fMailCode").hidden = false;
      says("A code is on its way to the new address. Type it below.");
    });
  });
  on($("fMailCode"), function () {
    var code = val("mlCode").replace(/\s+/g, "");
    if (!/^[0-9]{6}$/.test(code)) { says("The code is six numbers. Type it as it is in the letter.", true); return null; }
    return A.mailCode(code).then(function (r) {
      if (!signedIn(r)) { says(why(r), true); return; }
      clear("mlCode", "mlMail");
      $("fMailCode").hidden = true;
      $("meMail").textContent = r.acct.email;
      says("Your address is changed. You sign in with " + r.acct.email + " from now on.");
    });
  });

  // Closing is asked twice: the first button only shows the second.
  function closeAsk(sure) {
    $("clAsk").hidden = !!sure; $("clSure").hidden = !sure; $("clNo").hidden = !sure;
  }
  $("fClose").addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (!val("clPass")) { says("Type your password first.", true); return; }
    closeAsk(true);
    says("Are you sure? Closing removes your account and every drawing it keeps from our server, and it cannot be undone.", true);
  });
  $("clNo").addEventListener("click", function () { closeAsk(false); clear("clPass"); says(""); });
  $("clSure").addEventListener("click", function () {
    var b = $("clSure"), pw = val("clPass");
    b.disabled = true;
    A.close(pw).then(function (r) {
      b.disabled = false;
      clear("clPass");
      if (!r || !r.closed) { closeAsk(false); says(why(r), true); return; }
      open = !!(r.acct && r.acct.open);
      show("in");
      says("Your account is closed, and its drawings are removed from our server. Drawings saved on this device are still here.");
    });
  });

  // ---------- memberships and the family (the run paying, the switch `paying`) ----------
  // NOTHING IS PAID HERE. A button asks the server for the address of one of Stripe's own pages and goes there.
  // Coming back to "#thanks" changes nothing: the page only looks until the server says Stripe has told it.
  var P = QA.aj.pay, F = QA.aj.fam, pick = null;
  function day(d) { var t = new Date(d + "T12:00:00"); return isNaN(t) ? d : t.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }); }
  function pay(n) {
    if (!P.on) return;
    P.state().then(function (r) {
      var p = r.pay, h = location.hash;
      if (!r.ok || !p) return;
      var buy = p.open && !p.member && (QA.isOn("payopen") || h === "#member"), any = buy || p.member || !!p.kind;
      $("payOff").hidden = any; $("payBox").hidden = !any;
      $("payTest").hidden = !p.test; $("payBuy").hidden = !buy; $("payMan").hidden = !p.manage;
      $("payWords").textContent = p.member
        ? "You have a membership for " + (p.kind === "family" ? "a family" : "one sketchbook") + (p.founding ? ", and you are founding member number " + p.founding : "") + ". " +
          (p.kind === "family" ? "Each sketchbook" : "It") + " keeps up to " + p.keep + " drawings. " + (p.renews ? "It renews on " : "It will not renew, and runs until ") + day(p.until) + "."
        : p.kind ? "Your membership ended on " + day(p.until) + ". Nothing is removed: every drawing can still be opened and saved as a file. Adding more needs a membership." : "";
      if (h === "#thanks") {
        $("acTitle").textContent = "Thank you";
        if (p.member) says("Thank you. Your membership has started.");
        else if (n < 20) { says("Thank you. We are waiting for Stripe to tell us about your payment. It usually takes a few seconds."); setTimeout(function () { pay(n + 1); }, 3000); return; }
        else says("Stripe has not told us about your payment yet. You can close this page: your membership starts as soon as it does. If nothing has changed in an hour, write to us.", true);
      } else if (h === "#member") $("member").scrollIntoView();
      if (n) drawings();
      fam();
    });
  }
  // To one of Stripe's own pages, at the address the server gave.
  function away(p, b) {
    b.disabled = true;
    p.then(function (r) {
      b.disabled = false;
      if (r.ok && r.url) location.assign(r.url);
      else says(r.error === "shut" ? "Memberships are not open just now." : r.error === "have" ? "You already have a membership." : r.error === "stripe" ? "Stripe's page could not be opened. Try again in a few minutes." : why(r), true);
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-kind]"), function (b) {
    b.addEventListener("click", function () { away(P.start(b.getAttribute("data-kind")), b); });
  });
  $("payManage").addEventListener("click", function () { away(P.manage(), $("payManage")); });

  // THE FAMILY, for the adult. Each: [the words, a name?, a sketchbook's password?, the adult's own?, said after].
  var FORMS = { add: ["A new sketchbook: a made-up name, and a password for the child to type.", 1, 1, 0, "The sketchbook is added."],
    name: ["A new name for ", 1, 0, 0, "The name is changed."],
    pass: ["A new password for ", 0, 1, 1, "The new password is set. That sketchbook was closed wherever it was open."],
    dev: ["From now on this device shows your family's sketchbook names to anyone who uses it, and each opens with its own password.", 0, 0, 1,
      "This device is set up for your family. Sign out, and it shows the names to choose from."] }, B = "btn line";
  // A button made here: one tap is one question.
  function tap(to, text, go, cls) {
    var t = QA.el("button", { type: "button", class: cls || "linkish", text: text });
    t.addEventListener("click", function () { var p = go(); if (p) { t.disabled = true; p.then(function () { t.disabled = false; }); } });
    to.appendChild(t); to.appendChild(document.createTextNode(" "));
  }
  function fam(r) {
    (r ? Promise.resolve(r) : F.state()).then(function (r) {
      var f = r.fam, list = $("famList");
      $("famBox").hidden = !(r.ok && f && f.family);
      if (!r.ok || !f || !f.family) return;
      list.textContent = "";
      f.books.forEach(function (b) {
        var li = QA.el("li", { class: "row" }, [QA.el("strong", { text: b.name }), b.mine ? " (yours)" : " "]);
        if (!b.mine) {
          tap(li, "Rename", function () { form("name", b); });
          tap(li, "New password", function () { form("pass", b); });
          tap(li, "Its drawings", function () { look(b); });
        }
        list.appendChild(li);
      });
      var acts = $("famActs");
      acts.textContent = "";
      if (f.books.length < f.max) tap(acts, "Add a sketchbook", function () { form("add"); }, B);
      if (!f.device) tap(acts, "Set this device up for our family", function () { form("dev"); }, B);
      else tap(acts, "Take this device out", function () { return out(false); }, B);
      if (f.devices) tap(acts, "Take every device out", function () { return out(true); }, B);
      $("famDevs").textContent = f.devices + (f.devices === 1 ? " device is" : " devices are") + " set up for your family" + (f.device ? ", and this is one of them." : ".");
    });
  }
  function form(what, b) {
    var f = FORMS[what];
    pick = { what: what, k: b ? b.k : "" };
    $("fmWords").textContent = f[0] + (b ? b.name + "." : "");
    $("fmNameL").hidden = !f[1]; $("fmNextL").hidden = !f[2]; $("fmOwnL").hidden = !f[3];
    clear("fmName", "fmNext", "fmOwn");
    if (what === "add") $("fmName").value = idea();
    $("lookBox").hidden = true; $("fFam").hidden = false;
    $("fFam").scrollIntoView({ block: "nearest" });
  }
  on($("fFam"), function () {
    var a = pick, n = val("fmName").trim(), next = val("fmNext"), own = val("fmOwn");
    if (!a || !a.what) return null;
    return (a.what === "add" ? F.add(n, next) : a.what === "name" ? F.name(a.k, n) : a.what === "pass" ? F.pass(a.k, next, own) : F.device(own)).then(function (r) {
      clear("fmNext", "fmOwn");
      if (!r.ok) {
        says(r.error === "length" ? "A sketchbook's password needs at least " + (r.min || 4) + " letters or numbers." : r.error === "devices" ? "Five devices are set up already. Take one out first." : why(r), true);
        return;
      }
      $("fFam").hidden = true;
      says(FORMS[a.what][4]); fam(r);
    });
  });
  function out(all) {
    return F.deviceOut(all).then(function (r) {
      if (!r.ok) { says(why(r), true); return; }
      says(all ? "Every device is taken out of your family, and what was open on them is closed." : "This device is taken out of your family."); fam(r);
    });
  }
  // OVERSEEING: the adult looks at another of the family's sketchbooks, saves a drawing as a file, or moves one to
  // that sketchbook's own bin, which keeps it. Nothing here changes or removes a drawing.
  function look(b) {
    var list = $("lookList");
    $("fFam").hidden = true; $("lookBox").hidden = false;
    $("lookHead").textContent = "The drawings in " + b.name;
    list.textContent = "";
    F.list(b.k).then(function (r) {
      if (!r.ok || !r.box.items.length) { list.appendChild(QA.el("li", { text: r.ok ? "No drawings yet." : "The list could not be fetched just now." })); return; }
      r.box.items.forEach(function (it) {
        var row = QA.el("span", null, [it.title + (it.where === "bin" ? " (in its bin) " : " ")]), li = QA.el("li", { class: "row" }, [row]);
        F.small(b.k, it.id, it.pic).then(function (u) { if (/^data:image\/jpeg/.test(u)) li.insertBefore(QA.el("img", { src: u, alt: "" }), row); });
        tap(row, "Save as a file", function () {
          return F.get(b.k, it.id).then(function (g) {
            if (g.ok && g.doc) QA.download(QA.slug(it.title) + ".qriousart.json", new Blob([JSON.stringify(g.doc)], { type: "application/json" }));
            else says(why(g), true);
          });
        });
        if (it.where !== "bin") tap(row, "Move to its bin", function () { return F.bin(b.k, it.id).then(function (g) { if (g.ok) look(b); else says(why(g), true); }); });
        list.appendChild(li);
      });
    });
  }

  // A FAMILY'S DEVICE: the names, and the one password that opens the one chosen. A child's sketchbook, open.
  function names(f) {
    var box = $("whoList");
    box.textContent = ""; $("fOpen").hidden = true; $("meMail").textContent = "";      // (the adult's address is not left in the page)
    f.books.forEach(function (b) {
      tap(box, b.name, function () { pick = b; $("opName").textContent = b.name; clear("opWord"); $("fOpen").hidden = false; $("opWord").focus(); }, B);
    });
    show("fam");
  }
  on($("fOpen"), function () {
    var b = pick, w = val("opWord");
    if (!b || !w) { says("Type the sketchbook's password.", true); return null; }
    return F.open(b.k, w).then(function (r) {
      clear("opWord");
      if (r.ok || r.error === "device") first(); else says(why(r), true);
    });
  });
  $("kidOut").addEventListener("click", function () { F.close().then(function () { first(); }); });

  // ---------- the small print, in a box over the page (28 Dec 2026, Clive: "can we have read the small print open
  // in a pop up box and be ticked at the bottom when they scroll down") ----------
  // The form's tick cannot be given on the form: it is given by the tick at the END of the small print, in the box,
  // which is reached only by scrolling past the words, and which a person ticks themselves. Taking the tick away
  // works in either place. The words are the small print page's own, copied in from that page of this site when
  // the box first opens; nothing is sent, and the server is asked nothing.
  var sp = $("spBox"), terms = $("jnTerms"), agree = $("spAgree"), spFull = false;
  function spFill() {
    if (spFull) return;
    spFull = true;
    var f = document.createElement("iframe");
    f.hidden = true; f.tabIndex = -1; f.setAttribute("aria-hidden", "true"); f.src = "smallprint.html";
    f.addEventListener("load", function () {
      var from = null, to = $("spText");
      try { from = f.contentDocument.querySelector("main"); } catch (e) { from = null; }
      if (!from || !from.querySelector("h2")) {      // it did not come: say so, with the way to read it, and try again next time
        spFull = false;
        var p = document.createElement("p"), a = document.createElement("a");
        a.href = "smallprint.html"; a.target = "_blank"; a.rel = "noopener"; a.textContent = "Open the small print in a new tab";
        p.appendChild(document.createTextNode("The small print could not be opened here. ")); p.appendChild(a); p.appendChild(document.createTextNode(", then come back and tick the box."));
        to.textContent = ""; to.appendChild(p);
      } else {
        var copy = document.importNode(from, true);
        Array.prototype.forEach.call(copy.querySelectorAll("nav, script, style, iframe, form, input, button"), function (e) { e.remove(); });
        Array.prototype.forEach.call(copy.querySelectorAll("[data-acct]"), function (e) { e.hidden = e.getAttribute("data-acct") !== "on"; });
        Array.prototype.forEach.call(copy.querySelectorAll("[data-pay]"), function (e) {      // (the run paying) as js/front.js shows them
          var v = e.getAttribute("data-pay");
          if (v === "plan") e.classList.toggle("plan", !P.on);
          else e.hidden = (v === "on") !== P.on || (e.hasAttribute("data-acct") && e.hidden);
        });
        Array.prototype.forEach.call(copy.querySelectorAll("[id]"), function (e) { e.id = "sp-" + e.id; });
        Array.prototype.forEach.call(copy.querySelectorAll("a[href]"), function (a) {
          var h = a.getAttribute("href");
          if (h.charAt(0) === "#") a.setAttribute("href", "#sp-" + h.slice(1));
          else if (!/^mailto:/.test(h)) { a.target = "_blank"; a.rel = "noopener"; }
        });
        to.textContent = "";
        while (copy.firstChild) to.appendChild(copy.firstChild);
      }
      f.remove();
    });
    document.body.appendChild(f);
  }
  function spShow(given) {
    if (!sp.showModal) { window.open("smallprint.html", "_blank", "noopener"); return false; }   // a very old browser: the page itself, and the tick on the form
    spFill();
    agree.checked = !!given;      // (the form's tick as it stood before this tap)
    sp.showModal();
    $("spScroll").scrollTop = 0;
    return true;
  }
  $("spOpen").addEventListener("click", function () { spShow(terms.checked); });
  $("spShut").addEventListener("click", function () { sp.close(); });
  terms.addEventListener("click", function (ev) { if (terms.checked && spShow(false)) ev.preventDefault(); });
  agree.addEventListener("change", function () {
    terms.checked = agree.checked;
    if (agree.checked) setTimeout(function () { if (sp.open) sp.close(); }, 450);
  });
  $("spText").addEventListener("click", function (ev) {      // a link to another part of the small print moves inside the box
    var a = ev.target.closest ? ev.target.closest('a[href^="#sp-"]') : null, at = a ? document.getElementById(a.getAttribute("href").slice(1)) : null;
    if (a) ev.preventDefault();
    if (at) at.scrollIntoView({ block: "start" });
  });

  // ---------- which view first ----------
  function first() {
    A.state(true).then(function (s) {
      open = !!s.open;
      if (!s.ok) { show("in"); says("The site can't be reached just now. Check the internet and try again.", true); return; }
      if (s.child) { $("kidName").textContent = s.name; show("kid"); return; }
      if (s.signedIn) { me(); return; }
      if (s.fam) { F.state().then(function (r) { if (r.ok && r.fam && r.fam.device) names(r.fam); else show("in"); }); return; }
      show(/[?&]new=1\b/.test(location.search) && open ? "join" : "in");
    });
  }
  first();
})();
