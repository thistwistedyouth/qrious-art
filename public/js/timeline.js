/* QriousArt timeline: every piece in the order it was made, studio drawings and paper pieces together.
 * "AJ's timeline" is what has been published (the art and paper folders). "My timeline" is this device.
 * Pieces AJ has hidden are left out (js/aj.js). When AJ is signed in, she sees them faded, and every piece
 * of hers has Hide or Show again. On "My timeline" anyone can delete what is on their own device.
 * Added 8 Dec 2026, Edit (the switch `edit`): on "My timeline" each piece has Edit, which first keeps a copy
 * of the piece as it is (an "older version", shown under it) and then opens it in the studio or the paper desk.
 * Added 8 Dec 2026, the locker, leg 2 (the switch `lockerkeep`): on a device signed in to a sketchbook login,
 * each studio drawing on "My timeline" has "Keep a copy in my locker". A drawing is only ever sent by that tap.
 * A device that has never signed in to a sketchbook asks the server nothing and sees none of it.
 * Added 8 Dec 2026, the tools on the picture (the switch `tools`): on "My timeline" each picture carries Edit,
 * Replay, Save picture, Save file and Delete, and a tap on the picture itself opens it to carry on drawing
 * (the old one is kept first, as Edit does). Saving is a download to the device: nothing is sent anywhere.
 * Added 8 Dec 2026, AJ chooses what is public (the switch `post`; docs/ideas/aj-public.md): on a device signed in
 * as AJ, each studio drawing on "My timeline" has two switches, ON AJ'S TIMELINE and ON THE MAIN FEED. Switching
 * one on sends a copy to the server, where everyone can see it; both off takes the copy down. A drawing is only
 * ever put on show by one of those taps. A device not signed in as AJ sees none of it and asks nothing more.
 * Added 8 Dec 2026, tidying (the switch `tidy`): on "My timeline", Choose puts a tick box on every piece, with
 * "Tick all older versions", and Delete ticked removes the ticked ones from this device. Duplicate makes a
 * second copy of a piece on this device, to try something on without touching the first.
 * Added 8 Dec 2026, Save to camera roll (the switch `roll`): hands the picture to the device's own share sheet,
 * where "Save Image" puts it with the photos. The site sends it nowhere itself. Only shown where a device has one.
 * Added 8 Dec 2026: on "AJ's timeline" a drawing that is also on this device has Edit, as on "My timeline".
 * Added 8 Dec 2026, speed (the switch `quick`): a published drawing's small picture is kept on the device once
 * drawn (QA.piece in js/core.js), so AJ's timeline does not open and redraw every drawing on every visit.
 * Added 15 Dec 2026, the recycle bin (the switch `bin`; Clive: "can delete go to a recycle bin?"): Delete, and
 * Delete ticked, move pieces to a bin on this device in one tap (QA.bin in js/core.js). "Recycle bin" shows what
 * is in it, with Restore, and "Delete for good" or "Empty the bin", each asked twice. This also mended Delete,
 * whose "Really delete?" was lost when the list was drawn again while it waited for the second tap. */
(function () {
  "use strict";
  var QA = window.QA, PP = QA.paper;
  function $(id) { return document.getElementById(id); }
  if (!QA.isOn("paper")) { location.replace("index.html"); return; }

  QA.mountSettings($("settingsBox"));

  var who = "aj", newestFirst = true, cache = { aj: null, mine: null }, drawn = 0, ajIn = false;
  var AJ = QA.aj && QA.isOn("signin") ? QA.aj : null;
  // In the second sketchbook (the switch `books`) nothing is offered that sends a drawing to the server:
  // only AJ's work is public, and the locker on this device is the first sketchbook's.
  var second = !!QA.book();
  var LK = QA.aj && !second && QA.isOn("locker") && QA.isOn("lockerkeep") ? QA.aj.locker : null;
  var box = null, inBox = {};   // what the server says is in this sketchbook's locker, and the same by drawing id
  function setBox(b) {
    box = b || null; inBox = {};
    if (box) box.items.forEach(function (it) { inBox[it.id] = it; });
  }
  var PO = QA.aj && !second && QA.isOn("signin") && QA.isOn("shelf") && QA.isOn("post") ? QA.aj.post : null;
  var pub = null, isPub = {};   // what the server says is public (AJ signed in only), and the same by drawing id
  function setPub(p) {
    pub = p || null; isPub = {};
    if (pub) pub.items.forEach(function (it) { isPub[it.id] = it; });
  }
  function canPost(e) { return !!(PO && pub && ajIn && who === "mine" && e.local && !e.snap && e.kind === "studio"); }
  // Her friends (15 Dec 2026, the switch `friends`). frMine: a friend's own drawings by state; frWait: what AJ has waiting.
  var FR = QA.aj && !second && QA.isOn("friends") && QA.isOn("locker") ? QA.aj.friend : null;
  var frMine = null, frWait = null;
  function setFriend(r) {
    if (!r || !r.ok) return;
    if (r.mine) frMine = r.mine;
    if (r.wait) frWait = r.wait;
    if (r.post) setPub(r.post);
  }
  function canAsk(e) { return !!(FR && frMine && !ajIn && who === "mine" && e.local && !e.snap && e.kind === "studio"); }
  var onDevice = {};            // the studio drawings on this device, by id (for Edit on AJ's timeline)
  var picking = false, ticked = {}, tickEls = {}, shownNow = [];   // Choose: the ticked pieces, by kind:id
  function keyOf(e) { return e.kind + ":" + e.local; }
  function mb(n) { return n > 0 && n < 104858 ? Math.max(1, Math.round(n / 1024)) + " KB" : (Math.round(n / 104857.6) / 10) + " MB"; }

  function getJson(url) { return fetch(url, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error("missing"); return r.json(); }); }
  // AJ's published list for one folder, hidden pieces left out unless she is signed in.
  function publishedList(folder) {
    if (QA.aj) return QA.aj.published(folder, ajIn, "timeline");
    return QA.published(folder, "timeline");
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
            notes: [], voice: false, img: "", pic: QA.picOf(p), w: Number(p.w) || 4, h: Number(p.h) || 3, folder: "art", file: p.file, hidden: !!p.hidden
          };
        }
        // The small picture and the facts come from the device's own speed copy when the drawing has not changed.
        return QA.piece("art", p.file).then(function (pc) {
          var c = pc.card, day = PP.isDay(p.day) ? p.day : PP.dayOf(c.created || Date.now());
          return {
            kind: "studio", day: day, time: PP.dayTime(day), tie: c.created || 0,
            title: String(p.title || c.title || "Untitled"), href: "replay.html?art=" + encodeURIComponent(p.file),
            facts: "Drawn in " + QA.fmtTime(c.totalKeep) + ", " + plural(c.strokes, "stroke") + (c.levels > 1 ? ", zooms " + c.levels + " deep" : ""),
            notes: [], voice: false, img: c.img, doc: pc.doc, piece: pc, w: c.w, h: c.h, folder: "art", file: p.file, hidden: !!p.hidden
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
  function mineStudio() {
    return QA.store.list(true).then(function (list) {
      return list.map(function (m) {
        var t = m.created || m.updated || Date.now(), day = PP.dayOf(t);
        return {
          kind: "studio", day: day, time: PP.dayTime(day), tie: t,
          title: m.title || "Untitled", href: "replay.html?local=" + encodeURIComponent(m.id),
          facts: plural(m.strokes || 0, "stroke") + (m.levels > 1 && QA.isOn("zoom") ? ", zooms " + m.levels + " deep" : "") + (m.finished ? ", finished" : "") + oldFacts(m.snapOf),
          notes: [], voice: false, img: /^data:image\//.test(m.thumb || "") ? m.thumb : "", w: m.w || 4, h: m.h || 3,
          local: m.id, updated: m.updated || 0, snap: m.snapOf || null
        };
      });
    }, function () { return []; });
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
    if (cache[which]) return Promise.resolve(cache[which]);
    var parts = which === "aj" ? [ajStudio(), ajPaper()] : [mineStudio(), minePaper()];
    return Promise.all(parts).then(function (r) {
      var all = r[0].concat(r[1]).filter(Boolean);
      if (which === "aj") cache.aj = all;   // "mine" is read fresh each time: it can change in another tab
      return all;
    });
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
    var ln = $("lockerNote");
    ln.hidden = !(box && who === "mine");
    if (!ln.hidden) {
      ln.textContent = "Your locker, " + box.name + ": " + box.items.length + " of " + box.max.count + " drawings, " + mb(box.bytes) + " of " + mb(box.max.total) +
        (LK.autoOn() ? ". Each studio drawing goes there by itself when the studio saves it" : ". A drawing goes there only when you press Keep a copy in my locker") +
        ", and only your sketchbook login can reach it.";
    }
    var pn = $("postNote");
    pn.hidden = !(PO && pub && ajIn && who === "mine");
    if (!pn.hidden) {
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
    if (FR && ajIn && who === "mine" && !picking) friendsBox(list);
    if (!entries.length) {
      list.appendChild(QA.el("p", { class: "empty", text: who === "aj"
        ? "AJ's first pieces are on their way. Every one she finishes, in the studio or on paper, will be kept here in order. The old ones stay too."
        : "Nothing here yet. Finish a drawing in the studio or make a paper piece on the paper desk, and your own timeline starts here." }));
      if (who === "mine") {
        list.appendChild(QA.el("p", { class: "tl-start" }, [
          QA.el("a", { class: "btn primary", href: "studio.html", text: "Open the studio" }), " ",
          QA.el("a", { class: "btn", href: "paper.html", text: "Open the paper desk" })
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
    var month = "";
    entries.forEach(function (e) {
      var m = monthOf(e.day);
      if (m !== month) { month = m; list.appendChild(QA.el("h2", { class: "tl-month", text: m })); }
      var body = QA.el("div", { class: "tl-body" }, [
        QA.el("div", { class: "tl-top" }, [
          QA.el("span", { class: "tag " + e.kind, text: e.kind === "paper" ? "On paper" : "In the studio" }),
          QA.el("span", { class: "when", text: PP.fmtDay(e.day) })
        ]),
        QA.el("h3", null, [QA.el("a", { href: e.href, text: e.title })]),
        QA.el("p", { class: "soft facts", text: e.facts + (e.voice ? ", with a voice note" : "") })
      ]);
      if (e.notes.length) {
        var dl = QA.el("dl");
        e.notes.forEach(function (n) { dl.appendChild(QA.el("dt", { text: n[0] })); dl.appendChild(QA.el("dd", { text: n[1] })); });
        body.appendChild(dl);
      }
      var up = canPost(e) ? isPub[e.local] : null, stale = !!(up && e.updated > up.updated);
      var choose = picking && e.local;
      if (canPost(e) && !picking) body.appendChild(postRow(e, up, stale));
      if (canAsk(e) && !picking) body.appendChild(askRow(e));
      var acts = picking ? null : actsFor(e);
      if (acts) body.appendChild(acts);
      if (up) body.querySelector(".tl-top").appendChild(QA.el("span", { class: "tag pub", text: stale ? "Public: an older copy" : "Public" }));
      if (e.hidden) body.querySelector(".tl-top").appendChild(QA.el("span", { class: "tag hid", text: "Hidden: only you can see it" }));
      if (e.snap) body.querySelector(".tl-top").appendChild(QA.el("span", { class: "tag hid", text: "Older version" }));
      var kept = who === "mine" && e.local && !e.snap && e.kind === "studio" ? inBox[e.local] : null;
      if (kept) body.querySelector(".tl-top").appendChild(QA.el("span", { class: "tag lk", text: e.updated > kept.updated ? "In my locker: an older copy" : "In my locker" }));
      // The locker kept up to date by itself (15 Dec 2026): if a copy did not get there, say why, in words.
      var ak = LK && LK.autoOn() && who === "mine" && e.local && !e.snap && e.kind === "studio" ? LK.autoState(e.local) : null;
      if (ak && !ak.ok && !(kept && kept.updated >= e.updated)) body.appendChild(QA.el("p", { class: "soft facts", role: "status", text: AUTO_WHY[ak.err] || AUTO_WHY[""] }));
      if (ak && !ak.ok && ak.err === "big" && SLIM) body.appendChild(slimBtn(e));
      var art = QA.el("article", { class: "tl-item" + (e.hidden ? " is-hidden" : "") + (e.snap ? " is-old" : "") + (onPic(e) ? " has-tools" : "") },
        [choose ? tickPic(e) : onPic(e) ? picFor(e) : thumbFor(e), body]);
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
      del.disabled = true; del.textContent = "Moving to the bin";
      var moved = 0, missed = 0, line = Promise.resolve();
      list.forEach(function (e) {
        line = line.then(function () { return QA.bin.put(e.kind, e.local).then(function () { moved++; }, function () { missed++; }); });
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

  // ---------- Duplicate: a second copy of a piece on this device ----------
  function copyName(t) { return (String(t || "Untitled").slice(0, 100) + " (copy)"); }
  function duplicate(e) {
    if (e.kind === "paper") {
      return PP.store.get(e.local).then(function (p) {
        if (!p) throw new Error("none");
        var c = PP.clean(p);
        c.id = PP.newId(); delete c.snapOf; c.title = copyName(c.title); c.updated = Date.now();
        return PP.store.save(c);
      });
    }
    return Promise.all([QA.store.get(e.local), QA.store.list(true)]).then(function (r) {
      var doc = r[0], meta = null, card = {}, k;
      if (!QA.isDoc(doc)) throw new Error("none");
      r[1].forEach(function (m) { if (m.id === e.local) meta = m; });
      var copy = JSON.parse(JSON.stringify(doc));
      copy.id = QA.newDoc().id; delete copy.snapOf; copy.title = copyName(copy.title); copy.updated = Date.now();
      for (k in (meta || {})) card[k] = meta[k];
      delete card.snapOf;
      card.id = copy.id; card.title = copy.title; card.created = copy.created; card.updated = copy.updated;
      card.w = copy.w; card.h = copy.h; card.finished = false;
      return QA.store.save(copy, card);
    });
  }
  function dupBtn(e) {
    var b = QA.el("button", { class: "btn small", type: "button", text: "Duplicate" });
    b.addEventListener("click", function () {
      b.disabled = true;
      duplicate(e).then(function () { QA.toast("A copy is on this device, called \"" + copyName(e.title) + "\"."); refresh(); },
        function () { b.disabled = false; QA.toast("The copy couldn't be made. Make some room on this device and try again."); });
    });
    return b;
  }

  // ---------- AJ's Hide and Show again, and Delete on this device ----------
  function actsFor(e) {
    if (who === "aj" && e.file) {
      var ajRow = QA.el("div", { class: "tl-acts" });
      // A drawing AJ put on show from this very device can be opened straight from here (the old one is kept first).
      var sh = /^shelf_([A-Za-z][A-Za-z0-9_-]{0,63})\.json$/.exec(e.file);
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
        if (!e.snap && e.kind === "studio" && box && LK) lockerBtns(e, row);
        e.del = del;
        return row.firstChild ? row : null;
      }
      if (!e.snap && QA.isOn("edit")) row.appendChild(editBtn(e));
      if (QA.isOn("tidy")) row.appendChild(dupBtn(e));
      if (!e.snap && e.kind === "studio" && box && LK) lockerBtns(e, row);
      row.appendChild(del);
      return row;
    }
    return null;
  }

  // ---------- Edit: keep the old one first, then open it ----------
  var opening = false;
  function goEdit(e, b) {
    if (opening) return;
    opening = true;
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
    var b = QA.el("button", { class: "btn small", type: "button", text: "Edit" });
    b.addEventListener("click", function () { goEdit(e, b); });
    return b;
  }

  // ---------- the tools on the picture (My timeline) ----------
  function onPic(e) { return who === "mine" && !!e.local && QA.isOn("tools"); }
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
    return QA.store.get(e.local).then(function (d) {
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
    return QA.store.get(e.local).then(function (d) {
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
    if (canEdit) { var eb = editBtn(e); eb.classList.add("primary"); tools.appendChild(eb); }
    tools.appendChild(QA.el("a", { class: "btn small", href: e.href, text: "Replay" }));
    // One obvious tap (15 Dec 2026, the switch `puton`): the same as switching "On AJ's timeline" on.
    if (canPost(e) && !isPub[e.local] && QA.isOn("puton")) {
      var put = QA.el("button", { class: "btn small primary", type: "button", text: "Put on my timeline" });
      put.addEventListener("click", function () {
        put.disabled = true; put.textContent = "Putting it up";
        sendPublic(e, { timeline: true, feed: false }, "It's on your timeline now. Everyone can see it.", function () { put.disabled = false; put.textContent = "Put on my timeline"; });
      });
      tools.appendChild(put);
    }
    tools.appendChild(saveBtn("Save picture", function () { return savePicture(e); }));
    if (canRoll) tools.appendChild(rollBtn(e));
    tools.appendChild(saveBtn("Save file", function () { return saveFile(e); }));
    if (e.del) tools.appendChild(e.del);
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
      QA.toast(good); refresh();
      return;
    }
    if (undo) undo();
    QA.toast(postTrouble(r));
  }
  // The one place a drawing is sent to be public: "Put on my timeline", a first switch going on, or "Show the
  // newer one". Since 15 Dec 2026 its finished picture goes with it (QA.aj.post.publish, the switch `pics`).
  function sendPublic(e, on, good, undo) {
    QA.store.get(e.local).then(function (doc) {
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
    if (shown) {
      row.appendChild(QA.el("span", { class: "tag pub", text: "On the main gallery" }));
      row.appendChild(btn("Take it down", "", function (b) {
        FR.take(id).then(after(b, "Take it down", "Taken down. Only you can see it now."));
      }));
    } else if (wait) {
      row.appendChild(QA.el("span", { class: "soft", text: "Waiting for AJ to look at it." }));
      row.appendChild(btn("Stop asking", "", function (b) {
        FR.take(id).then(after(b, "Stop asking", "AJ won't be asked about this one now."));
      }));
    } else {
      if (no) row.appendChild(QA.el("span", { class: "soft", text: "AJ chose not to show this one. It's still yours." }));
      var word = no ? "Ask AJ again" : "Ask AJ to show this";
      row.appendChild(btn(word, no ? "" : "primary", function (b) {
        b.textContent = "Sending";
        QA.store.get(id).then(function (doc) {
          return QA.isDoc(doc) ? FR.ask(doc) : { status: 400, error: "drawing" };
        }, function () { return { status: 400, error: "drawing" }; }).then(after(b, word, "Sent to AJ. She'll decide whether it goes on the main gallery, with your name, " + name + "."));
      }));
      row.appendChild(QA.el("span", { class: "soft facts", text: "If AJ says yes, everyone can see it on the main gallery, with your sketchbook name, " + name + "." }));
    }
    return row;
  }
  // AJ's box: what her friends asked her, each looked at before she says yes or no, and her friends' drawings on show.
  function friendsBox(list) {
    var waiting = frWait || [], up = pub ? pub.items.filter(function (it) { return it.by; }) : [];
    if (!waiting.length && !up.length) return;
    var sec = QA.el("section", { class: "tl-friends", "aria-label": "Your friends' drawings" });
    if (waiting.length) {
      sec.appendChild(QA.el("h2", { text: "Your friends asked you (" + waiting.length + ")" }));
      sec.appendChild(QA.el("p", { class: "soft", text: "Each friend asked you to show one of their drawings on the main gallery. Look at it first. Show it and everyone can see it, with the friend's sketchbook name. No thanks, and it stays theirs. Nothing of theirs is public until you say yes." }));
      waiting.forEach(function (w) { sec.appendChild(waitCard(w)); });
    }
    if (up.length) {
      sec.appendChild(QA.el("h2", { text: "Your friends' drawings on the main gallery (" + up.length + ")" }));
      up.forEach(function (it) {
        var take = QA.el("button", { class: "btn small", type: "button", text: "Take it down" });
        take.addEventListener("click", function () {
          take.disabled = true;
          PO.take(it.id).then(function (r) {
            if (r.ok) { setPub(r.post); cache.aj = null; QA.shelfAgain(); QA.toast("Taken down. It's off the main gallery."); refresh(); return; }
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
    var yes = QA.el("button", { class: "btn small primary", type: "button", text: "Show it on the main gallery", hidden: true });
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
          .then(function () { look.hidden = true; yes.hidden = false; no.hidden = false; });
      });
    });
    yes.addEventListener("click", function () {
      yes.disabled = no.disabled = true; yes.textContent = "Putting it up";
      FR.yes(w.key).then(function (r) {
        if (!r.ok) { yes.disabled = no.disabled = false; yes.textContent = "Show it on the main gallery"; QA.toast(r.status === 409 && r.error === "full" ? "There are 200 public drawings already. Take one down first." : friendTrouble(r)); return; }
        setFriend(r); cache.aj = null; QA.shelfAgain();
        // Its pictures follow, as for her own, so the front page shows the picture without drawing every stroke.
        var pics = QA.isOn("pics") && QA.renderFinal && doc ? PO.pics(doc).then(function (p) { if (p.ok) setPub(p.post); }, function () {}) : Promise.resolve();
        pics.then(function () { QA.toast("It's on the main gallery now, by " + w.name + "."); refresh(); });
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
        QA.el("p", { class: "soft", text: "From " + w.name + (when ? ", " + when : "") + ". " + w.strokes + " strokes." }),
        QA.el("p", { class: "tl-acts" }, [look, yes, " ", no])
      ])
    ]);
  }

  // ---------- too big: a smaller copy (15 Dec 2026, the switch `slim`, js/slim.js) ----------
  var SLIM = QA.isOn("slim") && QA.slim ? QA.slim : null;
  function slimOpen(e) {
    if (!SLIM) return;
    QA.store.get(e.local).then(function (doc) {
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
  function lockerBtns(e, row) {
    var kept = inBox[e.local];
    if (!kept || e.updated > kept.updated) {
      var word = kept ? "Send the newer one" : "Keep a copy in my locker";
      var send = QA.el("button", { class: "btn small", type: "button", text: word });
      send.addEventListener("click", function () {
        send.disabled = true; send.textContent = "Sending";
        QA.store.get(e.local).then(function (doc) {
          return QA.isDoc(doc) ? LK.put(doc) : { status: 400, error: "drawing" };
        }, function () { return { status: 400, error: "drawing" }; }).then(function (r) {
          if (r.ok) { setBox(r.box); QA.toast("A copy is in your locker."); refresh(); return; }
          send.disabled = false; send.textContent = word;
          QA.toast(lockerTrouble(r));
          if (tooBig(r)) slimOpen(e);
        });
      });
      row.appendChild(send);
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
  function renderBin(items) {
    var list = $("timeline");
    list.textContent = "";
    ["pickBtn", "pickBar", "orderBtn", "lockerNote", "postNote", "ajNote"].forEach(function (id) { $(id).hidden = true; });
    $("tlCount").textContent = items.length ? plural(items.length, "piece") + " in the recycle bin" : "The recycle bin is empty";
    list.appendChild(QA.el("p", { class: "soft aj-note", text: "Deleted pieces wait here, on this device only. Restore puts one back on your timeline as it was. Nothing here is gone until you delete it for good or empty the bin." }));
    if (!items.length) return;
    list.appendChild(QA.el("p", { class: "tl-start" }, [twice("Empty the bin", "Really empty it? " + plural(items.length, "piece") + " will be gone for good", function () {
      BIN.empty().then(function () { QA.toast("The recycle bin is empty."); refresh(); }, function () { QA.toast("That didn't work. Try again."); refresh(); });
    })]));
    items.forEach(function (it) {
      var pic = QA.el("div", { class: "tl-binpic" });
      if (typeof it.thumb === "string" && /^data:image\/(png|jpeg|webp);/.test(it.thumb)) pic.appendChild(QA.el("img", { src: it.thumb, alt: "" }));
      var back = QA.el("button", { class: "btn small primary", type: "button", text: "Restore" });
      back.addEventListener("click", function () {
        back.disabled = true;
        BIN.restore(it.key).then(function () { QA.toast("\u201c" + it.title + "\u201d is back on your timeline."); refresh(); },
          function () { back.disabled = false; QA.toast("That didn't work. Try again."); });
      });
      list.appendChild(QA.el("article", { class: "tl-bin" }, [pic, QA.el("div", { class: "tl-binbody" }, [
        QA.el("h3", { text: it.title }),
        QA.el("p", { class: "soft", text: (it.kind === "paper" ? "Paper piece" : "Studio drawing") + (it.snap ? ", older version" : "") + ". Deleted " + dayOf(it.at) + "." }),
        QA.el("div", { class: "tl-acts" }, [back, twice("Delete for good", "Really? It can't be brought back", function () {
          BIN.empty(it.key).then(function () { QA.toast("Deleted for good."); refresh(); }, function () { QA.toast("That didn't work. Try again."); refresh(); });
        })])
      ])]));
    });
  }
  if (BIN) $("binBtn").addEventListener("click", function () { inBin = !inBin; picking = false; refresh(); });

  function refresh() {
    if (BIN && who === "mine") {
      var askedBin = inBin;
      BIN.list().then(function (items) {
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
    var mine = QA.store.list().then(function (l) { onDevice = {}; l.forEach(function (m) { onDevice[m.id] = true; }); }, function () { onDevice = {}; });
    Promise.all([load(who), mine]).then(function (r) { if (asked === who) render(r[0].slice()); });
  }

  $("tabAJ").addEventListener("click", function () { who = "aj"; picking = false; inBin = false; refresh(); });
  $("tabMine").addEventListener("click", function () { who = "mine"; inBin = false; refresh(); });
  $("orderBtn").addEventListener("click", function () { newestFirst = !newestFirst; refresh(); });

  if (new URLSearchParams(location.search).get("who") === "mine") who = "mine";
  // Only a device that has signed in before asks the server whether AJ is signed in. Everyone else just reads the lists.
  // The same goes for the locker: only a device that has signed in to a sketchbook asks what is in it.
  var asks = [];
  // And only a device that is signed in as AJ asks what is public and where.
  if (AJ && AJ.remembered()) asks.push(AJ.state().then(function (s) {
    ajIn = !!(s.ok && s.signedIn);
    if (ajIn && PO) return PO.list().then(function (r) { setPub(r.ok ? r.post : null); });
  }));
  if (LK && LK.remembered()) asks.push(LK.box().then(function (r) { setBox(r.ok ? r.box : null); }));
  // Her friends: asked only on a device that has signed in as AJ or to a sketchbook before.
  if (FR && ((AJ && AJ.remembered()) || (LK && LK.remembered()))) asks.push(FR.list().then(setFriend));
  Promise.all(asks).then(refresh, refresh);
  // Coming back from the studio with the Back button: show the list as it is now.
  window.addEventListener("pageshow", function (ev) { if (ev.persisted) refresh(); });
})();
