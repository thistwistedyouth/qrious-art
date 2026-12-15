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
 * Added 15 Dec 2026 (Clive: "Studio drawings", "Both", and quick pictures; built on a side line):
 * - THE LOCKER KEPT UP TO DATE BY ITSELF (switch `lockerauto`): on a device signed in to a sketchbook, each time
 *   the studio saves, a copy follows to the locker in the background (autoKeep, called by js/studio.js only).
 *   Studio drawings only, first sketchbook only, never an older version. It replaces "only by a tap" for this one
 *   case, which Clive chose. Failures are tried again quietly and told in words on "My timeline".
 * - PACKED SMALL (switch `pack`): a drawing goes as a gzip file, 4 to 5 times smaller; unpacked on the server.
 * - QUICK PICTURES (switch `pics`): putting a drawing on show also sends its finished picture and a small one,
 *   so pages show those and read the strokes only for a replay. QA.aj.post.publish does both, and only the
 *   two taps "Put on my timeline" (js/timeline.js, js/studio.js) call it (tools/check.sh holds that).
 *
 * Added 15 Dec 2026 (Clive: 20i's memory raised, "just build live is fine"):
 * - THE LIMIT COUNTS WHAT IS SENT (switch `packlimit`): a packed drawing may be 10 MB packed and unpack to 40 MB
 *   (the server says which in max.unpacked). sizeOf measures a drawing exactly that way, for the pop-up.
 * - HER FRIENDS (switch `friends`): a "Sign in" button on every page, to the sketchbook login; and QA.aj.friend,
 *   with which a friend asks AJ to show a drawing on the main gallery and AJ says yes or no. A friend's drawing is
 *   sent only by QA.aj.friend.ask, and only the tap "Ask AJ to show this" on "My timeline" calls it.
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

  // type: a file sent as it is (a packed drawing, a picture), with that type. Otherwise body is sent as JSON.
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
      learnTop(j);
      if (j.hidden) hiddenP = Promise.resolve(norm(j.hidden));
      if (typeof j.signedIn === "boolean") stateP = Promise.resolve({ ok: true, ready: true, signedIn: j.signedIn });
      if (j.signedIn) { remember(); mountButton(); }
      paintButton();
      return j;
    });
  }

  // ---------- a drawing sent packed small (15 Dec 2026, Clive chose "Both"; the switch `pack`) ----------
  // A drawing is mostly numbers, so gzip packs it 4 to 5 times smaller, and it goes as a file. The server
  // unpacks it with a hard stop at the same limit and looks it over as before. Where the browser cannot pack
  // (no CompressionStream), or the server cannot unpack (415), it goes unpacked, as it always did.
  var GZ = "gzip";
  function pack(json) {
    if (!QA.isOn("pack") || !window.CompressionStream || !window.Response) return Promise.resolve(null);
    try {
      return new Response(new Blob([json]).stream().pipeThrough(new CompressionStream("gzip"))).blob().catch(function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }
  // How big a packed drawing may unpack, as the server last said (max.unpacked): 40 MB on a server with the
  // memory for it, 10 MB otherwise (15 Dec 2026, the switch `packlimit`).
  var TOP = "qa-unpacked", ONE_MB10 = 10485760;
  function unpackTop() {
    var n = 0;
    try { n = Number(localStorage.getItem(TOP)) || 0; } catch (e) {}
    return n >= ONE_MB10 && n <= 41943040 ? n : 41943040;
  }
  function learnTop(j) {
    var m = j && ((j.box && j.box.max) || (j.post && j.post.max) || (j.mine && j.mine.max) || null), n = m ? Number(m.unpacked) : 0;
    if (n >= ONE_MB10 && n <= 41943040) try { localStorage.setItem(TOP, String(n)); } catch (e) {}
  }
  // A drawing measured as the server measures it. sent: what goes (packed if it can be); over / near: past the
  // limit, or within 80% of it. With the switch `packlimit` off, the unpacked size counts, as before.
  function measure(json, max) {
    var u = new Blob([json]).size, on = QA.isOn("packlimit");
    return (on ? pack(json) : Promise.resolve(null)).then(function (z) {
      var top = z ? unpackTop() : max, sent = z ? z.size : u;
      var over = sent > max || u > top;
      return { json: json, z: z, sent: sent, unpacked: u, max: max, top: top, over: over,
        near: !over && (sent >= max * 0.8 || u >= top * 0.8) };
    });
  }
  function sizeOf(doc) {
    var json;
    try { json = JSON.stringify(doc); } catch (e) { return Promise.resolve(null); }
    return measure(json, LOCKER_ONE).then(function (m) { delete m.json; delete m.z; return m; });
  }
  // Sends one drawing. Too big a drawing is turned away here, before anything is sent.
  function sendDoc(action, doc, max) {
    var json;
    try { json = JSON.stringify(doc); } catch (e) { return Promise.resolve({ ok: false, status: 400, error: "drawing" }); }
    var BIG = { ok: false, status: 413, error: "big" };
    if (!QA.isOn("packlimit")) {   // as before: the unpacked size counts
      if (new Blob([json]).size > max) return Promise.resolve(BIG);
      return pack(json).then(go);
    }
    return measure(json, max).then(function (m) { return m.over ? BIG : go(m.z); });
    function go(z) {
      if (!z) return new Blob([json]).size > max ? { ok: false, status: 413, error: "big" } : ask(action, json, "application/json");
      return ask(action, z, GZ).then(function (j) {
        if (j.status !== 415) return j;
        return new Blob([json]).size > max ? { ok: false, status: 413, error: "big" } : ask(action, json, "application/json");
      });
    }
  }

  // ---------- the sketchbook login, "the locker" (8 Dec 2026, behind the switch `locker`) ----------
  // A second, separate sign-in: a sketchbook name and a password, by invite word only. This leg signs up,
  // in and out and nothing more: no drawing is sent. Only locker.html and AJ's sign-in page ask these.
  var lockerP = null, LKEY = "qa-locker-key", LOCKER_ONE = 10485760;   // one drawing: 10 MB at most
  function lockerRemembered() { try { return localStorage.getItem(LKEY) === "1"; } catch (e) { return false; } }
  function lockerNorm(l) {
    l = l || {};
    // Only a device that has signed in to a sketchbook ever asks what is in a locker.
    if (l.signedIn) {
      try { localStorage.setItem(LKEY, "1"); } catch (e) {}
      // Copies that stopped because the device was signed out are tried again (the locker kept up to date, below).
      var m = akRead(), k, again = false;
      for (k in m) if (m[k] && m[k].err === "out") { m[k].next = 0; again = true; }
      if (again) { akWrite(m); akSoon(3000); }
    }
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
    return sendDoc("locker-put", doc, LOCKER_ONE).then(boxNorm).then(function (j) {
      // A copy sent by hand also settles any automatic copy still waiting for this drawing.
      if (j.ok && doc && typeof doc.id === "string") {
        var m = akRead(), a = m[doc.id];
        if (a && a.want) { a.sent = a.want; delete a.err; a.tries = 0; a.next = 0; a.at = Date.now(); akWrite(m); }
      }
      return j;
    });
  }

  // ---------- the locker kept up to date by itself (15 Dec 2026, Clive chose "Studio drawings"; switch `lockerauto`) ----------
  // On a device signed in to a sketchbook, each time the studio saves a drawing, a copy follows it to the
  // locker: a little later, in the background, one at a time, never while a stroke is being drawn. A copy that
  // fails is tried again later by itself (1, 5, 15, then 60 minutes on), and "My timeline" says in words why.
  // Studio drawings only, in the first sketchbook only, never an older version. Kept in qa-autokeep:
  // {id: {want, sent, err, tries, next}}, nothing else.
  var AK = "qa-autokeep", akTimer = 0, akFirst = 0, akBusy = false, AK_WAIT = [60e3, 300e3, 900e3, 3600e3];
  function akOn() { return QA.isOn("lockerkeep") && QA.isOn("lockerauto") && !(QA.book && QA.book()) && lockerRemembered(); }
  function akRead() { try { var m = JSON.parse(localStorage.getItem(AK)); return m && typeof m === "object" ? m : {}; } catch (e) { return {}; } }
  function akWrite(m) { try { localStorage.setItem(AK, JSON.stringify(m)); } catch (e) {} }
  function akSoon(ms) {
    clearTimeout(akTimer);
    akTimer = setTimeout(akRun, Math.max(1000, ms));
  }
  function autoKeep(id) {
    if (!akOn() || typeof id !== "string") return;
    var m = akRead(), a = m[id] || (m[id] = {}), t = Date.now();
    a.want = t; a.next = 0; a.tries = 0; akWrite(m);
    // 20 seconds after the last save, but never more than 3 minutes after the first one waiting.
    if (!akFirst) akFirst = t;
    akSoon(Math.min(20e3, akFirst + 180e3 - t));
  }
  function akRun() {
    akTimer = 0;
    if (akBusy || !akOn() || !QA.isDoc || !QA.store) return;
    var m = akRead(), t = Date.now(), id = Object.keys(m).filter(function (k) {
      var a = m[k]; return a && a.want && a.sent !== a.want && a.next !== -1 && (a.next || 0) <= t;
    })[0];
    akFirst = 0;
    if (!id) return;
    akBusy = true;
    QA.store.get(id).then(function (doc) {
      // Gone from the device, an older version, or nothing drawn yet: nothing to copy.
      if (!QA.isDoc(doc) || doc.snapOf || !doc.log.some(function (o) { return o.k === "s"; })) return { gone: true };
      return lockerPut(doc);
    }, function () { return { gone: true }; }).then(function (r) {
      var m2 = akRead(), a = m2[id];
      if (!a) return;
      if (r.gone) delete m2[id];
      else if (r.ok) { a.sent = a.want; delete a.err; a.tries = 0; a.at = Date.now(); }
      else {
        a.err = r.status === 401 ? "out" : r.status === 413 || r.error === "big" ? "big" : r.error === "full" || r.error === "space" ? "full"
          : r.status === 403 && !r.error ? "guard" : r.status === 0 ? "offline" : "other";
        a.tries = (a.tries || 0) + 1;
        // Signed out, too big or full will not mend by trying again: it waits for the next save or sign-in.
        a.next = /^(out|big|full)$/.test(a.err) ? -1 : Date.now() + AK_WAIT[Math.min(a.tries, AK_WAIT.length) - 1];
      }
      akWrite(m2);
      akBusy = false;
      if (r.ok || r.gone) akSoon(1500);
    });
  }
  // What happened to a drawing's copy, for "My timeline": null, or {ok} or {err, tries}.
  function akState(id) {
    var a = akRead()[id];
    if (!a || !a.want) return null;
    return a.sent === a.want ? { ok: true, at: a.at || 0 } : { ok: false, err: a.err || "", tries: a.tries || 0 };
  }
  // A copy still waiting from an earlier visit is tried again a moment after any page opens.
  if (akOn()) setTimeout(function () { akSoon(5000); }, 0);

  // ---------- AJ chooses what is public (8 Dec 2026, behind the switch `post`) ----------
  // The server answers each of these with AJ's list of what is public: the cards only, never a drawing.
  var POST_ONE = 10485760;   // one drawing: 10 MB at most
  function postNorm(j) {
    var b = j && j.post;
    if (!j || j.ok !== true || !b || !Array.isArray(b.items)) { j = j || {}; j.ok = false; return j; }
    var max = b.max || {};
    j.post = {
      items: b.items.filter(function (it) { return it && typeof it.id === "string" && typeof it.file === "string"; }).map(function (it) {
        var on = it.on || {};
        return { id: it.id, file: it.file, title: String(it.title || "Untitled"), day: String(it.day || ""),
          on: { timeline: on.timeline === true, feed: on.feed === true },
          updated: Number(it.updated) || 0, up: Number(it.up) || 0, by: typeof it.by === "string" ? it.by : "" };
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
  // The few facts a list shows go with a drawing, so a page need not open it to show them (15 Dec 2026).
  function factsQ(doc) {
    var f = QA.journeyFacts ? QA.journeyFacts(doc) : null;
    return f ? "&took=" + Math.round(f.totalKeep) + "&levels=" + f.levels + "&steps=" + (Array.isArray(doc.steps) ? Math.min(24, doc.steps.length) : 0)
      + "&created=" + (Math.round(Number(doc.created)) || 0) : "";
  }
  function postPut(doc, on, day) {
    var where = [], q = factsQ(doc);
    if (on && on.timeline) where.push("timeline");
    if (on && on.feed) where.push("feed");
    if (!where.length) return Promise.resolve({ ok: false, status: 400, error: "on" });
    return sendDoc("post-put&on=" + where.join(",") + (/^\d{4}-\d{2}-\d{2}$/.test(day || "") ? "&day=" + day : "") + q, doc, POST_ONE).then(postNorm);
  }

  // ---------- the quick pictures of a public drawing (15 Dec 2026, the switch `pics`) ----------
  // After a drawing goes up, its finished picture goes up too: about 800 across, and a small one 360 across,
  // both JPEGs. AJ's timeline and the front page then show the picture and never draw it from its strokes:
  // the strokes are read only when someone presses replay. full: a canvas of the finished first level at
  // full size, if the page has one (the studio does); otherwise it is drawn here, once.
  function jpeg(src, side, cap) {
    var k = Math.min(1, side / Math.max(src.width, src.height)), c = document.createElement("canvas");
    c.width = Math.round(src.width * k); c.height = Math.round(src.height * k);
    var x = c.getContext("2d");
    x.imageSmoothingQuality = "high";
    x.drawImage(src, 0, 0, c.width, c.height);
    function at(q) {
      return new Promise(function (res) { c.toBlob(res, "image/jpeg", q); }).then(function (b) {
        if (b && b.size > cap && q > 0.5) return at(q - 0.15);
        c.width = 0;
        return b && b.size <= cap ? b : null;
      });
    }
    return at(0.86);
  }
  function postPics(doc, full) {
    var made = null;
    if (!full) {
      var P = QA.renderFinal(doc);
      made = full = document.createElement("canvas"); full.width = doc.w; full.height = doc.h;
      P.render(full.getContext("2d")); P.free();
    }
    return Promise.all([jpeg(full, 800, 524288), jpeg(full, 360, 131072)]).then(function (b) {
      if (made) made.width = 0;
      if (!b[0] || !b[1]) return { ok: false, status: 400, error: "pic" };
      return ask("post-pic&size=big&id=" + encodeURIComponent(doc.id), b[0], "image/jpeg").then(function (r) {
        return r.ok ? ask("post-pic&size=small&id=" + encodeURIComponent(doc.id), b[1], "image/jpeg") : r;
      }).then(postNorm);
    });
  }
  // Puts a drawing on show with its pictures. If only the pictures fail, the drawing is still public and is
  // drawn from its strokes, as before, so the answer is the drawing's.
  function postPublish(doc, on, day, full) {
    return postPut(doc, on, day).then(function (r) {
      if (!r.ok || !QA.isOn("pics") || !QA.renderFinal) return r;
      return postPics(doc, full).then(function (p) { return p.ok ? p : r; }, function () { return r; });
    });
  }

  // ---------- her friends ask AJ (15 Dec 2026, the switch `friends`) ----------
  // A friend (a sketchbook login) asks AJ to show one of their studio drawings on the main gallery. AJ, signed in,
  // sees what is waiting, looks at each, and says yes or no. Nothing of a friend's is shown until she says yes.
  function friendNorm(j) {
    j = j || {};
    if (j.ok !== true) { j.ok = false; return j; }
    if (Array.isArray(j.wait)) j.wait = j.wait.filter(function (w) { return w && typeof w.key === "string"; }).map(function (w) {
      return { key: w.key, name: String(w.name || ""), title: String(w.title || "Untitled"), strokes: Number(w.strokes) || 0,
        bytes: Number(w.bytes) || 0, sent: Number(w.sent) || 0 };
    });
    if (j.mine) {
      var m = j.mine, ids = function (a) { return Array.isArray(a) ? a.filter(function (x) { return typeof x === "string"; }) : []; };
      j.mine = { wait: ids(m.wait), shown: ids(m.shown), no: ids(m.no), max: m.max || {} };
    }
    if (j.post) postNorm(j);
    return j;
  }
  function friendList() {
    return fetch(API + "?a=friend-list", { credentials: "same-origin", cache: "no-store" }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { j = j || {}; j.status = r.status; learnTop(j); return friendNorm(j); });
    }, function () { return { ok: false, status: 0, error: "offline" }; });
  }

  // ---------- the button in the header ----------
  var button = null;
  function paintButton() {
    if (!button) return;
    state().then(function (s) {
      var on = s.ok && s.signedIn;
      button.classList.toggle("in", on);
      button.querySelector(".aj-word").textContent = on ? "Hi AJ" : QA.isOn("friends") ? "AJ" : "Sign in";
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

  // The sketchbook login's button, on every page (15 Dec 2026, Clive: "Can we have a login button"; the switch
  // `friends`). Signed in, it shows the sketchbook's name. The server is asked only on a device that has signed in
  // to a sketchbook before; for everyone else it is a plain link.
  function mountLockerButton() {
    if (!QA.isOn || !QA.isOn("friends") || !QA.isOn("locker")) return;
    var head = document.querySelector(".site-head .wrap");
    if (!head || head.querySelector(".lk-btn")) return;
    var word = QA.el("span", { class: "aj-word", text: "Sign in" });
    var b = QA.el("a", { class: "aj-btn lk-btn", href: "locker.html", "aria-label": "Sign in to your sketchbook" }, [word]);
    head.insertBefore(b, head.querySelector(".aj-btn") || head.querySelector("details.settings"));
    if (lockerRemembered()) lockerState().then(function (s) {
      if (!s.ok || !s.signedIn) return;
      word.textContent = s.name;
      b.classList.add("in");
      b.setAttribute("aria-label", "Signed in as " + s.name + ". Open your sketchbook login");
    });
  }
  document.addEventListener("DOMContentLoaded", mountLockerButton);

  QA.aj = {
    autoKeep: autoKeep,   // the studio calls this each time it saves (the locker kept up to date, above)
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
      autoOn: akOn,
      autoState: akState,
      // Leg 3: one drawing back from this sketchbook's own locker. The answer carries it as `doc`.
      get: function (id) { return ask("locker-get", { id: id }); },
      take: function (id) { return ask("locker-take", { id: id }).then(boxNorm); },
      setInvite: function (word) { return ask("invite", { word: word }); }   // AJ's sign-in only
    },
    // AJ chooses what is public (AJ's sign-in only). Each answers with the list as `post`.
    post: {
      ONE: POST_ONE,
      list: postList,
      publish: postPublish,
      mark: function (id, timeline, feed) { return ask("post-mark", { id: id, timeline: !!timeline, feed: !!feed }).then(postNorm); },
      take: function (id) { return ask("post-take", { id: id }).then(postNorm); },
      pics: postPics   // a friend's drawing AJ said yes to gets its pictures this way (js/timeline.js only)
    },
    sizeOf: sizeOf,    // a drawing measured as the server measures it (js/slim.js, js/studio.js)
    // Her friends (the switch `friends`). ask: a friend's own drawing, by their tap only. The rest are AJ's.
    friend: {
      list: friendList,
      ask: function (doc) { return sendDoc("friend-ask" + factsQ(doc), doc, POST_ONE).then(friendNorm); },
      take: function (id) { return ask("friend-take", { id: id }).then(friendNorm); },
      get: function (key) { return ask("friend-get", { key: key }); },
      yes: function (key) { return ask("friend-yes", { key: key }).then(friendNorm); },
      no: function (key) { return ask("friend-no", { key: key }).then(friendNorm); }
    }
  };
})();
