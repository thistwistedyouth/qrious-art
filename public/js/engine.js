/* QriousArt engine: papers, brushes, the Painting (layers + undo) and the replay Player.
 *
 * A drawing is a list of steps (the "log"). Nothing is saved as pixels.
 * Stroke step:  {k:"s", tool, color, size, layer, mirror, seed, t, p:[x*10, y*10, pressure 0-255, ms since last point, tilt 0-90, ...]}
 * Other steps:  {k:"undo"} {k:"redo"} {k:"layer+", id} {k:"layer-", id} {k:"clear", layer} {k:"vis", id, on}   (all carry t)
 * Added 7 Dec 2026, the doodle trail: a stroke with tool "trail" also carries d:[doodle ids], and the drawing
 *   carries stamps:{id:{lines:[{w, p:[x,y,...]}]}}, each doodle drawn in a square 1000 across. The doodles a
 *   drawing uses travel inside it, so it replays anywhere. A drawing with no trail strokes has no "stamps".
 * Added 7 Dec 2026, step cards: a drawing may carry steps:[{at, cap}], one for each step, in order. "at" is the
 *   place in the log where the step begins (the first is 0) and "cap" is its caption. No "steps" means none saved.
 *   A drawing made by drawing along with a lesson carries along:{kind:"demo"|"art"|"local", ref, title, step}:
 *   which lesson it follows and the step the learner is on. Neither changes how a drawing replays.
 * Added 8 Dec 2026, Edit on the timeline: an older version kept before an edit is a drawing of its own that
 *   also carries snapOf:{id, at, was}: whose older version it is, when it was kept, and that drawing's
 *   "updated" at the time. It changes nothing about how a drawing replays.
 * Added 8 Dec 2026, the blend tools: a stroke with tool "soften" (the Blender) or "smudge" (Smudge) lays no
 *   colour of its own. It works on what is already on its layer: "soften" rubs it smooth where it is, "smudge"
 *   pushes it along the line. Pressure is how hard it rubs. Its "color" is carried but not used.
 * Added 8 Dec 2026, infinite zoom: a drawing may carry deeper:{box:[x, y, w], doc:{...}}. "box" is the zoom box
 *   on THIS level, in this level's own units (the page being w by h); its height is always w * h / w of the page,
 *   so it is the page's shape. "doc" is the next level: an ordinary drawing in every way (its own log, layers and
 *   clock), with the same w, h and paper as the first level, which may carry its own "deeper". At most
 *   QA.MAX_LEVELS levels. A box is between a tenth and a half of the page across and lies inside the page.
 *   No "deeper" means no zoom, so nothing made before changes. A copy of the site that does not know "deeper"
 *   shows the first level.
 * The same code draws a step in the studio and in a replay, so a replay is always exact.
 */
(function () {
  "use strict";
  var QA = window.QA = window.QA || {};
  var STRIDE = QA.STRIDE = 5;

  QA.SHAPES = {
    landscape: { name: "Wide", w: 1600, h: 1200 },
    portrait: { name: "Tall", w: 1200, h: 1600 },
    square: { name: "Square", w: 1400, h: 1400 }
  };
  QA.PAPERS = {
    white: { name: "White paper", color: "#fbfbf8", grain: 0.05 },
    cream: { name: "Cream sketch paper", color: "#f1e9d6", grain: 0.07 },
    watercolour: { name: "Watercolour paper", color: "#f6f3ea", grain: 0.15 },
    kraft: { name: "Brown kraft paper", color: "#c4a479", grain: 0.10 },
    grey: { name: "Grey toned paper", color: "#9ba1a8", grain: 0.07 },
    black: { name: "Black card", color: "#17171b", grain: 0.07 }
  };
  QA.TOOLS = {
    pencil: { name: "Pencil", min: 1, max: 40, def: 4, alpha: 1, blend: "source-over" },
    ink: { name: "Ink pen", min: 1, max: 40, def: 5, alpha: 1, blend: "source-over" },
    water: { name: "Watercolour", min: 8, max: 160, def: 48, alpha: 0.4, blend: "multiply" },
    eraser: { name: "Rubber", min: 4, max: 160, def: 30, direct: true },
    trail: { name: "Doodle trail", min: 20, max: 300, def: 120, alpha: 1, blend: "source-over" },
    soften: { name: "Blender", min: 6, max: 200, def: 44, direct: true },
    smudge: { name: "Smudge", min: 6, max: 200, def: 44, direct: true }
  };
  // A "direct" tool works straight on its layer (the rubber and the blend tools). The others are drawn on a
  // spare sheet first and laid onto the layer when the stroke ends.
  function isDirect(tool) { var T = QA.TOOLS[tool]; return !!(T && T.direct); }

  // Draws one doodle (lines in a square 1000 across) centred on cx, cy and "size" across.
  // upto: how many of its points to draw, for a doodle that draws itself. Leave it out for all of it.
  QA.drawDoodle = function (ctx, d, cx, cy, size, rot, flip, upto) {
    var k = size / 1000, lines = d && d.lines, budget = upto == null ? Infinity : upto, i, j;
    if (!Array.isArray(lines)) return;
    ctx.save();
    ctx.translate(cx, cy);
    if (rot) ctx.rotate(rot);
    ctx.scale(flip ? -k : k, k);
    ctx.translate(-500, -500);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (i = 0; i < lines.length && budget > 0; i++) {
      var p = lines[i] && lines[i].p;
      if (!Array.isArray(p) || p.length < 2) continue;
      var n = p.length >> 1, m = Math.min(n, Math.ceil(budget));
      ctx.lineWidth = Math.max(8, Math.min(200, Number(lines[i].w) || 40));
      ctx.beginPath(); ctx.moveTo(p[0], p[1]);
      if (m === 1) ctx.lineTo(p[0] + 0.01, p[1]);
      for (j = 1; j < m; j++) ctx.lineTo(p[j * 2], p[j * 2 + 1]);
      ctx.stroke();
      budget -= n;
    }
    ctx.restore();
  };
  QA.doodlePoints = function (d) {
    var n = 0, lines = (d && d.lines) || [];
    for (var i = 0; i < lines.length; i++) if (lines[i] && Array.isArray(lines[i].p)) n += lines[i].p.length >> 1;
    return n;
  };

  // Small seeded random number maker, so a stroke looks the same every time it is drawn.
  function rng(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  QA.rng = rng;

  function makeCanvas(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function freeCanvas(c) { if (c) { c.width = 0; c.height = 0; } }

  var tiles = {};
  function tile(kind) {
    if (tiles[kind]) return tiles[kind];
    var c = makeCanvas(256, 256), x = c.getContext("2d"), img = x.createImageData(256, 256), d = img.data;
    var r = rng(kind === "paper" ? 11 : 23);
    for (var i = 0; i < d.length; i += 4) {
      if (kind === "paper") {
        var v = r() < 0.5 ? 0 : 255;
        d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = Math.floor(r() * 255);
      } else {
        d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = 150 + Math.floor(r() * 105);
      }
    }
    x.putImageData(img, 0, 0);
    return (tiles[kind] = c);
  }

  function paperCanvas(w, h, key) {
    var p = QA.PAPERS[key] || QA.PAPERS.white, c = makeCanvas(w, h), x = c.getContext("2d");
    x.fillStyle = p.color; x.fillRect(0, 0, w, h);
    var pat = x.createPattern(tile("paper"), "repeat");
    x.fillStyle = pat;
    x.globalAlpha = p.grain; x.fillRect(0, 0, w, h);
    x.save(); x.scale(5, 5); x.globalAlpha = p.grain * 0.5; x.fillRect(0, 0, w / 5 + 1, h / 5 + 1); x.restore();
    x.globalAlpha = 1;
    return c;
  }
  function grainCanvas(w, h) {
    var c = makeCanvas(w, h), x = c.getContext("2d");
    x.fillStyle = x.createPattern(tile("grain"), "repeat");
    x.save(); x.scale(3, 3); x.fillRect(0, 0, w / 3 + 1, h / 3 + 1); x.restore();
    return c;
  }

  // A soft round dab, white in the middle and fading to nothing at the rim. The blend tools rub through it.
  var softDab = null;
  function softMask() {
    if (softDab) return softDab;
    var c = makeCanvas(64, 64), x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.45, "rgba(255,255,255,0.85)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return (softDab = c);
  }

  function hexRgb(hex) {
    var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || "");
    return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [40, 40, 50];
  }

  // ---------- one stroke being drawn ----------
  function Stroker(P, op, layer) {
    this.tool = op.tool; this.size = op.size; this.W = P.w; this.mirror = !!op.mirror;
    this.rand = rng(op.seed || 1); this.n = 0; this.carry = 0;
    if (op.tool === "eraser") {
      this.ctx = layer.ctx;
      this.ctx.save();
      this.ctx.globalCompositeOperation = "destination-out";
      this.ctx.globalAlpha = 1; this.ctx.fillStyle = "#000";
    } else if (op.tool === "soften" || op.tool === "smudge") {
      // The blend tools: small spare sheets hold the patch being rubbed. "m" is how many dots across they are.
      this.ctx = layer.ctx; this.src = layer.canvas;
      this.ctx.save();
      this.ctx.setTransform(1, 0, 0, 1, 0, 0);
      this.m = Math.max(8, Math.min(128, Math.ceil(op.size * 1.1)));
      this.work = makeCanvas(this.m, this.m); this.wctx = this.work.getContext("2d");
      this.small = makeCanvas(1, 1); this.sctx = this.small.getContext("2d");
      this.held = [null, null];   // smudge: the patch carried along, and the one for the mirror side
    } else {
      this.ctx = P.bctx;
      this.ctx.setTransform(1, 0, 0, 1, 0, 0);
      this.ctx.globalCompositeOperation = "source-over"; this.ctx.globalAlpha = 1;
      this.ctx.clearRect(0, 0, P.w, P.h);
      this.ctx.fillStyle = op.color;
      if (op.tool === "water") {
        var c = hexRgb(op.color), s = makeCanvas(64, 64), sx = s.getContext("2d");
        var g = sx.createRadialGradient(32, 32, 0, 32, 32, 32), rgb = c[0] + "," + c[1] + "," + c[2];
        g.addColorStop(0, "rgba(" + rgb + ",1)"); g.addColorStop(0.62, "rgba(" + rgb + ",1)");
        g.addColorStop(0.9, "rgba(" + rgb + ",0.35)"); g.addColorStop(1, "rgba(" + rgb + ",0)");
        sx.fillStyle = g; sx.fillRect(0, 0, 64, 64);
        this.sprite = s;
      }
      if (op.tool === "trail") {
        var all = (P.meta && P.meta.stamps) || {}, ids = Array.isArray(op.d) ? op.d : [];
        this.dood = []; this.k = 0;
        for (var di = 0; di < ids.length; di++) if (all[ids[di]] && Array.isArray(all[ids[di]].lines)) this.dood.push(all[ids[di]]);
        this.ctx.strokeStyle = op.color;
      }
    }
  }
  Stroker.prototype.add = function (x, y, pr, tilt) {
    if (this.n === 0) {
      this.carry = this.stamp(x, y, pr, tilt);
      this.lx = x; this.ly = y; this.lp = pr; this.lt = tilt; this.n = 1;
      return;
    }
    var dx = x - this.lx, dy = y - this.ly, d = Math.sqrt(dx * dx + dy * dy);
    if (d <= 0) return;
    var pos = this.carry, guard = 0;
    while (pos <= d && guard++ < 20000) {
      var f = pos / d;
      pos += this.stamp(this.lx + dx * f, this.ly + dy * f, this.lp + (pr - this.lp) * f, this.lt + (tilt - this.lt) * f);
    }
    this.carry = pos - d;
    this.lx = x; this.ly = y; this.lp = pr; this.lt = tilt; this.n++;
  };
  // One rub of a blend tool at x, y, r across and s strong (0 to 1). side is 0, or 1 for the mirror side.
  // What is under the dab becomes: itself, less s of itself, plus s of the patch (through the soft round dab).
  Stroker.prototype.rub = function (x, y, r, s, side) {
    var ctx = this.ctx, w = this.wctx, m = this.m, d = r * 2, mask = softMask();
    w.globalCompositeOperation = "copy"; w.globalAlpha = 1;
    if (this.tool === "soften") {
      // Made small and big again, a patch comes back blurred: that is the blend.
      var n = Math.max(3, Math.min(40, Math.round(d / 5)));
      if (this.small.width !== n) { this.small.width = n; this.small.height = n; }
      this.sctx.globalCompositeOperation = "copy";
      this.sctx.drawImage(this.src, x - r, y - r, d, d, 0, 0, n, n);
      w.drawImage(this.small, 0, 0, n, n, 0, 0, m, m);
    } else {
      var held = this.held[side];
      if (!held) {            // the first touch only picks up what is there
        held = this.held[side] = makeCanvas(m, m);
        held.getContext("2d").drawImage(this.src, x - r, y - r, d, d, 0, 0, m, m);
        return;
      }
      w.drawImage(held, 0, 0);
    }
    w.globalCompositeOperation = "destination-in";
    w.drawImage(mask, 0, 0, 64, 64, 0, 0, m, m);
    ctx.globalAlpha = s;
    ctx.globalCompositeOperation = "destination-out";
    ctx.drawImage(mask, 0, 0, 64, 64, x - r, y - r, d, d);
    ctx.globalCompositeOperation = "lighter";
    ctx.drawImage(this.work, 0, 0, m, m, x - r, y - r, d, d);
    if (this.tool === "smudge") {   // pick up what is here now, to push it on with the next rub
      var h = this.held[side].getContext("2d");
      h.globalCompositeOperation = "copy";
      h.drawImage(this.src, x - r, y - r, d, d, 0, 0, m, m);
    }
  };
  Stroker.prototype.done = function () {
    if (this.work) { freeCanvas(this.work); freeCanvas(this.small); freeCanvas(this.held[0]); freeCanvas(this.held[1]); }
  };
  // Draws one dab and returns how far to move before the next one.
  Stroker.prototype.stamp = function (x, y, pr, tilt) {
    var ctx = this.ctx, r, i, mx = this.W - x;
    switch (this.tool) {
      case "pencil": {
        var lean = tilt > 35 ? 1 + (tilt - 35) / 55 * 2.5 : 1;       // a tilted pencil shades wider and softer
        r = Math.max(0.5, this.size * 0.5 * (0.55 + 0.6 * pr) * lean);
        var dens = (0.22 + 0.78 * pr) / Math.sqrt(lean);
        var n = Math.min(140, Math.max(1, Math.round(r * r * 0.5 + r)));
        var dot = r < 8 ? 1.2 : 1.2 + (r - 8) * 0.07, h = dot / 2;
        for (i = 0; i < n; i++) {
          var a = this.rand() * 6.2832, q = Math.sqrt(this.rand()) * r;
          var ox = Math.cos(a) * q, oy = Math.sin(a) * q;
          ctx.globalAlpha = dens * (0.25 + 0.75 * this.rand());
          ctx.fillRect(x + ox - h, y + oy - h, dot, dot);
          if (this.mirror) ctx.fillRect(mx - ox - h, y + oy - h, dot, dot);
        }
        return Math.max(0.6, r * 0.4);
      }
      case "ink": {
        r = Math.max(0.4, this.size * 0.5 * (0.3 + 0.95 * pr));
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832);
        if (this.mirror) { ctx.moveTo(mx + r, y); ctx.arc(mx, y, r, 0, 6.2832); }
        ctx.fill();
        return Math.max(0.35, r * 0.18);
      }
      case "water": {
        r = this.size * 0.5 * (0.6 + 0.6 * pr) * (0.9 + 0.2 * this.rand());
        ctx.globalAlpha = 0.6;
        ctx.drawImage(this.sprite, x - r, y - r, r * 2, r * 2);
        if (this.mirror) ctx.drawImage(this.sprite, mx - r, y - r, r * 2, r * 2);
        return Math.max(1, r * 0.14);
      }
      case "trail": {
        // One doodle after another along the line, each a little turned, never overlapping.
        if (!this.dood.length) return 1e9;
        var s = this.size * (0.75 + 0.5 * pr), turn = (this.rand() - 0.5) * 0.5, dd = this.dood[this.k++ % this.dood.length];
        QA.drawDoodle(ctx, dd, x, y, s, turn, false);
        if (this.mirror) QA.drawDoodle(ctx, dd, mx, y, s, -turn, true);
        return Math.max(6, s * 1.08);
      }
      case "soften": {
        r = Math.max(2, this.size * 0.5 * (0.7 + 0.4 * pr));
        this.rub(x, y, r, 0.3 + 0.5 * pr, 0);
        if (this.mirror) this.rub(mx, y, r, 0.3 + 0.5 * pr, 1);
        return Math.max(1, r * 0.3);
      }
      case "smudge": {
        r = Math.max(2, this.size * 0.5);
        this.rub(x, y, r, 0.62 + 0.33 * pr, 0);
        if (this.mirror) this.rub(mx, y, r, 0.62 + 0.33 * pr, 1);
        return Math.max(1, r * 0.1);
      }
      default: { // rubber
        r = Math.max(1, this.size * 0.5 * (0.6 + 0.5 * pr));
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832);
        if (this.mirror) { ctx.moveTo(mx + r, y); ctx.arc(mx, y, r, 0, 6.2832); }
        ctx.fill();
        return Math.max(0.5, r * 0.15);
      }
    }
  };

  // ---------- the painting: paper, layers, undo ----------
  var SNAP_EVERY = 16, SNAP_MAX = 6;

  // lite: for the pad stage, where four drawings replay at once. A lite Painting keeps no paper of its own
  // (it is only ever drawn with drawInk) and fewer snapshots, so it needs about half the memory.
  function Painting(meta, lite) {
    this.meta = meta;   // the drawing itself: the doodle trail reads its stamps from here
    this.lite = !!lite;
    this.w = meta.w; this.h = meta.h;
    this.paper = this.lite ? null : paperCanvas(this.w, this.h, meta.paper);
    this.grain = grainCanvas(this.w, this.h);
    this.buffer = makeCanvas(this.w, this.h); this.bctx = this.buffer.getContext("2d");
    this.tmp = makeCanvas(this.w, this.h); this.tctx = this.tmp.getContext("2d");
    this.layers = []; this.snaps = [];
    this.reset();
  }
  Painting.prototype.reset = function () {
    this.layers.forEach(function (l) { freeCanvas(l.canvas); });
    this.snaps.forEach(function (s) { freeCanvas(s.canvas); });
    this.layers = []; this.snaps = []; this.active = []; this.redo = []; this.vis = {}; this.live = null;
    this._addLayer(1);
  };
  Painting.prototype._addLayer = function (id) {
    var c = makeCanvas(this.w, this.h);
    this.layers.push({ id: id, canvas: c, ctx: c.getContext("2d"), n: 0 });
  };
  Painting.prototype.layer = function (id) {
    for (var i = 0; i < this.layers.length; i++) if (this.layers[i].id === id) return this.layers[i];
    return null;
  };
  Painting.prototype.isVisible = function (id) { return this.vis[id] !== false; };

  Painting.prototype._snap = function (layer) {
    if (layer.n === 0 || layer.n % SNAP_EVERY) return;
    for (var i = 0; i < this.snaps.length; i++) if (this.snaps[i].id === layer.id && this.snaps[i].n === layer.n) return;
    var c = makeCanvas(this.w, this.h);
    c.getContext("2d").drawImage(layer.canvas, 0, 0);
    this.snaps.push({ id: layer.id, n: layer.n, canvas: c });
    while (this.snaps.length > (this.lite ? 2 : SNAP_MAX)) freeCanvas(this.snaps.shift().canvas);
  };
  Painting.prototype._dropSnaps = function (id, above) {
    this.snaps = this.snaps.filter(function (s) {
      if (s.id === id && s.n > above) { freeCanvas(s.canvas); return false; }
      return true;
    });
  };

  Painting.prototype._commit = function (op, layer) {
    var T = QA.TOOLS[op.tool] || QA.TOOLS.pencil;
    if (isDirect(op.tool)) { layer.ctx.restore(); return; }
    var b = this.bctx;
    b.globalAlpha = 1;
    if (op.tool === "water") {
      b.globalCompositeOperation = "destination-in";
      b.drawImage(this.grain, 0, 0);
      b.globalCompositeOperation = "source-over";
    }
    layer.ctx.globalAlpha = T.alpha; layer.ctx.globalCompositeOperation = T.blend;
    layer.ctx.drawImage(this.buffer, 0, 0);
    layer.ctx.globalAlpha = 1; layer.ctx.globalCompositeOperation = "source-over";
  };

  // Does what a step says, without touching the undo lists.
  Painting.prototype._do = function (op) {
    var layer, i;
    switch (op.k) {
      case "s":
        layer = this.layer(op.layer);
        if (!layer) return;
        var st = new Stroker(this, op, layer), p = op.p;
        for (i = 0; i + STRIDE <= p.length; i += STRIDE) st.add(p[i] / 10, p[i + 1] / 10, p[i + 2] / 255, p[i + 4]);
        this._commit(op, layer); st.done();
        layer.n++; this._snap(layer);
        break;
      case "clear":
        layer = this.layer(op.layer);
        if (!layer) return;
        layer.ctx.clearRect(0, 0, this.w, this.h);
        layer.n++; this._snap(layer);
        break;
      case "layer+":
        if (!this.layer(op.id)) this._addLayer(op.id);
        break;
      case "layer-":
        for (i = 0; i < this.layers.length; i++) if (this.layers[i].id === op.id) {
          freeCanvas(this.layers[i].canvas); this.layers.splice(i, 1); break;
        }
        this._dropSnaps(op.id, -1);
        break;
    }
  };

  Painting.prototype._rebuildLayer = function (id) {
    var layer = this.layer(id);
    if (!layer) return;
    var ops = this.active.filter(function (o) { return (o.k === "s" || o.k === "clear") && o.layer === id; });
    this._dropSnaps(id, ops.length);
    var best = null;
    this.snaps.forEach(function (s) { if (s.id === id && (!best || s.n > best.n)) best = s; });
    layer.ctx.setTransform(1, 0, 0, 1, 0, 0);
    layer.ctx.globalAlpha = 1; layer.ctx.globalCompositeOperation = "source-over";
    layer.ctx.clearRect(0, 0, this.w, this.h);
    layer.n = 0;
    if (best) { layer.ctx.drawImage(best.canvas, 0, 0); layer.n = best.n; }
    for (var i = layer.n; i < ops.length; i++) this._do(ops[i]);
  };
  Painting.prototype._rebuildAll = function () {
    var act = this.active, redo = this.redo, vis = this.vis;
    this.reset();
    this.active = act; this.redo = redo; this.vis = vis;
    for (var i = 0; i < act.length; i++) this._do(act[i]);
  };

  // Applies a finished step and keeps the undo lists right.
  Painting.prototype.apply = function (op) {
    var o;
    switch (op.k) {
      case "undo":
        if (!this.active.length) return;
        o = this.active.pop(); this.redo.push(o);
        if (o.k === "s" || o.k === "clear") this._rebuildLayer(o.layer); else this._rebuildAll();
        break;
      case "redo":
        if (!this.redo.length) return;
        o = this.redo.pop(); this._do(o); this.active.push(o);
        break;
      case "vis":
        this.vis[op.id] = !!op.on;
        break;
      default:
        this._do(op); this.active.push(op); this.redo.length = 0;
    }
  };

  // A stroke drawn bit by bit (by the pencil in the studio, or by a replay).
  Painting.prototype.beginStroke = function (op) {
    var layer = this.layer(op.layer);
    if (!layer) return false;
    this.live = { op: op, layer: layer, st: new Stroker(this, op, layer) };
    return true;
  };
  Painting.prototype.strokePoint = function (x, y, pr, tilt) {
    if (this.live) this.live.st.add(x, y, pr, tilt || 0);
  };
  Painting.prototype.endStroke = function () {
    var L = this.live;
    if (!L) return;
    this._commit(L.op, L.layer); L.st.done();
    this.live = null;
    L.layer.n++; this._snap(L.layer);
    this.active.push(L.op); this.redo.length = 0;
  };
  Painting.prototype.cancelStroke = function () {
    var L = this.live;
    if (!L) return;
    this.live = null; L.st.done();
    if (isDirect(L.op.tool)) { L.layer.ctx.restore(); this._rebuildLayer(L.layer.id); }
    else this.bctx.clearRect(0, 0, this.w, this.h);
  };

  // Puts the whole picture onto a canvas of the same size.
  Painting.prototype.render = function (ctx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(this.paper, 0, 0);
    var L = this.live;
    for (var i = 0; i < this.layers.length; i++) {
      var layer = this.layers[i];
      if (!this.isVisible(layer.id)) continue;
      if (L && L.layer === layer && !isDirect(L.op.tool)) {
        var T = QA.TOOLS[L.op.tool], t = this.tctx;
        t.globalAlpha = 1; t.globalCompositeOperation = "copy";
        t.drawImage(layer.canvas, 0, 0);
        t.globalAlpha = T.alpha; t.globalCompositeOperation = T.blend;
        t.drawImage(this.buffer, 0, 0);
        ctx.drawImage(this.tmp, 0, 0);
      } else {
        ctx.drawImage(layer.canvas, 0, 0);
      }
    }
  };

  // Lays what was drawn, with no paper, on top of whatever the canvas already shows, at the canvas's own
  // scale, place and strength. A stroke that is still being drawn is included. The pad stage mixes with this.
  Painting.prototype.drawInk = function (ctx) {
    var L = this.live;
    for (var i = 0; i < this.layers.length; i++) {
      var layer = this.layers[i];
      if (!this.isVisible(layer.id)) continue;
      if (L && L.layer === layer && !isDirect(L.op.tool)) {
        var T = QA.TOOLS[L.op.tool], t = this.tctx;
        t.globalAlpha = 1; t.globalCompositeOperation = "copy";
        t.drawImage(layer.canvas, 0, 0);
        t.globalAlpha = T.alpha; t.globalCompositeOperation = T.blend;
        t.drawImage(this.buffer, 0, 0);
        ctx.drawImage(this.tmp, 0, 0);
      } else {
        ctx.drawImage(layer.canvas, 0, 0);
      }
    }
  };
  // The same, on a cleared canvas the size of the drawing. The ghost lines of a lesson are made from this.
  Painting.prototype.renderInk = function (ctx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, this.w, this.h);
    this.drawInk(ctx);
  };
  // Gives back all the memory. The Painting cannot be used afterwards.
  Painting.prototype.free = function () {
    this.layers.forEach(function (l) { freeCanvas(l.canvas); });
    this.snaps.forEach(function (s) { freeCanvas(s.canvas); });
    this.layers = []; this.snaps = []; this.active = []; this.redo = []; this.live = null;
    freeCanvas(this.paper); freeCanvas(this.grain); freeCanvas(this.buffer); freeCanvas(this.tmp);
  };

  QA.Painting = Painting;
  QA.paperCanvas = paperCanvas;   // a sheet of one of the papers, any size (the pad stage uses it)

  QA.newDoc = function (shape, paper, title, prompt) {
    var s = QA.SHAPES[shape] || QA.SHAPES.landscape, now = Date.now();
    return {
      app: "qriousart", v: 1,
      id: "d" + now.toString(36) + Math.floor(Math.random() * 46656).toString(36),
      title: title || "", prompt: prompt || "",
      shape: shape, w: s.w, h: s.h, paper: QA.PAPERS[paper] ? paper : "white",
      created: now, updated: now, nextLayer: 2, log: []
    };
  };

  QA.isDoc = function (d) {
    return !!(d && d.app === "qriousart" && Array.isArray(d.log) && d.w > 0 && d.h > 0 && d.w <= 4000 && d.h <= 4000);
  };

  // Works out when each step happens in a replay, with long pauses kept (up to 10 s) or skipped.
  var KEEP_MAX = 10000, SKIP_GAP = 220;
  QA.timeline = function (log) {
    var out = [], prevEnd = 0, tk = 0, ts = 0, strokes = 0;
    for (var i = 0; i < log.length; i++) {
      var op = log[i], dur = 0;
      if (op.k === "s") {
        for (var j = 3; j < op.p.length; j += STRIDE) dur += op.p[j];
        strokes++;
      }
      var gap = Math.max(0, (op.t || 0) - prevEnd);
      if (i === 0) gap = Math.min(gap, 400);
      tk += Math.min(gap, KEEP_MAX); ts += Math.min(gap, SKIP_GAP);
      out.push({ op: op, tk: tk, ts: ts, dur: dur });
      tk += dur; ts += dur;
      prevEnd = (op.t || 0) + dur;
    }
    return { steps: out, totalKeep: tk, totalSkip: ts, strokes: strokes };
  };

  // Draws the whole thing at once and hands back the Painting.
  QA.renderFinal = function (doc) {
    var P = new Painting(doc);
    for (var i = 0; i < doc.log.length; i++) P.apply(doc.log[i]);
    return P;
  };

  // ---------- replay ----------
  function Player(doc, canvas, opts) {
    opts = opts || {};
    // With no canvas the Player only keeps time and draws nothing itself: whoever made it reads player.P
    // (a lite Painting) and draws it where it likes. The pad stage does this.
    this.doc = doc; this.canvas = canvas || null; this.ctx = null;
    if (canvas) { canvas.width = doc.w; canvas.height = doc.h; this.ctx = canvas.getContext("2d"); }
    this.P = new Painting(doc, !canvas);
    this.tl = QA.timeline(doc.log);
    this.skip = !!opts.skip; this.speed = opts.speed || 1; this.sound = !!opts.sound;
    this.onframe = opts.onframe || null; this.onend = opts.onend || null;
    this._zero();
    this.playing = false; this._raf = 0; this._last = 0;
    this._show();
  }
  Player.prototype._show = function () { if (this.ctx) this.P.render(this.ctx); };
  Player.prototype._zero = function () { this.i = 0; this.clock = 0; this.inStroke = false; this.pi = 0; this.pt = 0; this.ended = false; };
  Player.prototype._key = function () { return this.skip ? "ts" : "tk"; };
  Player.prototype.duration = function () { return this.skip ? this.tl.totalSkip : this.tl.totalKeep; };
  Player.prototype._advance = function (target, quiet) {
    var S = this.tl.steps, key = this._key(), P = this.P;
    while (this.i < S.length) {
      var e = S[this.i], op = e.op;
      if (e[key] > target) break;
      if (op.k === "s") {
        if (!this.inStroke) {
          if (!P.beginStroke(op)) { this.i++; continue; }
          this.inStroke = true; this.pi = 0; this.pt = e[key];
          if (!quiet && this.sound && this.speed <= 4) QA.sound.start(op.tool);
        }
        var p = op.p, moved = 0, lx = 0, ly = 0, first = true;
        while (this.pi < p.length) {
          var nt = this.pt + p[this.pi + 3];
          if (nt > target) break;
          this.pt = nt;
          var x = p[this.pi] / 10, y = p[this.pi + 1] / 10;
          P.strokePoint(x, y, p[this.pi + 2] / 255, p[this.pi + 4]);
          if (!first) moved += Math.abs(x - lx) + Math.abs(y - ly);
          lx = x; ly = y; first = false;
          this.pi += STRIDE;
        }
        if (!quiet && this.sound && this.speed <= 4 && moved > 0) QA.sound.move(moved / 14, 0.7);
        if (this.pi >= p.length) { P.endStroke(); this.inStroke = false; this.i++; }
        else break;
      } else {
        P.apply(op); this.i++;
      }
    }
    this.clock = target;
    if (this.i >= S.length) { this.clock = Math.min(target, this.duration()); this.ended = true; }
  };
  Player.prototype._tick = function (now) {
    if (!this.playing) return;
    var dt = Math.min(250, now - this._last); this._last = now;
    this._advance(this.clock + dt * this.speed);
    this._show();
    if (this.onframe) this.onframe(this);
    if (this.ended) {
      this.playing = false; QA.sound.stop();
      if (this.onend) this.onend(this);
      return;
    }
    var self = this;
    this._raf = requestAnimationFrame(function (t) { self._tick(t); });
  };
  Player.prototype.play = function () {
    if (this.playing) return;
    if (this.ended) this.seek(0);
    this.playing = true; this._last = performance.now();
    var self = this;
    this._raf = requestAnimationFrame(function (t) { self._tick(t); });
  };
  Player.prototype.pause = function () {
    this.playing = false; cancelAnimationFrame(this._raf); QA.sound.stop();
  };
  Player.prototype.seek = function (time) {
    time = Math.max(0, Math.min(time, this.duration()));
    if (time < this.clock || this.ended) { this.P.reset(); this._zero(); }
    this._advance(time, true);
    this._show();
    if (this.onframe) this.onframe(this);
  };
  Player.prototype.setSpeed = function (s) { this.speed = s; if (s > 4) QA.sound.stop(); };
  Player.prototype.setSkip = function (skip) {
    skip = !!skip;
    if (skip === this.skip) return;
    var S = this.tl.steps, oldKey = this._key(), newKey = skip ? "ts" : "tk";
    if (this.i >= S.length) { this.skip = skip; this.clock = this.duration(); return; }
    var e = S[this.i];
    if (this.inStroke) { var off = this.pt - e[oldKey]; this.pt = e[newKey] + off; this.clock = this.pt; }
    else if (this.i > 0) this.clock = S[this.i - 1][newKey] + S[this.i - 1].dur;
    else this.clock = 0;
    this.skip = skip;
  };
  Player.prototype.destroy = function () { this.pause(); this.P.reset(); };

  QA.Player = Player;
})();
