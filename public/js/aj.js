/* QriousArt: AJ's sign-in, on the page's side (8 Dec 2026, behind the switch `signin`).
 *
 * For every visitor: the list of pieces AJ has hidden (api/hidden.json, a plain file the server writes),
 * so a hidden piece is left out of the front page, the timeline and the pads. Nothing is sent, nothing is kept.
 *
 * For AJ: the sign-in button in the header, and the questions to the server (api/aj.php) that sign her in
 * and out and hide or show a piece. This is the only script on the site that sends anything to the server.
 *
 * For a sketchbook login (the locker, further down): signing up with the invite word, signing in and out.
 * Leg 2 (8 Dec 2026, behind the switch `lockerkeep`): a signed-in sketchbook can put a copy of a studio drawing
 * in its locker, see what is there and take one out. A drawing is sent only by QA.aj.locker.put, and only
 * the button on "My timeline" calls it (tools/check.sh fails on any other). Nothing is ever sent by itself.
 * Leg 3 (8 Dec 2026, behind the switch `lockerback`): a signed-in sketchbook can bring a drawing back down from
 * its own locker. A drawing is fetched only by QA.aj.locker.get, and only the button "Bring to this device" on
 * the login page calls it (tools/check.sh fails on any other). Nothing is ever fetched by itself.
 *
 * AJ chooses what is public (8 Dec 2026, behind the switch `post`; docs/ideas/aj-public.md): signed in as AJ,
 * QA.aj.post puts one of her studio drawings on show, changes where it shows, takes it down and lists what is
 * public. A drawing is put on show only by QA.aj.post.put, and only the switches on "My timeline" call it
 * (tools/check.sh fails on any other). Nothing is ever put on show by itself.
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
  // where ("timeline" or "feed") leaves out a shelf piece AJ has not switched on for that place (js/core.js).
  function published(folder, all, where) {
    var list = QA.published(folder, where);                              // the project's pieces and the shelf's (js/core.js)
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

  // type: a file sent as it is (a packed drawing), with that type. Otherwise body is sent as JSON.
  function ask(action, body, type) {
    var h = { "Content-Type": type || "application/json", "X-QriousArt": "1" };
    if (type === GZ) { h["Content-Type"] = "application/octet-stream"; h["X-QA-Pack"] = "gzip"; }
    return fetch(API + "?a=" + action, {
      method: "POST", credentials: "same-origin", cache: "no-store",
      headers: h, body: type ? body : JSON.stringify(body || {})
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

  // ---------- a drawing sent packed small (15 Dec 2026, Clive: "Yes, go live with packing"; the switch `pack`) ----------
  // A drawing is mostly numbers, so gzip packs it 3 to 5 times smaller, and it goes as a file. That also gets it
  // past the host's guard, which turns away big JSON (tried live on 15 Dec 2026). The server unpacks it with a hard
  // stop at the same limit and looks it over as before. Where the browser cannot pack (no CompressionStream), or
  // the server cannot unpack (415), it goes unpacked, as it always did.
  var GZ = "gzip";
  function pack(json) {
    if (!QA.isOn("pack") || !window.CompressionStream || !window.Response) return Promise.resolve(null);
    try {
      return new Response(new Blob([json]).stream().pipeThrough(new CompressionStream("gzip"))).blob().catch(function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }
  // Sends one drawing. Too big a drawing (unpacked) is turned away here, before anything is sent.
  function sendDoc(action, doc, max) {
    var json;
    try { json = JSON.stringify(doc); } catch (e) { return Promise.resolve({ ok: false, status: 400, error: "drawing" }); }
    if (new Blob([json]).size > max) return Promise.resolve({ ok: false, status: 413, error: "big" });
    return pack(json).then(function (z) {
      if (!z) return ask(action, json, "application/json");
      return ask(action, z, GZ).then(function (j) { return j.status === 415 ? ask(action, json, "application/json") : j; });
    });
  }

  // ---------- the sketchbook login, "the locker" (8 Dec 2026, behind the switch `locker`) ----------
  // A second, separate sign-in: a sketchbook name and a password, by invite word only. This leg signs up,
  // in and out and nothing more: no drawing is sent. Only locker.html and AJ's sign-in page ask these.
  var lockerP = null, LKEY = "qa-locker-key", LOCKER_ONE = 3145728;   // one drawing: 3 MB at most
  function lockerRemembered() { try { return localStorage.getItem(LKEY) === "1"; } catch (e) { return false; } }
  function lockerNorm(l) {
    l = l || {};
    // Only a device that has signed in to a sketchbook ever asks what is in a locker.
    if (l.signedIn) { try { localStorage.setItem(LKEY, "1"); } catch (e) {} }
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

  // What is in the signed-in sketchbook's locker: the cards only, never a drawing itself.
  function boxNorm(j) {
    var b = j && j.box;
    if (!j || j.ok !== true || !b || !Array.isArray(b.items) || !b.max) { j = j || {}; j.ok = false; return j; }
    j.box = {
      name: String(b.name || ""),
      items: b.items.filter(function (it) { return it && typeof it.id === "string"; }).map(function (it) {
        return { id: it.id, title: String(it.title || "Untitled"), updated: Number(it.updated) || 0,
          strokes: Number(it.strokes) || 0, bytes: Number(it.bytes) || 0, sent: Number(it.sent) || 0 };
      }),
      bytes: Number(b.bytes) || 0,
      max: { one: Number(b.max.one) || LOCKER_ONE, count: Number(b.max.count) || 0, total: Number(b.max.total) || 0 }
    };
    return j;
  }
  function lockerBox() {
    return fetch(API + "?a=locker-list", { credentials: "same-origin", cache: "no-store" }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { j = j || {}; j.status = r.status; return boxNorm(j); });
    }, function () { return { ok: false, status: 0, error: "offline" }; });
  }
  // Sends one drawing to the locker. Too big a drawing is turned away here, before anything is sent.
  function lockerPut(doc) {
    return sendDoc("locker-put", doc, LOCKER_ONE).then(boxNorm);
  }

  // ---------- AJ chooses what is public (8 Dec 2026, behind the switch `post`) ----------
  // The server answers each of these with AJ's list of what is public: the cards only, never a drawing.
  var POST_ONE = 3145728;   // one drawing: 3 MB at most
  function postNorm(j) {
    var b = j && j.post;
    if (!j || j.ok !== true || !b || !Array.isArray(b.items)) { j = j || {}; j.ok = false; return j; }
    var max = b.max || {};
    j.post = {
      items: b.items.filter(function (it) { return it && typeof it.id === "string" && typeof it.file === "string"; }).map(function (it) {
        var on = it.on || {};
        return { id: it.id, file: it.file, title: String(it.title || "Untitled"), day: String(it.day || ""),
          on: { timeline: on.timeline === true, feed: on.feed === true },
          updated: Number(it.updated) || 0, up: Number(it.up) || 0 };
      }),
      max: { one: Number(max.one) || POST_ONE, count: Number(max.count) || 0 }
    };
    return j;
  }
  function postList() {
    return fetch(API + "?a=post-list", { credentials: "same-origin", cache: "no-store" }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { j = j || {}; j.status = r.status; return postNorm(j); });
    }, function () { return { ok: false, status: 0, error: "offline" }; });
  }
  // Puts one drawing on show. on is {timeline, feed}; day is the day it was drawn, as the page shows it.
  // Too big a drawing is turned away here, before anything is sent.
  function postPut(doc, on, day) {
    var where = [];
    if (on && on.timeline) where.push("timeline");
    if (on && on.feed) where.push("feed");
    if (!where.length) return Promise.resolve({ ok: false, status: 400, error: "on" });
    return sendDoc("post-put&on=" + where.join(",") + (/^\d{4}-\d{2}-\d{2}$/.test(day || "") ? "&day=" + day : ""), doc, POST_ONE).then(postNorm);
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
      remembered: lockerRemembered,
      ONE: LOCKER_ONE,
      box: lockerBox,
      put: lockerPut,
      // Leg 3: one drawing back from this sketchbook's own locker. The answer carries it as `doc`.
      get: function (id) { return ask("locker-get", { id: id }); },
      take: function (id) { return ask("locker-take", { id: id }).then(boxNorm); },
      setInvite: function (word) { return ask("invite", { word: word }); }   // AJ's sign-in only
    },
    // AJ chooses what is public (AJ's sign-in only). Each answers with the list as `post`.
    post: {
      ONE: POST_ONE,
      list: postList,
      put: postPut,
      mark: function (id, timeline, feed) { return ask("post-mark", { id: id, timeline: !!timeline, feed: !!feed }).then(postNorm); },
      take: function (id) { return ask("post-take", { id: id }).then(postNorm); }
    }
  };
})();
