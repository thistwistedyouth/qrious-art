/* QriousArt paper pieces: drawings made on paper, kept as a short run of pictures (a timelapse)
 * with the date, what was used, what was learned, what to change next time, and a voice note.
 *
 * A paper piece (format version 1). Add to it, never change the meaning of what is there:
 *   {app:"qriousart", kind:"paper", v:1, id, title, day:"YYYY-MM-DD", used, learned, change,
 *    created, updated, w, h, from:"video"|"photos", took (ms of filming, 0 for photos),
 *    frames:[picture data URLs, all w x h, in order], voice: null | {type, ms, data: sound data URL}}
 * Added 8 Dec 2026: an older version kept before an edit also carries snapOf:{id, at, was}: whose older
 *   version it is, when it was kept, and that piece's "updated" at the time. A piece without it is an ordinary one.
 * Everything is inside the one file, so a piece can be kept, moved and shown with nothing else.
 */
(function () {
  "use strict";
  var QA = window.QA = window.QA || {};
  var PP = QA.paper = {};

  PP.MAX_FRAMES = 72;      // pictures in one timelapse
  PP.MAX_SIDE = 960;       // longest side of a picture, in pixels
  PP.VOICE_MS = 90000;     // the longest voice note
  PP.TEXT = { title: 80, used: 200, learned: 500, change: 500 };
  PP.PAPER = "#fbfbf8";

  var FRAME_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/;
  var VOICE_RE = /^data:audio\/[a-z0-9.+-]+(;[a-z0-9=.,\- ]+)*;base64,[A-Za-z0-9+\/=]+$/i;
  var DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

  PP.isDay = function (s) { return typeof s === "string" && DAY_RE.test(s) && !isNaN(Date.parse(s + "T12:00:00")); };

  PP.isPiece = function (p) {
    if (!p || p.app !== "qriousart" || p.kind !== "paper" || typeof p.id !== "string") return false;
    if (!(p.w > 0 && p.h > 0 && p.w <= 4000 && p.h <= 4000)) return false;
    if (!Array.isArray(p.frames) || !p.frames.length || p.frames.length > 240) return false;
    for (var i = 0; i < p.frames.length; i++) if (typeof p.frames[i] !== "string" || !FRAME_RE.test(p.frames[i])) return false;
    if (p.voice != null && !(typeof p.voice === "object" && typeof p.voice.data === "string" && VOICE_RE.test(p.voice.data))) return false;
    return true;
  };

  function text(v, max) { return String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, max); }

  // A tidy copy: only the parts a piece is allowed to have, each cut to its limit.
  PP.clean = function (p) {
    var out = {
      app: "qriousart", kind: "paper", v: 1,
      id: String(p.id).replace(/[^a-z0-9]/gi, "").slice(0, 40) || PP.newId(),
      title: text(p.title, PP.TEXT.title), day: PP.isDay(p.day) ? p.day : PP.today(),
      used: text(p.used, PP.TEXT.used), learned: text(p.learned, PP.TEXT.learned), change: text(p.change, PP.TEXT.change),
      created: Number(p.created) || Date.now(), updated: Number(p.updated) || Date.now(),
      w: Math.round(p.w), h: Math.round(p.h), from: p.from === "photos" ? "photos" : "video", took: Math.max(0, Number(p.took) || 0),
      frames: p.frames.slice(),
      voice: p.voice ? { type: text(p.voice.type, 60), ms: Math.max(0, Number(p.voice.ms) || 0), data: p.voice.data } : null
    };
    if (p.snapOf && typeof p.snapOf.id === "string") {
      out.snapOf = { id: p.snapOf.id.replace(/[^a-z0-9]/gi, "").slice(0, 40), at: Number(p.snapOf.at) || 0, was: Number(p.snapOf.was) || 0 };
    }
    return out;
  };

  PP.newId = function () { return "p" + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36); };

  function two(n) { return (n < 10 ? "0" : "") + n; }
  PP.dayOf = function (ts) { var d = new Date(ts); return d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate()); };
  PP.today = function () { return PP.dayOf(Date.now()); };
  PP.dayTime = function (day) { return PP.isDay(day) ? Date.parse(day + "T12:00:00") : 0; };
  PP.fmtDay = function (day) {
    if (!PP.isDay(day)) return "";
    try { return new Date(day + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }); }
    catch (e) { return day; }
  };

  PP.fileName = function (p) { return QA.slug(p.title || "paper-piece") + ".qriouspaper.json"; };
  PP.toBlob = function (p) { return new Blob([JSON.stringify(PP.clean(p))], { type: "application/json" }); };

  // Is this the name of a published paper piece? (letters, numbers, dots, dashes and underscores only)
  PP.okFile = function (name) { return typeof name === "string" && /^[a-z0-9][a-z0-9._-]*\.json$/i.test(name); };

  // ---------- pictures ----------
  PP.loadImage = function (src) {
    return new Promise(function (res, rej) {
      var im = new Image();
      im.onload = function () { res(im); };
      im.onerror = function () { rej(new Error("picture")); };
      im.src = src;
    });
  };
  // Every picture of a piece, ready to draw. One after another, so a tablet is not asked to open 72 at once.
  PP.loadFrames = function (p) {
    var out = [], i = 0;
    function next() {
      if (i >= p.frames.length) return out;
      return PP.loadImage(p.frames[i++]).then(function (im) { out.push(im); return next(); });
    }
    return Promise.resolve().then(next);
  };
  // A small picture for lists, from the last picture of the piece (the finished drawing).
  PP.thumb = function (p) {
    return PP.loadImage(p.frames[p.frames.length - 1]).then(function (im) {
      var w = 360, h = Math.max(1, Math.round(360 * p.h / p.w)), c = document.createElement("canvas");
      c.width = w; c.height = h;
      c.getContext("2d").drawImage(im, 0, 0, w, h);
      var url = c.toDataURL("image/jpeg", 0.8);
      c.width = 0;
      return url;
    });
  };

  // ---------- the timelapse player ----------
  // Shows the pictures one after another, each melting into the next. hold = how long one picture is shown.
  function Flip(canvas, images, opts) {
    opts = opts || {};
    this.canvas = canvas; this.images = images; this.ctx = canvas.getContext("2d");
    canvas.width = opts.w || images[0].naturalWidth; canvas.height = opts.h || images[0].naturalHeight;
    this.hold = opts.hold || 500; this.clock = 0; this.playing = false;
    this.onframe = opts.onframe || null; this.onend = opts.onend || null;
    this.still = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    this._raf = 0; this._last = 0; this._dead = false;
    var self = this;
    this._tick = function () {
      if (!self.playing || self._dead) return;
      var now = Date.now();
      self.clock += Math.min(250, now - self._last); self._last = now;
      if (self.clock >= self.duration()) {
        self.clock = self.duration(); self.playing = false; self.draw();
        if (self.onend) self.onend(self);
        return;
      }
      self.draw();
      self._raf = requestAnimationFrame(self._tick);
    };
    this.draw();
  }
  Flip.prototype.duration = function () { return this.images.length * this.hold; };
  Flip.prototype.draw = function () {
    var n = this.images.length, pos = Math.min(n - 0.0001, this.clock / this.hold), i = Math.floor(pos), f = pos - i;
    var c = this.ctx, w = this.canvas.width, h = this.canvas.height;
    c.globalAlpha = 1;
    c.drawImage(this.images[i], 0, 0, w, h);
    if (!this.still && i + 1 < n && f > 0.55) {
      c.globalAlpha = (f - 0.55) / 0.45;
      c.drawImage(this.images[i + 1], 0, 0, w, h);
      c.globalAlpha = 1;
    }
    if (this.onframe) this.onframe(this);
  };
  Flip.prototype.play = function () {
    if (this.playing || this._dead) return;
    if (this.clock >= this.duration()) this.clock = 0;
    this.playing = true; this._last = Date.now();
    this._raf = requestAnimationFrame(this._tick);
  };
  Flip.prototype.pause = function () { this.playing = false; cancelAnimationFrame(this._raf); };
  Flip.prototype.seek = function (ms) { this.clock = Math.max(0, Math.min(this.duration(), ms)); this.draw(); };
  Flip.prototype.setHold = function (ms) {
    var part = this.clock / this.duration();
    this.hold = ms; this.clock = part * this.duration();
    this.draw();
  };
  Flip.prototype.destroy = function () { this.pause(); this._dead = true; this.images = []; };
  PP.Flip = Flip;

  // ---------- paper pieces saved on this device (their own IndexedDB, apart from the drawings) ----------
  var dbp = null;
  if (window.QA.idbFresh) window.QA.idbFresh(function () { var was = dbp; dbp = null; return was; });   // (js/core.js, the switch `savesafe`)
  function open() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      var rq;
      try { rq = indexedDB.open(window.QA.bookKey("qriousart-paper"), 1); } catch (e) { rej(e); return; }
      rq.onupgradeneeded = function () {
        var db = rq.result;
        if (!db.objectStoreNames.contains("pieces")) db.createObjectStore("pieces", { keyPath: "id" });
        if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "id" });
      };
      rq.onsuccess = function () { res(rq.result); };
      rq.onerror = function () { rej(rq.error); };
    });
    return dbp;
  }
  function tx(names, mode, fn) {
    // A dropped connection is opened afresh and the question asked once more (js/core.js, the switch `calm`).
    return window.QA.idbAgain(open, function () { dbp = null; }, function (db, gone) {
      return new Promise(function (res, rej) {
        var t, out;
        try { t = db.transaction(names, mode); } catch (e) { gone(); rej(e); return; }
        t.oncomplete = function () { res(out); };
        t.onerror = t.onabort = function () { rej(t.error); };
        out = fn(t);
      });
    });
  }
  PP.store = {
    // Saves the piece and a small card about it (for lists, so a list never has to open the big piece).
    save: function (piece) {
      var p = PP.clean(piece);
      return PP.thumb(p).then(function (thumb) {
        var meta = {
          id: p.id, kind: "paper", title: p.title, day: p.day, created: p.created, updated: p.updated, w: p.w, h: p.h,
          used: p.used, learned: p.learned, change: p.change, took: p.took, from: p.from,
          frames: p.frames.length, voice: !!p.voice, thumb: thumb
        };
        if (p.snapOf) meta.snapOf = p.snapOf;
        return tx(["pieces", "meta"], "readwrite", function (t) {
          t.objectStore("pieces").put(p);
          t.objectStore("meta").put(meta);
        }).then(function () { return p; });
      });
    },
    get: function (id) {
      var r;
      return tx(["pieces"], "readonly", function (t) { r = t.objectStore("pieces").get(id); }).then(function () { return r.result || null; });
    },
    // The cards of the pieces on this device. An older version kept before an edit (snapOf) is left out
    // unless withOld is true: only the timeline shows those.
    list: function (withOld) {
      var r;
      return tx(["meta"], "readonly", function (t) { r = t.objectStore("meta").getAll(); }).then(function () {
        return (r.result || []).filter(function (m) { return withOld || !m.snapOf; })
          .sort(function (a, b) { return (b.updated || 0) - (a.updated || 0); });
      });
    },
    // Keeps a copy of a piece as it is now, before it is edited. No second copy if nothing has changed
    // since the last one. Answers true if a copy was made.
    snapshot: function (id) {
      return Promise.all([PP.store.get(id), PP.store.list(true)]).then(function (r) {
        var piece = r[0];
        if (!piece) return false;
        var same = r[1].some(function (m) { return m.snapOf && m.snapOf.id === id && m.snapOf.was === (piece.updated || 0); });
        if (same) return false;
        var copy = PP.clean(piece);
        copy.id = PP.newId();
        copy.snapOf = { id: id, at: Date.now(), was: piece.updated || 0 };
        return PP.store.save(copy).then(function () { return true; });
      });
    },
    remove: function (id) {
      return tx(["pieces", "meta"], "readwrite", function (t) {
        t.objectStore("pieces").delete(id);
        t.objectStore("meta").delete(id);
      });
    }
  };
})();
