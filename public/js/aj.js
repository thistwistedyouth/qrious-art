/* QriousArt: AJ's sign-in, on the page's side (8 Dec 2026, behind the switch `signin`).
 *
 * For every visitor: the list of pieces AJ has hidden (api/hidden.json, a plain file the server writes),
 * so a hidden piece is left out of the front page, the timeline and the pads. Nothing is sent, nothing is kept.
 *
 * For AJ: the sign-in button in the header, and the questions to the server (api/aj.php) that sign her in
 * and out and hide or show a piece. This is the only script on the site that sends anything to the server.
 *
 * For a sketchbook login (the locker, further down): signing up with the invite word, signing in and out.
 *
 * The button only shows on a device that has opened the sign-in page (signin.html) once. That is not the lock,
 * only tidiness, so visitors are not offered a sign-in that is not for them. The lock is her password,
 * checked on the server.
 */
(function () {
  "use strict";
  var QA = window.QA = window.QA || {};
  var API = "api/aj.php", KEY = "qa-aj-key", KINDS = ["art", "paper"];

  function remembered() { try { return localStorage.getItem(KEY) === "1"; } catch (e) { return false; } }
  function remember() { try { localStorage.setItem(KEY, "1"); } catch (e) {} }

  function norm(j) {
    var o = { art: [], paper: [] };
    KINDS.forEach(function (k) {
      if (j && Array.isArray(j[k])) o[k] = j[k].filter(function (f) { return typeof f === "string"; });
    });
    return o;
  }

  // ---------- what is hidden (every visitor) ----------
  var hiddenP = null;
  function hidden() {
    if (!hiddenP) {
      hiddenP = fetch("api/hidden.json", { cache: "no-cache" })
        .then(function (r) { if (!r.ok) throw new Error("none"); return r.json(); })
        .then(norm, function () { return norm(null); });
    }
    return hiddenP;
  }

  // AJ's published pieces in one folder ("art" or "paper"), with the hidden ones left out.
  // With all = true (AJ signed in) they stay in, each marked hidden: true.
  function published(folder, all) {
    var list = fetch(folder + "/index.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("none"); return r.json(); })
      .then(function (j) { return j && Array.isArray(j.pieces) ? j.pieces.filter(function (p) { return p && typeof p.file === "string"; }) : []; },
        function () { return []; });
    return Promise.all([list, hidden()]).then(function (r) {
      var gone = r[1][folder] || [];
      return r[0].filter(function (p) { p.hidden = gone.indexOf(p.file) >= 0; return all || !p.hidden; });
    });
  }

  // ---------- AJ's questions to the server ----------
  var stateP = null;
  function state(fresh) {
    if (!stateP || fresh) {
      stateP = fetch(API + "?a=state", { credentials: "same-origin", cache: "no-store" })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j || j.ok !== true) throw new Error("no answer");
          if (j.hidden) hiddenP = Promise.resolve(norm(j.hidden));
          return { ok: true, ready: !!j.ready, signedIn: !!j.signedIn };
        })
        .catch(function () { return { ok: false, ready: false, signedIn: false }; });
    }
    return stateP;
  }

  function ask(action, body) {
    return fetch(API + "?a=" + action, {
      method: "POST", credentials: "same-origin", cache: "no-store",
      headers: { "Content-Type": "application/json", "X-QriousArt": "1" },
      body: JSON.stringify(body || {})
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { j = j || {}; j.status = r.status; return j; });
    }, function () { return { status: 0, error: "offline" }; }).then(function (j) {
      if (j.locker) lockerP = Promise.resolve(lockerNorm(j.locker));
      if (j.hidden) hiddenP = Promise.resolve(norm(j.hidden));
      if (typeof j.signedIn === "boolean") stateP = Promise.resolve({ ok: true, ready: true, signedIn: j.signedIn });
      if (j.signedIn) { remember(); mountButton(); }
      paintButton();
      return j;
    });
  }

  // ---------- the sketchbook login, "the locker" (8 Dec 2026, behind the switch `locker`) ----------
  // A second, separate sign-in: a sketchbook name and a password, by invite word only. This leg signs up,
  // in and out and nothing more: no drawing is sent. Only locker.html and AJ's sign-in page ask these.
  var lockerP = null;
  function lockerNorm(l) {
    l = l || {};
    return {
      ok: true, signedIn: !!l.signedIn, open: !!l.open,
      name: typeof l.name === "string" ? l.name : "",
      count: typeof l.count === "number" ? l.count : null
    };
  }
  function lockerState(fresh) {
    if (!lockerP || fresh) {
      lockerP = fetch(API + "?a=locker", { credentials: "same-origin", cache: "no-store" })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j || j.ok !== true) throw new Error("no answer");
          return lockerNorm(j.locker);
        })
        .catch(function () { return { ok: false, signedIn: false, open: false, name: "", count: null }; });
    }
    return lockerP;
  }

  // ---------- the button in the header ----------
  var button = null;
  function paintButton() {
    if (!button) return;
    state().then(function (s) {
      var on = s.ok && s.signedIn;
      button.classList.toggle("in", on);
      button.querySelector(".aj-word").textContent = on ? "Hi AJ" : "Sign in";
      button.setAttribute("aria-label", on ? "Signed in as AJ. Open your sign-in page" : "AJ, sign in");
    });
  }
  function mountButton() {
    if (!QA.isOn || !QA.isOn("signin") || !remembered()) return;
    var head = document.querySelector(".site-head .wrap");
    if (!head || head.querySelector(".aj-btn")) return;
    button = QA.el("a", { class: "aj-btn", href: "signin.html" }, [
      QA.el("span", { class: "aj-egg", "aria-hidden": "true" }),
      QA.el("span", { class: "aj-word", text: "Sign in" })
    ]);
    head.insertBefore(button, head.querySelector("details.settings"));
    paintButton();
  }
  document.addEventListener("DOMContentLoaded", mountButton);

  QA.aj = {
    hidden: hidden,
    published: published,
    state: state,
    remembered: remembered,
    remember: remember,
    setup: function (pw) { return ask("setup", { password: pw }); },
    signIn: function (pw) { return ask("signin", { password: pw }); },
    signOut: function () { return ask("signout"); },
    hide: function (kind, file) { return ask("hide", { kind: kind, file: file }); },
    show: function (kind, file) { return ask("show", { kind: kind, file: file }); },
    locker: {
      state: lockerState,
      join: function (invite, name, pw) { return ask("locker-join", { invite: invite, name: name, password: pw }); },
      signIn: function (name, pw) { return ask("locker-in", { name: name, password: pw }); },
      signOut: function () { return ask("locker-out"); },
      setInvite: function (word) { return ask("invite", { word: word }); }   // AJ's sign-in only
    }
  };
})();
