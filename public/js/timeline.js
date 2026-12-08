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
 * ever put on show by one of those taps. A device not signed in as AJ sees none of it and asks nothing more. */
(function () {
  "use strict";
  var QA = window.QA, PP = QA.paper;
  function $(id) { return document.getElementById(id); }
  if (!QA.isOn("paper")) { location.replace("index.html"); return; }

  QA.mountSettings($("settingsBox"));

  var who = "aj", newestFirst = true, cache = { aj: null, mine: null }, drawn = 0, ajIn = false;
  var AJ = QA.aj && QA.isOn("signin") ? QA.aj : null;
  var LK = QA.aj && QA.isOn("locker") && QA.isOn("lockerkeep") ? QA.aj.locker : null;
  var box = null, inBox = {};   // what the server says is in this sketchbook's locker, and the same by drawing id
  function setBox(b) {
    box = b || null; inBox = {};
    if (box) box.items.forEach(function (it) { inBox[it.id] = it; });
  }
  var PO = QA.aj && QA.isOn("signin") && QA.isOn("shelf") && QA.isOn("post") ? QA.aj.post : null;
  var pub = null, isPub = {};   // what the server says is public (AJ signed in only), and the same by drawing id
  function setPub(p) {
    pub = p || null; isPub = {};
    if (pub) pub.items.forEach(function (it) { isPub[it.id] = it; });
  }
  function canPost(e) { return !!(PO && pub && ajIn && who === "mine" && e.local && !e.snap && e.kind === "studio"); }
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
        return getJson(QA.pieceUrl("art", p.file)).then(function (d) {
          if (!QA.isDoc(d)) return null;
          var tl = QA.journeyFacts(d), day = PP.isDay(p.day) ? p.day : PP.dayOf(d.created || Date.now());
          return {
            kind: "studio", day: day, time: PP.dayTime(day), tie: d.created || 0,
            title: String(p.title || d.title || "Untitled"), href: "replay.html?art=" + encodeURIComponent(p.file),
            facts: "Drawn in " + QA.fmtTime(tl.totalKeep) + ", " + plural(tl.strokes, "stroke") + (tl.levels > 1 ? ", zooms " + tl.levels + " deep" : ""),
            notes: [], voice: false, doc: d, w: d.w, h: d.h, folder: "art", file: p.file, hidden: !!p.hidden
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
    if (e.img) a.appendChild(QA.el("img", { src: e.img, alt: "", loading: "lazy" }));
    else if (e.doc) {
      var c = QA.el("canvas", { width: 400, height: Math.round(400 * e.h / e.w) });
      a.appendChild(c);
      // The finished picture, drawn one piece at a time so the page stays smooth.
      setTimeout(function () {
        if (!c.isConnected) return;
        var P = QA.renderFinal(e.doc), full = QA.el("canvas", { width: e.doc.w, height: e.doc.h });
        P.render(full.getContext("2d"));
        c.getContext("2d").drawImage(full, 0, 0, c.width, c.height);
        P.reset(); full.width = 0;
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
        ". A drawing goes there only when you press Keep a copy in my locker, and only your sketchbook login can reach it.";
    }
    var pn = $("postNote");
    pn.hidden = !(PO && pub && ajIn && who === "mine");
    if (!pn.hidden) {
      pn.textContent = "You're signed in, AJ. Each studio drawing here has two switches: On AJ's timeline and On the main feed (the front page). " +
        "Switch one on and EVERYONE can see that drawing. Switch both off and it comes down. " + pub.items.length + " of " + pub.max.count + " are public now.";
    }
    $("orderBtn").hidden = entries.length < 2;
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
      if (canPost(e)) body.appendChild(postRow(e, up, stale));
      var acts = actsFor(e);
      if (acts) body.appendChild(acts);
      if (up) body.querySelector(".tl-top").appendChild(QA.el("span", { class: "tag pub", text: stale ? "Public: an older copy" : "Public" }));
      if (e.hidden) body.querySelector(".tl-top").appendChild(QA.el("span", { class: "tag hid", text: "Hidden: only you can see it" }));
      if (e.snap) body.querySelector(".tl-top").appendChild(QA.el("span", { class: "tag hid", text: "Older version" }));
      var kept = who === "mine" && e.local && !e.snap && e.kind === "studio" ? inBox[e.local] : null;
      if (kept) body.querySelector(".tl-top").appendChild(QA.el("span", { class: "tag lk", text: e.updated > kept.updated ? "In my locker: an older copy" : "In my locker" }));
      list.appendChild(QA.el("article", { class: "tl-item" + (e.hidden ? " is-hidden" : "") + (e.snap ? " is-old" : "") + (onPic(e) ? " has-tools" : "") }, [onPic(e) ? picFor(e) : thumbFor(e), body]));
    });
  }

  // ---------- AJ's Hide and Show again, and Delete on this device ----------
  function actsFor(e) {
    if (who === "aj" && ajIn && e.file) {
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
      return QA.el("div", { class: "tl-acts" }, [b]);
    }
    if (who === "mine" && e.local) {
      var del = QA.el("button", { class: "btn small", type: "button", text: "Delete" }), armed = false;
      del.addEventListener("click", function () {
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
        if (!e.snap && e.kind === "studio" && box && LK) lockerBtns(e, row);
        e.del = del;
        return row.firstChild ? row : null;
      }
      if (!e.snap && QA.isOn("edit")) row.appendChild(editBtn(e));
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
  function savePicture(e) {
    if (e.kind === "paper") {
      return PP.store.get(e.local).then(function (p) {
        var src = p && p.frames && p.frames[p.frames.length - 1];
        if (!src) throw new Error("none");
        return new Promise(function (res, rej) {
          var im = new Image();
          im.onload = function () {
            var c = QA.el("canvas", { width: im.naturalWidth, height: im.naturalHeight });
            c.getContext("2d").drawImage(im, 0, 0);
            c.toBlob(function (b) { if (b) { QA.download(QA.slug(p.title || "paper-piece") + ".png", b); res(); } else rej(); }, "image/png");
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
        full.toBlob(function (b) { full.width = 0; if (b) { QA.download(QA.slug(d.title) + ".png", b); res(); } else rej(); }, "image/png");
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
    tools.appendChild(saveBtn("Save picture", function () { return savePicture(e); }));
    tools.appendChild(saveBtn("Save file", function () { return saveFile(e); }));
    if (e.del) tools.appendChild(e.del);
    return QA.el("div", { class: "tl-pic" }, [a, tools]);
  }

  // ---------- AJ chooses what is public: a drawing goes on show only by one of these taps ----------
  function postTrouble(r) {
    if (r.status === 401) { ajIn = false; setPub(null); cache.aj = null; refresh(); return "You've been signed out. Sign in again to choose what is public."; }
    if (r.status === 413 || r.error === "big") return "This drawing is too big to put on show. The most is " + mb(PO.ONE) + " for one drawing.";
    if (r.error === "full") return "There are " + (pub ? pub.max.count : 200) + " public drawings already. Take one down first.";
    if (r.error === "drawing") return "The site couldn't read this drawing, so it wasn't put on show.";
    if (r.error === "gone") return "That drawing isn't public any more.";
    if (r.status === 0) return "The site can't be reached. Check the internet and try again.";
    return "That didn't work. Try again in a moment.";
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
  // The one place a drawing is sent to be public: a first switch going on, or "Show the newer one".
  function sendPublic(e, on, good, undo) {
    QA.store.get(e.local).then(function (doc) {
      return QA.isDoc(doc) ? PO.put(doc, on, e.day) : { status: 400, error: "drawing" };
    }, function () { return { status: 400, error: "drawing" }; }).then(function (r) { postDone(r, good, undo); });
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

  // ---------- the locker: a copy of a drawing goes to the server only by one of these taps ----------
  function lockerTrouble(r) {
    if (r.status === 401) { setBox(null); refresh(); return "Your sketchbook is signed out on this device. Sign in again on the sketchbook login page."; }
    if (r.status === 413 || r.error === "big") return "This drawing is too big for the locker. The most is " + mb(LK.ONE) + " for one drawing.";
    if (r.error === "full") return "Your locker is full. Take a drawing out first.";
    if (r.error === "space") return "Your locker has no room left for this one. Take a drawing out first.";
    if (r.error === "drawing") return "The locker couldn't read this drawing, so it wasn't kept.";
    if (r.status === 0) return "The site can't be reached. Check the internet and try again.";
    return "That didn't work. Try again in a moment.";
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

  function refresh() {
    $("tabAJ").setAttribute("aria-pressed", who === "aj" ? "true" : "false");
    $("tabMine").setAttribute("aria-pressed", who === "mine" ? "true" : "false");
    $("orderBtn").textContent = newestFirst ? "Oldest first" : "Newest first";
    var asked = who;
    load(who).then(function (entries) { if (asked === who) render(entries.slice()); });
  }

  $("tabAJ").addEventListener("click", function () { who = "aj"; refresh(); });
  $("tabMine").addEventListener("click", function () { who = "mine"; refresh(); });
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
  Promise.all(asks).then(refresh, refresh);
  // Coming back from the studio with the Back button: show the list as it is now.
  window.addEventListener("pageshow", function (ev) { if (ev.persisted) refresh(); });
})();
