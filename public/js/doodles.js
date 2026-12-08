/* QriousArt doodles: tiny line drawings that become brush stamps, the creature, and (later) stickers.
 *
 * A doodle (format version 1). Add to it, never change the meaning of what is there:
 *   {id, name, brush: true|false (is it in the doodle brush), egg: null | 0..5 (which stage of the egg it is),
 *    lines:[{w: line width, p:[x,y,x,y,...]}]}   drawn in a square 1000 across, whole numbers only.
 * A doodle has no colour of its own: it takes the colour of whatever uses it.
 * A doodles file: {app:"qriousart", kind:"doodles", v:1, doodles:[...]}
 * A doodle that is changed gets a new id, so a drawing that used the old one never changes.
 */
(function () {
  "use strict";
  var QA = window.QA = window.QA || {};
  var DD = QA.doodles = {};

  DD.MAX = 24;            // doodles kept on one device
  DD.MAX_LINES = 60;      // lines in one doodle
  DD.MAX_POINTS = 400;    // points in one line
  DD.EGG = ["The egg, no cracks", "The egg, first crack", "The egg, second crack", "The egg, third crack", "The egg, fourth crack", "Hatched"];

  DD.newId = function () { return "k" + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36); };

  // A tidy copy of one doodle, or null if it is not one.
  DD.clean = function (d) {
    if (!d || !Array.isArray(d.lines)) return null;
    var lines = [];
    for (var i = 0; i < d.lines.length && lines.length < DD.MAX_LINES; i++) {
      var L = d.lines[i], p = L && L.p, out = [];
      if (!Array.isArray(p)) continue;
      for (var j = 0; j + 1 < p.length && out.length < DD.MAX_POINTS * 2; j += 2) {
        var x = Math.round(Number(p[j])), y = Math.round(Number(p[j + 1]));
        if (!isFinite(x) || !isFinite(y)) continue;
        out.push(Math.max(0, Math.min(1000, x)), Math.max(0, Math.min(1000, y)));
      }
      if (out.length >= 2) lines.push({ w: Math.max(8, Math.min(200, Math.round(Number(L.w)) || 40)), p: out });
    }
    if (!lines.length) return null;
    var egg = d.egg == null || d.egg === "" ? null : Math.round(Number(d.egg));
    return {
      id: String(d.id || "").replace(/[^a-z0-9]/gi, "").slice(0, 40) || DD.newId(),
      name: String(d.name == null ? "" : d.name).replace(/\s+/g, " ").trim().slice(0, 40),
      brush: d.brush !== false,
      egg: egg != null && egg >= 0 && egg <= 5 ? egg : null,
      lines: lines
    };
  };
  DD.cleanList = function (list, max) {
    var out = [], seen = {};
    (Array.isArray(list) ? list : []).forEach(function (d) {
      var c = DD.clean(d);
      if (c && !seen[c.id] && out.length < (max || DD.MAX)) { seen[c.id] = true; out.push(c); }
    });
    return out;
  };
  DD.isFile = function (f) { return !!(f && f.app === "qriousart" && f.kind === "doodles" && Array.isArray(f.doodles)); };
  DD.toBlob = function (list) {
    return new Blob([JSON.stringify({ app: "qriousart", kind: "doodles", v: 1, doodles: DD.cleanList(list) })], { type: "application/json" });
  };

  // ---------- my doodles (this device) ----------
  DD.mine = function () {
    try { return DD.cleanList(JSON.parse(localStorage.getItem(window.QA.bookKey("qa-doodles")) || "[]")); } catch (e) { return []; }
  };
  DD.saveMine = function (list) {
    try { localStorage.setItem(window.QA.bookKey("qa-doodles"), JSON.stringify(DD.cleanList(list))); return true; } catch (e) { return false; }
  };

  // ---------- AJ's doodles (the doodles folder) ----------
  var pub = null;
  DD.published = function () {
    if (!pub) {
      pub = fetch("doodles/index.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error("none"); return r.json(); })
        .then(function (j) { return DD.cleanList(j && j.doodles, 60); }, function () { return []; });
    }
    return pub;
  };

  // ---------- starter doodles, made by code, used until someone draws their own ----------
  function ring(cx, cy, r, from, to, n) {
    var p = [];
    for (var i = 0; i <= n; i++) { var a = from + (to - from) * i / n; p.push(Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a))); }
    return p;
  }
  function starter(id, name, lines) { return { id: id, name: name, brush: true, egg: null, lines: lines, starter: true }; }
  DD.starters = (function () {
    var i, a, p, out = [];
    // star
    p = [];
    for (i = 0; i <= 10; i++) { a = -Math.PI / 2 + i * Math.PI / 5; var r = i % 2 ? 190 : 430; p.push(Math.round(500 + r * Math.cos(a)), Math.round(520 + r * Math.sin(a))); }
    out.push(starter("s1star", "Star", [{ w: 44, p: p }]));
    // heart
    p = [];
    for (i = 0; i <= 48; i++) {
      a = i / 48 * Math.PI * 2;
      p.push(Math.round(500 + 25 * 16 * Math.pow(Math.sin(a), 3)), Math.round(470 - 25 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))));
    }
    out.push(starter("s1heart", "Heart", [{ w: 44, p: p }]));
    // spiral
    p = [];
    for (i = 0; i <= 90; i++) { a = i / 90 * Math.PI * 5.5; p.push(Math.round(500 + (30 + 4.2 * i) * Math.cos(a)), Math.round(500 + (30 + 4.2 * i) * Math.sin(a))); }
    out.push(starter("s1spiral", "Spiral", [{ w: 40, p: p }]));
    // smile
    out.push(starter("s1smile", "Smile", [
      { w: 40, p: ring(500, 500, 400, 0, Math.PI * 2, 48) },
      { w: 70, p: [370, 400, 372, 402] }, { w: 70, p: [630, 400, 632, 402] },
      { w: 40, p: ring(500, 500, 230, 0.5, Math.PI - 0.5, 16) }
    ]));
    // leaf
    var top = [], under = [];
    for (i = 0; i <= 24; i++) {
      var t = i / 24, x = 120 + 760 * t, bulge = Math.sin(Math.PI * t) * 250;
      top.push(Math.round(x), Math.round(820 - 640 * t - bulge * 0.75));
      under.push(Math.round(x), Math.round(820 - 640 * t + bulge * 0.75));
    }
    out.push(starter("s1leaf", "Leaf", [{ w: 40, p: top }, { w: 40, p: under }, { w: 28, p: [120, 820, 880, 180] }]));
    return out;
  })();

  // Which doodles the doodle brush can use, in three groups. Mine first, then AJ's, then the starters.
  DD.groups = function () {
    return DD.published().then(function (aj) {
      return [
        { key: "mine", name: "My doodles", list: DD.mine().filter(function (d) { return d.brush; }) },
        { key: "aj", name: "AJ's doodles", list: aj.filter(function (d) { return d.brush; }) },
        { key: "starter", name: "Starter doodles, made by code", list: DD.starters }
      ];
    });
  };

  // A small picture of a doodle on a canvas: paper behind, ink line.
  DD.paint = function (canvas, d, ink, paper) {
    var c = canvas.getContext("2d"), w = canvas.width, h = canvas.height;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, w, h);
    if (paper) { c.fillStyle = paper; c.fillRect(0, 0, w, h); }
    c.strokeStyle = ink || "#2b2b33";
    QA.drawDoodle(c, d, w / 2, h / 2, Math.min(w, h) * 0.9, 0, false);
  };
})();
