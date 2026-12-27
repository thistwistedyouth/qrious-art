/* QriousArt: "Move my things" (27 Dec 2026, the switch `move`; the run newhome, docs/ideas/newhome.md).
 * One file of everything kept only on this device, for every sketchbook on it, and the way to open it again.
 * NOTHING IS SENT ANYWHERE: this script never asks the server anything. Opening a file never replaces or
 * changes what is already here. The file's lines and every rule: docs/SCRIPT-NOTES.md (js/move.js).
 */
(function () {
  "use strict";
  var QA = window.QA, $ = function (id) { return document.getElementById(id); };
  if (!QA.isOn("move")) { location.replace("index.html"); return; }

  // The stores that hold a person's own work (the second sketchbook's gain -dad), made as js/core.js and js/paper.js make them.
  var STORES = [
    { db: "qriousart", k: "drawing", main: "docs", card: "meta", key: "id", what: "doc" },
    { db: "qriousart-paper", k: "paper", main: "pieces", card: "meta", key: "id", what: "piece" },
    { db: "qriousart-bin", k: "bin", main: "items", card: "", key: "key", what: "item" }
  ];
  // The small notes, by name without -dad. never: not carried. list, ids, map: joined, what is here first.
  // Every other qa- note is taken only if nothing is here. (Stores left behind on purpose: docs/SCRIPT-NOTES.md.)
  var NOTES = { "qa-aj-key": "never", "qa-locker-key": "never", "qa-unpacked": "never", "qa-moved-at": "never",
    "qa-doodles": "list", "qa-finished": "ids", "qa-scrap": "map", "qa-owner": "map", "qa-autokeep": "map" };
  var AT = "qa-moved-at", busy = false;

  function sfx(b) { return b ? "-" + b : ""; }
  function rule(key) { return NOTES[key.replace(/-dad$/, "")] || "one"; }
  function req(r) { return new Promise(function (res, rej) { r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; }); }
  function plural(n, word) { return n + " " + word + (n === 1 ? "" : "s"); }
  // Opens a store. make: a file is being opened, so a store not here yet is made. Otherwise it is left unmade (null).
  function openDb(S, b, make) {
    return new Promise(function (res, rej) {
      var name = S.db + sfx(b), rq = make ? indexedDB.open(name, 1) : indexedDB.open(name);
      rq.onupgradeneeded = function () {
        if (!make) { try { rq.transaction.abort(); } catch (e) {} return; }
        [S.main, S.card].forEach(function (s) { if (s && !rq.result.objectStoreNames.contains(s)) rq.result.createObjectStore(s, { keyPath: S.key }); });
      };
      rq.onsuccess = function () { res(rq.result); };
      rq.onerror = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); if (!make && rq.error && rq.error.name === "AbortError") res(null); else rej(rq.error); };
    });
  }
  function get(db, store, key) {
    if (!store || !db.objectStoreNames.contains(store)) return Promise.resolve(null);
    return req(db.transaction(store, "readonly").objectStore(store).get(key)).then(function (v) { return v || null; });
  }
  // The steps of a drawing written since its last whole copy, joined on exactly as QA.store.get joins them.
  var STEPS = { db: "qriousart-steps", main: "steps", card: "marks", key: "id" };
  function joined(doc, b) {
    if (!doc || !QA.parts) return Promise.resolve(doc);
    return openDb(STEPS, b, false).then(function (db) {
      if (!db) return doc;
      var done = function (v) { db.close(); return v; };
      if (!db.objectStoreNames.contains("steps")) return done(doc);
      return req(db.transaction("steps", "readonly").objectStore("steps").index("id").getAll(IDBKeyRange.only(doc.id))).then(function (recs) {
        var base = doc.updated || 0;
        (recs || []).sort(function (x, y) { return x.n - y.n; }).forEach(function (r) { if ((r.updated || 0) >= base) QA.parts.apply(doc, r.parts, r.updated || 0); });
        return done(doc);
      }, function () { return done(doc); });
    }, function () { return doc; });
  }
  function isDrawing(d) { return !!d && d.app === "qriousart" && typeof d.id === "string" && Array.isArray(d.log) && d.w > 0 && d.h > 0; }
  function isPaper(p) { return !!p && p.app === "qriousart" && p.kind === "paper" && typeof p.id === "string" && Array.isArray(p.frames) && p.frames.length > 0; }
  function isItem(it) { return !!it && typeof it.key === "string" && typeof it.id === "string" && (it.kind === "paper" ? isPaper(it.doc) : isDrawing(it.doc)); }
  function sameThing(k, a, b) {
    if ((a.updated || 0) !== (b.updated || 0)) return false;
    if (k === "paper") return a.frames.length === b.frames.length;
    return QA.parts.levels(a).map(function (d) { return d.log.length; }).join() === QA.parts.levels(b).map(function (d) { return d.log.length; }).join();
  }
  function notes() {
    var out = [], i, key;
    try { for (i = 0; i < localStorage.length; i++) { key = localStorage.key(i); if (key && key.slice(0, 3) === "qa-" && rule(key) !== "never") out.push(key); } } catch (e) {}
    return out.sort();
  }

  // ---------- what this device keeps, in words ----------
  function tally() {
    var n = { drawing: 0, paper: 0, bin: 0, doodle: 0, books: 0 }, chain = Promise.resolve();
    QA.BOOKS.forEach(function (bk) {
      var b = bk[0], had = 0;
      chain = chain.then(function () { had = n.drawing + n.paper + n.bin + n.doodle; });
      STORES.forEach(function (S) {
        chain = chain.then(function () { return openDb(S, b, false); }).then(function (db) {
          if (!db) return;
          var lines = S.card || S.main;
          if (!db.objectStoreNames.contains(lines)) { db.close(); return; }
          return req(db.transaction(lines, "readonly").objectStore(lines).count()).then(function (c) { db.close(); n[S.k] += c || 0; });
        });
      });
      chain = chain.then(function () {
        try { n.doodle += (JSON.parse(localStorage.getItem("qa-doodles" + sfx(b)) || "[]") || []).length; } catch (e) {}
        if (n.drawing + n.paper + n.bin + n.doodle > had) n.books++;
      });
    });
    return chain.then(function () { return n; });
  }
  function words(n) {
    var bits = [];
    if (n.drawing) bits.push(plural(n.drawing, "drawing"));
    if (n.paper) bits.push(plural(n.paper, "paper piece"));
    if (n.doodle) bits.push(plural(n.doodle, "doodle"));
    if (n.bin) bits.push(n.bin + " in the recycle bin");
    return bits.join(", ");
  }
  function paint() {
    var moved = QA.MOVED.mode === "moved", t = 0;
    try { t = Number(localStorage.getItem(AT)) || 0; } catch (e) {}
    $("mvLast").textContent = t ? "A file was last made here on " + QA.fmtDate(t) + "." : "";
    return tally().then(function (n) {
      var w = words(n);
      $("mvHave").textContent = w ? "On this device: " + w + (n.books > 1 ? ", in two sketchbooks" : "") + ", and your settings."
        : moved ? "Nothing of yours is kept on this device at this address." : "Nothing is kept on this device yet.";
      $("mvMake").disabled = busy || !w;
      return n;
    }, function () { $("mvHave").textContent = "This device would not say what it keeps. Try again in a moment."; });
  }

  // ---------- making the file ----------
  function make() {
    if (busy) return;
    busy = true; $("mvMake").disabled = true; $("mvMake").textContent = "Making the file";
    var parts = [], n = { drawing: 0, paper: 0, bin: 0, note: 0 }, chain = Promise.resolve();
    function line(o) { parts.push(new Blob([JSON.stringify(o), "\n"])); }
    notes().forEach(function (key) { line({ k: "note", key: key, value: localStorage.getItem(key) }); n.note++; });
    QA.BOOKS.forEach(function (bk) {
      var b = bk[0];
      STORES.forEach(function (S) {
        chain = chain.then(function () { return openDb(S, b, false); }).then(function (db) {
          if (!db) return;
          if (!db.objectStoreNames.contains(S.main)) { db.close(); return; }
          return req(db.transaction(S.main, "readonly").objectStore(S.main).getAllKeys()).then(function (keys) {
            var each = Promise.resolve();
            keys.forEach(function (key) {
              each = each.then(function () { return Promise.all([get(db, S.main, key), get(db, S.card, key)]); }).then(function (r) {
                if (!r[0]) return;
                return (S.k === "drawing" ? joined(r[0], b) : Promise.resolve(r[0])).then(function (thing) {
                  var o = { k: S.k, book: b };
                  o[S.what] = thing;
                  if (S.card) o.meta = r[1];
                  line(o); n[S.k]++;
                  $("mvMake").textContent = "Making the file: " + (n.drawing + n.paper + n.bin);
                });
              });
            });
            return each;
          }).then(function () { db.close(); }, function (e) { db.close(); throw e; });
        });
      });
    });
    chain.then(function () {
      var now = Date.now(), d = new Date(now), day = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
      var count = parts.length, name = "qriousart-my-things-" + day + ".json";
      parts.unshift(new Blob([JSON.stringify({ app: "qriousart", kind: "move", v: 1, made: now, from: location.origin, lines: count }), "\n"]));
      parts.push(new Blob([JSON.stringify({ k: "end", lines: count }), "\n"]));
      QA.download(name, new Blob(parts, { type: "application/json" }));
      try { localStorage.setItem(AT, String(now)); } catch (e) {}
      $("mvMade").hidden = false;
      $("mvMade").textContent = "Your file is in this device's downloads: " + name + ". It holds " + (words({ drawing: n.drawing, paper: n.paper, bin: n.bin, doodle: 0 }) || "no drawings") +
        " and " + plural(n.note, "note") + " of doodles, pads and settings. Keep it somewhere safe. Nothing on this device was changed." +
        (QA.MOVED.mode === "moved" ? " Now open the new address on this same device and choose Open my file." : "");
    }).then(null, function () {
      $("mvMade").hidden = false;
      $("mvMade").textContent = "The file couldn't be made. Nothing was changed. Try again in a moment.";
    }).then(function () { busy = false; $("mvMake").textContent = "Save my things to a file"; paint(); });
  }

  // ---------- opening a file ----------
  function eachLine(f, fn) {
    var at = 0, rest = "", dec = new TextDecoder("utf-8"), STEP = 1048576;
    function next() {
      if (at >= f.size) { rest += dec.decode(); return rest.trim() ? fn(rest) : null; }
      return f.slice(at, at + STEP).arrayBuffer().then(function (buf) {
        at += STEP;
        var bits = (rest + dec.decode(buf, { stream: true })).split("\n"), chain = Promise.resolve();
        rest = bits.pop();
        bits.forEach(function (s) { if (s.trim()) chain = chain.then(function () { return fn(s); }); });
        return chain.then(next);
      });
    }
    return Promise.resolve().then(next);
  }
  function open(f) {
    if (busy || !f) return;
    busy = true; $("mvOpen").disabled = true;
    var R = { added: 0, same: 0, beside: 0, bad: 0, kept: 0, lines: 0, want: -1, ended: false, head: null }, dbs = {}, owner = {}, scrap = {};
    function db(S, b) { var key = S.db + sfx(b); return dbs[key] || (dbs[key] = openDb(S, b, true)); }
    function put(d, S, thing, meta) {
      return new Promise(function (res, rej) {
        var t = d.transaction(S.card ? [S.main, S.card] : [S.main], "readwrite");
        t.oncomplete = function () { res(); }; t.onerror = t.onabort = function () { rej(t.error); };
        t.objectStore(S.main).put(thing);
        if (S.card) t.objectStore(S.card).put(meta);
      });
    }
    function setNote(key, value) { try { localStorage.setItem(key, value); return true; } catch (e) { R.bad++; return false; } }
    function note(o) {
      if (typeof o.key !== "string" || o.key.slice(0, 3) !== "qa-" || typeof o.value !== "string" || rule(o.key) === "never") return;
      var how = rule(o.key), base = o.key.replace(/-dad$/, ""), here = null, was, got, k, changed = false;
      try { here = localStorage.getItem(o.key); } catch (e) {}
      if (how !== "one") { try { got = JSON.parse(o.value); } catch (e) { R.bad++; return; } }
      if (base === "qa-owner" && got && typeof got === "object") owner = got;      // (for a drawing that comes in beside one here)
      if (base === "qa-scrap" && !/-dad$/.test(o.key) && got && typeof got === "object") scrap = got;
      if (here === null) {
        if (base === "qa-autokeep" && got && typeof got === "object") {
          // A copy that was still waiting to go up to a sketchbook goes up after the next sign-in here.
          for (k in got) if (got[k] && got[k].want && got[k].sent !== got[k].want) { got[k].err = "out"; got[k].next = 0; got[k].tries = 0; }
          o.value = JSON.stringify(got);
        }
        if (setNote(o.key, o.value)) R.added++;
        return;
      }
      if (here === o.value) { R.same++; return; }
      if (how === "one") { R.kept++; return; }
      try { was = JSON.parse(here); } catch (e) { was = null; }
      if (how === "map" && was && typeof was === "object" && got && typeof got === "object" && !Array.isArray(was) && !Array.isArray(got)) {
        for (k in got) if (!(k in was)) { was[k] = got[k]; changed = true; }
      } else if (Array.isArray(was) && Array.isArray(got)) {
        var seen = {};
        was.forEach(function (x) { seen[how === "list" ? x && x.id : x] = 1; });
        got.forEach(function (x) { var id = how === "list" ? x && x.id : x; if (id != null && !seen[id]) { seen[id] = 1; was.push(x); changed = true; } });
      } else { R.kept++; return; }
      if (changed) { if (setNote(o.key, JSON.stringify(was))) R.added++; } else R.same++;
    }
    function thing(S, o) {
      var b = o.book === "dad" ? "dad" : "", it = o[S.what], meta = o.meta, ok = S.k === "drawing" ? isDrawing(it) : S.k === "paper" ? isPaper(it) : isItem(it);
      if (!ok) { R.bad++; return; }
      var key = it[S.key], inner = S.k === "bin" ? it.doc : it;
      if (S.card && !(meta && meta.id === key)) meta = { id: key, title: it.title || "", created: it.created, updated: it.updated, w: it.w, h: it.h };
      return db(S, b).then(function (d) {
        function have(k) { return get(d, S.main, k).then(function (v) { return S.k === "drawing" && v ? joined(v, b) : v; }); }
        function alike(v) { return S.k === "bin" ? v.at === it.at && sameThing(v.kind === "paper" ? "paper" : "drawing", v.doc, inner) : sameThing(S.k, v, it); }
        return have(key).then(function (v) {
          if (!v) return put(d, S, it, meta).then(function () { R.added++; });
          if (alike(v)) { R.same++; return; }
          // Here and different: the one here stays; the other comes in beside it under a name made from its own.
          var key2 = key + (S.k === "bin" ? "~" : "m") + Number(S.k === "bin" ? it.at : it.updated || 0).toString(36);
          return have(key2).then(function (v2) {
            if (v2) { R.same++; return; }
            it[S.key] = key2;
            if (S.k !== "bin") {
              it.title = String(it.title || "Untitled").slice(0, 70) + " (moved)";
              meta.id = key2; meta.title = it.title;
              if (S.k === "drawing" && !b) {
                var m = {};
                try { m = JSON.parse(localStorage.getItem("qa-owner")) || {}; } catch (e) { m = {}; }
                if (typeof owner[key] === "string" && !(key2 in m)) { m[key2] = owner[key]; setNote("qa-owner", JSON.stringify(m)); }
                if (scrap["studio:" + key] === 1) { try { m = JSON.parse(localStorage.getItem("qa-scrap")) || {}; } catch (e) { m = {}; } m["studio:" + key2] = 1; setNote("qa-scrap", JSON.stringify(m)); }
              }
            }
            return put(d, S, it, meta).then(function () { R.beside++; });
          });
        });
      });
    }
    function one(s) {
      var o;
      try { o = JSON.parse(s); } catch (e) { R.bad++; return; }
      if (!R.head) {
        if (!(o && o.app === "qriousart" && o.kind === "move" && o.v === 1)) throw new Error(o && o.app === "qriousart" ? "other" : "not");
        R.head = o; R.want = Number(o.lines); return;
      }
      if (!o || typeof o.k !== "string") { R.bad++; return; }
      if (o.k === "end") { R.ended = Number(o.lines) === R.lines && R.want === R.lines; return; }
      R.lines++;
      $("mvOpen").textContent = "Opening " + R.lines + (R.want > 0 ? " of " + R.want : "");
      if (o.k === "note") return note(o);
      var S = STORES.filter(function (x) { return x.k === o.k; })[0];
      if (!S) { R.bad++; return; }       // a kind of thing this version does not know: said, never guessed at
      return Promise.resolve(thing(S, o)).then(null, function () { R.bad++; });
    }
    eachLine(f, one).then(function () {
      if (!R.head) throw new Error("not");
      var bits = [plural(R.added, "thing") + " added"];
      if (R.same) bits.push(R.same + " already here and left as they were");
      if (R.beside) bits.push(R.beside + " came in beside a different one here, named \u201c(moved)\u201d");
      if (R.kept) bits.push(plural(R.kept, "setting") + " already chosen here " + (R.kept === 1 ? "was" : "were") + " kept");
      if (R.bad) bits.push(R.bad + " could not be read or kept");
      say((R.ended ? "Done. " : "THIS FILE IS NOT WHOLE: it stops part way, so some things may be missing. Make the file again at the old address. What it did hold was opened. ") +
        bits.join("; ") + ". Nothing that was here was changed or replaced.", !R.ended || R.bad > 0);
      $("mvAfter").hidden = false;
    }).then(null, function (e) {
      say(e && e.message === "other" ? "That is a QriousArt file, but not a Move my things file. A backup file or a single drawing opens on My timeline: Open a backup file."
        : e && e.message === "not" ? "That is not a Move my things file. Nothing was changed."
        : "The file stopped part way and the rest couldn't be opened. What was opened is kept, and nothing that was here was changed. Try once more: opening it again makes no doubles.", true);
    }).then(function () {
      Object.keys(dbs).forEach(function (k) { dbs[k].then(function (d) { d.close(); }, function () {}); });
      busy = false; $("mvOpen").disabled = false; $("mvOpen").textContent = "Open my file"; $("mvPick").value = ""; paint();
    });
  }
  function say(msg, warn) { var e = $("mvDid"); e.hidden = false; e.textContent = msg; e.classList.toggle("warn", !!warn); }

  document.addEventListener("DOMContentLoaded", function () {
    QA.mountSettings($("settingsBox"));
    var M = QA.MOVED, moved = M.mode === "moved", to = moved ? M.to : "";
    if (moved) {
      $("mvLead").textContent = "QriousArt has moved to " + QA.host(to) + ". Drawings saved in a sketchbook by signing in are already there: sign in again at the new address. " +
        "But a browser keeps what was made on this device under the old address, so those things need carrying across. Two steps.";
      $("mvStep2").hidden = true; $("mvNew").hidden = false;
      $("mvGo").href = to + "/move.html"; $("mvGo").textContent = "Open " + QA.host(to) + " and choose Open my file";
      $("mvSkip").href = to + "/";
    }
    $("mvMake").addEventListener("click", make);
    $("mvOpen").addEventListener("click", function () { $("mvPick").click(); });
    $("mvPick").addEventListener("change", function () { open($("mvPick").files[0]); });
    paint();
  });
})();
