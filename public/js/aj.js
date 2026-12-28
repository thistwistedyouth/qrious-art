/* QriousArt: AJ's sign-in, on the page's side (8 Dec 2026, behind the switch `signin`).
 *
 * For every visitor: the list of pieces AJ has hidden (api/hidden.json, a plain file the server writes),
 * so a hidden piece is left out of the front page, the timeline and the pads. Nothing is sent, nothing is kept.
 *
 * For AJ: the sign-in button in the header, and the questions to the server (api/aj.php) that sign her in
 * and out and hide or show a piece. This is the only script on the site that sends anything to the server.
 *
 * What each part does, when it was added and what the quick round holds it to: docs/SCRIPT-NOTES.md (js/aj.js).
 */
(function () {
  "use strict";
  var QA = window.QA = window.QA || {};
  var API = "api/aj.php", KEY = "qa-aj-key", KINDS = ["art", "paper"];

  function remembered() { try { return localStorage.getItem(KEY) === "1"; } catch (e) { return false; } }
  function remember() {
    try {
      localStorage.setItem(KEY, "1");
      // One login: AJ's sign-in is her sketchbook, so this device is hers for now (see `who`, further down).
      if (QA.isOn("onelogin") && QA.isOn("lockerkeep")) localStorage.setItem("qa-who", "aj");
    } catch (e) {}
  }

  function norm(j) {
    var o = { art: [], paper: [] };
    KINDS.forEach(function (k) {
      if (j && Array.isArray(j[k])) o[k] = j[k].filter(function (f) { return typeof f === "string"; });
    });
    return o;
  }

  // ---------- what is hidden (every visitor) ----------
  var hiddenP = null;
  // AT THE MAIN SITE (QA.FRONT, js/core.js) there is no sign-in yet: the server is never asked, by any of these.
  var FRONT = !!QA.FRONT;
  // THE MAIN SITE'S FREE ACCOUNTS (the run accounts, the switch `accounts`; docs/ideas/mainsite.md, THE CONTRACT).
  // With the switch OFF the line above stands as written: QUIET, nothing is asked there. With it ON, an account's
  // sign-in stands where the sketchbook login stands at AJ's address, and ONLY these questions are ever asked at the
  // main site: the ones that start acct, and the locker's eight drawing questions, which the server answers for the
  // signed-in account's one sketchbook. Nothing of AJ's is asked there: not her sign-in, not what is hidden or on
  // show, not friends, names or invite words.
  var ACCT = FRONT && !!QA.isOn && QA.isOn("accounts");
  var QUIET = FRONT && !ACCT;
  // MEMBERSHIPS AND THE FAMILY (the run paying, the switch `paying`, which only counts with `accounts`;
  // docs/ideas/paying.md, THE CONTRACT). With it OFF the two lines above are all there is. With it ON, the main
  // site is also asked these, each named here, and no other: what the account is told about its membership, the
  // two that lead to the payment company's own pages, and the family's. No price or key is ever in this script.
  var PAY = ACCT && QA.isOn("paying");
  function mayPay(action) { return PAY && /^(pay(-start|-manage)?|fam(-(add|name|pass|device|device-out|open|close|list|thumb|get|bin))?)(&|$)/.test(action); }
  function mayAsk(action) { return !FRONT || (ACCT && /^(acct(-[a-z-]+)?|locker-(list|thumb|put|add|pic|mark|take|get))(&|$)/.test(action)) || mayPay(action); }
  function hidden() {
    if (!hiddenP && FRONT) hiddenP = Promise.resolve(norm(null));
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
    if (FRONT) return Promise.resolve({ ok: false, ready: false, signedIn: false });
    if (!stateP || fresh) {
      stateP = fetch(API + "?a=state", { credentials: "same-origin", cache: "no-store" })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j || j.ok !== true) throw new Error("no answer");
          if (j.hidden) hiddenP = Promise.resolve(norm(j.hidden));
          if (j.signedIn) remember();
          return { ok: true, ready: !!j.ready, signedIn: !!j.signedIn };
        })
        .catch(function () { return { ok: false, ready: false, signedIn: false }; });
    }
    return stateP;
  }

  // type: a file sent as it is (a packed drawing, a picture), with that type. Otherwise body is sent as JSON.
  // stop: an AbortSignal, or nothing. It can only cut a sending short (akStop, below); it sends nothing.
  function ask(action, body, type, stop) {
    if (!mayAsk(action)) return Promise.resolve({ status: 0, error: "offline" });
    var h = { "Content-Type": type || "application/json", "X-QriousArt": "1" };
    if (type === GZ) { h["Content-Type"] = "application/octet-stream"; h["X-QA-Pack"] = "gzip"; }
    var o = {
      method: "POST", credentials: "same-origin", cache: "no-store",
      headers: h, body: type ? body : JSON.stringify(body || {})
    };
    if (stop) o.signal = stop;
    return fetch(API + "?a=" + action, o).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { j = j || {}; j.status = r.status; return j; });
    }, function () { return { status: 0, error: "offline" }; }).then(function (j) {
      if (j.locker) lockerP = Promise.resolve(lockerNorm(j.locker));
      if (j.acct && ACCT) lockerP = Promise.resolve(acctNorm(j.acct));   // the main site: an account's sign-in, as the server now says it is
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
  function sendDoc(action, doc, max, stop) {
    var json;
    try { json = JSON.stringify(doc); } catch (e) { return Promise.resolve({ ok: false, status: 400, error: "drawing" }); }
    var BIG = { ok: false, status: 413, error: "big" };
    if (!QA.isOn("packlimit")) {   // as before: the unpacked size counts
      if (new Blob([json]).size > max) return Promise.resolve(BIG);
      return pack(json).then(go);
    }
    return measure(json, max).then(function (m) { return m.over ? BIG : go(m.z); });
    function go(z) {
      if (!z) return new Blob([json]).size > max ? { ok: false, status: 413, error: "big" } : ask(action, json, "application/json", stop);
      return ask(action, z, GZ, stop).then(function (j) {
        if (j.status !== 415) return j;
        return new Blob([json]).size > max ? { ok: false, status: 413, error: "big" } : ask(action, json, "application/json", stop);
      });
    }
  }

  // ---------- the sketchbook login, "the locker" (8 Dec 2026, behind the switch `locker`) ----------
  // A second, separate sign-in: a sketchbook name and a password, by invite word only. This leg signs up,
  // in and out and nothing more: no drawing is sent. Only locker.html and AJ's sign-in page ask these.
  var lockerP = null, LKEY = "qa-locker-key", LOCKER_ONE = 10485760;   // one drawing: 10 MB at most
  // One login (16 Dec 2026, the switch `onelogin`): AJ's own sign-in is her sketchbook too, so a device that has
  // signed in as AJ counts as one that has signed in to a sketchbook.
  function ONE() { return !!QA.isOn && QA.isOn("onelogin") && QA.isOn("locker") && QA.isOn("lockerkeep"); }
  function lockerRemembered() { try { return localStorage.getItem(LKEY) === "1" || (ONE() && remembered()); } catch (e) { return false; } }
  // One login, a device that two people use: this browser remembers which sketchbook each drawing was saved to or
  // brought from (ids and login names only, in this browser), so one sketchbook's drawings are never offered to,
  // or saved into, another. `who` is the sketchbook this device last signed in to, as its name in small letters.
  // Pressing Sign out sets it to "-" (nobody): that sketchbook's drawings then stay out of sight on this device
  // until it signs in again, so signing out on a friend's device leaves nothing of yours on show there. A sign-in
  // that simply runs out (30 days) does not do that: on your own device your drawings stay where they were.
  var WHO = "qa-who", OWN = "qa-owner";
  function whoOut(r) { if (ONE()) { try { localStorage.setItem(WHO, "-"); } catch (e) {} } return r; }
  function whoKey() { try { return localStorage.getItem(WHO) || ""; } catch (e) { return ""; } }
  function ownRead() { try { var m = JSON.parse(localStorage.getItem(OWN)); return m && typeof m === "object" ? m : {}; } catch (e) { return {}; } }
  function ownerOf(id) { var o = ownRead()[id]; return typeof o === "string" ? o : ""; }
  function ownSet(id, key) {
    if (!id || !key) return;
    var m = ownRead();
    if (m[id] === key) return;
    m[id] = key;
    try { localStorage.setItem(OWN, JSON.stringify(m)); } catch (e) {}
  }
  function lockerNorm(l) {
    l = l || {};
    try {
      // (At the main site two accounts may have the same made-up name, so the key is one the server made: l.who.)
      if (ACCT) { if (l.signedIn && /^[0-9a-f]{16}$/.test(l.who || "")) localStorage.setItem(WHO, l.who); }
      else if (l.signedIn && typeof l.name === "string" && l.name) localStorage.setItem(WHO, l.name.toLowerCase());
    } catch (e) {}
    // Only a device that has signed in to a sketchbook ever asks what is in a locker.
    if (l.signedIn) {
      try { localStorage.setItem(LKEY, "1"); } catch (e) {}
      if (l.aj === true) remember();   // one login: this sketchbook is AJ's own sign-in
      // Copies that stopped because the device was signed out are tried again (the locker kept up to date, below).
      var m = akRead(), k, again = false;
      for (k in m) if (m[k] && m[k].err === "out") { m[k].next = 0; again = true; }
      if (again) { akWrite(m); akSoon(3000); }
    }
    return {
      ok: true, signedIn: !!l.signedIn, open: !!l.open,
      name: typeof l.name === "string" ? l.name : "",
      count: typeof l.count === "number" ? l.count : null,
      reset: Number(l.reset) || 0   // AJ set a new password for this sketchbook, and its owner has not said "seen" yet
    };
  }
  // Who is signed in on this device, AJ or a sketchbook, in one answer: {ok, signedIn, aj, name, reset}.
  // The server is asked only on a device that has signed in before.
  function me(fresh) {
    var a = remembered() ? state(fresh) : Promise.resolve({ ok: true, signedIn: false });
    var l = lockerRemembered() ? lockerState(fresh) : Promise.resolve({ ok: true, signedIn: false, name: "", reset: 0 });
    return Promise.all([a, l]).then(function (r) {
      var aj = !!(r[0].ok && r[0].signedIn);
      return { ok: r[0].ok && r[1].ok, aj: aj, signedIn: aj || !!r[1].signedIn, name: aj ? "AJ" : r[1].name || "", reset: aj ? 0 : r[1].reset || 0 };
    });
  }
  // An account's sign-in at the main site, in the shape the sketchbook login has everywhere else (so My timeline,
  // the studio and the menu need no second way of asking), with the two things only an account has: its own
  // address, told back to it, and its tick "Tell me when memberships open".
  function acctNorm(a) {
    a = a || {};
    var s = lockerNorm({ signedIn: !!a.signedIn, name: a.name, open: !!a.open, who: a.who });
    s.acct = true; s.email = typeof a.email === "string" ? a.email : ""; s.tell = a.tell === true;
    // (the run paying) child: a child's sketchbook, open on a family's device: a name, and nothing else.
    // fam: a family's device with no sketchbook open.
    s.child = a.child === true; s.fam = a.fam === true;
    return s;
  }
  function lockerState(fresh) {
    if (QUIET) return Promise.resolve({ ok: false, signedIn: false, open: false, name: "", count: null });
    if (!lockerP || fresh) {
      lockerP = fetch(API + (ACCT ? "?a=acct" : "?a=locker"), { credentials: "same-origin", cache: "no-store" })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j || j.ok !== true) throw new Error("no answer");
          return ACCT ? acctNorm(j.acct) : lockerNorm(j.locker);
        })
        .catch(function () { return { ok: false, signedIn: false, open: false, name: "", count: null }; });
    }
    return lockerP;
  }

  // What is in the signed-in sketchbook's locker: the cards only, never a drawing itself.
  function boxNorm(j) {
    var b = j && j.box;
    if (!j || j.ok !== true || !b || !Array.isArray(b.items) || !b.max) { j = j || {}; j.ok = false; return j; }
    if (!ACCT && typeof b.name === "string" && b.name) { try { localStorage.setItem(WHO, b.name.toLowerCase()); } catch (e) {} }
    j.box = {
      name: String(b.name || ""),
      items: b.items.filter(function (it) { return it && typeof it.id === "string"; }).map(function (it) {
        return { id: it.id, title: String(it.title || "Untitled"), updated: Number(it.updated) || 0,
          strokes: Number(it.strokes) || 0, bytes: Number(it.bytes) || 0, sent: Number(it.sent) || 0,
          // one login: where it sits ("" on the timeline, "scrap", "bin"), when its small picture was sent, and its shape
          where: it.where === "scrap" || it.where === "bin" ? it.where : "", pic: Number(it.pic) || 0,
          created: Number(it.created) || 0, w: Number(it.w) || 0, h: Number(it.h) || 0 };
      }),
      bytes: Number(b.bytes) || 0,
      // keep, bin: at the main site a free account keeps this many drawings, and this many more in its bin (0 elsewhere)
      max: { one: Number(b.max.one) || LOCKER_ONE, count: Number(b.max.count) || 0, total: Number(b.max.total) || 0,
        keep: Number(b.max.keep) || 0, bin: Number(b.max.bin) || 0 }
    };
    return j;
  }
  function lockerBox() {
    if (!mayAsk("locker-list")) return Promise.resolve({ ok: false, status: 0, error: "offline" });
    return fetch(API + "?a=locker-list", { credentials: "same-origin", cache: "no-store" }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { j = j || {}; j.status = r.status; return boxNorm(j); });
    }, function () { return { ok: false, status: 0, error: "offline" }; });
  }
  // Sends one drawing to the locker. Too big a drawing is turned away here, before anything is sent.
  function lockerPut(doc, stop) {
    var who = whoKey(), own = doc && typeof doc.id === "string" ? ownerOf(doc.id) : "";
    // It belongs to another sketchbook that was signed in on this device: it is not saved into this one.
    if (ONE() && who && own && own !== who) return Promise.resolve({ ok: false, status: 409, error: "other" });
    if (who === "-") who = "";
    var ends = stepOn() && QA.isDoc && QA.isDoc(doc) ? QA.parts.state(doc) : null;   // as it is at the moment it is sent
    return sendDoc("locker-put", doc, LOCKER_ONE, stop).then(boxNorm).then(function (j) {
      if (j.ok && ends) SS = { id: doc.id, n: ends.n, last: ends.last, heads: ends.heads, pic: Date.now() };
      if (j.ok && ONE() && doc && typeof doc.id === "string") ownSet(doc.id, who);
      // A copy sent by hand also settles any automatic copy still waiting for this drawing.
      if (j.ok && doc && typeof doc.id === "string") {
        var m = akRead(), a = m[doc.id];
        if (a && a.want) { a.sent = a.want; delete a.err; a.tries = 0; a.next = 0; a.at = Date.now(); akWrite(m); }
      }
      // One login: its small picture follows, so a timeline on another device can show it without the drawing.
      if (j.ok && ONE() && doc && typeof doc.id === "string") return lockerPic(doc.id, doc).then(function (p) { return p && p.ok ? p : j; });
      return j;
    });
  }
  // The small picture of a drawing on this device (the one its card already has), sent to sit beside it in the
  // locker: a JPEG, 480 across and 128 KB at most. If there is none, or it will not go, nothing is lost.
  function lockerPic(id, doc) {
    if (!QA.store) return Promise.resolve(null);
    return QA.store.list(true).then(function (l) {
      var m = null;
      l.forEach(function (c) { if (c.id === id) m = c; });
      var src;
      if (m && /^data:image\/(png|jpeg|webp);/.test(m.thumb || "")) {
        src = new Promise(function (res, rej) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = rej; im.src = m.thumb; });
      } else if (doc && QA.renderFinal) {   // its card has no picture: it is drawn here, once
        var P = QA.renderFinal(doc), full = QA.el("canvas", { width: doc.w, height: doc.h });
        P.render(full.getContext("2d")); P.free();
        src = Promise.resolve(full);
      } else return null;
      return src.then(function (im) { return jpeg(im, 480, 131072); })
        .then(function (b) { return b ? ask("locker-pic&id=" + encodeURIComponent(id), b, "image/jpeg").then(boxNorm) : null; });
    }).catch(function () { return null; });
  }
  // Puts a drawing into this device's sketchbook, as it came. If the device has one under the same id already,
  // that one is kept first as an "Older version", so nothing is lost. (As js/locker.js did, leg 3.)
  // Its card needs a small picture. Until 19 Dec 2026 the whole drawing was drawn again for it in one go, which
  // froze the page for as long as that took (most of a minute for a big watercolour on an iPad). Now (the switch
  // `calm`): pic, the small picture the server already holds, is used when it is as new as the drawing; without
  // one the drawing is drawn a few strokes at a time, so the page stays awake.
  function keepHere(d, had, pic) {
    var strokes = 0, calm = QA.isOn("calm");
    d.log.forEach(function (op) { if (op.k === "s") strokes++; });
    function small(P) {
      var full = QA.el("canvas", { width: d.w, height: d.h });
      P.render(full.getContext("2d")); P.free();
      var t = QA.el("canvas", { width: 360, height: Math.round(360 * d.h / d.w) });
      t.getContext("2d").drawImage(full, 0, 0, t.width, t.height);
      full.width = 0;
      return t.toDataURL("image/jpeg", 0.82);
    }
    function inTurns() {
      return new Promise(function (res, rej) {
        var P = new QA.Painting(d), i = 0;
        (function turn() {
          var t0 = Date.now();
          try { while (i < d.log.length && Date.now() - t0 < 40) P.apply(d.log[i++]); } catch (e) { rej(e); return; }
          if (i < d.log.length) setTimeout(turn, 0); else res(small(P));
        })();
      });
    }
    var thumb = calm && pic ? Promise.resolve(pic) : calm && QA.Painting ? inTurns() : Promise.resolve().then(function () { return small(QA.renderFinal(d)); });
    return thumb.then(function (url) {
      var card = { id: d.id, title: String(d.title || ""), created: d.created, updated: d.updated, w: d.w, h: d.h,
        strokes: strokes, thumb: url, finished: QA.finished.ids().indexOf(d.id) !== -1 };
      if (ONE() && whoKey() !== "-") ownSet(d.id, whoKey());
      return (had ? QA.store.snapshot(d.id) : Promise.resolve()).then(function () { return QA.store.save(d, card); });
    });
  }
  // The small picture the server holds of a drawing in this sketchbook's own locker, as the card keeps it: the
  // same address the timeline already shows it from, so it is usually to hand. "" if it will not come.
  function lockerSmall(id, pic) {
    if (!QA.isOn("calm") || !pic || !window.FileReader || !mayAsk("locker-thumb")) return Promise.resolve("");
    return smallOf("locker-thumb&id=" + encodeURIComponent(id) + "&v=" + (Number(pic) || 0));
  }
  // A small picture asked of the server and handed back as the card keeps it, or "". Only a JPEG, 200 KB at most.
  function smallOf(action) {
    return fetch(API + "?a=" + action, { credentials: "same-origin" }).then(function (r) {
      if (!r.ok || !/^image\/jpeg/.test(r.headers.get("Content-Type") || "")) return "";
      return r.blob().then(function (b) {
        if (!b || !b.size || b.size > 200000) return "";
        return new Promise(function (res) {
          var fr = new FileReader();
          fr.onload = function () { res(/^data:image\/jpeg;base64,/.test(fr.result || "") ? fr.result : ""); };
          fr.onerror = function () { res(""); };
          fr.readAsDataURL(b);
        });
      });
    }).catch(function () { return ""; });
  }
  // (the run paying) A question that only reads, about a membership or a family: pay, fam, fam-list. Asked only
  // with the switch `paying` on at the main site (mayPay); anywhere else it answers "offline" without asking.
  function payGet(action) {
    if (!mayPay(action)) return Promise.resolve({ ok: false, status: 0, error: "offline" });
    return fetch(API + "?a=" + action, { credentials: "same-origin", cache: "no-store" }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { j = j || {}; j.status = r.status; return j; });
    }, function () { return { ok: false, status: 0, error: "offline" }; });
  }
  // One login: a drawing comes down from the signed-in sketchbook to this device when it is opened here.
  // pic: when the server's small picture of it was sent, if that picture is as new as the drawing (or 0).
  function lockerBring(id, pic) {
    return ask("locker-get", { id: id }).then(function (r) {
      var d = r && r.doc;
      if (!r.ok || !QA.isDoc(d) || d.id !== id || d.kind || !d.log.length) { r.ok = false; return r; }
      return QA.store.get(id).then(function (x) { return !!x; }, function () { return false; }).then(function (had) {
        return lockerSmall(id, pic).then(function (url) { return keepHere(d, had, url); }).then(function () { return { ok: true, status: 200, doc: d }; },
          function () { return { ok: false, status: 0, error: "device" }; });
      });
    });
  }

  // ---------- the locker kept up to date by itself (15 Dec 2026, Clive chose "Studio drawings"; switch `lockerauto`) ----------
  // On a device signed in to a sketchbook, each time the studio saves a drawing, a copy follows it to the
  // locker: a little later, in the background, one at a time, never while a stroke is being drawn. A copy that
  // fails is tried again later by itself (1, 5, 15, then 60 minutes on), and "My timeline" says in words why.
  // Studio drawings only, in the first sketchbook only, never an older version. Kept in qa-autokeep:
  // {id: {want, sent, err, tries, next}}, nothing else.
  var AK = "qa-autokeep", akTimer = 0, akFirst = 0, akBusy = false, akNow = "", AK_WAIT = [60e3, 300e3, 900e3, 3600e3];
  var akCut = null;   // the way to stop the copy that is going up now (akStop, below)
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
    // (The switch `stepsend`: for the drawing open in the studio only its new steps go, so they go
    // QA.STEP_EVERY after the first save waiting, however long she keeps drawing.)
    if (!akFirst) akFirst = t;
    akSoon(Math.min(20e3, akFirst + (stepOn() && liveDoc(id) ? QA.STEP_EVERY : 180e3) - t));
  }

  // ---------- a step at a time, to the server (21 Dec 2026, the switch `stepsend`; docs/ideas/step-save.md) ----------
  // For the drawing OPEN IN THE STUDIO, what goes to the sketchbook is no longer the whole drawing read back from
  // the device's store, but THE NEW STEPS, straight from the page (locker-add): a few KB about every 20 seconds.
  // So the server no longer depends on the device's store: if the store fails, the server is seconds behind.
  // The same rules as every automatic copy (akOn, akRun): signed in, the first sketchbook, a studio drawing, never
  // an older version, only started by the studio's save. The whole copy (lockerPut) is still what goes the first
  // time, whenever the server says the steps do not join on, and whenever anything here is unsure.
  //   LIVE: the studio's own answer to "which drawing is open?" {doc, was}: was is its "updated" as it was opened.
  //   SS:   where the server's copy of that drawing is known to end (n, last), and its heads as last sent.
  QA.STEP_EVERY = 20e3;
  var LIVE = null, SS = { id: "", n: null, last: null, heads: null, pic: 0 };
  var STEPS_ONE = 2097152, STEPS_FOLD = 4194304, STEP_PIC = 180e3;
  function stepOn() { return QA.isOn("stepsend") && QA.isOn("stepsave") && QA.isOn("savesafe") && !!QA.parts; }
  function liveNow() { var v = null; try { v = LIVE ? LIVE() : null; } catch (e) {} return v && v.doc ? v : null; }
  function liveDoc(id) { var v = liveNow(); return v && v.doc.id === id ? v.doc : null; }
  // Does the server's copy end somewhere inside this drawing, on the very steps it has? Then the rest can follow.
  function joinsOn(doc, n, last) {
    var L = QA.parts.levels(doc), k, e;
    if (!Array.isArray(n) || !Array.isArray(last) || n.length !== L.length || last.length !== n.length) return false;
    for (k = 0; k < L.length; k++) {
      if (typeof n[k] !== "number" || n[k] < 0 || n[k] > L[k].log.length) return false;
      e = L[k].log[n[k] - 1];
      if (((e && e.t) || 0) !== (Number(last[k]) || 0)) return false;
    }
    return true;
  }
  // NEWER WORK FROM ANOTHER DEVICE is on the server and this drawing does not have it. Nothing is merged and
  // nothing is lost: the server's one is brought down first and kept as a drawing of its own, "Name (other
  // device)", and only then does this one go up.
  function keepOther(id) {
    return ask("locker-get", { id: id }).then(function (r) {
      var d = r && r.doc;
      if (!r.ok || !QA.isDoc(d) || d.id !== id || d.kind || !d.log.length) return false;
      d.id = QA.newDoc().id;
      d.title = String(d.title || "Untitled").slice(0, 80) + " (other device)";
      return keepHere(d, false, "").then(function () {
        QA.toast("Newer work on this drawing was saved from another device. It is kept on My timeline as \u201c" + d.title + "\u201d.", 14000);
        return true;
      }, function () { return false; });
    });
  }
  function stepPut(doc, was, stop) {
    var who = whoKey(), own = ownerOf(doc.id), id = doc.id;
    if (ONE() && who && own && own !== who) return Promise.resolve({ ok: false, status: 409, error: "other" });
    function whole() { return lockerPut(doc, stop); }
    function learn(j) {
      if (!joinsOn(doc, j.n, j.last)) return false;
      SS = { id: id, n: j.n, last: j.last, heads: null, pic: SS.id === id ? SS.pic : 0 };
      return true;
    }
    // The server's copy does not end inside this drawing. If it was saved after this device's copy was opened,
    // it is another device's newer work: kept first (keepOther). Either way the whole drawing then goes.
    function apart(j) {
      if (!(Number(j.updated) > (Number(was) || 0)) || !Array.isArray(j.n)) return whole();
      return keepOther(id).then(function (kept) { return kept ? whole() : { ok: false, status: 409, error: "newer" }; });
    }
    function send(again) {
      var d = SS.id === id && SS.n ? QA.parts.diff(doc, SS) : null, json;
      if (!d) return whole();
      if (!d.parts.length) return Promise.resolve({ ok: true, status: 200, same: true });
      try { json = JSON.stringify({ id: id, updated: doc.updated || 0, parts: d.parts }); } catch (e) { return whole(); }
      if (json.length > STEPS_ONE / 3) return whole();     // (a letter can be three bytes: well inside the server's 2 MB)
      return ask("locker-add", json, "application/json", stop).then(function (j) {
        if (j.ok === true && Array.isArray(j.n)) {
          SS = { id: id, n: d.now.n, last: d.now.last, heads: d.now.heads, pic: SS.id === id ? SS.pic : 0 };
          // Its small picture follows now and then, and a whole copy once the added steps have grown long.
          if (Number(j.extra) > STEPS_FOLD) return whole();
          if (ONE() && Date.now() - SS.pic > STEP_PIC) { SS.pic = Date.now(); lockerPic(id, doc); }
          if (ONE()) ownSet(id, who === "-" ? "" : who);
          return { ok: true, status: 200 };
        }
        SS = { id: "", n: null, last: null, heads: null, pic: 0 };
        if (j.status === 409 && j.error === "whole") return !again && learn(j) ? send(true) : apart(j);
        if (j.status === 404 || j.status === 400 || j.status === 413) return whole();
        return j;    // signed out, no room, offline: said and tried again as for a whole copy
      });
    }
    if (SS.id === id && SS.n) return send(false);
    // First, where does the server's copy end? (The same question with no steps in it.)
    return ask("locker-add", JSON.stringify({ id: id, parts: [] }), "application/json", stop).then(function (j) {
      if (j.ok === true && Array.isArray(j.n)) return learn(j) ? send(false) : apart(j);
      if (j.status === 404 || j.status === 400 || j.status === 409) return whole();
      return j;
    });
  }
  function akRun() {
    akTimer = 0;
    if (akBusy || !akOn() || !QA.isDoc || !QA.store) return;
    var m = akRead(), t = Date.now(), id = Object.keys(m).filter(function (k) {
      var a = m[k]; return a && a.want && a.sent !== a.want && a.next !== -1 && (a.next || 0) <= t;
    })[0];
    akFirst = 0;
    if (!id) return;
    akBusy = true; akNow = id;
    var cut = akCut = window.AbortController ? new AbortController() : null;
    // The drawing open in the studio is taken from the page itself (the switch `stepsend`), any other from the store.
    var live = stepOn() ? liveNow() : null, want0 = m[id].want;
    if (live && live.doc.id !== id) live = null;
    (live ? Promise.resolve(live.doc) : QA.store.get(id)).then(function (doc) {
      // Gone from the device, an older version, or nothing drawn yet: nothing to copy.
      if (!QA.isDoc(doc) || doc.snapOf || !doc.log.some(function (o) { return o.k === "s" || o.k === "fill"; })) return { gone: true };
      if (cut && cut.signal.aborted) return { ok: false, status: 0, error: "offline" };   // stopped before it set off
      return live ? stepPut(doc, live.was, cut ? cut.signal : null) : lockerPut(doc, cut ? cut.signal : null);
    }, function () { return { gone: true }; }).then(function (r) {
      var m2 = akRead(), a = m2[id];
      akNow = ""; akCut = null;
      if (!a) { akBusy = false; akSoon(1500); return; }   // it was let go meanwhile (akDrop): on to the next
      if (r.gone) delete m2[id];
      // (From the page, what went is what was drawn when it set off: anything saved since goes with the next.)
      else if (r.ok) { a.sent = live ? want0 : a.want; delete a.err; a.tries = 0; a.at = Date.now(); }
      else {
        a.err = r.status === 401 ? "out" : r.status === 413 || r.error === "big" ? "big" : r.error === "full" || r.error === "space" ? "full"
          : r.status === 403 && !r.error ? "guard" : r.status === 0 ? "offline" : "other";
        a.tries = (a.tries || 0) + 1;
        // Signed out, too big or full will not mend by trying again: it waits for the next save or sign-in.
        a.next = /^(out|big|full)$/.test(a.err) ? -1 : Date.now() + AK_WAIT[Math.min(a.tries, AK_WAIT.length) - 1];
      }
      akWrite(m2);
      akBusy = false;
      if (r.ok && live && a.sent !== a.want) { akFirst = Date.now(); akSoon(QA.STEP_EVERY); }
      else if (r.ok || r.gone) akSoon(1500);
    });
  }
  // One login: the drawings on this device that are not in the sketchbook yet go up one at a time, by one tap
  // on My timeline ("Save them to my sketchbook"). The same line as the studio's copies, so each is tried again.
  function keepMany(ids) {
    if (!akOn() || !Array.isArray(ids)) return 0;
    var m = akRead(), t = Date.now(), n = 0;
    ids.forEach(function (id) {
      if (typeof id !== "string") return;
      var a = m[id] || (m[id] = {});
      a.want = t; a.next = 0; a.tries = 0; delete a.err; n++;
    });
    akWrite(m); akSoon(1000);
    return n;
  }
  // The drawing whose copy is going up at this moment, or "". And akDrop: a copy still waiting its turn is let
  // go, because its drawing has been moved to the recycle bin on this device (My timeline's Delete, the switch
  // `calm`): before, a copy already on its way brought the deleted drawing back. Neither sends anything.
  function akGoing() { return akNow; }
  function akDrop(id) {
    var m = akRead();
    if (typeof id !== "string" || !m[id] || akNow === id) return;
    delete m[id]; akWrite(m);
  }
  // akStop (21 Dec 2026, the switch `binquick`; Clive: "delete seems to get stuck on big images"): Delete for a
  // drawing whose copy is going up at that moment waited for the whole upload, and gave up after 45 seconds.
  // Now that copy is cut short and let go, and the drawing goes to the bin at once. It sends nothing.
  function akStop(id) {
    var m = akRead();
    if (typeof id !== "string") return;
    if (m[id]) { delete m[id]; akWrite(m); }
    if (akNow === id && akCut) { try { akCut.abort(); } catch (e) {} }
  }
  // How many copies are still on their way.
  function akWaiting() {
    var m = akRead(), n = 0, k;
    for (k in m) if (m[k] && m[k].want && m[k].sent !== m[k].want && m[k].next !== -1) n++;
    return n;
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
          updated: Number(it.updated) || 0, up: Number(it.up) || 0, by: typeof it.by === "string" ? it.by : "",
          line: typeof it.line === "string" ? it.line : (typeof it.by === "string" && it.by ? "community" : "main") };
      }),
      // the public timelines (the switch `lines`): Main and Community first, then any AJ made
      lines: (Array.isArray(b.lines) ? b.lines : []).filter(function (l) { return l && typeof l.id === "string" && typeof l.name === "string"; })
        .map(function (l) { return { id: l.id, name: l.name, by: typeof l.by === "string" ? l.by : "" }; }),
      max: { one: Number(max.one) || POST_ONE, count: Number(max.count) || 0, lines: Number(max.lines) || 10, name: Number(max.name) || 30 }
    };
    if (!j.post.lines.length) j.post.lines = [{ id: "main", name: "Main timeline" }, { id: "community", name: "Community timeline" }];
    return j;
  }
  function postList() {
    if (FRONT) return Promise.resolve({ ok: false, status: 0, error: "offline" });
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
    // on can be the id of a public timeline (the switch `lines`), instead of the old two places
    if (typeof on === "string") return sendDoc("post-put&line=" + encodeURIComponent(on) + (/^\d{4}-\d{2}-\d{2}$/.test(day || "") ? "&day=" + day : "") + q, doc, POST_ONE).then(postNorm);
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
    // Since 20 Dec 2026 (the switch `sharp`) a third one too, sharp enough for the lightbox: 1600 across at most.
    // If only that one fails, the drawing still has the two it always had.
    var three = QA.isOn("sharp") ? jpeg(full, 1600, 1572864) : Promise.resolve(null);
    return Promise.all([jpeg(full, 800, 524288), jpeg(full, 360, 131072), three]).then(function (b) {
      if (made) made.width = 0;
      if (!b[0] || !b[1]) return { ok: false, status: 400, error: "pic" };
      return ask("post-pic&size=big&id=" + encodeURIComponent(doc.id), b[0], "image/jpeg").then(function (r) {
        return r.ok ? ask("post-pic&size=small&id=" + encodeURIComponent(doc.id), b[1], "image/jpeg") : r;
      }).then(function (r) {
        if (!r.ok || !b[2]) return r;
        return ask("post-pic&size=full&id=" + encodeURIComponent(doc.id), b[2], "image/jpeg").then(function (f) { return f.ok ? f : r; }, function () { return r; });
      }).then(postNorm);
    });
  }
  // The sharp picture alone, for a drawing put on show before there were any (20 Dec 2026, the switch `sharp`):
  // AJ's tap on "Make sharp pictures" on a public timeline, one drawing at a time. The drawing is drawn here, once.
  // all: it has no pictures at all (put on show before 15 Dec 2026), so it is given all three.
  function postSharp(doc, all) {
    if (all) return postPics(doc);
    var P = QA.renderFinal(doc), full = document.createElement("canvas");
    full.width = doc.w; full.height = doc.h;
    P.render(full.getContext("2d")); P.free();
    return jpeg(full, 1600, 1572864).then(function (b) {
      full.width = 0;
      if (!b) return { ok: false, status: 400, error: "pic" };
      return ask("post-pic&size=full&id=" + encodeURIComponent(doc.id), b, "image/jpeg").then(postNorm);
    });
  }
  // Puts a drawing on show with its pictures. If only the pictures fail, the drawing is still public and is
  // drawn from its strokes, as before, so the answer is the drawing's.
  function postPublish(doc, on, day, full) {
    return postPut(doc, on, day).then(function (r) {
      if (!r.ok || !QA.isOn("pics") || !QA.renderFinal) return r;
      // noPics (20 Dec 2026, the switch `picwarn`): the drawing is on show but its pictures were not made, so the
      // page can tell AJ and how to give it them later ("Make sharp pictures" on the Main timeline).
      return postPics(doc, full).then(function (p) { if (p.ok) return p; r.noPics = true; return r; }, function () { r.noPics = true; return r; });
    });
  }

  // ---------- her friends ask AJ (15 Dec 2026, the switch `friends`) ----------
  // A friend (a sketchbook login) asks AJ to show one of their studio drawings on the main gallery. AJ, signed in,
  // sees what is waiting, looks at each, and says yes or no. Nothing of a friend's is shown until she says yes.
  // Where a friend would like a drawing shown (24 Dec 2026, the switch `suggest`): {line: id}, {name: text} or null.
  function wishNorm(w) {
    if (!w || typeof w !== "object") return null;
    if (typeof w.name === "string" && w.name) return { name: w.name.slice(0, 30) };
    return typeof w.line === "string" && w.line ? { line: w.line } : null;
  }
  function friendNorm(j) {
    j = j || {};
    if (j.ok !== true) { j.ok = false; return j; }
    if (Array.isArray(j.wait)) j.wait = j.wait.filter(function (w) { return w && typeof w.key === "string"; }).map(function (w) {
      return { key: w.key, name: String(w.name || ""), title: String(w.title || "Untitled"), strokes: Number(w.strokes) || 0,
        bytes: Number(w.bytes) || 0, sent: Number(w.sent) || 0, wish: wishNorm(w.wish) };
    });
    if (j.mine) {
      var m = j.mine, ids = function (a) { return Array.isArray(a) ? a.filter(function (x) { return typeof x === "string"; }) : []; };
      var wishes = {}, where = {};
      Object.keys(m.wishes && typeof m.wishes === "object" ? m.wishes : {}).forEach(function (k) { var w = wishNorm(m.wishes[k]); if (w) wishes[k] = w; });
      Object.keys(m.where && typeof m.where === "object" ? m.where : {}).forEach(function (k) { if (typeof m.where[k] === "string") where[k] = m.where[k]; });
      j.mine = { wait: ids(m.wait), shown: ids(m.shown), no: ids(m.no), wishes: wishes, where: where, max: m.max || {} };
    }
    if (j.post) postNorm(j);
    return j;
  }
  function friendList() {
    if (FRONT) return Promise.resolve({ ok: false, status: 0, error: "offline" });
    return fetch(API + "?a=friend-list", { credentials: "same-origin", cache: "no-store" }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { j = j || {}; j.status = r.status; learnTop(j); return friendNorm(j); });
    }, function () { return { ok: false, status: 0, error: "offline" }; });
  }

  // ---------- the button in the header ----------
  var button = null, lkBtn = null;
  function paintButton() {
    if (!button) return;
    state().then(function (s) {
      var on = s.ok && s.signedIn;
      button.classList.toggle("in", on);
      // One login: AJ's button shows only while she is signed in, and then the plain Sign in button steps aside.
      if (ONE()) { button.hidden = !on || MENU(); if (lkBtn) lkBtn.hidden = on; }
      button.querySelector(".aj-word").textContent = on ? "Hi AJ" : QA.isOn("friends") ? "AJ" : "Sign in";
      button.setAttribute("aria-label", on ? "Signed in as AJ. Open your sign-in page" : "AJ, sign in");
    });
  }
  function mountButton() {
    if (FRONT || !QA.isOn || !QA.isOn("signin") || !remembered()) return;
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
    if (QUIET || !QA.isOn || !QA.isOn("friends") || !QA.isOn("locker")) return;
    // At the main site the button opens the account page. Until the front door's own buttons are switched on
    // (`joinopen`), it shows only on a device that has signed in to an account before.
    if (ACCT && !QA.isOn("joinopen") && !lockerRemembered()) return;
    var head = document.querySelector(".site-head .wrap");
    if (!head || head.querySelector(".lk-btn")) return;
    var word = QA.el("span", { class: "aj-word", text: "Sign in" });
    var b = lkBtn = QA.el("a", { class: "aj-btn lk-btn", href: ACCT ? "account.html" : "locker.html", "aria-label": ACCT ? "Sign in to your account" : "Sign in to your sketchbook" }, [word]);
    head.insertBefore(b, head.querySelector(".aj-btn") || head.querySelector("details.settings"));
    if (ONE() && button && !button.hidden && button.classList.contains("in")) b.hidden = true;
    // The menu (below) says who is signed in, so the button is not shown then. On a device that was signed in when
    // it was last used, it stays out of sight until the server answers, and comes back if that sign-in has run out.
    var was = MENU() && lockerRemembered() && !!whoKey() && whoKey() !== "-";
    if (was) b.hidden = true;
    if (lockerRemembered()) lockerState().then(function (s) {
      if (!s.ok || !s.signedIn) { if (was && !(button && button.classList.contains("in"))) b.hidden = false; return; }
      if (MENU()) b.hidden = true;
      word.textContent = s.name;
      b.classList.add("in");
      b.setAttribute("aria-label", "Signed in as " + s.name + (ACCT ? ". Open your account" : ". Open your sketchbook login"));
    });
  }
  document.addEventListener("DOMContentLoaded", mountLockerButton);

  // ---------- the menu (the switch `menu`, 16 Dec 2026) ----------
  // Clive: "If signed in you should not see sign in button any more and instead of settings could we have a drop
  // down menu with settings sign out time line and scap book and recycle bin.. and download all editable pics For
  // signed out users.. and load a editable pic file.."
  // QA.mountSettings (js/core.js) calls this with the box that holds the settings. The links go above them and
  // Sign out below. Signed in, the button shows the name; nobody else's name is ever shown. The two backup rows
  // are for a visitor who is not signed in, and open My timeline, where the backup is made (js/timeline.js).
  function MENU() { return ONE() && QA.isOn("menu"); }
  var menuDone = false;
  function menu(box) {
    var det = box && box.parentNode, sum = det && det.querySelector("summary");
    if (!MENU() || !sum || menuDone) return;
    menuDone = true;
    var top = QA.el("div", { class: "menu-list" }), end = QA.el("div", { class: "menu-list menu-end" });
    box.insertBefore(top, box.firstChild);
    box.appendChild(end);
    document.body.classList.add("has-menu");
    function row(href, text, cls) { return QA.el("a", { class: "menu-item" + (cls ? " " + cls : ""), href: href, text: text }); }
    function paint(m) {
      var inn = !!(m && m.signedIn && m.name);
      sum.textContent = inn ? "Hi " + m.name : "Menu";
      sum.setAttribute("aria-label", inn ? "Menu. Signed in as " + m.name : "Menu");
      top.textContent = ""; end.textContent = "";
      if (inn) top.appendChild(QA.el("p", { class: "menu-who", text: "Signed in as " + m.name }));
      if (QA.isOn("paper")) {
        top.appendChild(row("timeline.html?who=mine", "My timeline"));
        top.appendChild(row("timeline.html?who=scrap", "My scrapbook"));
        if (QA.isOn("bin")) top.appendChild(row("timeline.html?who=bin", "Recycle bin"));
        if (QA.isOn("move")) top.appendChild(row("move.html", "Move my things"));
        if (!inn && QA.isOn("backup")) {
          top.appendChild(row("timeline.html?who=mine&backup=get", "Download all my drawings"));
          top.appendChild(row("timeline.html?who=mine&backup=open", "Open a drawing file"));
        }
      }
      // The main site (the switch `accounts`): the account page, for whoever is signed in, and for a visitor once
      // the front door's buttons are on.
      if (ACCT && (inn || QA.isOn("joinopen"))) top.appendChild(row("account.html", inn ? "My account" : "Sign in, or make a free account"));
      // On a narrow screen the header's own links move in here, so the header stays one short line.
      Array.prototype.forEach.call(document.querySelectorAll(".site-head .navlink"), function (a) {
        var sw = a.getAttribute("data-switch");
        if ((!sw || QA.isOn(sw)) && (!FRONT || QA.frontPage(a.getAttribute("href")))) top.appendChild(row(a.getAttribute("href"), a.textContent, "menu-nav"));
      });
      top.appendChild(QA.el("p", { class: "menu-head", text: "Settings" }));
      if (!inn) return;
      if (m.aj) end.appendChild(row("signin.html", "AJ's page"));
      var out = QA.el("button", { class: "menu-item", type: "button", text: "Sign out" });
      out.addEventListener("click", function () {
        out.disabled = true;
        (m.aj ? QA.aj.signOut() : ACCT ? QA.aj.acct.signOut() : QA.aj.locker.signOut()).then(function (r) {
          if (!r || !r.ok) { out.disabled = false; QA.toast("That didn't work. Try again in a moment."); return; }
          location.href = "index.html";
        }, function () { out.disabled = false; QA.toast("That didn't work. Try again in a moment."); });
      });
      end.appendChild(out);
    }
    paint(null);
    me().then(paint, function () {});
  }

  QA.aj = {
    autoKeep: autoKeep,   // the studio calls this each time it saves (the locker kept up to date, above)
    live: function (get) { LIVE = typeof get === "function" ? get : null; },   // the studio says which drawing is open (the switch `stepsend`)
    hidden: hidden,
    published: published,
    state: state,
    me: me,
    menu: menu,   // the header's menu (the switch `menu`), called by QA.mountSettings in js/core.js
    remembered: remembered,
    remember: remember,
    setup: function (pw) { return ask("setup", { password: pw }); },
    signIn: function (pw) { return ask("signin", { password: pw }); },
    signOut: function () { return ask("signout").then(whoOut); },
    hide: function (kind, file) { return ask("hide", { kind: kind, file: file }); },
    show: function (kind, file) { return ask("show", { kind: kind, file: file }); },
    locker: {
      state: lockerState,
      join: function (invite, name, pw) { return ask("locker-join", { invite: invite, name: name, password: pw }); },
      signIn: function (name, pw) { return ask("locker-in", { name: name, password: pw }); },
      signOut: function () { return ask("locker-out").then(whoOut); },
      remembered: lockerRemembered,
      ONE: LOCKER_ONE,
      box: lockerBox,
      put: lockerPut,
      autoOn: akOn,
      autoState: akState,
      // One login (the switch `onelogin`). mark: a drawing moves to "" (My timeline), "scrap" or "bin"; the server
      // takes it off every public timeline when it leaves My timeline. bring: it comes down to this device.
      mark: function (id, where) { return ask("locker-mark", { id: id, where: where }).then(boxNorm).then(function (j) { return j.ok ? friendNorm(j) : j; }); },
      bring: lockerBring,
      who: whoKey,       // the sketchbook this device last signed in to (its name in small letters), "-" after Sign out, or ""
      owner: ownerOf,    // the sketchbook a drawing on this device was saved to or brought from, or ""
      keepHere: keepHere,
      keepMany: keepMany,
      waiting: akWaiting,
      going: akGoing, drop: akDrop,
      stop: akStop,
      thumbUrl: function (id, pic) { return API + "?a=locker-thumb&id=" + encodeURIComponent(id) + "&v=" + (Number(pic) || 0); },
      seen: function () { return ask("locker-seen"); },
      // AJ's sign-in only (the switch `names`): the sketchbook logins by name, and a new password for one.
      names: function () {
        if (FRONT) return Promise.resolve({ status: 0 });
        return fetch(API + "?a=locker-names", { credentials: "same-origin", cache: "no-store" }).then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (j) { j = j || {}; j.status = r.status; return j; });
        }, function () { return { status: 0 }; });
      },
      reset: function (name, pw) { return ask("locker-reset", { name: name, password: pw }); },
      // Leg 3: one drawing back from this sketchbook's own locker. The answer carries it as `doc`.
      get: function (id) { return ask("locker-get", { id: id }); },
      take: function (id) { return ask("locker-take", { id: id }).then(boxNorm); },
      setInvite: function (word) { return ask("invite", { word: word }); },  // AJ's sign-in only (the switch `invites` off)
      // AJ's invite words (switch `invites`), her sign-in only: the list (never a word), make one (its word is in
      // this one answer only), cancel one.
      invites: function () {
        if (FRONT) return Promise.resolve({ status: 0 });
        return fetch(API + "?a=invite-list", { credentials: "same-origin", cache: "no-store" }).then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (j) { j.status = r.status; return j; });
        }, function () { return { status: 0 }; });
      },
      makeInvite: function (note) { return ask("invite-make", { note: note }); },
      cancelInvite: function (id) { return ask("invite-cancel", { id: id }); }
    },
    // AJ chooses what is public (AJ's sign-in only). Each answers with the list as `post`.
    post: {
      ONE: POST_ONE,
      list: postList,
      publish: postPublish,
      mark: function (id, timeline, feed) { return ask("post-mark", { id: id, timeline: !!timeline, feed: !!feed }).then(postNorm); },
      take: function (id) { return ask("post-take", { id: id }).then(postNorm); },
      // The public timelines (the switch `lines`), AJ's sign-in only: move a drawing, change its name and day as
      // the lists show them, and make, name or drop a timeline.
      line: function (id, line) { return ask("post-line", { id: id, line: line }).then(postNorm); },
      facts: function (id, title, day) { return ask("post-facts", { id: id, title: title, day: day }).then(postNorm); },
      lineMake: function (name) { return ask("line-make", { name: name }).then(postNorm); },
      lineName: function (id, name) { return ask("line-name", { id: id, name: name }).then(postNorm); },
      lineUnby: function (id, name) { return ask("line-name", { id: id, name: name, by: "" }).then(postNorm); },   // takes "suggested by" off
      lineDrop: function (id) { return ask("line-drop", { id: id }).then(postNorm); },
      pics: postPics,  // a friend's drawing AJ said yes to gets its pictures this way (js/timeline.js only)
      sharp: postSharp // the sharp picture alone, for an older public drawing (js/timeline.js only)
    },
    // THE MAIN SITE'S FREE ACCOUNTS (the switch `accounts`). Only the account page (account.html, a file of the
    // main site) asks these, each by a tap. on: false everywhere but the main site with the switch on, and then
    // every one of them answers "offline" without asking. A password is sent once, in the question that needs it,
    // and kept nowhere on the device. web: a box no person sees; a robot that fills it is told nothing.
    acct: {
      on: ACCT,
      state: lockerState,   // {ok, signedIn, open, name, email, tell}
      join: function (email, pw, o) { o = o || {}; return ask("acct-join", { email: email, password: pw, adult: o.adult === true, terms: o.terms === true, name: o.name || "", tell: o.tell === true, web: o.web || "" }); },
      code: function (email, code, pw) { return ask("acct-code", { email: email, code: code, password: pw }); },
      signIn: function (email, pw) { return ask("acct-in", { email: email, password: pw }); },
      signOut: function () { return ask("acct-out").then(whoOut); },
      forgot: function (email, web) { return ask("acct-forgot", { email: email, web: web || "" }); },
      fresh: function (email, code, pw) { return ask("acct-new", { email: email, code: code, password: pw }); },
      pass: function (pw, next) { return ask("acct-pass", { password: pw, next: next }); },
      mail: function (pw, email) { return ask("acct-mail", { password: pw, email: email }); },
      mailCode: function (code) { return ask("acct-mail-code", { code: code }); },
      name: function (name) { return ask("acct-name", { name: name }); },
      tell: function (yes) { return ask("acct-tell", { tell: yes === true }); },
      close: function (pw) { return ask("acct-close", { password: pw, sure: "close" }).then(function (r) { return r && r.closed ? whoOut(r) : r; }); },
      // How many more drawings the signed-in account can keep: {ok, room, keep, kept, bin, binned}. Asks the list.
      room: function () {
        return lockerBox().then(function (r) {
          if (!r.ok) return { ok: false, status: r.status };
          var kept = 0, binned = 0;
          r.box.items.forEach(function (it) { if (it.where === "bin") binned++; else kept++; });
          return { ok: true, keep: r.box.max.keep, kept: kept, room: Math.max(0, r.box.max.keep - kept), bin: r.box.max.bin, binned: binned, items: r.box.items };
        });
      }
    },
    // MEMBERSHIPS (the run paying, the switch `paying`). Only the account page asks these, each by a tap. on: false
    // everywhere but the main site with the switch on, and then every one answers "offline" without asking.
    // start and manage are answered with the address of one of the payment company's own pages: nothing is paid here.
    pay: {
      on: PAY,
      state: function () { return payGet("pay"); },   // {ok, pay: {open, test, member, kind, until, renews, founding, keep, manage}}
      start: function (kind) { return ask("pay-start", { kind: kind }); },
      manage: function () { return ask("pay-manage"); }
    },
    // THE FAMILY (the same switch). k: which sketchbook, "a" for the adult's own. A password is sent once, in the
    // question that needs it, and kept nowhere on the device. list, small, get and bin are the adult overseeing
    // one of the account's other sketchbooks: looking, fetching a drawing and moving one to that sketchbook's bin.
    fam: {
      state: function () { return payGet("fam"); },   // the adult: {family, max, books, devices, device}; a family's device: {device, me, books}
      add: function (name, pw) { return ask("fam-add", { name: name, password: pw }); },
      name: function (k, name) { return ask("fam-name", { k: k, name: name }); },
      pass: function (k, next, pw) { return ask("fam-pass", { k: k, next: next, password: pw }); },
      device: function (pw) { return ask("fam-device", { password: pw }); },
      deviceOut: function (all) { return ask("fam-device-out", { all: all === true }); },
      open: function (k, pw) { return ask("fam-open", { k: k, password: pw }); },
      close: function () { return ask("fam-close").then(function (r) { if (r && r.ok) { lockerP = null; whoOut(r); } return r; }); },
      list: function (k) { return payGet("fam-list&k=" + encodeURIComponent(k)).then(boxNorm); },
      small: function (k, id, pic) { return pic && window.FileReader && mayPay("fam-thumb") ? smallOf("fam-thumb&k=" + encodeURIComponent(k) + "&id=" + encodeURIComponent(id) + "&v=" + (Number(pic) || 0)) : Promise.resolve(""); },
      get: function (k, id) { return ask("fam-get", { k: k, id: id }); },
      bin: function (k, id) { return ask("fam-bin", { k: k, id: id }); }
    },
    sizeOf: sizeOf,    // a drawing measured as the server measures it (js/slim.js, js/studio.js)
    // Her friends (the switch `friends`). ask: a friend's own drawing, by their tap only. The rest are AJ's.
    friend: {
      list: friendList,
      ask: function (doc) { return sendDoc("friend-ask" + factsQ(doc), doc, POST_ONE).then(friendNorm); },
      take: function (id) { return ask("friend-take", { id: id }).then(friendNorm); },
      get: function (key) { return ask("friend-get", { key: key }); },
      // make: the name of a NEW timeline to make for it, in place of line (only where the friend suggested one).
      yes: function (key, line, make) { return ask("friend-yes", make ? { key: key, make: make } : line ? { key: key, line: line } : { key: key }).then(friendNorm); },
      // A friend's wish for one of their own waiting drawings: {line: id}, {name: text}, or nothing to take it off.
      wish: function (id, w) { return ask("friend-wish", w && w.name ? { id: id, name: w.name } : w && w.line ? { id: id, line: w.line } : { id: id }).then(friendNorm); },
      no: function (key) { return ask("friend-no", { key: key }).then(friendNorm); }
    }
  };
})();
