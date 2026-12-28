/* QriousArt timeline: every piece in the order it was made, studio drawings and paper pieces together.
 * "AJ's timeline" is what has been published (the art and paper folders). "My timeline" is this device.
 * Pieces AJ has hidden are left out (js/aj.js). When AJ is signed in, she sees them faded, and every piece
 * of hers has Hide or Show again. On "My timeline" anyone can delete what is on their own device.
 * Each part added since, with its switch: docs/SCRIPT-NOTES.md (js/timeline.js). */
(function () {
  "use strict";
  var QA = window.QA, PP = QA.paper;
  function $(id) { return document.getElementById(id); }
  if (!QA.isOn("paper")) { location.replace("index.html"); return; }

  QA.mountSettings($("settingsBox"));

  var who = "aj", newestFirst = true, cache = { aj: null, mine: null }, drawn = 0, ajIn = false;
  // One login (16 Dec 2026, the switches `onelogin` and `lines`, docs/ideas/one-login.md). The tabs are the public
  // timelines, then My timeline and My scrapbook. lineNow: the public timeline on show; place: "" (My timeline)
  // or "scrap" (My scrapbook). Signed in, My timeline is what the sketchbook on the server holds, beside this device.
  var ONE = QA.isOn("onelogin"), LINES = ONE && QA.isOn("lines") && QA.isOn("shelf");
  var lineNow = "main", lines = [{ id: "main", name: "Main timeline" }, { id: "community", name: "Community timeline" }], lineCount = {}, place = "";
  function lineName(id) {
    var n = "";
    ((pub && pub.lines && pub.lines.length ? pub.lines : lines) || []).forEach(function (l) { if (l.id === id) n = l.name; });
    return n || "public timeline";
  }
  // A friend suggests a timeline (24 Dec 2026, the switch `suggest`): by is the sketchbook name of the friend
  // who suggested a public timeline, "" for any other.
  var SUGGEST = LINES && QA.isOn("suggest");
  function lineBy(id) {
    var b = "";
    if (SUGGEST) ((pub && pub.lines && pub.lines.length ? pub.lines : lines) || []).forEach(function (l) { if (l.id === id) b = l.by || ""; });
    return b;
  }
  // AT THE MAIN SITE (QA.FRONT) nothing of AJ's is offered or asked: not her sign-in, not what is on show, not her
  // friends. With the switch `accounts` on, a free account's sign-in stands there where a sketchbook login stands
  // here (LK, js/aj.js): its one sketchbook, three drawings kept, three more in its bin.
  var AJ = QA.aj && QA.isOn("signin") && !QA.FRONT ? QA.aj : null;
  // In the second sketchbook (the switch `books`) nothing is offered that sends a drawing to the server:
  // only AJ's work is public, and the locker on this device is the first sketchbook's.
  var second = !!QA.book();
  var LK = QA.aj && !second && QA.isOn("locker") && QA.isOn("lockerkeep") ? QA.aj.locker : null;
  var box = null, inBox = {};   // what the server says is in this sketchbook's locker, and the same by drawing id
  function setBox(b) {
    box = b || null; inBox = {};
    if (box) box.items.forEach(function (it) { inBox[it.id] = it; });
  }
  var PO = QA.aj && !second && !QA.FRONT && QA.isOn("signin") && QA.isOn("shelf") && QA.isOn("post") ? QA.aj.post : null;
  var pub = null, isPub = {};   // what the server says is public (AJ signed in only), and the same by drawing id
  function setPub(p) {
    pub = p || null; isPub = {};
    if (pub) pub.items.forEach(function (it) { isPub[it.id] = it; });
  }
  function canPost(e) { return !!(PO && pub && ajIn && who === "mine" && place === "" && e.local && !e.snap && e.kind === "studio"); }
  // Her friends (15 Dec 2026, the switch `friends`). frMine: a friend's own drawings by state; frWait: what AJ has waiting.
  var FR = QA.aj && !second && !QA.FRONT && QA.isOn("friends") && QA.isOn("locker") ? QA.aj.friend : null;
  var frMine = null, frWait = null;
  function setFriend(r) {
    if (!r || !r.ok) return;
    if (r.mine) frMine = r.mine;
    if (r.wait) frWait = r.wait;
    if (r.post) setPub(r.post);
  }
  function canAsk(e) { return !!(FR && frMine && !ajIn && who === "mine" && place === "" && e.local && !e.snap && e.kind === "studio"); }
  var onDevice = {};            // the studio drawings on this device, by id (for Edit on AJ's timeline): when each was last changed
  var picking = false, ticked = {}, tickEls = {}, shownNow = [];   // Choose: the ticked pieces, by kind:id
  function keyOf(e) { return e.kind + ":" + e.local; }
  function mb(n) { return n > 0 && n < 104858 ? Math.max(1, Math.round(n / 1024)) + " KB" : (Math.round(n / 104857.6) / 10) + " MB"; }

  function getJson(url) { return fetch(url, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error("missing"); return r.json(); }); }
  // AJ's published list for one folder, hidden pieces left out unless she is signed in.
  function publishedList(folder) {
    var where = LINES ? "line:" + lineNow : "timeline";
    if (QA.aj) return QA.aj.published(folder, ajIn, where);
    return QA.published(folder, where);
  }
  function plural(n, word) { return n + " " + word + (n === 1 ? "" : "s"); }

  function paperNotes(p) {
    var out = [];
    if (p.used) out.push(["Used", String(p.used)]);
    if (p.learned) out.push(["Learned", String(p.learned)]);
    if (p.change) out.push(["Next time", String(p.change)]);
    return out;
  }
  function paperFacts(frames, took) {
    return plural(frames || 0, "picture") + (took ? ", filmed over " + QA.fmtTime(took) : "");
  }

  // ---------- AJ's published pieces ----------
  function ajStudio() {
    return publishedList("art").then(function (all) {
      var list = all.filter(function (p) { return p && PP.okFile(p.file); });
      return Promise.all(list.map(function (p) {
        // A drawing put up with its pictures (15 Dec 2026): shown from the list alone, nothing opened or drawn.
        if (p.pic) {
          var day = PP.isDay(p.day) ? p.day : PP.dayOf(p.created || Date.now()), n = Number(p.strokes) || 0, lv = Number(p.levels) || 1;
          return {
            kind: "studio", day: day, time: PP.dayTime(day), tie: Number(p.created) || 0,
            title: String(p.title || "Untitled"), href: "replay.html?art=" + encodeURIComponent(p.file),
            facts: (p.took ? "Drawn in " + QA.fmtTime(Number(p.took)) + ", " : "") + plural(n, "stroke") + (lv > 1 ? ", zooms " + lv + " deep" : ""),
            notes: [], voice: false, img: "", pic: QA.picOf(p), w: Number(p.w) || 4, h: Number(p.h) || 3, folder: "art", file: p.file, hidden: !!p.hidden,
            big: QA.pieceUrl("art", p.pic), full: p.full ? QA.pieceUrl("art", p.full) : "",
            by: typeof p.by === "string" ? p.by : ""
          };
        }
        // The small picture and the facts come from the device's own speed copy when the drawing has not changed.
        return QA.piece("art", p.file).then(function (pc) {
          var c = pc.card, day = PP.isDay(p.day) ? p.day : PP.dayOf(c.created || Date.now());
          return {
            kind: "studio", day: day, time: PP.dayTime(day), tie: c.created || 0,
            title: String(p.title || c.title || "Untitled"), href: "replay.html?art=" + encodeURIComponent(p.file),
            facts: "Drawn in " + QA.fmtTime(c.totalKeep) + ", " + plural(c.strokes, "stroke") + (c.levels > 1 ? ", zooms " + c.levels + " deep" : ""),
            notes: [], voice: false, img: c.img, doc: pc.doc, piece: pc, w: c.w, h: c.h, folder: "art", file: p.file, hidden: !!p.hidden,
            by: typeof p.by === "string" ? p.by : ""
          };
        }, function () { return null; });
      }));
    }, function () { return []; });
  }
  function ajPaper() {
    return publishedList("paper").then(function (all) {
      var list = all.filter(function (p) { return p && PP.okFile(p.file); });
      return Promise.all(list.map(function (p) {
        var href = "paper-replay.html?paper=" + encodeURIComponent(p.file);
        // The list made when the site is uploaded already carries the notes and a small picture.
        if (PP.isDay(p.day) && typeof p.thumb === "string" && /^[a-z0-9][a-z0-9._-]*\.jpg$/i.test(p.thumb)) {
          return {
            kind: "paper", day: p.day, time: PP.dayTime(p.day), tie: Number(p.created) || 0,
            title: String(p.title || "Untitled"), href: href, facts: paperFacts(Number(p.frames), Number(p.took)),
            notes: paperNotes(p), voice: !!p.voice, img: QA.pieceUrl("paper", p.thumb), w: Number(p.w) || 4, h: Number(p.h) || 3,
            folder: "paper", file: p.file, hidden: !!p.hidden
          };
        }
        // Otherwise open the piece itself and read them from there.
        return getJson(QA.pieceUrl("paper", p.file)).then(function (d) {
          if (!PP.isPiece(d)) return null;
          d = PP.clean(d);
          return {
            kind: "paper", day: d.day, time: PP.dayTime(d.day), tie: d.created,
            title: d.title || "Untitled", href: href, facts: paperFacts(d.frames.length, d.took),
            notes: paperNotes(d), voice: !!d.voice, img: d.frames[d.frames.length - 1], w: d.w, h: d.h,
            folder: "paper", file: p.file, hidden: !!p.hidden
          };
        }, function () { return null; });
      }));
    }, function () { return []; });
  }

  // ---------- what is saved on this device ----------
  function oldFacts(snap) { return snap ? ". Kept before an edit on " + QA.fmtDate(snap.at) : ""; }
  // One login: a drawing that is in the signed-in sketchbook on the server and not on this device yet. It shows
  // from its card and small picture, and comes down by itself when it is opened (need, below).
  function remoteCards(here) {
    if (!ONE || !box || !LK) return [];
    return box.items.filter(function (it) { return !here[it.id]; }).map(function (it) {
      var t = it.created || it.updated || Date.now(), day = PP.dayOf(t);
      return {
        kind: "studio", day: day, time: PP.dayTime(day), tie: t,
        title: it.title || "Untitled", href: "replay.html?local=" + encodeURIComponent(it.id),
        facts: plural(it.strokes || 0, "stroke") + ". Saved on the server. It comes to this device when you open it",
        notes: [], voice: false, img: it.pic ? LK.thumbUrl(it.id, it.pic) : "", w: it.w || 4, h: it.h || 3,
        local: it.id, updated: it.updated || 0, snap: null, remote: true
      };
    });
  }
  // A device two people use: a drawing here that belongs to another sketchbook is not shown to this one (aj.js).
  var others = 0;
  function mineStudio() {
    return QA.store.list(true, true).then(function (list) {
      var here = {}, me = ONE && LK && LK.who ? LK.who() : "";
      others = 0;
      if (me) list = list.filter(function (m) {
        var o = LK.owner(m.snapOf ? m.snapOf.id : m.id);
        if (!o || o === me) return true;
        if (!m.snapOf) others++;
        return false;
      });
      list.forEach(function (m) { if (!m.snapOf) here[m.id] = true; });
      return mineCards(list).then(function (cards) { return cards.concat(remoteCards(here)); });
    }, function () { return remoteCards({}); });
  }
  function mineCards(list) {
    return Promise.resolve(list).then(function (list) {
      return list.map(function (m) {
        var t = m.created || m.updated || Date.now(), day = PP.dayOf(t);
        return {
          kind: "studio", day: day, time: PP.dayTime(day), tie: t,
          title: m.title || "Untitled", href: "replay.html?local=" + encodeURIComponent(m.id),
          facts: plural(m.strokes || 0, "stroke") + (m.levels > 1 && QA.isOn("zoom") ? ", zooms " + m.levels + " deep" : "") + (m.finished ? ", finished" : "") + oldFacts(m.snapOf),
          notes: [], voice: false, img: /^data:image\//.test(m.thumb || "") ? m.thumb : "", w: m.w || 4, h: m.h || 3,
          local: m.id, updated: m.updated || 0, snap: m.snapOf || null, moments: m.snapOf ? 0 : Number(m.moments) || 0
        };
      }).map(function (e) {
        // One login: the sketchbook on the server has a newer one (it was changed on another device).
        var k = ONE && box && !e.snap ? inBox[e.local] : null;
        if (k && k.updated > e.updated) { e.newer = true; if (k.pic && LK) e.img = LK.thumbUrl(k.id, k.pic); }
        return e;
      });
    }, function () { return []; });
  }
  // The drawing behind a card, on this device: brought down first if the server's is the only one, or the newer one.
  function need(e) {
    if (!e || !(e.remote || e.newer) || !LK) return Promise.resolve(true);
    // (the switch `calm`) Its card on this device takes the small picture the server already holds, when that
    // is as new as the drawing, so the whole drawing is not drawn again just for its card (js/aj.js).
    var k = CALM ? inBox[e.local] : null;
    return LK.bring(e.local, k && k.pic && k.pic >= k.sent ? k.pic : 0).then(function (r) {
      if (r.ok) { e.remote = e.newer = false; return true; }
      QA.toast(r.status === 401 ? "You've been signed out. Sign in again with the Sign in button at the top."
        : r.status === 404 ? "That drawing is no longer saved on the server."
        : r.error === "device" ? "This device wouldn't keep the drawing. Make some room on it and try again. It is still safe on the server."
        : r.status === 0 ? "The site can't be reached. Check the internet and try again."
        : "That didn't work. Try again in a moment.");
      return false;
    });
  }
  function getDoc(e) {
    return need(e).then(function (ok) { if (!ok) throw new Error("told"); return QA.store.get(e.local); });   // "told": need() has said why
  }
  // A link that opens a card's drawing (its replay): the drawing is brought down first if it needs to be.
  function bringFirst(a, e) {
    if (e.remote || e.newer) a.addEventListener("click", function (ev) {
      if (!(e.remote || e.newer)) return;
      ev.preventDefault();
      need(e).then(function (ok) { if (ok) location.href = a.href; });
    });
    return a;
  }
  // One login: where a piece sits. A drawing in the sketchbook on the server: as the server says. Anything else
  // (a paper piece, a visitor who is not signed in): as this browser remembers. An older version goes with its piece.
  function placed(all) {
    if (!ONE) return all;
    var top = {};
    all.forEach(function (e) { if (e.local && !e.snap) top[keyOf(e)] = e; });
    function at(e) {
      if (e.snap && top[e.kind + ":" + e.snap.id]) return at(top[e.kind + ":" + e.snap.id]);
      var k = e.kind === "studio" && !e.snap ? inBox[e.local] : null;
      return k ? k.where : QA.scrap.has(e.kind, e.local) ? "scrap" : "";
    }
    return all.filter(function (e) { e.where = at(e); return e.where === place; });
  }
  function minePaper() {
    return PP.store.list(true).then(function (list) {
      return list.map(function (m) {
        return {
          kind: "paper", day: m.day, time: PP.dayTime(m.day), tie: m.created || 0,
          title: m.title || "Untitled", href: "paper-replay.html?local=" + encodeURIComponent(m.id),
          facts: paperFacts(m.frames, m.took) + oldFacts(m.snapOf), notes: paperNotes(m), voice: !!m.voice,
          img: /^data:image\//.test(m.thumb || "") ? m.thumb : "", w: m.w || 4, h: m.h || 3,
          local: m.id, updated: m.updated || 0, snap: m.snapOf || null
        };
      });
    }, function () { return []; });
  }

  function load(which) {
    if (which === "aj" && cache.ajLine !== lineNow) cache.aj = null;
    cache.ajLine = lineNow;
    if (cache[which]) return Promise.resolve(cache[which]);
    var parts = which === "aj" ? [ajStudio(), ajPaper()] : [mineStudio(), minePaper()];
    return Promise.all(parts).then(function (r) {
      var all = r[0].concat(r[1]).filter(Boolean);
      if (which === "aj") cache.aj = all;   // "mine" is read fresh each time: it can change in another tab
      return which === "mine" ? placed(all) : all;
    });
  }

  // ---------- the lightbox (20 Dec 2026, the switch `tlbox`; Clive: "it should load the finish image whenever
  // the timeline is clicked") ----------
  // On a public timeline a tap on a drawing's picture opens it large (js/lightbox.js); on My timeline the picture
  // still opens the drawing to carry on with it, and "See the picture" opens it large. Either way the arrows, a
  // swipe or the arrow keys go through the pieces in the order they are listed.
  var TLBOX = QA.isOn("tlbox") && !!QA.lightbox, shownList = [];
  // A phone or tablet never draws a whole public drawing from its strokes here (the switch `nostrokes`, 20 Dec 2026;
  // Clive: "it is taking a time to start drawing and locks up if clicked image"). Drawing every stroke of a big
  // drawing at once took a phone a minute or more, frozen. A drawing put on show without its pictures shows its
  // name, and in the big view its small picture if this device has one, with "Watch it being drawn", which draws
  // it a little at a time. AJ's "Make sharp pictures" gives such a drawing its pictures, once, from her device.
  var NOSTROKES = QA.isOn("nostrokes") && navigator.maxTouchPoints > 0;
  // The whole finished picture of a studio drawing on this device. Where the studio kept a picture of each layer
  // for quick opening (QA.layerPics) and they are of this very drawing, those are laid down; otherwise it is drawn.
  function wholeOf(d) {
    function drawn() {
      var P = QA.renderFinal(d), c = QA.el("canvas", { width: d.w, height: d.h });
      P.render(c.getContext("2d")); P.free();
      return c;
    }
    function sig(upto) {
      var x = 0, i, o;
      for (i = 0; i < upto; i++) { o = d.log[i]; x = (x * 31 + (o.t || 0) + (o.p ? o.p.length : 0) + o.k.length) % 2147483647; }
      return x;
    }
    if (!QA.layerPics || !window.createImageBitmap || !d.id || QA.levels(d).length > 1) return Promise.resolve(drawn());
    return QA.layerPics.get(d.id).then(function (rec) {
      if (!rec || !Array.isArray(rec.layers) || rec.n !== d.log.length || rec.sig !== sig(d.log.length)) return drawn();
      function bmp(x) { return createImageBitmap(x.blob).then(function (img) { return { id: x.id, n: x.n, img: img }; }); }
      return Promise.all([Promise.all(rec.layers.map(bmp)), Promise.all((rec.snaps || []).map(bmp))]).then(function (r) {
        var pics = { n: rec.n, sig: rec.sig, layers: r[0], snaps: r[1] }, P = new QA.Painting(d), c;
        if (P.adopt(d.log, pics)) { c = QA.el("canvas", { width: d.w, height: d.h }); P.render(c.getContext("2d")); }
        P.free();
        r[0].concat(r[1]).forEach(function (x) { if (x.img && x.img.close) x.img.close(); });
        return c || drawn();
      });
    }).catch(function () { return drawn(); });
  }
  function boxItem(e) {
    var it = { title: e.title, by: e.by ? "by " + e.by : "", links: [] };
    // A studio drawing can be drawn in the lightbox itself (the switch `boxwatch`); the link is then the full replay.
    var here = e.kind === "studio" && QA.isOn("boxwatch") && !(e.local && (e.remote || e.newer));
    if (here) it.watch = e.local ? function () { return getDoc(e); }
      : function () { return e.doc ? Promise.resolve(e.doc) : getJson(QA.pieceUrl("art", e.file)); };
    var watch = { text: e.kind === "paper" ? "Watch it being made" : here ? "Full replay" : "Watch it being drawn", href: e.href };
    if (e.remote || e.newer) watch.onclick = function (ev, a) { if (!(e.remote || e.newer)) return; ev.preventDefault(); need(e).then(function (ok) { if (ok) location.href = a.href; }); };
    it.links.push(watch);
    if (!e.local && e.kind === "studio" && e.file && QA.isOn("lessons")) it.links.push({ text: "See the steps", href: "lesson.html?art=" + encodeURIComponent(e.file) });
    if (!e.local && e.kind === "studio" && e.file) it.share = { file: e.file, title: e.title, by: e.by, pic: e.full || e.big || "" };
    if (e.full || e.big) { it.src = e.full || e.big; return it; }
    it.small = e.img || "";
    if (NOSTROKES && !e.local && e.kind === "studio") {
      it.note = it.watch ? "The big picture of this drawing has not been made yet. Tap Watch it being drawn." : "The big picture of this drawing has not been made yet. Watch it being drawn instead.";
      return it;
    }
    if (e.kind === "paper") {
      it.make = function () {
        var get = e.local ? PP.store.get(e.local) : getJson(QA.pieceUrl("paper", e.file));
        return get.then(function (p) { var f = p && p.frames && p.frames[p.frames.length - 1]; return typeof f === "string" ? f : null; });
      };
    } else if (e.local) {
      it.make = function () { return getDoc(e).then(function (d) { return d ? wholeOf(d) : null; }); };
    } else {
      it.make = function () {
        var get = e.doc ? Promise.resolve(e.doc) : getJson(QA.pieceUrl("art", e.file));
        return get.then(function (d) { return QA.isDoc(d) ? wholeOf(d) : null; });
      };
    }
    return it;
  }
  // Opened from the front page on one drawing (the switch `simple`, 20 Dec 2026): timeline.html?line=main&see=FILE
  // opens the lightbox on that public drawing as soon as the list shows it, once. The address loses "see", so a
  // reload or the Back button does not open it again.
  var seeFirst = TLBOX ? new URLSearchParams(location.search).get("see") || "" : "";
  if (!/^[a-z0-9][a-z0-9._-]*\.json$/i.test(seeFirst)) seeFirst = "";
  function seeNow(entries) {
    if (!seeFirst || who !== "aj") return;
    var hit = entries.filter(function (e) { return !e.local && !e.snap && e.file === seeFirst; })[0];
    if (!hit) return;
    seeFirst = "";
    try { var q = new URLSearchParams(location.search); q.delete("see"); history.replaceState(history.state, "", location.pathname + "?" + q.toString()); } catch (er) {}
    setTimeout(function () { if (!QA.lightbox.isOpen()) openBox(hit); }, 0);
  }
  function openBox(e) {
    var list = shownList.filter(function (x) { return !x.snap || x === e; }), i = list.indexOf(e);
    if (i < 0) { list = [e]; i = 0; }
    QA.lightbox.open(list.map(boxItem), i);
  }

  // ---------- sharp pictures for older public drawings (20 Dec 2026, the switch `sharp`) ----------
  // AJ, signed in, on a public timeline: the drawings put on show before there were sharp pictures get one,
  // made on her device one at a time (a drawing with no pictures at all gets all three). Nothing else changes.
  var sharpBusy = false;
  function sharpBar(entries) {
    if (!(QA.isOn("sharp") && PO && PO.sharp && ajIn && who === "aj")) return null;
    var todo = entries.filter(function (e) { return e.kind === "studio" && !e.local && e.file && QA.onShelf(e.file) && !e.full; });
    if (!todo.length) return null;
    var b = QA.el("button", { class: "btn small", type: "button", text: "Make sharp pictures" });
    var say = QA.el("span", { class: "soft", role: "status", text: plural(todo.length, "drawing") + " here " + (todo.length === 1 ? "has" : "have") + " no sharp picture for the big view yet. " });
    var bar = QA.el("p", { class: "aj-note sharp-bar" }, [say, b]);
    b.addEventListener("click", function () {
      if (sharpBusy) return;
      sharpBusy = true; b.disabled = true;
      var done = 0, bad = 0;
      (function one(k) {
        if (k >= todo.length) {
          sharpBusy = false;
          say.textContent = done + (done === 1 ? " sharp picture made" : " sharp pictures made") + (bad ? ", " + bad + " could not be made" : "") + ". ";
          QA.shelfAgain(); cache.aj = null;
          setTimeout(refresh, 1200);
          return;
        }
        var e = todo[k];
        say.textContent = "Making " + (k + 1) + " of " + todo.length + ": " + e.title + "... Keep this page open. ";
        setTimeout(function () {
          getJson(QA.pieceUrl("art", e.file)).then(function (d) {
            if (!QA.isDoc(d)) throw new Error("not a drawing");
            d.id = e.file.replace(/^shelf_/, "").replace(/\.json$/, "");   // the name the server knows it by
            return PO.sharp(d, !e.big);
          }).then(function (r) { if (r && r.ok) done++; else bad++; }, function () { bad++; }).then(function () { one(k + 1); });
        }, 50);
      })(0);
    });
    return bar;
  }

  // ---------- drawing the list ----------
  function monthOf(day) {
    try { return new Date(day + "T12:00:00").toLocaleDateString("en-GB", { month: "long", year: "numeric" }); }
    catch (e) { return day.slice(0, 7); }
  }

  function thumbFor(e) {
    var a = QA.el("a", { class: "thumb", href: e.href, "aria-label": "Watch " + e.title + " being made" });
    a.style.aspectRatio = e.w + " / " + e.h;
    if (e.pic) a.appendChild(e.pic.cloneNode());
    else if (e.img) a.appendChild(QA.el("img", { src: e.img, alt: "", loading: "lazy" }));
    else if (NOSTROKES && e.doc && !e.local) a.appendChild(QA.el("span", { class: "thumb-name", text: e.title }));   // never drawn from strokes on a phone
    else if (e.doc) {
      var c = QA.el("canvas", { width: 400, height: Math.round(400 * e.h / e.w) });
      a.appendChild(c);
      // The finished picture, drawn one piece at a time so the page stays smooth.
      setTimeout(function () {
        if (!c.isConnected || !e.doc) return;
        var P = QA.renderFinal(e.doc), full = QA.el("canvas", { width: e.doc.w, height: e.doc.h });
        P.render(full.getContext("2d"));
        c.getContext("2d").drawImage(full, 0, 0, c.width, c.height);
        P.free(); full.width = 0;
        // Kept for next time, and the drawing itself is let go: the list only needs its small picture now.
        if (e.piece) { QA.pieceKeep(e.piece, c); if (e.piece.card.img) { e.img = e.piece.card.img; e.doc = e.piece.doc = null; } }
      }, 300 + (drawn++) * 350);
    }
    return a;
  }

  function render(entries) {
    var list = $("timeline");
    list.textContent = ""; drawn = 0;
    var olds = entries.filter(function (e) { return e.snap; }).length;
    var shown = entries.filter(function (e) { return !e.hidden && !e.snap; }).length, gone = entries.length - olds - shown;
    $("tlCount").textContent = entries.length ? plural(shown, "piece") + (gone ? ", " + gone + " hidden" : "") + (olds ? ", " + plural(olds, "older version") : "") : "";
    $("ajNote").hidden = !(ajIn && who === "aj");
    if (LINES) $("ajNote").textContent = "You're signed in, AJ. Under each drawing here: Edit it, change its name or day, move it to another public timeline, or take it off so only you see it.";
    var ln = $("lockerNote");
    ln.hidden = !(box && who === "mine");
    if (!ln.hidden && box.max.keep) {
      // The main site: a free account keeps three drawings (My timeline and the scrapbook together), and three more in its bin.
      var keptN = box.items.filter(function (it) { return it.where !== "bin"; }).length;
      ln.textContent = "Signed in as " + box.name + ". Only you can see this. Your free account keeps " + box.max.keep + " drawings on the server, and they open on any device you sign in on: it is keeping " +
        keptN + " of " + box.max.keep + ". A drawing you carry on with is saved there by itself." +
        (others ? " " + (others === 1 ? "1 drawing on this device belongs" : others + " drawings on this device belong") + " to another account, so " + (others === 1 ? "it is" : "they are") + " not shown here." : "");
    } else if (!ln.hidden && ONE) {
      ln.textContent = "Signed in as " + (ajIn ? "AJ" : box.name) + ". Only you can see this. Your studio drawings are saved on the server by themselves, and open on any device you sign in on: " +
        box.items.length + " of " + box.max.count + " drawings, " + mb(box.bytes) + " of " + (box.max.total >= 1073741824 ? Math.round(box.max.total / 1073741824) + " GB" : mb(box.max.total)) + ". Paper pieces stay on this device." +
        (others ? " " + (others === 1 ? "1 drawing on this device belongs" : others + " drawings on this device belong") + " to another sketchbook, so " + (others === 1 ? "it is" : "they are") + " not shown here." : "");
    } else if (!ln.hidden) {
      ln.textContent = "Your locker, " + box.name + ": " + box.items.length + " of " + box.max.count + " drawings, " + mb(box.bytes) + " of " + mb(box.max.total) +
        (LK.autoOn() ? ". Each studio drawing goes there by itself when the studio saves it" : ". A drawing goes there only when you press Keep a copy in my locker") +
        ", and only your sketchbook login can reach it.";
    }
    var pn = $("postNote");
    pn.hidden = !(PO && pub && ajIn && who === "mine");
    if (!pn.hidden && LINES) {
      pn.textContent = "AJ, you choose who sees each studio drawing: under it, Who can see it. Only me keeps it private. Pick a public timeline and EVERYONE can see it there. " +
        pub.items.length + " of " + pub.max.count + " are public now.";
    } else if (!pn.hidden) {
      pn.textContent = "You're signed in, AJ. Each studio drawing here has two switches: On AJ's timeline and On the main feed (the front page). " +
        "Switch one on and EVERYONE can see that drawing. Switch both off and it comes down. " + pub.items.length + " of " + pub.max.count + " are public now.";
    }
    $("orderBtn").hidden = entries.length < 2;
    var canPick = who === "mine" && QA.isOn("tidy") && entries.some(function (e) { return e.local; });
    if (!canPick) picking = false;
    $("pickBtn").hidden = !canPick || picking;
    $("pickBar").hidden = !picking;
    $("pickOld").hidden = !olds;
    tickEls = {}; shownNow = entries.filter(function (e) { return e.local; });
    if (picking) {   // a piece that has gone since it was ticked is no longer ticked
      var here = {};
      shownNow.forEach(function (e) { here[keyOf(e)] = true; });
      Object.keys(ticked).forEach(function (k) { if (!here[k]) delete ticked[k]; });
    }
    lastEntries = entries; shownSig = sigNow();
    saveBar(entries);
    if (BK) BK.paint(entries);
    if (FR && ajIn && who === "mine" && !picking && place === "") friendsBox(list);
    // A public timeline that a friend suggested says so at its top (the switch `suggest`).
    if (who === "aj" && lineBy(lineNow)) list.appendChild(QA.el("p", { class: "tl-by", text: lineName(lineNow) + ", suggested by " + lineBy(lineNow) }));
    if (!entries.length && ONE && (who === "aj" ? lineNow !== "main" : place === "scrap")) {
      list.appendChild(QA.el("p", { class: "empty", text: who === "aj"
        ? "Nothing is on the " + lineName(lineNow) + " yet."
        : "Your scrapbook is empty. On My timeline, Move to my scrapbook keeps a piece safe here, out of the way." }));
      return;
    }
    if (!entries.length) {
      list.appendChild(QA.el("p", { class: "empty", text: who === "aj"
        ? "AJ's first pieces are on their way. Every one she finishes, in the studio or on paper, will be kept here in order. The old ones stay too."
        : QA.FRONT ? "Nothing here yet. Draw something in the studio, and your own timeline starts here."
        : "Nothing here yet. Finish a drawing in the studio or make a paper piece on the paper desk, and your own timeline starts here." }));
      if (who === "mine") {
        list.appendChild(QA.el("p", { class: "tl-start" }, [
          QA.el("a", { class: "btn primary", href: "studio.html", text: "Open the studio" }), " ",
          QA.FRONT ? "" : QA.el("a", { class: "btn", href: "paper.html", text: "Open the paper desk" })   // (the main site has no paper desk)
        ]));
      }
      return;
    }
    // An older version sits straight under the piece it was kept from, the latest kept first.
    // One whose piece has since been deleted stands by itself.
    var have = {}, under = {};
    entries.forEach(function (e) { if (e.local && !e.snap) have[e.kind + ":" + e.local] = true; });
    entries = entries.filter(function (e) {
      var k = e.snap ? e.kind + ":" + e.snap.id : "";
      if (!k || !have[k]) return true;
      (under[k] = under[k] || []).push(e);
      return false;
    });
    entries.sort(function (a, b) {
      var d = (a.time - b.time) || (a.tie - b.tie);
      return newestFirst ? -d : d;
    });
    var flat = [];
    entries.forEach(function (e) {
      flat.push(e);
      var mine = e.local && !e.snap ? under[e.kind + ":" + e.local] : null;
      if (mine) mine.sort(function (a, b) { return b.snap.at - a.snap.at; }).forEach(function (o) { flat.push(o); });
    });
    entries = flat;
    shownList = entries;
    seeNow(entries);
    var sb = sharpBar(entries);
    if (sb) list.appendChild(sb);
    var month = "";
    entries.forEach(function (e) {
      var m = monthOf(e.day);
      if (m !== month) { month = m; list.appendChild(QA.el("h2", { class: "tl-month", text: m })); }
      var body = QA.el("div", { class: "tl-body" }, [
        QA.el("div", { class: "tl-top" }, [
          QA.el("span", { class: "tag " + e.kind, text: e.kind === "paper" ? "On paper" : "In the studio" }),
          QA.el("span", { class: "when", text: PP.fmtDay(e.day) })
        ]),
        QA.el("h3", null, [bringFirst(QA.el("a", { href: e.href, text: e.title }), e)]),
        QA.el("p", { class: "soft facts", text: e.facts + (e.voice ? ", with a voice note" : "") })
      ]);
      if (e.notes.length) {
        var dl = QA.el("dl");
        e.notes.forEach(function (n) { dl.appendChild(QA.el("dt", { text: n[0] })); dl.appendChild(QA.el("dd", { text: n[1] })); });
        body.appendChild(dl);
      }
      var up = canPost(e) ? isPub[e.local] : null, stale = !!(up && e.updated > up.updated);
      var choose = picking && e.local;
      if (canPost(e) && !picking && !(LINES && up && up.by)) body.appendChild(LINES ? lineRow(e, up, stale) : postRow(e, up, stale));
      if (e.by) body.querySelector(".tl-top").appendChild(QA.el("span", { class: "tag", text: "by " + e.by }));
      if (canAsk(e) && !picking) body.appendChild(askRow(e));
      var acts = picking ? null : actsFor(e);
      if (acts) body.appendChild(acts);
      if (up) body.querySelector(".tl-top").appendChild(QA.el("span", { class: "tag pub", text: (LINES ? "Public, " + lineName(up.line) : "Public") + (stale ? ": an older copy" : "") }));
      if (e.hidden) body.querySelector(".tl-top").appendChild(QA.el("span", { class: "tag hid", text: "Hidden: only you can see it" }));
      if (e.snap) body.querySelector(".tl-top").appendChild(QA.el("span", { class: "tag hid", text: "Older version" }));
      var kept = who === "mine" && e.local && !e.snap && e.kind === "studio" ? inBox[e.local] : null;
      if (ONE && box && who === "mine" && e.local && !e.snap && e.kind === "studio") {
        body.querySelector(".tl-top").appendChild(QA.el("span", { class: "tag lk", text: e.newer ? "A newer one is on the server" : kept && e.updated <= kept.updated ? "Saved on the server" : "Not saved on the server yet" }));
      } else if (kept) body.querySelector(".tl-top").appendChild(QA.el("span", { class: "tag lk", text: e.updated > kept.updated ? "In my locker: an older copy" : "In my locker" }));
      // The locker kept up to date by itself (15 Dec 2026): if a copy did not get there, say why, in words.
      var ak = LK && LK.autoOn() && who === "mine" && e.local && !e.snap && e.kind === "studio" ? LK.autoState(e.local) : null;
      if (ak && !ak.ok && !(kept && kept.updated >= e.updated)) body.appendChild(QA.el("p", { class: "soft facts", role: "status", text: AUTO_WHY[ak.err] || AUTO_WHY[""] }));
      if (ak && !ak.ok && ak.err === "big" && SLIM) body.appendChild(slimBtn(e));
      var shot = choose ? tickPic(e) : onPic(e) ? picFor(e) : TLBOX && !e.local ? boxPic(e) : bringFirst(thumbFor(e), e);
      if (shot.sideTools) {   // the picture's buttons, beside it: straight after the title and what it is, then the row that was there
        var after = body.querySelector("dl") || body.querySelector(".facts");
        body.insertBefore(shot.sideTools, after.nextSibling);
        if (acts) body.insertBefore(acts, shot.sideTools.nextSibling);
      }
      var art = QA.el("article", { class: "tl-item" + (e.hidden ? " is-hidden" : "") + (e.snap ? " is-old" : "") + (onPic(e) ? " has-tools" : "") },
        [shot, body]);
      if (choose) {
        var tick = QA.el("input", { type: "checkbox", "aria-label": "Tick " + e.title });
        tick.addEventListener("change", function () { setTick(e, tick.checked); });
        body.querySelector(".tl-top").insertBefore(QA.el("label", { class: "tl-tick" }, [tick, " Tick"]), body.querySelector(".tl-top").firstChild);
        tickEls[keyOf(e)] = { box: tick, art: art };
        if (ticked[keyOf(e)]) { tick.checked = true; art.classList.add("is-ticked"); }
      }
      list.appendChild(art);
    });
    if (picking) tickCount();
  }

  // ---------- Choose: tick pieces on this device, then delete the ticked ones ----------
  function tickCount() {
    var n = Object.keys(ticked).length, del = $("pickDel");
    $("pickCount").textContent = n ? plural(n, "piece") + " ticked" : "Tick the pieces to delete. A tap on a picture ticks it too.";
    del.disabled = !n; del.textContent = BIN ? "Move ticked to the bin" : "Delete ticked"; del.classList.remove("danger"); pickArmed = false;
  }
  function setTick(e, on) {
    var k = keyOf(e), t = tickEls[k];
    if (on) ticked[k] = e; else delete ticked[k];
    if (t) { t.box.checked = !!on; t.art.classList.toggle("is-ticked", !!on); }
    tickCount();
  }
  // A public drawing's picture opens it large (the switch `tlbox`).
  function boxPic(e) {
    var a = thumbFor(e);
    a.setAttribute("aria-label", "See " + e.title + " large");
    a.addEventListener("click", function (ev) { ev.preventDefault(); openBox(e); });
    return a;
  }
  // In Choose, a tap on the picture ticks it. Nothing opens.
  function tickPic(e) {
    var a = thumbFor(e);
    a.setAttribute("aria-label", "Tick " + e.title);
    a.addEventListener("click", function (ev) { ev.preventDefault(); setTick(e, !ticked[keyOf(e)]); });
    return a;
  }
  var pickArmed = false, pickTimer = 0;
  $("pickBtn").addEventListener("click", function () { picking = true; ticked = {}; refresh(); });
  $("pickDone").addEventListener("click", function () { picking = false; ticked = {}; refresh(); });
  $("pickOld").addEventListener("click", function () { shownNow.forEach(function (e) { if (e.snap) setTick(e, true); }); });
  $("pickAll").addEventListener("click", function () { shownNow.forEach(function (e) { setTick(e, true); }); });
  $("pickNone").addEventListener("click", function () { shownNow.forEach(function (e) { setTick(e, false); }); });
  $("pickDel").addEventListener("click", function () {
    var del = $("pickDel"), list = Object.keys(ticked).map(function (k) { return ticked[k]; });
    if (!list.length) return;
    if (BIN) {   // into the recycle bin, one tap, nothing lost
      // One login: a ticked drawing that is public comes off the public timeline too, so that asks twice.
      var pubs = ONE ? list.filter(function (e) { return pubWord(e); }).length : 0;
      if (pubs && !pickArmed) {
        pickArmed = true; del.classList.add("danger");
        del.textContent = pubs + " of these " + (pubs === 1 ? "is" : "are") + " public or waiting for AJ. The bin ends that too. Really?";
        clearTimeout(pickTimer);
        pickTimer = setTimeout(function () { if (pickArmed) tickCount(); }, 8000);
        return;
      }
      clearTimeout(pickTimer);
      del.disabled = true; del.textContent = "Moving to the bin";
      var moved = 0, missed = 0, line = Promise.resolve();
      list.forEach(function (e) {
        line = line.then(function () {
          if (ONE) return moveTo(e, "bin", true).then(function (ok) { if (ok) moved++; else missed++; });
          return QA.bin.put(e.kind, e.local).then(function () { moved++; }, function () { missed++; });
        });
      });
      line.then(function () {
        picking = false; ticked = {};
        QA.toast(plural(moved, "piece") + " moved to the recycle bin." + (missed ? " " + missed + " could not be moved." : ""));
        refresh();
      });
      return;
    }
    if (!pickArmed) {
      pickArmed = true; del.textContent = "Really delete " + plural(list.length, "piece") + "?"; del.classList.add("danger");
      clearTimeout(pickTimer);
      pickTimer = setTimeout(function () { if (pickArmed) tickCount(); }, 5000);
      return;
    }
    clearTimeout(pickTimer);
    del.disabled = true; del.textContent = "Deleting";
    var gone = 0, failed = 0, stays = false, chain = Promise.resolve();
    list.forEach(function (e) {
      chain = chain.then(function () {
        if (e.kind === "studio" && !e.snap && (isPub[e.local] || inBox[e.local])) stays = true;
        return (e.kind === "paper" ? PP.store : QA.store).remove(e.local).then(function () { gone++; }, function () { failed++; });
      });
    });
    chain.then(function () {
      picking = false; ticked = {};
      QA.toast(plural(gone, "piece") + " deleted from this device." + (failed ? " " + failed + " could not be deleted." : "") +
        (stays ? " A copy that is public or in your locker is still there." : ""));
      refresh();
    });
  });

  // ---------- buttons that stay honest, a list that stays still (19 Dec 2026, the switch `calm`) ----------
  // Clive: "when we go to delete something it does not always seem to delete it. It just highlights the button
  // and sits there ... This can be the same for duplicate". What was found, each tried in a test browser:
  // while a copy was waiting to go to the server the whole list was rebuilt every 5 seconds, which swallowed a
  // tap that landed just then and wiped a "Really?" before its second tap; a button at work said nothing and,
  // if its job failed in an unforeseen way, stayed greyed for good; and a drawing brought down from the server
  // was drawn again in one go, freezing the page (js/aj.js).
  // work(): a button at work says so in its own words, cannot be pressed twice, and never stays stuck. If its
  // job fails it says so and can be pressed again; if the site has not answered in a long while it stops
  // waiting, says so, and the list is read afresh (the job may still finish, and then says so itself).
  var CALM = QA.isOn("calm");
  function work(b, words, job, limit, slowWords) {
    var was = b.textContent, done = false, note = 0, stop = 0, p;
    b.disabled = true;
    if (CALM) { b.textContent = words; b.setAttribute("data-hold", "1"); }
    function free() {
      done = true; clearTimeout(note); clearTimeout(stop);
      b.disabled = false; b.removeAttribute("data-hold"); b.textContent = was;
    }
    if (CALM) {
      note = setTimeout(function () { if (!done) QA.toast(slowWords || "Still working. The site is slow to answer."); }, 8000);
      stop = setTimeout(function () {
        if (done) return;
        free();
        QA.toast("The site hasn't answered. Check the internet. It may still have worked: look again in a moment.");
        refresh();
      }, limit || 45000);
    }
    try { p = Promise.resolve(job()); } catch (err) { p = Promise.reject(err); }
    return p.then(function (v) {
      if (done) return v;
      // true: the job worked and the list is being read afresh, so the button stays as it is until the list
      // is rebuilt (15 seconds at most), and cannot be pressed a second time meanwhile.
      if (v === true && CALM) { done = true; clearTimeout(note); clearTimeout(stop); setTimeout(function () { if (b.isConnected) free(); }, 15000); return v; }
      free();
      return v;
    }, function () {
      if (done) return;
      free();
      QA.toast("That didn't work. Try again in a moment.");
    });
  }
  // The list is not rebuilt in the background while a finger is down, a button is at work or one is asking
  // "Really?": a rebuild replaces every button, so the tap would land on nothing. Never for more than a minute.
  var fingers = 0, fingerAt = 0, heldAt = 0, quietT = 0;
  document.addEventListener("pointerdown", function () { fingers++; fingerAt = Date.now(); }, true);
  ["pointerup", "pointercancel"].forEach(function (n) { document.addEventListener(n, function () { fingers = Math.max(0, fingers - 1); }, true); });
  function holding() {
    if (fingers > 0 && Date.now() - fingerAt < 8000) return true;
    return !!$("timeline").querySelector("[data-hold], .btn.danger, button:disabled, select:disabled");
  }
  function quietRefresh() {
    clearTimeout(quietT);
    if (who !== "mine" || inBin) { heldAt = 0; return; }
    if (holding() && Date.now() - (heldAt || (heldAt = Date.now())) < 60000) { quietT = setTimeout(quietRefresh, 1000); return; }
    heldAt = 0;
    refresh();
  }
  // What the list shows that can change behind it: what the server holds, and how each waiting copy is doing.
  var shownSig = "", lastEntries = [];
  function sigNow() {
    var a = box ? box.items.map(function (it) { return [it.id, it.updated, it.where, it.pic, it.sent, it.title].join(","); }).join(";") : "-";
    var w = LK && LK.waiting ? LK.waiting() : 0, st = "";
    if (LK && LK.autoState) lastEntries.forEach(function (e) { if (e.kind === "studio" && e.local && !e.snap) { var x = LK.autoState(e.local); if (x) st += e.local + (x.ok ? "+" : "-" + x.err + x.tries) + ";"; } });
    return a + "|" + w + "|" + st;
  }
  // A copy of this drawing is going up at this very moment: wait for it to land (a minute at most).
  function copyLanded(id) {
    return new Promise(function (res) {
      var t0 = Date.now();
      (function look() {
        if (!LK || !LK.going || LK.going() !== id || Date.now() - t0 > 60000) { res(); return; }
        setTimeout(look, 300);
      })();
    });
  }

  // ---------- Duplicate: a second copy of a piece on this device ----------
  function copyName(t) { return (String(t || "Untitled").slice(0, 100) + " (copy)"); }
  function duplicate(e) {
    if (e.kind === "paper") {
      return PP.store.get(e.local).then(function (p) {
        if (!p) throw new Error("none");
        var c = PP.clean(p);
        c.id = PP.newId(); delete c.snapOf; c.title = copyName(c.title); c.updated = Date.now();
        return PP.store.save(c).then(function () { return c.id; });   // the copy's id, for "Edit as a new copy"
      });
    }
    // The cards are read after the drawing is here: one that has just come down from the server has its card by then.
    return getDoc(e).then(function (d) { return QA.store.list(true).then(function (l) { return [d, l]; }); }).then(function (r) {
      var doc = r[0], meta = null, card = {}, k;
      if (!QA.isDoc(doc)) throw new Error("none");
      r[1].forEach(function (m) { if (m.id === e.local) meta = m; });
      var copy = JSON.parse(JSON.stringify(doc));
      copy.id = QA.newDoc().id; delete copy.snapOf; copy.title = copyName(copy.title); copy.updated = Date.now();
      for (k in (meta || {})) card[k] = meta[k];
      delete card.snapOf;
      card.id = copy.id; card.title = copy.title; card.created = copy.created; card.updated = copy.updated;
      card.w = copy.w; card.h = copy.h; card.finished = false;
      return QA.store.save(copy, card).then(function () { return copy.id; });
    });
  }
  function dupBtn(e) {
    var b = QA.el("button", { class: "btn small", type: "button", text: "Duplicate" });
    b.addEventListener("click", function () {
      // A drawing that is only on the server (or newer there) comes down first, which can take a while.
      work(b, e.remote || e.newer ? "Bringing it here" : "Making a copy", function () {
        return duplicate(e).then(function () { QA.toast("A copy is on this device, called \"" + copyName(e.title) + "\"."); refresh(); return true; },
          function (err) { if (!(CALM && err && err.message === "told")) QA.toast("The copy couldn't be made. Make some room on this device and try again."); });
      }, 180000, e.remote || e.newer ? "Still bringing it here. A big drawing takes a while." : "");
    });
    return b;
  }

  // ---------- Earlier moments (21 Dec 2026, the switch `moments`; docs/ideas/step-save.md, leg 3) ----------
  // A drawing notes a moment each time it is opened and every ten minutes of drawing: a time and how many steps
  // it had. Here one can be looked at, and "Make a copy from here" makes a new drawing as it was then. THE
  // DRAWING ITSELF IS NEVER CUT BACK. Everything happens on this device: nothing is sent anywhere.
  var MOM = QA.isOn("moments") && !!QA.moments;
  function momentWhen(at) {
    var t = "";
    try { t = new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }); } catch (e) {}
    return QA.fmtDate(at) + (t ? ", " + t : "");
  }
  // The picture of a drawing, drawn a few steps at a time so the page stays awake. stop(): true to give up.
  function paintSlowly(d, stop) {
    return new Promise(function (res, rej) {
      var P = new QA.Painting(d), i = 0;
      (function turn() {
        if (stop()) { P.free(); rej(new Error("stopped")); return; }
        var t0 = Date.now();
        try { while (i < d.log.length && Date.now() - t0 < 40) P.apply(d.log[i++]); } catch (e) { rej(e); return; }
        if (i < d.log.length) { setTimeout(turn, 0); return; }
        var full = QA.el("canvas", { width: d.w, height: d.h });
        P.render(full.getContext("2d")); P.free();
        res(full);
      })();
    });
  }
  function momentsOpen(e) {
    getDoc(e).then(function (doc) {
      if (!QA.isDoc(doc)) return;
      var list = QA.moments.list(doc);
      if (!list.length) { QA.toast("This drawing has no earlier moments yet. One is noted each time it is opened, and every ten minutes of drawing."); return; }
      // How many strokes the first level had at each moment (one pass over its steps).
      var upTo = [0], k, s = 0;
      for (k = 0; k < doc.log.length; k++) { if (doc.log[k].k === "s") s++; upTo.push(s); }
      var dlg = QA.el("dialog", { class: "slim moments", "aria-labelledby": "momH" });
      var pic = QA.el("div", { class: "slim-pic" }), note = QA.el("p", { class: "slim-note", text: "Pick a moment to see the drawing as it was then." });
      var rows = QA.el("div", { class: "mom-list" }), picked = null, shown = null, turn = 0;
      var make = QA.el("button", { class: "btn primary", type: "button", text: "Make a copy from here", disabled: "" });
      var close = QA.el("button", { class: "btn", type: "button", text: "Close" });
      function pick(m, b) {
        picked = m; shown = null; make.disabled = true;
        Array.prototype.forEach.call(rows.children, function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        note.textContent = "Drawing it as it was\u2026";
        var mine = ++turn, cut = QA.moments.cut(doc, m);
        paintSlowly(cut, function () { return mine !== turn || !dlg.open; }).then(function (full) {
          if (mine !== turn) return;
          var c = QA.el("canvas", { width: Math.min(720, cut.w), height: Math.round(Math.min(720, cut.w) * cut.h / cut.w) });
          c.getContext("2d").drawImage(full, 0, 0, c.width, c.height);
          full.width = 0;
          pic.textContent = ""; pic.appendChild(c);
          shown = { m: m, cut: cut, canvas: c };
          note.textContent = "As it was on " + momentWhen(m.at) + ". The drawing itself stays as it is.";
          make.disabled = false;
        }, function (err) { if (mine === turn && !(err && err.message === "stopped")) note.textContent = "That moment couldn't be drawn."; });
      }
      list.forEach(function (m) {
        var b = QA.el("button", { class: "btn small", type: "button", "aria-pressed": "false",
          text: momentWhen(m.at) + " \u00b7 " + plural(upTo[Math.min(m.n[0], upTo.length - 1)], "stroke") });
        b.addEventListener("click", function () { pick(m, b); });
        rows.appendChild(b);
      });
      make.addEventListener("click", function () {
        if (!shown || shown.m !== picked) return;
        var c = shown.cut, t = QA.el("canvas", { width: 360, height: Math.round(360 * c.h / c.w) }), strokes = 0;
        t.getContext("2d").drawImage(shown.canvas, 0, 0, t.width, t.height);
        c.id = QA.newDoc().id; delete c.snapOf;
        c.title = String(doc.title || "Untitled").slice(0, 90) + " (earlier)"; c.updated = Date.now();
        c.log.forEach(function (op) { if (op.k === "s") strokes++; });
        var card = { id: c.id, title: c.title, created: c.created, updated: c.updated, w: c.w, h: c.h, strokes: strokes,
          thumb: t.toDataURL("image/jpeg", 0.82), finished: false };
        var deep = QA.levels(c).length;
        if (deep > 1) card.levels = deep;
        make.disabled = true;
        QA.store.save(c, card).then(function () {
          dlg.close();
          QA.toast("A copy from that moment is at the top of your timeline, called \u201c" + c.title + "\u201d. The drawing itself is as it was.");
          refresh();
        }, function () { make.disabled = false; QA.toast("The copy couldn't be made. Make some room on this device and try again."); });
      });
      close.addEventListener("click", function () { dlg.close(); });
      dlg.addEventListener("close", function () { turn++; dlg.remove(); });
      dlg.appendChild(QA.el("h2", { id: "momH", text: "Earlier moments" }));
      dlg.appendChild(QA.el("p", { text: "\u201c" + (doc.title || "Untitled") + "\u201d as it was at these times. A copy can be made from any of them." }));
      dlg.appendChild(pic); dlg.appendChild(note); dlg.appendChild(rows);
      dlg.appendChild(QA.el("div", { class: "slim-row" }, [close, make]));
      document.body.appendChild(dlg);
      dlg.showModal();
    }, function () {});
  }
  function momentsBtn(e) {
    var b = QA.el("button", { class: "btn small", type: "button", text: "Earlier moments" });
    b.addEventListener("click", function () { momentsOpen(e); });
    return b;
  }
  function hasMoments(e) { return MOM && e.kind === "studio" && !e.snap && !!e.local && e.moments > 0; }

  // ---------- one login: moving a piece off My timeline (16 Dec 2026, the switch `onelogin`) ----------
  // Is this drawing public, or has AJ been asked to show it? The words for the warning, or "".
  function pubWord(e) {
    if (e.kind !== "studio" || e.snap || !e.local) return "";
    var up = ajIn && pub ? isPub[e.local] : null;
    if (up && !up.by) return "It is on the " + lineName(up.line) + ", so this takes it off there too. Really?";
    if (!ajIn && frMine && frMine.shown.indexOf(e.local) >= 0) return "It is on a public timeline, so this takes it off there too. Really?";
    if (!ajIn && frMine && frMine.wait.indexOf(e.local) >= 0) return "AJ has been asked to show it, so this stops that too. Really?";
    return "";
  }
  // For a drawing that is not in the sketchbook on the server, the page takes it off public itself, first.
  function offPublic(e) {
    if (e.kind !== "studio" || e.snap) return Promise.resolve(true);
    var up = ajIn && pub && PO ? isPub[e.local] : null;
    if (up && !up.by) return PO.take(e.local).then(function (r) { if (r.ok) { setPub(r.post); cache.aj = null; QA.shelfAgain(); } return !!r.ok; });
    if (!ajIn && FR && frMine && (frMine.shown.indexOf(e.local) >= 0 || frMine.wait.indexOf(e.local) >= 0)) return FR.take(e.local).then(function (r) { setFriend(r); return !!r.ok; });
    return Promise.resolve(true);
  }
  function oneTrouble(r) {
    if (r.status === 401) { setBox(null); return "You've been signed out. Sign in again with the Sign in button at the top."; }
    if (r.status === 413 || r.error === "big") return "This drawing is too big to save on the server. The most is " + mb(LK.ONE) + " for one drawing.";
    if (r.error === "bin-full") return "The recycle bin of your account is keeping " + (r.max || 3) + " drawings, which is as many as it keeps. Open the recycle bin and delete one for good first.";
    if (r.error === "full" && box && box.max.keep) return "Your free account is keeping " + box.max.keep + " drawings, which is as many as it keeps. Move one to the recycle bin first.";
    if (r.error === "full" || r.error === "space") return "Your sketchbook on the server is full. Empty your recycle bin, or delete drawings you no longer want.";
    if (r.error === "drawing") return "The server couldn't read this drawing, so it wasn't saved there.";
    if (r.status === 404) return "That drawing is no longer on the server.";
    if (r.status === 0) return "The site can't be reached. Check the internet and try again.";
    if (r.status === 403 && !r.error) return GUARD;
    return "That didn't work (the site answered " + r.status + "). Try again in a moment.";
  }
  // Moves a piece to "" (My timeline), "scrap" (My scrapbook) or "bin". True if it moved.
  function moveTo(e, where, quiet, waited) {
    var kept = e.kind === "studio" && !e.snap && LK ? inBox[e.local] : null;
    // (the switch `calm`) Not in the sketchbook on the server yet, but its copy is going up at this very moment:
    // the move waits for the copy to land and is then made on the server. Before, the drawing went to the bin
    // on this device, its copy landed a moment later, and it was back on My timeline.
    if (CALM && !kept && where && !waited && box && LK && LK.going && e.kind === "studio" && !e.snap && LK.going() === e.local) {
      // Into the bin (21 Dec 2026, the switch `binquick`): the copy is stopped, not waited for (for a big drawing
      // the wait was the whole upload). If the server has it after all, it is told it is in the bin (binLate).
      if (where === "bin" && QA.isOn("binquick") && LK.stop) {
        LK.stop(e.local);
        return LK.box().then(function (r) {
          if (r.ok) setBox(r.box);
          binLate(e.local);
          return moveTo(e, where, quiet, true);
        });
      }
      return copyLanded(e.local).then(function () { return LK.box(); }).then(function (r) {
        if (r.ok) setBox(r.box);
        return moveTo(e, where, quiet, true);
      });
    }
    // A copy still waiting its turn is let go: the drawing is on its way to the bin on this device.
    if (CALM && !kept && where === "bin" && LK && LK.drop && e.kind === "studio" && !e.snap) LK.drop(e.local);
    if (kept) {
      // In the sketchbook on the server: the server moves it, and takes it off every public timeline itself.
      return LK.mark(e.local, where).then(function (r) {
        if (!r.ok) { if (!quiet) QA.toast(oneTrouble(r)); return false; }
        setBox(r.box); setFriend(r);
        if (r.post) { cache.aj = null; QA.shelfAgain(); }
        QA.scrap.set(e.kind, e.local, false);
        return true;
      });
    }
    return (where ? offPublic(e) : Promise.resolve(true)).then(function (ok) {
      if (!ok) { if (!quiet) QA.toast("It couldn't be taken off the public timeline, so it wasn't moved. Try again in a moment."); return false; }
      if (where !== "bin") { QA.scrap.set(e.kind, e.local, where === "scrap"); return true; }
      return QA.bin.put(e.kind, e.local).then(function () { QA.scrap.set(e.kind, e.local, false); return true; },
        function () { if (!quiet) QA.toast("That didn't work. Try again."); return false; });
    });
  }
  // A copy stopped on its way up may have landed all the same. A few seconds on the server is asked once.
  function binLate(id) {
    setTimeout(function () {
      if (!LK || !box) return;
      LK.box().then(function (r) {
        if (!r.ok) return;
        setBox(r.box);
        if (!inBox[id] || inBox[id].where === "bin") return;
        LK.mark(id, "bin").then(function (m) { if (m.ok) { setBox(m.box); quietRefresh(); } });
      });
    }, 5000);
  }
  function moveBtn(e, where, word, good) {
    var warn = where ? pubWord(e) : "";
    function go(b) {
      work(b, where === "bin" ? "Moving it to the bin" : where === "scrap" ? "Moving it to my scrapbook" : "Moving it back", function () {
        return moveTo(e, where).then(function (ok) { if (ok) QA.toast(good + (warn ? " Nobody else can see it now." : "")); refresh(); return true; });
      });
    }
    if (warn) return twice(word, warn, go);
    var b = QA.el("button", { class: "btn small", type: "button", text: word });
    b.addEventListener("click", function () { go(b); });
    return b;
  }
  function saveNowBtn(e, row) { putBtn(e, row, "Save it now", "Saved on the server.", oneTrouble); }
  // The drawings on this device that are not on the server yet: one bar at the top, one tap for all of them.
  // They go one at a time, in the background (js/aj.js), and the bar keeps count.
  var saveTimer = 0;
  function saveBar(entries) {
    var bar = $("saveBar"), on = ONE && box && LK && who === "mine" && !picking && LK.autoOn();
    var ids = !on ? [] : entries.filter(function (e) {
      return e.kind === "studio" && e.local && !e.snap && !e.remote && !e.newer && !(inBox[e.local] && inBox[e.local].updated >= e.updated);
    }).map(function (e) { return e.local; });
    bar.hidden = !ids.length;
    if (!ids.length) return;
    var going = LK.waiting();
    $("saveWords").textContent = going
      ? "Saving " + plural(ids.length, "drawing") + " on the server, one at a time. You can carry on."
      : plural(ids.length, "drawing") + " on this device " + (ids.length === 1 ? "is" : "are") + " not saved on the server yet.";
    $("saveAll").hidden = !!going;
    $("saveAll").onclick = function () { LK.keepMany(ids); refresh(); };
    if (going) {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () {
        if (!LK || !box) return;
        LK.box().then(function (r) {
          if (!CALM) { if (r.ok) setBox(r.box); if (who === "mine" && !inBin) refresh(); return; }
          // (the switch `calm`) The list is rebuilt only when something it shows has changed, and not under a
          // finger or a button at work. Before, it was rebuilt every 5 seconds for as long as a copy waited.
          if (r.ok) setBox(r.box);
          if (who !== "mine" || inBin) return;
          if (sigNow() !== shownSig) { quietRefresh(); return; }
          saveBar(lastEntries);   // nothing has changed: the bar's words and this timer carry on
        });
      }, 5000);
    }
  }

  // ---------- public timelines: AJ chooses who sees a drawing (the switch `lines`) ----------
  // Under each studio drawing on AJ's My timeline: Only me, or everyone, on the public timeline she picks.
  function lineRow(e, up, stale) {
    var row = QA.el("div", { class: "tl-pub" }), sel = QA.el("select", { class: "tl-line", "aria-label": "Who can see " + e.title });
    sel.appendChild(QA.el("option", { value: "", text: "Only me" }));
    pub.lines.forEach(function (l) { sel.appendChild(QA.el("option", { value: l.id, text: "Everyone, on the " + l.name })); });
    sel.value = up ? up.line : "";
    function undo() { sel.disabled = false; sel.value = up ? up.line : ""; }
    sel.addEventListener("change", function () {
      var to = sel.value;
      sel.disabled = true;
      if (!up) { if (to) sendPublic(e, to, "Everyone can see it now, on the " + lineName(to) + ".", undo); else undo(); return; }
      if (!to) { PO.take(e.local).then(function (r) { postDone(r, "Taken off. Only you can see it now.", undo); }); return; }
      PO.line(e.local, to).then(function (r) { postDone(r, "It now shows on the " + lineName(to) + ".", undo); });
    });
    row.appendChild(QA.el("label", { class: "tl-linepick" }, ["Who can see it: ", sel]));
    if (stale) {
      var newer = QA.el("button", { class: "btn small", type: "button", text: "Show the newer one" });
      newer.addEventListener("click", function () {
        newer.disabled = sel.disabled = true; newer.textContent = "Sending";
        sendPublic(e, up.line, "The newer one is public now.", function () { newer.disabled = sel.disabled = false; newer.textContent = "Show the newer one"; });
      });
      row.appendChild(newer);
    }
    return row;
  }
  // On a public timeline, AJ signed in: Edit, change the name or day, move it to another timeline, take it off.
  function editPublic(e, it, b) {
    var id = it.id, card = { kind: "studio", local: id, title: e.title };
    if (onDevice[id]) { card.newer = !!(inBox[id] && inBox[id].updated > onDevice[id]); goEdit(card, b); return; }
    if (inBox[id]) { card.remote = true; goEdit(card, b); return; }
    if (opening) return;
    opening = true; b.disabled = true; b.textContent = "Bringing it here";
    // Not on this device and not in her sketchbook yet: the public drawing itself comes down, as her own to carry on.
    getJson(QA.pieceUrl("art", e.file)).then(function (d) {
      if (!QA.isDoc(d) || d.id !== id) throw new Error("none");
      return QA.aj.locker.keepHere(d, false);
    }).then(function () { location.href = "studio.html?id=" + encodeURIComponent(id); }, function () {
      opening = false; b.disabled = false; b.textContent = "Edit";
      QA.toast("The drawing couldn't be brought to this device. Try again in a moment.");
    });
  }
  function factsForm(e, it) {
    var t = QA.el("input", { type: "text", maxlength: "120", "aria-label": "Name" }), d = QA.el("input", { type: "date", "aria-label": "The day it was drawn" });
    var save = QA.el("button", { class: "btn small primary", type: "submit", text: "Save" }), cancel = QA.el("button", { class: "btn small", type: "button", text: "Cancel" });
    t.value = e.title; d.value = e.day;
    var f = QA.el("form", { class: "tl-facts" }, [QA.el("label", null, ["Name ", t]), QA.el("label", null, ["Day it was drawn ", d]), save, cancel,
      QA.el("p", { class: "muted small", text: "This is the name and day everyone sees here. The drawing on My timeline keeps its own name." })]);
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var title = t.value.replace(/\s+/g, " ").trim();
      if (!title) { QA.toast("Type a name first."); t.focus(); return; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d.value)) { QA.toast("Choose the day it was drawn."); d.focus(); return; }
      save.disabled = true;
      PO.facts(it.id, title, d.value).then(function (r) { postDone(r, "Changed. Everyone sees the new name and day.", function () { save.disabled = false; }); });
    });
    cancel.addEventListener("click", function () { f.remove(); });
    return f;
  }
  function publicActs(e, it, row) {
    if (!it.by && QA.isOn("edit")) {
      var eb = QA.el("button", { class: "btn small primary", type: "button", text: "Edit" });
      eb.addEventListener("click", function () { editPublic(e, it, eb); });
      row.appendChild(eb);
    }
    var fb = QA.el("button", { class: "btn small", type: "button", text: "Change name or day" }), form = null;
    fb.addEventListener("click", function () {
      if (form && form.isConnected) { form.remove(); return; }
      form = factsForm(e, it); row.parentNode.insertBefore(form, row.nextSibling); form.querySelector("input").focus();
    });
    row.appendChild(fb);
    if (pub.lines.length > 1) {
      var sel = QA.el("select", { class: "tl-line", "aria-label": "Which public timeline " + e.title + " shows on" });
      pub.lines.forEach(function (l) { sel.appendChild(QA.el("option", { value: l.id, text: "On the " + l.name })); });
      sel.value = it.line;
      sel.addEventListener("change", function () {
        var to = sel.value;
        sel.disabled = true;
        PO.line(it.id, to).then(function (r) { postDone(r, "It now shows on the " + lineName(to) + ".", function () { sel.disabled = false; sel.value = it.line; }); });
      });
      row.appendChild(sel);
    }
    row.appendChild(twice(it.by ? "Take it down" : "Take it off", it.by ? "Really? " + it.by + " would have to ask you again" : "Really? Only you will see it, on My timeline", function (b) {
      PO.take(it.id).then(function (r) { postDone(r, it.by ? "Taken down. It is " + it.by + "'s again, and private." : "Taken off. Only you can see it now, on My timeline.", function () { b.disabled = false; }); });
    }));
    return row;
  }
  // The tabs: each public timeline, then My timeline and My scrapbook.
  function paintTabs() {
    if (!ONE) return;
    var bar = $("lineTabs");
    $("tabAJ").parentNode.hidden = true; bar.hidden = false; bar.textContent = "";
    function tab(word, on, go) {
      var b = QA.el("button", { class: "btn", type: "button", "aria-pressed": on ? "true" : "false", text: word });
      b.addEventListener("click", function () { picking = false; inBin = false; go(); refresh(); });
      bar.appendChild(b);
    }
    var all = pub && pub.lines && pub.lines.length ? pub.lines : lines;
    // A visitor sees Main, and any other public timeline that has a drawing on it. AJ sees them all.
    (LINES ? all.filter(function (l) { return l.id === "main" || ajIn || lineCount[l.id]; }) : [{ id: "main", name: "AJ's timeline" }]).forEach(function (l) {
      tab(l.name, who === "aj" && lineNow === l.id, function () { who = "aj"; lineNow = l.id; });
    });
    tab("My timeline", who === "mine" && place === "" && !inBin, function () { who = "mine"; place = ""; });
    tab("My scrapbook", who === "mine" && place === "scrap" && !inBin, function () { who = "mine"; place = "scrap"; });
  }
  function loadLines() {
    if (!LINES) return Promise.resolve();
    return Promise.all([QA.lines(), QA.shelf()]).then(function (r) {
      lines = r[0]; lineCount = {};
      (Array.isArray(r[1].art) ? r[1].art : []).forEach(function (p) { if (p) { var l = QA.lineOf(p, lines); lineCount[l] = (lineCount[l] || 0) + 1; } });
      if (!lines.some(function (l) { return l.id === lineNow; })) lineNow = "main";
    }, function () {});
  }

  // ---------- AJ's Hide and Show again, and Delete on this device ----------
  function actsFor(e) {
    if (who === "aj" && e.file) {
      var ajRow = QA.el("div", { class: "tl-acts" });
      // A drawing AJ put on show from this very device can be opened straight from here (the old one is kept first).
      var sh = /^shelf_([A-Za-z][A-Za-z0-9_-]{0,63})\.json$/.exec(e.file);
      var mineUp = LINES && ajIn && sh && pub ? isPub[sh[1]] : null;
      if (mineUp) return publicActs(e, mineUp, ajRow);   // one login: AJ looks after a public drawing from here
      if (sh && onDevice[sh[1]] && QA.isOn("edit")) ajRow.appendChild(editBtn({ kind: "studio", local: sh[1], title: e.title }));
      if (!ajIn) return ajRow.firstChild ? ajRow : null;
      var b = QA.el("button", { class: "btn small", type: "button", text: e.hidden ? "Show again" : "Hide" });
      b.addEventListener("click", function () {
        b.disabled = true;
        (e.hidden ? AJ.show : AJ.hide)(e.folder, e.file).then(function (r) {
          b.disabled = false;
          if (r.ok) {
            e.hidden = !e.hidden;
            QA.toast(e.hidden ? "Hidden. Only you can see it now." : "It's on show again.");
            render(cache.aj.slice());
            return;
          }
          if (r.status === 401) { QA.toast("You've been signed out. Sign in again to hide pieces."); ajIn = false; cache.aj = null; refresh(); return; }
          QA.toast("That didn't work. Try again in a moment.");
        });
      });
      ajRow.appendChild(b);
      return ajRow;
    }
    if (who === "mine" && e.local && ONE && BIN) {
      // One login: Move to my scrapbook, or Delete (into the bin). Either takes the piece off My timeline, and
      // off any public timeline too, which is said first and asked twice.
      var oneRow = QA.el("div", { class: "tl-acts" });
      var bin = moveBtn(e, "bin", "Delete", "Moved to the bin. Restore it from Recycle bin at the top.");
      if (!onPic(e) && !e.snap && QA.isOn("edit")) { oneRow.appendChild(editBtn(e)); if (EDIT2) oneRow.appendChild(copyEditBtn(e)); }
      if (QA.isOn("tidy")) oneRow.appendChild(dupBtn(e));
      if (hasMoments(e)) oneRow.appendChild(momentsBtn(e));
      if (!e.snap && e.kind === "studio" && box && LK && !e.remote && !e.newer && !(inBox[e.local] && inBox[e.local].updated >= e.updated)) saveNowBtn(e, oneRow);
      if (!e.snap) oneRow.appendChild(place === "scrap"
        ? moveBtn(e, "", "Back to my timeline", "It's back on your timeline.")
        : moveBtn(e, "scrap", "Move to my scrapbook", "Moved to your scrapbook. It is kept there, off your timeline."));
      if (onPic(e)) e.del = bin; else oneRow.appendChild(bin);
      return oneRow.firstChild ? oneRow : null;
    }
    if (who === "mine" && e.local) {
      var del = QA.el("button", { class: "btn small", type: "button", text: "Delete" }), armed = false;
      del.addEventListener("click", function () {
        if (BIN) {   // one tap: into the recycle bin, from where Restore brings it back
          del.disabled = true;
          QA.bin.put(e.kind, e.local).then(function () {
            QA.toast("Moved to the recycle bin. Restore it from Recycle bin at the top.");
            refresh();
          }, function () { del.disabled = false; QA.toast("That didn't work. Try again."); });
          return;
        }
        if (!armed) {
          armed = true; del.textContent = "Really delete?"; del.classList.add("danger");
          setTimeout(function () { armed = false; del.textContent = "Delete"; del.classList.remove("danger"); }, 4000);
          return;
        }
        del.disabled = true;
        (e.kind === "paper" ? PP.store : QA.store).remove(e.local).then(function () {
          var stays = e.kind === "studio" && !e.snap ? [isPub[e.local] ? "Its public copy is still on show: take it down on your sign-in page." : "", inBox[e.local] ? "The copy in your locker is still there." : ""].join(" ").trim() : "";
          QA.toast("Deleted from this device." + (stays ? " " + stays : ""));
          refresh();
        }, function () { del.disabled = false; QA.toast("That didn't work. Try again."); });
      });
      var row = QA.el("div", { class: "tl-acts" });
      if (onPic(e)) {
        // The tools sit on the picture (picFor). Only the locker's buttons stay down here.
        if (QA.isOn("tidy")) row.appendChild(dupBtn(e));
        if (hasMoments(e)) row.appendChild(momentsBtn(e));
        if (!e.snap && e.kind === "studio" && box && LK) lockerBtns(e, row);
        e.del = del;
        return row.firstChild ? row : null;
      }
      if (!e.snap && QA.isOn("edit")) { row.appendChild(editBtn(e)); if (EDIT2) row.appendChild(copyEditBtn(e)); }
      if (QA.isOn("tidy")) row.appendChild(dupBtn(e));
      if (hasMoments(e)) row.appendChild(momentsBtn(e));
      if (!e.snap && e.kind === "studio" && box && LK) lockerBtns(e, row);
      row.appendChild(del);
      return row;
    }
    return null;
  }

  // ---------- Edit: keep the old one first, then open it ----------
  // Since 20 Dec 2026 (the switch `editcopy`; Clive: "can we just have edit picture as well as edit as a new copy.
  // As if we click edit picture it tries to save it ... it's already saved and there seems an awful lot of time
  // and seems to hang as well"): "Edit picture" opens the piece as it is, at once. No older version is kept
  // first: that wrote a second whole copy of the drawing onto the device at every Edit, which is slow for a big
  // drawing on a tablet and fills the device. "Edit as a new copy" (copyEditBtn) makes a copy, as Duplicate does,
  // and opens the copy: the piece itself is left as it is. Older versions kept before stay where they are.
  // A drawing that comes down from the server over one on this device still keeps that one first (js/aj.js).
  var EDIT2 = QA.isOn("editcopy");
  var opening = false;
  function editHref(kind, id) { return (kind === "paper" ? "paper.html?id=" : "studio.html?id=") + encodeURIComponent(id); }
  function goEdit(e, b) {
    if (opening) return;
    opening = true;
    if (e.remote || e.newer) {   // one login: the server's copy comes down first (what was here is kept as an older version)
      if (b) { b.disabled = true; b.textContent = "Bringing it here"; }
      else if (CALM) QA.toast("Bringing it here from the server.");   // a tap on the picture has no button to say so
      need(e).then(function (ok) {
        opening = false;
        if (ok) { e.remote = false; e.newer = false; goEdit(e, b); return; }   // and then the old one is kept, as for any Edit
        if (b) { b.disabled = false; b.textContent = EDIT2 ? "Edit picture" : "Edit"; }
      });
      return;
    }
    if (EDIT2) {
      if (b) { b.disabled = true; b.textContent = "Opening it"; }
      location.href = editHref(e.kind, e.local);
      return;
    }
    if (b) { b.disabled = true; b.textContent = "Keeping the old one"; }
    (e.kind === "paper" ? PP.store : QA.store).snapshot(e.local).then(function () {
      location.href = (e.kind === "paper" ? "paper.html?id=" : "studio.html?id=") + encodeURIComponent(e.local);
    }, function () {
      opening = false;
      if (b) { b.disabled = false; b.textContent = "Edit"; }
      QA.toast("The old one couldn't be kept, so nothing was opened. Make some room on this device and try again.");
    });
  }
  function editBtn(e) {
    var b = QA.el("button", { class: "btn small", type: "button", text: EDIT2 ? "Edit picture" : "Edit" });
    b.addEventListener("click", function () { goEdit(e, b); });
    return b;
  }
  // "Edit as a new copy": a copy is made on this device, called "its name (copy)", and the copy is opened.
  function copyEditBtn(e) {
    var b = QA.el("button", { class: "btn small", type: "button", text: "Edit as a new copy" });
    b.addEventListener("click", function () {
      if (opening) return;
      work(b, e.remote || e.newer ? "Bringing it here" : "Making a copy", function () {
        return duplicate(e).then(function (id) {
          opening = true;
          location.href = editHref(e.kind, id);
          return true;
        }, function (err) { if (!(err && err.message === "told")) QA.toast("The copy couldn't be made. Make some room on this device and try again."); });
      }, 180000, e.remote || e.newer ? "Still bringing it here. A big drawing takes a while." : "");
    });
    return b;
  }

  // ---------- the tools on the picture (My timeline) ----------
  function onPic(e) { return who === "mine" && !!e.local && QA.isOn("tools"); }
  var SIDE = QA.isOn("toolside");
  // Saving is a download to this device, as in the studio's More menu. Nothing is sent anywhere.
  function savePicture(e) { return pictureBlob(e).then(function (o) { QA.download(o.name, o.blob); }); }
  // The finished picture of a piece on this device, as a PNG: {name, blob}.
  function pictureBlob(e) {
    if (e.kind === "paper") {
      return PP.store.get(e.local).then(function (p) {
        var src = p && p.frames && p.frames[p.frames.length - 1];
        if (!src) throw new Error("none");
        return new Promise(function (res, rej) {
          var im = new Image();
          im.onload = function () {
            var c = QA.el("canvas", { width: im.naturalWidth, height: im.naturalHeight });
            c.getContext("2d").drawImage(im, 0, 0);
            c.toBlob(function (b) { if (b) res({ name: QA.slug(p.title || "paper-piece") + ".png", blob: b }); else rej(); }, "image/png");
          };
          im.onerror = rej; im.src = src;
        });
      });
    }
    return getDoc(e).then(function (d) {
      if (!QA.isDoc(d)) throw new Error("none");
      var P = QA.renderFinal(d), full = QA.el("canvas", { width: d.w, height: d.h });
      P.render(full.getContext("2d")); P.reset();
      return new Promise(function (res, rej) {
        full.toBlob(function (b) { full.width = 0; if (b) res({ name: QA.slug(d.title) + ".png", blob: b }); else rej(); }, "image/png");
      });
    });
  }
  function saveFile(e) {
    if (e.kind === "paper") {
      return PP.store.get(e.local).then(function (p) {
        if (!p) throw new Error("none");
        QA.download(PP.fileName(p), PP.toBlob(p));
      });
    }
    return getDoc(e).then(function (d) {
      if (!QA.isDoc(d)) throw new Error("none");
      QA.download(QA.slug(d.title) + ".qriousart.json", new Blob([JSON.stringify(d)], { type: "application/json" }));
    });
  }
  // Save to camera roll: the picture is handed to the device's own share sheet, where "Save Image" puts it with
  // the photos. The site sends it nowhere. Some devices only open the sheet straight from a tap, and making the
  // picture takes a moment, so if the sheet will not open the button asks for a second tap with the picture ready.
  var canRoll = false;
  try {
    canRoll = QA.isOn("roll") && !!navigator.share && !!navigator.canShare && typeof File === "function" &&
      navigator.canShare({ files: [new File(["x"], "picture.png", { type: "image/png" })] });
  } catch (err) { canRoll = false; }
  function rollBtn(e) {
    var word = "Save to camera roll", b = QA.el("button", { class: "btn small", type: "button", text: word }), ready = null;
    function hand(f) {
      return navigator.share({ files: [f] }).then(function () { ready = null; b.textContent = word; }, function (err) {
        if (err && err.name === "AbortError") { ready = null; b.textContent = word; return; }   // closed without saving
        if (!ready) { ready = f; b.textContent = "Tap again to save"; return; }
        ready = null; b.textContent = word;
        QA.toast("This device wouldn't open its share sheet. Use Save picture instead.");
      });
    }
    b.addEventListener("click", function () {
      if (ready) { hand(ready); return; }
      b.disabled = true;
      pictureBlob(e).then(function (o) {
        b.disabled = false;
        return hand(new File([o.blob], o.name, { type: "image/png" }));
      }, function () { b.disabled = false; QA.toast("That couldn't be saved. Try again."); });
    });
    return b;
  }
  function saveBtn(word, job) {
    var b = QA.el("button", { class: "btn small", type: "button", text: word });
    b.addEventListener("click", function () {
      b.disabled = true;
      job().then(function () { b.disabled = false; }, function () { b.disabled = false; QA.toast("That couldn't be saved. Try again."); });
    });
    return b;
  }
  function picFor(e) {
    var a = thumbFor(e), canEdit = !e.snap && QA.isOn("edit");
    if (canEdit) {
      // A tap on the picture opens it to carry on, with the old one kept first. Replay is a button now.
      a.href = (e.kind === "paper" ? "paper.html?id=" : "studio.html?id=") + encodeURIComponent(e.local);
      a.setAttribute("aria-label", "Open " + e.title + " to carry on with it");
      a.addEventListener("click", function (ev) { ev.preventDefault(); goEdit(e, null); });
    }
    var tools = QA.el("div", { class: "tl-tools" });
    if (canEdit) { var eb = editBtn(e); eb.classList.add("primary"); tools.appendChild(eb); if (EDIT2) tools.appendChild(copyEditBtn(e)); }
    tools.appendChild(bringFirst(QA.el("a", { class: "btn small", href: e.href, text: "Replay" }), e));
    if (TLBOX) {   // My timeline: the picture opens the drawing to carry on; this opens it large
      var see = QA.el("button", { class: "btn small", type: "button", text: "See the picture" });
      see.addEventListener("click", function () { openBox(e); });
      tools.appendChild(see);
    }
    // One obvious tap (15 Dec 2026, the switch `puton`): the same as switching "On AJ's timeline" on.
    if (canPost(e) && !isPub[e.local] && QA.isOn("puton")) {
      var putWord = LINES ? "Show on the Main timeline" : "Put on my timeline";
      var put = QA.el("button", { class: "btn small primary", type: "button", text: putWord });
      put.addEventListener("click", function () {
        put.disabled = true; put.textContent = "Putting it up";
        sendPublic(e, LINES ? "main" : { timeline: true, feed: false }, LINES ? "It's on the Main timeline now. Everyone can see it." : "It's on your timeline now. Everyone can see it.", function () { put.disabled = false; put.textContent = putWord; });
      });
      tools.appendChild(put);
    }
    tools.appendChild(saveBtn("Save picture", function () { return savePicture(e); }));
    if (canRoll) tools.appendChild(rollBtn(e));
    tools.appendChild(saveBtn("Save file", function () { return saveFile(e); }));
    if (e.del) tools.appendChild(e.del);
    // Beside the picture, not on it (28 Dec 2026, the switch `toolside`): the picture is left clear, and the same
    // buttons sit with the title at its right, or under it on a phone. `render` puts them there.
    if (SIDE) { tools.classList.add("tl-side"); var pic = QA.el("div", { class: "tl-pic" }, [a]); pic.sideTools = tools; return pic; }
    return QA.el("div", { class: "tl-pic" }, [a, tools]);
  }

  // ---------- AJ chooses what is public: a drawing goes on show only by one of these taps ----------
  // Found on 8 Dec 2026: the hosting company's own guard turns away a drawing bigger than a small one before
  // the site's code sees it (a plain 403 with no words from the site). Only Clive can change that, at the host.
  var GUARD = "The hosting company's guard turned this drawing away before the site could look at it, because it is a big one. Tell Clive: it is a setting at the host.";
  function postTrouble(r) {
    if (r.status === 401) { ajIn = false; setPub(null); cache.aj = null; refresh(); return "You've been signed out. Sign in again to choose what is public."; }
    if (r.status === 413 || r.error === "big") return "This drawing is too big to put on show. The most is " + mb(PO.ONE) + " for one drawing.";
    if (r.error === "full") return "There are " + (pub ? pub.max.count : 200) + " public drawings already. Take one down first.";
    if (r.error === "drawing") return "The site couldn't read this drawing, so it wasn't put on show.";
    if (r.error === "gone") return "That drawing isn't public any more.";
    if (r.status === 0) return "The site can't be reached. Check the internet and try again.";
    if (r.status === 403 && !r.error) return GUARD;
    return "That didn't work (the site answered " + r.status + "). Try again in a moment.";
  }
  function postDone(r, good, undo) {
    if (r.ok) {
      setPub(r.post); cache.aj = null; QA.shelfAgain();
      QA.toast(r.noPics && QA.isOn("picwarn") ? "It is on show, but its pictures could not be made on this device, so phones show its name. On an iPad or a computer, open the Main timeline and tap Make sharp pictures." : good, r.noPics && QA.isOn("picwarn") ? 9000 : 0); refresh();
      return;
    }
    if (undo) undo();
    QA.toast(postTrouble(r));
  }
  // The one place a drawing is sent to be public: "Put on my timeline", a first switch going on, or "Show the
  // newer one". Since 15 Dec 2026 its finished picture goes with it (QA.aj.post.publish, the switch `pics`).
  function sendPublic(e, on, good, undo) {
    getDoc(e).then(function (doc) {
      return QA.isDoc(doc) ? PO.publish(doc, on, e.day) : { status: 400, error: "drawing" };
    }, function () { return { status: 400, error: "drawing" }; }).then(function (r) { postDone(r, good, undo); if (tooBig(r)) slimOpen(e); });
  }
  function postRow(e, up, stale) {
    var row = QA.el("div", { class: "tl-pub" }), now = { timeline: !!(up && up.on.timeline), feed: !!(up && up.on.feed) };
    var all = [];
    function busy(on) { all.forEach(function (b) { b.disabled = on; }); }
    [["timeline", "On AJ's timeline"], ["feed", "On the main feed"]].forEach(function (place) {
      var key = place[0];
      var sw = QA.el("button", { class: "sw", type: "button", role: "switch", "aria-checked": now[key] ? "true" : "false" }, [
        QA.el("span", { class: "sw-track", "aria-hidden": "true" }), QA.el("span", { text: place[1] })
      ]);
      sw.addEventListener("click", function () {
        var want = { timeline: now.timeline, feed: now.feed };
        want[key] = !want[key];
        busy(true); sw.setAttribute("aria-checked", want[key] ? "true" : "false");
        function undo() { busy(false); sw.setAttribute("aria-checked", now[key] ? "true" : "false"); }
        var where = want.timeline && want.feed ? "on your timeline and the main feed" : want.timeline ? "on your timeline" : "on the main feed";
        if (!up) { sendPublic(e, want, "It's public now, " + where + "."); return; }
        if (!want.timeline && !want.feed) {
          PO.mark(e.local, false, false).then(function (r) { postDone(r, "Taken down. Nobody else can see it now. It is still on this device.", undo); });
          return;
        }
        PO.mark(e.local, want.timeline, want.feed).then(function (r) { postDone(r, "It now shows " + where + ".", undo); });
      });
      all.push(sw); row.appendChild(sw);
    });
    if (stale) {
      var newer = QA.el("button", { class: "btn small", type: "button", text: "Show the newer one" });
      newer.addEventListener("click", function () {
        busy(true); newer.textContent = "Sending";
        sendPublic(e, now, "The newer one is public now.", function () { busy(false); newer.textContent = "Show the newer one"; });
      });
      all.push(newer); row.appendChild(newer);
    }
    return row;
  }

  var AUTO_WHY = {
    "": "A copy goes to your locker by itself in a moment.",
    out: "Not copied to your locker: this device is signed out of your sketchbook. Sign in again on the sketchbook login page.",
    big: "Not copied to your locker: it is too big. The most is " + mb(LK ? LK.ONE : 10485760) + " for one drawing.",
    full: "Not copied to your locker: it is full. Take a drawing out first.",
    guard: "Not copied to your locker yet: the hosting company's guard turned it away. It will try again by itself. Tell Clive: it is a setting at the host.",
    offline: "Not copied to your locker yet: the site couldn't be reached. It will try again by itself.",
    other: "Not copied to your locker yet: the site said no. It will try again by itself."
  };
  if (ONE) {   // one login: the same reasons, in the new words
    AUTO_WHY[""] = "It is saved on the server by itself in a moment.";
    AUTO_WHY.out = "Not saved on the server: this device is signed out. Sign in again with the Sign in button at the top.";
    AUTO_WHY.big = "Not saved on the server: it is too big. The most is " + mb(LK ? LK.ONE : 10485760) + " for one drawing.";
    AUTO_WHY.full = "Not saved on the server: your sketchbook there is full. Empty your recycle bin, or delete drawings you no longer want.";
    if (QA.FRONT) AUTO_WHY.full = "Not saved on the server: your free account is keeping as many drawings as it keeps. It is safe on this device. Move one to the recycle bin to make room.";
    AUTO_WHY.guard = "Not saved on the server yet: the hosting company's guard turned it away. It will try again by itself. Tell Clive: it is a setting at the host.";
    AUTO_WHY.offline = "Not saved on the server yet: the site couldn't be reached. It will try again by itself.";
    AUTO_WHY.other = "Not saved on the server yet: the site said no. It will try again by itself.";
  }
  var GAL = LINES ? "a public timeline" : "the main gallery";
  // ---------- her friends ask AJ (15 Dec 2026, the switch `friends`) ----------
  // A friend, signed in to their sketchbook: under each of their studio drawings, "Ask AJ to show this". Nothing of
  // theirs is public until AJ says yes. AJ, signed in: at the top of My timeline, what her friends asked her.
  function friendTrouble(r) {
    if (r.status === 401) return "You're signed out of your sketchbook. Sign in again with the Sign in button at the top.";
    if (tooBig(r)) return "This drawing is too big to send. The most is 10 MB.";
    if (r.error === "full") return "You have " + ((frMine && frMine.max && frMine.max.wait) || 20) + " drawings waiting for AJ already. Wait until she has looked at those.";
    if (r.error === "busy") return "AJ has a lot waiting just now. Try again in a few days.";
    if (r.error === "taken") return "That drawing can't be sent. Make a copy of it with Duplicate, and send the copy.";
    if (r.error === "gone") return "That one isn't waiting any more.";
    if (r.error === "lines-full") return "You have " + (r.max || 10) + " public timelines, the most. Drop an empty one on your page, or choose one of yours.";
    if (r.error === "name") return "A timeline's name needs 2 to " + (r.max || 30) + " letters.";
    if (r.error === "wish") return "That friend did not suggest a new timeline for this one. Choose one of yours.";
    if (r.status === 0) return "The site can't be reached. Check the internet and try again.";
    return "That didn't work (the site answered " + r.status + "). Try again in a moment.";
  }
  function askRow(e) {
    var id = e.local, row = QA.el("div", { class: "tl-pub tl-ask" }), m = frMine;
    var shown = m.shown.indexOf(id) >= 0, wait = m.wait.indexOf(id) >= 0, no = m.no.indexOf(id) >= 0;
    var name = box && box.name ? box.name : "your sketchbook name";
    function btn(word, cls, job) {
      var b = QA.el("button", { class: "btn small" + (cls ? " " + cls : ""), type: "button", text: word });
      b.addEventListener("click", function () { b.disabled = true; job(b); });
      return b;
    }
    function after(b, word, good) {
      return function (r) {
        if (r.ok) { setFriend(r); QA.toast(good); refresh(); return; }
        b.disabled = false; b.textContent = word;
        QA.toast(friendTrouble(r));
        if (tooBig(r)) slimOpen(e);
      };
    }
    var at = SUGGEST && m.where ? m.where[id] : "", wsh = SUGGEST && m.wishes ? m.wishes[id] : null;
    if (shown) {
      row.appendChild(QA.el("span", { class: "tag pub", text: at ? "On the " + lineName(at) + (box && box.name && lineBy(at) === box.name ? ", the timeline you suggested" : "")
        : LINES ? "On a public timeline" : "On the main gallery" }));
      row.appendChild(btn("Take it down", "", function (b) {
        FR.take(id).then(after(b, "Take it down", "Taken down. Only you can see it now."));
      }));
    } else if (wait) {
      row.appendChild(QA.el("span", { class: "soft", text: "Waiting for AJ to look at it." + (!wsh ? "" : wsh.name ? " You suggested a new timeline, \u201c" + wsh.name + "\u201d."
        : " You asked for the " + lineName(wsh.line) + ".") }));
      row.appendChild(btn("Stop asking", "", function (b) {
        FR.take(id).then(after(b, "Stop asking", "AJ won't be asked about this one now."));
      }));
    } else {
      if (no) row.appendChild(QA.el("span", { class: "soft", text: "AJ chose not to show this one. It's still yours." }));
      var word = no ? "Ask AJ again" : "Ask AJ to show this";
      // wish: where they would like it (the switch `suggest`), or null. It travels after the drawing, as a second,
      // small question; if that one fails the drawing is still with AJ, and she chooses.
      var send = function (b, wish, back) {
        b.textContent = "Sending";
        getDoc(e).then(function (doc) {
          return QA.isDoc(doc) ? FR.ask(doc) : { status: 400, error: "drawing" };
        }, function () { return { status: 400, error: "drawing" }; }).then(function (r) {
          if (!r.ok || !wish) return r;
          return FR.wish(id, wish).then(function (w) { if (w.ok) return w; r.wishLost = true; return r; });
        }).then(function (r) {
          after(b, back, r.wishLost ? "Sent to AJ. Where you would like it could not be noted, so AJ will choose."
            : "Sent to AJ. She'll decide whether it goes on " + GAL + ", with your name, " + name + ".")(r);
        });
      };
      if (!SUGGEST) row.appendChild(btn(word, no ? "" : "primary", function (b) { send(b, null, word); }));
      else row.appendChild(wishForm(e, word, no, name, send));
      row.appendChild(QA.el("span", { class: "soft facts", text: "If AJ says yes, everyone can see it on " + GAL + ", with your sketchbook name, " + name + "." }));
    }
    return row;
  }
  // Where would you like it? (24 Dec 2026, the switch `suggest`; Clive: "can submit finished pieces to the community
  // or other timelines [AJ] sets up, they can also suggest a new timeline when they submit their pic".) The first
  // tap opens this; nothing is sent until "Send to AJ". The Main timeline is not offered: it is AJ's own work.
  function wishForm(e, word, no, name, send) {
    var open = QA.el("button", { class: "btn small" + (no ? "" : " primary"), type: "button", text: word, "aria-expanded": "false" });
    var sel = QA.el("select", { class: "tl-line", "aria-label": "Where would you like " + (e.title || "this drawing") + " shown?" });
    sel.appendChild(QA.el("option", { value: "", text: "AJ chooses where" }));
    lines.forEach(function (l) { if (l.id !== "main") sel.appendChild(QA.el("option", { value: l.id, text: "On the " + l.name })); });
    sel.appendChild(QA.el("option", { value: "+", text: "On a new timeline (suggest one)" }));
    var nm = QA.el("input", { class: "tl-wishname", type: "text", maxlength: "30", placeholder: "Portrait Gallery", autocomplete: "off",
      "aria-label": "A name for the new timeline you suggest", hidden: true });
    var hint = QA.el("span", { class: "soft facts", hidden: true, text: "AJ decides. If she makes your timeline, its top will say: suggested by " + name + "." });
    sel.addEventListener("change", function () { nm.hidden = hint.hidden = sel.value !== "+"; if (!nm.hidden) nm.focus(); });
    var go = QA.el("button", { class: "btn small primary", type: "button", text: "Send to AJ" });
    go.addEventListener("click", function () {
      var wish = null, text = nm.value.replace(/\s+/g, " ").trim();
      if (sel.value === "+") {
        if (text.length < 2) { QA.toast("Give the new timeline a name first, 2 to 30 letters."); nm.focus(); return; }
        wish = { name: text };
      } else if (sel.value) wish = { line: sel.value };
      go.disabled = true;
      send(go, wish, "Send to AJ");
    });
    var stop = QA.el("button", { class: "btn small", type: "button", text: "Cancel" });
    var form = QA.el("span", { class: "tl-wish", hidden: true }, [QA.el("span", { class: "soft", text: "Where would you like it?" }), sel, nm, go, stop, hint]);
    function show(on) { form.hidden = !on; open.hidden = on; open.setAttribute("aria-expanded", on ? "true" : "false"); if (on) sel.focus(); }
    open.addEventListener("click", function () { show(true); });
    stop.addEventListener("click", function () { show(false); });
    return QA.el("span", { class: "tl-wishbox" }, [open, form]);
  }
  // AJ's box: what her friends asked her, each looked at before she says yes or no, and her friends' drawings on show.
  function friendsBox(list) {
    var waiting = frWait || [], up = pub ? pub.items.filter(function (it) { return it.by; }) : [];
    if (!waiting.length && !up.length) return;
    var sec = QA.el("section", { class: "tl-friends", "aria-label": "Your friends' drawings" });
    if (waiting.length) {
      sec.appendChild(QA.el("h2", { text: "Your friends asked you (" + waiting.length + ")" }));
      sec.appendChild(QA.el("p", { class: "soft", text: "Each friend asked you to show one of their drawings on " + GAL + ". Look at it first. Show it and everyone can see it, with the friend's sketchbook name. No thanks, and it stays theirs. Nothing of theirs is public until you say yes." }));
      waiting.forEach(function (w) { sec.appendChild(waitCard(w)); });
    }
    if (up.length) {
      sec.appendChild(QA.el("h2", { text: "Your friends' drawings on " + (LINES ? "your public timelines" : "the main gallery") + " (" + up.length + ")" }));
      up.forEach(function (it) {
        var take = QA.el("button", { class: "btn small", type: "button", text: "Take it down" });
        take.addEventListener("click", function () {
          take.disabled = true;
          PO.take(it.id).then(function (r) {
            if (r.ok) { setPub(r.post); cache.aj = null; QA.shelfAgain(); QA.toast(LINES ? "Taken down. Nobody else can see it now." : "Taken down. It's off the main gallery."); refresh(); return; }
            take.disabled = false; QA.toast(postTrouble(r));
          });
        });
        sec.appendChild(QA.el("div", { class: "tl-fr" }, [
          QA.el("div", { class: "tl-frbody" }, [QA.el("strong", { text: it.title }), QA.el("span", { class: "soft", text: " by " + it.by })]), take
        ]));
      });
    }
    list.appendChild(sec);
  }
  function waitCard(w) {
    var pic = QA.el("div", { class: "tl-frpic" }), doc = null;
    var look = QA.el("button", { class: "btn small primary", type: "button", text: "Look at it" });
    var yesWord = LINES ? "Show it" : "Show it on the main gallery";
    var yes = QA.el("button", { class: "btn small primary", type: "button", text: yesWord, hidden: true });
    // The public timelines (the switch `lines`): AJ chooses which one it shows on. The Community timeline unless she picks another.
    var where = QA.el("select", { class: "tl-line", "aria-label": "Which public timeline to show " + w.title + " on", hidden: true });
    if (LINES && pub) pub.lines.forEach(function (l) { where.appendChild(QA.el("option", { value: l.id, text: "on the " + l.name })); });
    where.value = "community";
    // What the friend asked for (the switch `suggest`): one of AJ's timelines is chosen for her to begin with; a
    // suggested NEW timeline is offered first, with its name in a box she can correct. She still decides.
    var wish = SUGGEST && pub ? w.wish : null, mk = null, wishWords = "";
    if (wish && wish.name) {
      var full = pub.lines.length >= pub.max.lines;
      var o = QA.el("option", { value: "+", text: full ? "on a NEW timeline (you have " + pub.max.lines + ", the most)" : "on a NEW timeline, made now" });
      o.disabled = full;
      where.insertBefore(o, where.firstChild);
      mk = QA.el("input", { class: "tl-wishname", type: "text", maxlength: String(pub.max.name), autocomplete: "off", "aria-label": "The new timeline's name", hidden: true });
      mk.value = wish.name;
      if (!full) where.value = "+";
      wishWords = w.name + " suggests a NEW timeline for it: \u201c" + wish.name + "\u201d. " + (full ? "You have " + pub.max.lines + " timelines, the most, so choose one of yours, or drop an empty one on your page first."
        : "Make it (you can correct its name), or choose one of yours. Its top will say: suggested by " + w.name + ".");
    } else if (wish && wish.line && pub.lines.some(function (l) { return l.id === wish.line; })) {
      where.value = wish.line;
      wishWords = w.name + " would like it on the " + lineName(wish.line) + ". You choose.";
    }
    where.addEventListener("change", function () { if (mk) mk.hidden = where.value !== "+"; });
    var no = QA.el("button", { class: "btn small", type: "button", text: "No thanks", hidden: true });
    var when = "";
    try { when = new Date(w.sent * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "long" }); } catch (e) {}
    look.addEventListener("click", function () {
      look.disabled = true; look.textContent = "Fetching";
      FR.get(w.key).then(function (r) {
        if (!r.ok || !QA.isDoc(r.doc)) { look.disabled = false; look.textContent = "Look at it"; QA.toast(friendTrouble(r)); return; }
        doc = r.doc; look.textContent = "Drawing it";
        var draw = QA.slim && QA.slim.picture ? QA.slim.picture(doc, 320) : Promise.reject(new Error("none"));
        draw.then(function (c) { pic.textContent = ""; pic.appendChild(c); }, function () { pic.textContent = "The picture couldn't be drawn here."; })
          .then(function () { look.hidden = true; yes.hidden = false; no.hidden = false; where.hidden = !(LINES && pub); if (mk) mk.hidden = where.hidden || where.value !== "+"; });
      });
    });
    yes.addEventListener("click", function () {
      var toLine = LINES && pub && where.value ? where.value : "", make = "";
      if (mk && toLine === "+") {
        make = mk.value.replace(/\s+/g, " ").trim(); toLine = "";
        if (make.length < 2) { QA.toast("Give the new timeline a name first, 2 to " + pub.max.name + " letters."); mk.focus(); return; }
      }
      yes.disabled = no.disabled = true; yes.textContent = "Putting it up";
      FR.yes(w.key, toLine, make).then(function (r) {
        if (!r.ok) { yes.disabled = no.disabled = false; yes.textContent = yesWord; QA.toast(r.status === 409 && r.error === "full" ? "There are 200 public drawings already. Take one down first." : friendTrouble(r)); return; }
        setFriend(r); cache.aj = null; QA.shelfAgain();
        // Its pictures follow, as for her own, so the front page shows the picture without drawing every stroke.
        var pics = QA.isOn("pics") && QA.renderFinal && doc ? PO.pics(doc).then(function (p) { if (p.ok) setPub(p.post); }, function () {}) : Promise.resolve();
        pics.then(function () {
          QA.toast(make ? "Made the " + make + " timeline, suggested by " + w.name + ". The drawing is on it now."
            : "It's on " + (toLine ? "the " + lineName(toLine) : "the main gallery") + " now, by " + w.name + ".");
          refresh();
        });
      });
    });
    no.addEventListener("click", function () {
      yes.disabled = no.disabled = true;
      FR.no(w.key).then(function (r) {
        if (!r.ok) { yes.disabled = no.disabled = false; QA.toast(friendTrouble(r)); return; }
        setFriend(r); QA.toast("Not shown. It stays " + w.name + "'s."); refresh();
      });
    });
    return QA.el("div", { class: "tl-fr" }, [
      pic,
      QA.el("div", { class: "tl-frbody" }, [
        QA.el("strong", { text: w.title }),
        QA.el("p", { class: "soft", text: "From " + w.name + (when ? ", " + when : "") + ". " + w.strokes + (w.strokes === 1 ? " stroke." : " strokes.") }),
        wishWords ? QA.el("p", { class: "tl-wishsaid", text: wishWords }) : null,
        QA.el("p", { class: "tl-acts" }, [look, yes, where, mk, " ", no])
      ])
    ]);
  }

  // ---------- too big: a smaller copy (15 Dec 2026, the switch `slim`, js/slim.js) ----------
  var SLIM = QA.isOn("slim") && QA.slim ? QA.slim : null;
  function slimOpen(e) {
    if (!SLIM) return;
    getDoc(e).then(function (doc) {
      if (!QA.isDoc(doc)) return;
      SLIM.open(doc, { saved: function (c) {
        QA.toast("Saved a smaller copy, \u201c" + c.title + "\u201d. It is at the top of your timeline; the first one is as it was.");
        refresh();
      } });
    }, function () {});
  }
  function slimBtn(e) {
    var b = QA.el("button", { class: "btn small", type: "button", text: "Make a smaller copy" });
    b.addEventListener("click", function () { slimOpen(e); });
    return b;
  }
  function tooBig(r) { return r && (r.status === 413 || r.error === "big"); }

  // ---------- the locker: a copy of a drawing goes to the server by one of these taps, or by itself from the studio ----------
  function lockerTrouble(r) {
    if (r.status === 401) { setBox(null); refresh(); return "Your sketchbook is signed out on this device. Sign in again on the sketchbook login page."; }
    if (r.status === 413 || r.error === "big") return "This drawing is too big for the locker. The most is " + mb(LK.ONE) + " for one drawing.";
    if (r.error === "full") return "Your locker is full. Take a drawing out first.";
    if (r.error === "space") return "Your locker has no room left for this one. Take a drawing out first.";
    if (r.error === "drawing") return "The locker couldn't read this drawing, so it wasn't kept.";
    if (r.status === 0) return "The site can't be reached. Check the internet and try again.";
    if (r.status === 403 && !r.error) return GUARD;
    return "That didn't work (the site answered " + r.status + "). Try again in a moment.";
  }
  // The one place on this page a drawing is sent to the locker by a tap. (With one login: "Save it now".)
  function putBtn(e, row, word, good, trouble) {
    var send = QA.el("button", { class: "btn small", type: "button", text: word });
    send.addEventListener("click", function () {
      send.disabled = true; send.textContent = "Sending";
      getDoc(e).then(function (doc) {
        return QA.isDoc(doc) ? LK.put(doc) : { status: 400, error: "drawing" };
      }, function () { return { status: 400, error: "drawing" }; }).then(function (r) {
        if (r.ok) { setBox(r.box); QA.toast(good); refresh(); return; }
        send.disabled = false; send.textContent = word;
        QA.toast(trouble(r));
        if (tooBig(r)) slimOpen(e);
      });
    });
    row.appendChild(send);
  }
  function lockerBtns(e, row) {
    var kept = inBox[e.local];
    if (!kept || e.updated > kept.updated) {
      putBtn(e, row, kept ? "Send the newer one" : "Keep a copy in my locker", "A copy is in your locker.", lockerTrouble);
    }
    if (kept) {
      var take = QA.el("button", { class: "btn small", type: "button", text: "Take out of my locker" }), armed = false;
      take.addEventListener("click", function () {
        if (!armed) {
          armed = true; take.textContent = "Really take it out?"; take.classList.add("danger");
          setTimeout(function () { armed = false; take.textContent = "Take out of my locker"; take.classList.remove("danger"); }, 4000);
          return;
        }
        take.disabled = true;
        LK.take(e.local).then(function (r) {
          if (r.ok) { setBox(r.box); QA.toast("Taken out of your locker. It is still on this device."); refresh(); return; }
          take.disabled = false;
          QA.toast(lockerTrouble(r));
        });
      });
      row.appendChild(take);
    }
  }

  // ---------- the recycle bin (switch `bin`, 15 Dec 2026) ----------
  var BIN = QA.isOn("bin") && QA.bin ? QA.bin : null, inBin = false, binN = 0;
  function dayOf(t) { try { return new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }); } catch (e) { return ""; } }
  // A button that asks twice, for the steps that cannot be undone.
  function twice(word, really, job) {
    var b = QA.el("button", { class: "btn small", type: "button", text: word }), armed = false, timer = 0;
    b.addEventListener("click", function () {
      if (!armed) {
        armed = true; b.textContent = really; b.classList.add("danger");
        timer = setTimeout(function () { armed = false; b.textContent = word; b.classList.remove("danger"); }, 8000);
        return;
      }
      clearTimeout(timer); b.disabled = true; job(b);
    });
    return b;
  }
  function paintBin() {
    var bb = $("binBtn");
    bb.hidden = !BIN || who !== "mine" || (!binN && !inBin);
    bb.textContent = inBin ? "Back to my timeline" : "Recycle bin (" + binN + ")";
    bb.classList.toggle("primary", inBin);
  }
  // One login: the bin is what this device holds in its bin, and the drawings the server holds marked "bin".
  function binItems() {
    return BIN.list().then(function (items) {
      if (ONE && box && LK) box.items.forEach(function (it) {
        if (it.where === "bin") items.push({ key: "srv:" + it.id, srv: true, id: it.id, kind: "studio", at: 0, title: it.title, thumb: it.pic ? LK.thumbUrl(it.id, it.pic) : "", snap: false });
      });
      return items;
    });
  }
  // Gone for good from the server, and with it this device's copy and the older versions kept from it.
  function wipe(id) {
    return LK.take(id).then(function (r) {
      if (!r.ok) throw new Error("no");
      setBox(r.box);
      return QA.store.list(true).then(function (l) {
        return Promise.all(l.filter(function (m) { return m.id === id || (m.snapOf && m.snapOf.id === id); }).map(function (m) {
          return QA.store.remove(m.id).then(null, function () {});
        }));
      }, function () {});
    });
  }
  function renderBin(items) {
    var list = $("timeline");
    list.textContent = "";
    ["pickBtn", "pickBar", "orderBtn", "lockerNote", "postNote", "ajNote", "saveBar", "backupBox"].forEach(function (id) { $(id).hidden = true; });
    $("tlCount").textContent = items.length ? plural(items.length, "piece") + " in the recycle bin" : "The recycle bin is empty";
    list.appendChild(QA.el("p", { class: "soft aj-note", text: "Deleted pieces wait here" + (ONE && box ? "" : ", on this device only") + ". Restore puts one back on your timeline as it was. Nothing here is gone until you delete it for good or empty the bin." }));
    if (!items.length) return;
    list.appendChild(QA.el("p", { class: "tl-start" }, [twice("Empty the bin", "Really empty it? " + plural(items.length, "piece") + " will be gone for good", function () {
      var srv = Promise.resolve();
      items.forEach(function (it) { if (it.srv) srv = srv.then(function () { return wipe(it.id); }); });
      srv.then(function () { return BIN.empty(); }).then(function () { QA.toast("The recycle bin is empty."); refresh(); }, function () { QA.toast("That didn't work. Try again."); refresh(); });
    })]));
    items.forEach(function (it) {
      var pic = QA.el("div", { class: "tl-binpic" });
      if (typeof it.thumb === "string" && (it.srv ? it.thumb : /^data:image\/(png|jpeg|webp);/.test(it.thumb))) pic.appendChild(QA.el("img", { src: it.thumb, alt: "" }));
      var back = QA.el("button", { class: "btn small primary", type: "button", text: "Restore" });
      back.addEventListener("click", function () {
        back.disabled = true;
        (it.srv ? LK.mark(it.id, "").then(function (r) { if (!r.ok) { var no = new Error("no"); no.why = r.error === "full" ? oneTrouble(r) : ""; throw no; } setBox(r.box); }) : BIN.restore(it.key)).then(function () { QA.toast("\u201c" + it.title + "\u201d is back on your timeline."); refresh(); },
          function (no) { back.disabled = false; QA.toast((no && no.why) || "That didn't work. Try again."); });
      });
      list.appendChild(QA.el("article", { class: "tl-bin" }, [pic, QA.el("div", { class: "tl-binbody" }, [
        QA.el("h3", { text: it.title }),
        QA.el("p", { class: "soft", text: (it.kind === "paper" ? "Paper piece" : "Studio drawing") + (it.snap ? ", older version" : "") + (it.srv ? ". In the bin of your sketchbook on the server." : ". Deleted " + dayOf(it.at) + ".") }),
        QA.el("div", { class: "tl-acts" }, [back, twice("Delete for good", "Really? It can't be brought back", function () {
          (it.srv ? wipe(it.id) : BIN.empty(it.key)).then(function () { QA.toast("Deleted for good."); refresh(); }, function () { QA.toast("That didn't work. Try again."); refresh(); });
        })])
      ])]));
    });
  }
  if (BIN) $("binBtn").addEventListener("click", function () { inBin = !inBin; picking = false; refresh(); });

  function refresh() {
    paintTabs();
    if (BIN && who === "mine") {
      var askedBin = inBin;
      binItems().then(function (items) {
        binN = items.length;
        if (!binN && inBin) { inBin = false; paintBin(); if (askedBin) refresh(); return; }   // nothing left: back to the timeline
        paintBin();
        if (inBin && askedBin && who === "mine") renderBin(items);
      });
      if (inBin) {
        $("tabAJ").setAttribute("aria-pressed", "false"); $("tabMine").setAttribute("aria-pressed", "true");
        return;
      }
    } else if (BIN) { inBin = false; paintBin(); }
    $("tabAJ").setAttribute("aria-pressed", who === "aj" ? "true" : "false");
    $("tabMine").setAttribute("aria-pressed", who === "mine" ? "true" : "false");
    $("orderBtn").textContent = newestFirst ? "Oldest first" : "Newest first";
    var asked = who;
    var mine = QA.store.list().then(function (l) { onDevice = {}; l.forEach(function (m) { onDevice[m.id] = m.updated || 1; }); }, function () { onDevice = {}; });
    var askedLine = lineNow, askedPlace = place;
    loadLines().then(function () {
      paintTabs();
      return Promise.all([load(who), mine]);
    }).then(function (r) { if (asked === who && askedLine === lineNow && askedPlace === place) render(r[0].slice()); });
  }

  $("tabAJ").addEventListener("click", function () { who = "aj"; picking = false; inBin = false; refresh(); });
  $("tabMine").addEventListener("click", function () { who = "mine"; inBin = false; refresh(); });
  $("orderBtn").addEventListener("click", function () { newestFirst = !newestFirst; refresh(); });

  if (new URLSearchParams(location.search).get("who") === "mine") who = "mine";
  // My timeline first (19 Dec 2026, the switch `minefirst`; Clive: "default to my timeline rather than the main
  // timeline"). On a device signed in to a sketchbook, the plain link to this page opens My timeline. A link
  // that names a public timeline (?line=main) still opens that one, and signed out it is the Main timeline as before.
  (function () {
    var q = new URLSearchParams(location.search), w = "";
    if (!ONE || !QA.isOn("minefirst") || q.get("who") || q.get("line") || !LK) return;
    try { w = LK.remembered() ? LK.who() : ""; } catch (e) {}
    if (w && w !== "-") who = "mine";
  })();
  if (ONE) {
    if (/^[a-z][a-z0-9]{1,15}$/.test(new URLSearchParams(location.search).get("line") || "")) lineNow = new URLSearchParams(location.search).get("line");
    if (new URLSearchParams(location.search).get("who") === "scrap") { who = "mine"; place = "scrap"; }
    // From the header's menu (the switch `menu`): the recycle bin opens straight away.
    if (BIN && new URLSearchParams(location.search).get("who") === "bin") { who = "mine"; inBin = true; }
    $("footMine").textContent = "My timeline and My scrapbook are yours alone. " + (QA.FRONT && QA.isOn("accounts") && LK && LK.remembered() ? "Signed in to a free account, three drawings are saved on the server and open on any device you sign in on. " +
      "Any others, and everything when you are not signed in, are saved in this browser on this device only, so download a backup now and then. "
      : QA.FRONT ? "Your drawings are saved in this browser on this device only, so download a backup now and then. "
      : "Signed in, your studio drawings are saved on the server and open on any device you sign in on. " +
      "Not signed in, they are saved in this browser on this device only, so download a backup now and then. ") +
      (QA.isOn("editcopy") ? "Tap a picture, or Edit picture, to carry on with it. Edit as a new copy leaves it as it is and opens a copy to draw on."
        : "Tap a picture, or Edit, to carry on with it: the old version is kept first, so nothing is lost.");
  }
  // ---------- backups for a visitor who is not signed in (the switch `backup`, 16 Dec 2026) ----------
  // Clive: "How does this work if they clear browser cache they would lose it all? Is there a warning to download
  // file if not logged in? Can they reupload a file to edit again? How do we stop people losing work?"
  // Not signed in, everything lives in this browser. So My timeline says so plainly, offers ONE backup file of
  // every drawing and paper piece here, opens such a file again, says when the last backup was made, and asks the
  // browser (on a tap) to keep its saved data. Opening a backup never replaces anything silently: a piece that is
  // not here is added, a newer one comes in with the one here kept first as an older version, the rest are left.
  // Nothing is sent anywhere: the file is made in this browser and goes to this device's downloads.
  var BK = !(ONE && QA.isOn("backup")) ? null : (function () {
    var AT = QA.bookKey("qa-backup-at"), el = $("backupBox"), built = false, last, hid, dl, op, keepBtn, keepWords, pick, busy = false;
    var wanted = QA.isOn("menu") ? new URLSearchParams(location.search).get("backup") || "" : "";
    function at() { try { return Number(localStorage.getItem(AT)) || 0; } catch (e) { return 0; } }
    function cardOf(d, finished) {
      var P = QA.renderFinal(d), full = QA.el("canvas", { width: d.w, height: d.h }), strokes = 0;
      P.render(full.getContext("2d")); P.free();
      var t = QA.el("canvas", { width: 360, height: Math.round(360 * d.h / d.w) });
      t.getContext("2d").drawImage(full, 0, 0, t.width, t.height);
      full.width = 0;
      d.log.forEach(function (op) { if (op.k === "s") strokes++; });
      return { id: d.id, title: String(d.title || ""), created: d.created, updated: d.updated, w: d.w, h: d.h,
        strokes: strokes, thumb: t.toDataURL("image/jpeg", 0.82), finished: !!finished };
    }
    function things() {
      return Promise.all([QA.store.list(), PP.store.list().catch(function () { return []; })]);
    }
    function paintLast() {
      things().then(function (r) {
        var t = at(), n = r[0].length + r[1].length, changed = 0;
        r[0].concat(r[1]).forEach(function (m) { if ((m.updated || 0) > t) changed++; });
        dl.disabled = busy || !n;
        last.textContent = !n ? "Nothing to back up yet."
          : !t ? "No backup has been made on this device yet."
          : "Last backup: " + QA.fmtDate(t) + ". " + (changed ? plural(changed, "piece") + (changed === 1 ? " has" : " have") + " changed since, so make a new one." : "Nothing has changed since.");
        last.classList.toggle("warn", !!n && (!t || !!changed));
      });
    }
    function paintKeep(on) {
      keepBtn.hidden = on;
      keepWords.textContent = on ? "This browser has agreed not to clear your saved drawings by itself." : "";
    }
    function download() {
      if (busy) return;
      busy = true; dl.disabled = true; dl.textContent = "Making the file";
      things().then(function (r) {
        var parts = [], n = 0, m = 0, chain = Promise.resolve();
        r[0].forEach(function (c) {
          chain = chain.then(function () { return QA.store.get(c.id); }).then(function (d) {
            if (d && QA.isDoc(d)) { parts.push(JSON.stringify({ k: "drawing", doc: d })); n++; }
          });
        });
        r[1].forEach(function (c) {
          chain = chain.then(function () { return PP.store.get(c.id); }).then(function (p) {
            if (p && PP.isPiece(p)) { parts.push(JSON.stringify({ k: "paper", piece: PP.clean(p) })); m++; }
          });
        });
        return chain.then(function () {
          if (!parts.length) { QA.toast("There is nothing to back up yet."); return; }
          var now = Date.now(), d = new Date(now), day = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
          var head = JSON.stringify({ app: "qriousart", kind: "backup", v: 1, made: now, finished: QA.finished.ids(), scrap: QA.scrap.read() });
          var out = [head.slice(0, -1) + ',"items":[\n'];
          parts.forEach(function (s, i) { out.push(s, i < parts.length - 1 ? ",\n" : "\n"); });
          out.push("]}\n");
          QA.download("qriousart-backup-" + day + ".json", new Blob(out, { type: "application/json" }));
          try { localStorage.setItem(AT, String(now)); } catch (e) {}
          QA.toast("The backup file is in this device's downloads: " + plural(n, "drawing") + (m ? " and " + plural(m, "paper piece") : "") + ". Keep it somewhere safe.");
        });
      }).then(null, function () { QA.toast("The backup file couldn't be made. Try again in a moment."); }).then(function () {
        busy = false; dl.textContent = "Download all my drawings"; paintLast();
      });
    }
    function open(f) {
      if (busy || !f) return;
      busy = true; op.disabled = true; op.textContent = "Opening the file";
      var added = 0, newer = 0, same = 0, bad = 0;
      f.text().then(function (txt) {
        var j = JSON.parse(txt), items, fin = {}, scrap = {};
        if (j && j.app === "qriousart" && j.kind === "backup" && Array.isArray(j.items)) {
          items = j.items;
          (Array.isArray(j.finished) ? j.finished : []).forEach(function (id) { fin[id] = true; });
          scrap = j.scrap && typeof j.scrap === "object" ? j.scrap : {};
        } else if (QA.isDoc(j)) items = [{ k: "drawing", doc: j }];        // one drawing's own file opens here too
        else if (PP.isPiece(j)) items = [{ k: "paper", piece: j }];       // and one paper piece's
        else throw new Error("not a backup");
        var chain = Promise.resolve();
        items.forEach(function (it, i) {
          chain = chain.then(function () {
            op.textContent = "Opening " + (i + 1) + " of " + items.length;
            var d = it && it.k === "drawing" ? it.doc : null, p = it && it.k === "paper" ? it.piece : null;
            if (d && QA.isDoc(d) && typeof d.id === "string" && !d.snapOf) {
              return QA.store.get(d.id).then(function (have) {
                if (have && (d.updated || 0) <= (have.updated || 0)) { same++; return; }
                return (have ? QA.store.snapshot(d.id) : Promise.resolve()).then(function () {
                  return QA.store.save(d, cardOf(d, fin[d.id] || QA.finished.ids().indexOf(d.id) !== -1));
                }).then(function () {
                  if (have) { newer++; return; }
                  added++;
                  if (fin[d.id]) QA.finished.add(d.id);
                  if (scrap["studio:" + d.id] === 1) QA.scrap.set("studio", d.id, true);
                });
              });
            }
            if (p && PP.isPiece(p) && typeof p.id === "string" && !p.snapOf) {
              return PP.store.get(p.id).then(function (have) {
                if (have && (p.updated || 0) <= (have.updated || 0)) { same++; return; }
                return (have ? PP.store.snapshot(p.id) : Promise.resolve()).then(function () { return PP.store.save(p); }).then(function () {
                  if (have) { newer++; return; }
                  added++;
                  if (scrap["paper:" + p.id] === 1) QA.scrap.set("paper", p.id, true);
                });
              });
            }
            bad++;
          }).then(null, function () { bad++; });
        });
        return chain;
      }).then(function () {
        var w = [];
        if (added) w.push(added + " added");
        if (newer) w.push(newer + " newer brought in (what was here is kept as an older version)");
        if (same) w.push(same + " already here, left as " + (same === 1 ? "it is" : "they are"));
        if (bad) w.push(bad + " could not be read");
        QA.toast(w.length ? "Opened the file: " + w.join(", ") + "." : "That file had nothing in it.");
      }, function () {
        QA.toast("That file isn't a QriousArt backup or drawing.");
      }).then(function () {
        busy = false; op.disabled = false; op.textContent = "Open a backup file"; pick.value = "";
        refresh();
      });
    }
    function build() {
      built = true;
      dl = QA.el("button", { class: "btn small primary", type: "button", text: "Download all my drawings" });
      op = QA.el("button", { class: "btn small", type: "button", text: "Open a backup file" });
      keepBtn = QA.el("button", { class: "btn small", type: "button", text: "Ask this browser to keep them safe", hidden: "" });
      pick = QA.el("input", { type: "file", accept: ".json,application/json", hidden: "", "aria-label": "A backup file" });
      last = QA.el("p", { class: "tl-backup-last" });
      hid = QA.el("p", { class: "soft", hidden: "" });
      keepWords = QA.el("span", { class: "soft" });
      // At the main site (QA.FRONT) there is no sign-in yet, so the words do not offer one.
      el.appendChild(QA.FRONT ? QA.el("p", null, [
        QA.el("strong", { text: "Kept on this device. " }),
        "Your drawings are saved in this browser, on this device only. If this browser's saved data is cleared, or the device is lost or broken, they are gone. Keep a backup file: one file with every drawing on this device, which opens again here or on another device.",
        // (the switches `accounts` and `joinopen`: the front door's buttons are on, so the way to an account is offered here too)
        QA.isOn("accounts") && QA.isOn("joinopen") ? " Or " : "",
        QA.isOn("accounts") && QA.isOn("joinopen") ? QA.el("a", { href: "account.html", text: "sign in, or make a free account" }) : "",
        QA.isOn("accounts") && QA.isOn("joinopen") ? ", which keeps three drawings on our server." : ""
      ]) : QA.el("p", null, [
        QA.el("strong", { text: "You're not signed in. " }),
        "Your drawings are saved in this browser, on this device only. If this browser's saved data is cleared, or the device is lost or broken, they are gone. ",
        QA.el("a", { href: "locker.html", text: "Sign in" }),
        " if you have a login, and they are saved on the server. If not, keep a backup file: one file with every drawing and paper piece on this device, which opens again here or on another device."
      ]));
      el.appendChild(QA.el("p", { class: "tl-backup-acts" }, [dl, op, keepBtn, pick]));
      el.appendChild(last);
      el.appendChild(QA.el("p", { class: "tl-backup-keep" }, [keepWords]));
      el.appendChild(hid);
      dl.addEventListener("click", download);
      op.addEventListener("click", function () { if (!busy) pick.click(); });
      pick.addEventListener("change", function () { open(pick.files && pick.files[0]); });
      if (navigator.storage && navigator.storage.persist && navigator.storage.persisted) {
        navigator.storage.persisted().then(paintKeep, function () {});
        keepBtn.addEventListener("click", function () {
          keepBtn.disabled = true;
          navigator.storage.persist().then(function (on) {
            keepBtn.disabled = false; paintKeep(on);
            QA.toast(on ? "This browser has agreed to keep your saved drawings." : "This browser would not promise. A backup file is the safe way.");
          }, function () { keepBtn.disabled = false; });
        });
      }
    }
    return {
      // Shown on My timeline and My scrapbook to a visitor who is not signed in to a sketchbook.
      paint: function () {
        var on = who === "mine" && !box && !ajIn && !inBin && !picking;
        el.hidden = !on;
        if (!on) return;
        if (!built) build();
        hid.hidden = !others;
        hid.textContent = others ? (others === 1 ? "1 drawing on this device belongs" : others + " drawings on this device belong") +
          " to a sketchbook login, and " + (others === 1 ? "is" : "are") + " not shown here. Sign in to see " + (others === 1 ? "it" : "them") + "." : "";
        paintLast();
        // From the header's menu (the switch `menu`): "Download all my drawings" starts the download here, once,
        // and "Open a drawing file" points at the button (a browser opens its file chooser only on a tap).
        var want = wanted; wanted = "";
        if (want !== "get" && want !== "open") return;
        try { history.replaceState(null, "", "timeline.html?who=mine"); } catch (e) {}
        el.classList.add("hi");
        setTimeout(function () { el.classList.remove("hi"); }, 6000);
        try { el.scrollIntoView({ block: "center" }); } catch (e) {}
        if (want === "get") download();
        else { op.focus(); QA.toast("Press \"Open a backup file\" and choose your file. A single drawing file works too."); }
      }
    };
  })();
  // Only a device that has signed in before asks the server whether AJ is signed in. Everyone else just reads the lists.
  // The same goes for the locker: only a device that has signed in to a sketchbook asks what is in it.
  var asks = [];
  // One login: a device that has signed in to a sketchbook asks first whose it is, since AJ's own sign-in is one.
  (ONE && LK && LK.remembered() && !(AJ && AJ.remembered()) ? LK.state() : Promise.resolve()).then(function () {
  // And only a device that is signed in as AJ asks what is public and where.
  if (AJ && AJ.remembered()) asks.push(AJ.state().then(function (s) {
    ajIn = !!(s.ok && s.signedIn);
    if (ajIn && PO) return PO.list().then(function (r) { setPub(r.ok ? r.post : null); });
  }));
  if (LK && LK.remembered()) asks.push(LK.box().then(function (r) { setBox(r.ok ? r.box : null); }));
  // Her friends: asked only on a device that has signed in as AJ or to a sketchbook before.
  if (FR && ((AJ && AJ.remembered()) || (LK && LK.remembered()))) asks.push(FR.list().then(setFriend));
  Promise.all(asks).then(refresh, refresh);
  });
  // Coming back from the studio with the Back button: show the list as it is now.
  // A page brought back by the browser's Back (a swipe on a tablet) is the same page as it was left: "opening"
  // was still true from the Edit that left it, so every Edit after that did nothing (found 20 Dec 2026).
  window.addEventListener("pageshow", function (ev) { if (ev.persisted) { opening = false; refresh(); } });
})();
