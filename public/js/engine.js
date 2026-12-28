/* QriousArt engine: papers, brushes, the Painting (layers + undo) and the replay Player.
 *
 * A drawing is a list of steps (the "log"). Nothing is saved as pixels.
 * Stroke step:  {k:"s", tool, color, size, layer, mirror, seed, t, p:[x*10, y*10, pressure 0-255, ms since last point, tilt 0-90, ...]}
 * Other steps:  {k:"undo"} {k:"redo"} {k:"layer+", id} {k:"layer-", id} {k:"clear", layer} {k:"vis", id, on}   (all carry t)
 *               and, since 20 Dec 2026, {k:"fade", id, a} and {k:"layer+", id, from} (the handy tools, below)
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
 * Added 19 Dec 2026, layer names: a drawing (each level) may carry names:{layer id: text}, 24 letters at most.
 *   A name is a label in the studio's list of layers and nothing else: it changes nothing about how a drawing
 *   replays, and no page shows it. No "names" means none were given.
 * Added 19 Dec 2026, the switch `swift` (speed only, the drawing file and every picture are unchanged): a stroke
 *   remembers the patch of the page it touched. It is laid onto its layer inside that patch only, and the
 *   studio shows only the patches that changed (Painting.paint). Outside its patch a stroke has laid nothing,
 *   so the picture is the same to the dot as when the whole page was gone over every time.
 * Added 20 Dec 2026, the dry set and the paint set (docs/ideas/brushes.md): eight more tools a stroke may name,
 *   "charcoal", "chalk", "crayon", "marker", "airbrush", "drybrush", "splatter" and "neon" (the Glow pen). Each
 *   lays colour as the pencil does, on the spare sheet first. Nothing about the older tools changes. A copy of
 *   the site from before this draws such a stroke as plain round dots.
 * Added 20 Dec 2026, blending with settings: a "soften" or "smudge" stroke may also carry bs (strength, 1 to
 *   100: how much each rub does), bh (hardness, 0 to 100: how crisp the rim of the dab is) and bk (1: keep
 *   edges: when the stroke is done, every dot it rubbed is given back exactly the amount of paint it had, so
 *   the colours have mixed and the outline and the bare paper are as they were). A stroke with any of the three
 *   is rubbed with the strength worked into the dab, which keeps colours true however much a place is rubbed.
 *   A stroke with none of the three is rubbed exactly as it always was: strength from pressure alone, the one
 *   soft dab, the same sums.
 * Added 20 Dec 2026, the handy tools (docs/ideas/handy.md). Each is an addition: a drawing with none of them
 *   is drawn exactly as before, and a copy of the site from before this simply leaves them out.
 *   - A stroke that lays colour may carry a (1 to 99): how strongly it is laid, in hundredths of the tool's
 *     own strength. No "a" (or 100) is full strength, as it always was.
 *   - One more tool a stroke may name, "drip": a wet round line that lets drips run straight down the page.
 *   - {k:"fade", id, a}: layer "id" is shown at a hundredths of its strength (0 to 100) from now on. Like
 *     "vis" it is how a layer is shown, not paint: it is not undone by Undo, and the layer's own picture
 *     does not change. No "fade" step means full strength.
 *   - {k:"layer+", id, from}: the new layer starts as a copy of layer "from" as it is at that moment, and
 *     sits just above it. If there is no layer "from" then, it is a plain new layer on top. Undo takes it away.
 *   - A stroke that lays colour may carry in:1 (colour inside only): it is laid only where its layer already
 *     has paint, and the layer's outline and bare places stay exactly as they were.
 *   A drawing (each level) may also carry locks:{layer id: 1}: the layers the studio has "Colour inside only"
 *   switched on for. Like "names" it is only a setting the studio reads: it changes nothing about a replay.
 * Added 20 Dec 2026, shaping a layer (docs/ideas/shape.md). Additions again: a drawing with none of these steps
 *   is drawn exactly as before, and a copy of the site from before this leaves them out.
 *   - {k:"merge", layer, from, a}: layer "from" is laid onto layer "layer" (a: at that many hundredths of its
 *     strength, 1 to 99; no "a" is full strength), and layer "from" is gone. If there is no layer "from" then,
 *     nothing is laid. Undo brings both layers back as they were.
 *   - {k:"shape", layer, m:[a, b, c, d, e, f]}: the picture on "layer" is moved, resized, turned or flipped:
 *     each dot (x, y) goes to (a x + c y + e, b x + d y + f). What leaves the page is gone.
 *   - {k:"shape", layer, box:[x, y, w, h], w:[18 numbers]}: the picture is bent (warp). The nine grid points of
 *     "box" (its corners, the middles of its sides and its middle, row by row from the top left) go to the
 *     nine points in "w" (x then y, in tenths of a dot), and everything between follows the smooth curve
 *     through them. Only what was inside the box is kept. Worked out dot by dot by this file's own sums.
 *   A "shape" with neither a right "m" nor a right "w" changes nothing. Both steps are undone like a stroke.
 * Added 21 Dec 2026, neat lines and shapes: a straight line, box, oval or triangle is an ORDINARY STROKE whose
 *   points the studio set out along the shape. It may carry sh:[kind, x0, y0, x1, y1] (1 line, 2 box, 3 oval,
 *   4 triangle; the ends of the drag, in tenths of a dot): a note only. Nothing reads it or draws by it.
 * Added 21 Dec 2026, areas (docs/ideas/areas.md). Additions again: a drawing with none of these is drawn exactly
 *   as before, and a copy of the site from before this leaves a "fill" out and lays an "ar" stroke whole.
 *   - A drawing (each level) may carry areas:{number: {b:[x, y, w, h], r:[...]}}: parts of the page. b: the
 *     area's box in whole dots. r: its rows from the top, each a count of runs and then, for each run, how far
 *     it starts after the run before (or after the box's left side) and how long it is. The areas a drawing
 *     uses travel inside it, found once by the studio, so a replay never has to find one again.
 *   - A stroke that lays colour, and the rubber, may carry ar (an area's number): it is laid only inside that
 *     area. With ao:1 as well, only outside it. If there is no such area the stroke is laid whole.
 *   - {k:"fill", layer, color, ar, ao, a, tool, in, g, c2}: the area "ar" (with ao:1 everything but it; with
 *     no "ar" the whole page) takes the colour, laid the way a stroke of "tool" is laid ("a", "in" and the
 *     paper's bite as for a stroke; no tool: plain). g:[kind, x0, y0, x1, y1] makes it a fade (kind 1 along
 *     the line from the first point to the second, kind 2 outwards from the first point as far as the second;
 *     tenths of a dot), from the colour to nothing, or to the colour c2. Undone like a stroke. A "fill" whose
 *     area is not there, or with no right colour, lays nothing. With tool "eraser" the area is rubbed out
 *     instead (a fade rubs out less and less), and its colour is not used.
 *   - A stroke or a fill whose colour is laid plainly (not watercolour, and not "in") may carry un:1: it is
 *     laid UNDER what its layer already has, so a fill meets the edge of a line without covering it.
 *   - A neat shape's note "sh" may name four more kinds: 5 star, 6 heart, 7 arrow, 8 curved line. A "fill"
 *     made from a neat shape carries the same note. Still a note only.
 * Added 21 Dec 2026, earlier moments (the switch `moments`): a drawing may carry moments:[{at, n}]: at is a
 *   time, n is how many steps each level had then, the first level first. It is a note and nothing else: it
 *   changes nothing about how a drawing replays and no page shows it to anyone else. My timeline can make a
 *   COPY of the drawing as it was at a moment (each level's steps up to n); the drawing itself is never cut.
 *   No "moments" means none were noted.
 * Added 24 Dec 2026, the order of the layers (the switch `layerdrag`). An addition again: a drawing without this
 *   step draws as before, and a copy of the site from before this passes the step over (the layers then stay
 *   in the order they were made).
 *   - {k:"order", ids:[layer ids, the bottom one first]}: the layers are stacked in that order from now on. A
 *     layer not named stays above the named ones, in the order it had; a name with no layer is passed over.
 *     No layer's own picture changes, only which lies over which. Undone like a stroke: Undo puts the stack
 *     back as it was. A new layer still goes on top, and a copy just above the layer it was made from.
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
    smudge: { name: "Smudge", min: 6, max: 200, def: 44, direct: true },
    // The dry set and the paint set (20 Dec 2026). set: which group of the studio's Brushes tray it is in.
    // tooth: how coarse the paper's tooth is when the stroke is laid down (the bigger, the coarser); none: smooth.
    charcoal: { name: "Charcoal", min: 4, max: 140, def: 34, alpha: 0.94, blend: "source-over", set: "dry", tooth: 2.2 },
    chalk: { name: "Chalk", min: 4, max: 140, def: 30, alpha: 0.9, blend: "source-over", set: "dry", tooth: 3.4 },
    crayon: { name: "Crayon", min: 3, max: 90, def: 18, alpha: 0.92, blend: "source-over", set: "dry", tooth: 4 },
    marker: { name: "Marker", min: 4, max: 120, def: 28, alpha: 0.62, blend: "source-over", set: "dry" },
    airbrush: { name: "Airbrush", min: 2, max: 300, def: 110, alpha: 1, blend: "source-over", set: "paint" },
    drybrush: { name: "Dry brush", min: 8, max: 200, def: 60, alpha: 0.95, blend: "source-over", set: "paint" },
    splatter: { name: "Splatter", min: 10, max: 240, def: 90, alpha: 0.96, blend: "source-over", set: "paint" },
    neon: { name: "Glow pen", min: 2, max: 60, def: 10, alpha: 1, blend: "source-over", set: "paint" },
    drip: { name: "Drip", min: 4, max: 80, def: 16, alpha: 0.96, blend: "source-over", set: "paint" }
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
    var r = rng(kind === "paper" ? 11 : kind === "tooth" ? 37 : 23);
    for (var i = 0; i < d.length; i += 4) {
      if (kind === "paper") {
        var v = r() < 0.5 ? 0 : 255;
        d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = Math.floor(r() * 255);
      } else if (kind === "tooth") {
        // The paper's tooth for the dry set: mostly it takes the stick, with hollows the stick skips over.
        d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = r() < 0.3 ? 40 + Math.floor(r() * 100) : 190 + Math.floor(r() * 66);
      } else {
        d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = 150 + Math.floor(r() * 105);
      }
    }
    x.putImageData(img, 0, 0);
    return (tiles[kind] = c);
  }

  // The tooth, as coarse as a stick asks (each grain `scale` dots across), worked out here dot by dot so it is
  // the same on every device and is laid without any stretching.
  var teeth = {};
  function toothTile(scale) {
    if (teeth[scale]) return teeth[scale];
    var src = tile("tooth").getContext("2d").getImageData(0, 0, 256, 256).data;
    var c = makeCanvas(256, 256), x = c.getContext("2d"), img = x.createImageData(256, 256), d = img.data, px, py;
    for (py = 0; py < 256; py++) for (px = 0; px < 256; px++) {
      var fx = px / scale, fy = py / scale, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
      var a = src[(y0 * 256 + x0) * 4 + 3], b = src[(y0 * 256 + x0 + 1) * 4 + 3], e = src[((y0 + 1) * 256 + x0) * 4 + 3], f = src[((y0 + 1) * 256 + x0 + 1) * 4 + 3];
      d[(py * 256 + px) * 4 + 3] = Math.round((a * (1 - tx) + b * tx) * (1 - ty) + (e * (1 - tx) + f * tx) * ty);
    }
    x.putImageData(img, 0, 0);
    return (teeth[scale] = c);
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

  // The same dab with a rim as crisp as asked (blending with settings): hard is 0 (very soft) to 100 (crisp).
  var hardDabs = {};
  function hardMask(hard) {
    var k = Math.max(0, Math.min(100, Math.round(Number(hard) || 0)));
    if (hardDabs[k]) return hardDabs[k];
    var c = makeCanvas(64, 64), x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32), inner = 0.04 + 0.9 * k / 100;
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(inner, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return (hardDabs[k] = c);
  }
  // A round dab of one colour, 64 across, fading as the stops say: [[where 0 to 1, how strong 0 to 1], ...].
  function fadeDab(rgb, stops) {
    var c = makeCanvas(64, 64), x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + "," + stops[i][1] + ")");
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return c;
  }
  // A round dab of loose specks, for the dry set. cell: how big a speck is (in the 64 across); hole: the share
  // of specks left out; edge: how far out the dab stays full before it fades (0 to 1). rand makes every choice,
  // so the same stroke makes the same dab.
  function speckDab(rgb, rand, cell, hole, edge) {
    var c = makeCanvas(64, 64), x = c.getContext("2d"), img = x.createImageData(64, 64), d = img.data, cx, cy, px, py;
    for (cy = 0; cy < 64; cy += cell) for (cx = 0; cx < 64; cx += cell) {
      var dx = cx + cell / 2 - 32, dy = cy + cell / 2 - 32, q = Math.sqrt(dx * dx + dy * dy) / 32;
      var a = q >= 1 ? 0 : q <= edge ? 1 : (1 - q) / (1 - edge);
      a = rand() < hole ? 0 : a * (0.45 + 0.55 * rand());
      var v = Math.round(a * 255);
      if (!v) continue;
      for (py = cy; py < cy + cell && py < 64; py++) for (px = cx; px < cx + cell && px < 64; px++) {
        var o = (py * 64 + px) * 4;
        d[o] = rgb[0]; d[o + 1] = rgb[1]; d[o + 2] = rgb[2]; d[o + 3] = v;
      }
    }
    x.putImageData(img, 0, 0);
    return c;
  }
  // The numbers of the three sticks: w0 + w1 * pressure is how wide, a0 + a1 * pressure how strong, step how
  // far to the next dab (in dab widths), then the dab's specks (cell, hole, edge).
  var STICKS = {
    charcoal: { w0: 0.6, w1: 0.55, a0: 0.3, a1: 0.65, step: 0.1, cell: 2, hole: 0.14, edge: 0.3 },
    chalk: { w0: 0.75, w1: 0.35, a0: 0.4, a1: 0.5, step: 0.22, cell: 3, hole: 0.42, edge: 0.8 },
    crayon: { w0: 0.7, w1: 0.4, a0: 0.4, a1: 0.6, step: 0.14, cell: 2, hole: 0.34, edge: 0.7 }
  };

  function hexRgb(hex) {
    var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || "");
    return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [40, 40, 50];
  }

  // ---------- the patch a stroke touches (19 Dec 2026, the switch `swift`) ----------
  // A box is [left, top, right, bottom] in dots; an empty one has right less than left. A stroke keeps one for
  // its own side and one for the mirror side, so a mirrored stroke far from the middle is two small patches.
  var SWIFT = !QA.isOn || QA.isOn("swift"), PAD = 3, REV = 0;
  function emptyBox() { return [1e9, 1e9, -1e9, -1e9]; }
  function grow(b, x, y, e) {
    if (x - e < b[0]) b[0] = x - e;
    if (y - e < b[1]) b[1] = y - e;
    if (x + e > b[2]) b[2] = x + e;
    if (y + e > b[3]) b[3] = y + e;
  }
  // Turns one or two boxes into patches [x, y, w, h] in whole dots, inside the page, a little wider than the
  // boxes (soft edges), and never overlapping: two that meet become one. whole: the whole page, if anything.
  function patches(a, b, W, H, whole) {
    var out = [];
    [a, b].forEach(function (q) {
      if (!q || q[2] < q[0]) return;
      if (whole) { if (!out.length) out.push([0, 0, W, H]); return; }
      var x0 = Math.max(0, Math.floor(q[0]) - PAD), y0 = Math.max(0, Math.floor(q[1]) - PAD);
      var x1 = Math.min(W, Math.ceil(q[2]) + PAD), y1 = Math.min(H, Math.ceil(q[3]) + PAD);
      if (x1 > x0 && y1 > y0) out.push([x0, y0, x1 - x0, y1 - y0]);
    });
    if (out.length === 2) {
      var m = out[0], n = out[1];
      if (m[0] < n[0] + n[2] && n[0] < m[0] + m[2] && m[1] < n[1] + n[3] && n[1] < m[1] + m[3]) {
        var l = Math.min(m[0], n[0]), t = Math.min(m[1], n[1]);
        out = [[l, t, Math.max(m[0] + m[2], n[0] + n[2]) - l, Math.max(m[1] + m[3], n[1] + n[3]) - t]];
      }
    }
    return out;
  }
  function clipTo(ctx, r) { ctx.beginPath(); ctx.rect(r[0], r[1], r[2], r[3]); ctx.clip(); }

  // ---------- one stroke being drawn ----------
  function Stroker(P, op, layer) {
    this.tool = op.tool; this.size = op.size; this.W = P.w; this.H = P.h; this.mirror = !!op.mirror;
    this.rand = rng(op.seed || 1); this.n = 0; this.carry = 0;
    // box: everything this stroke has touched. now: what it has touched since the picture was last shown.
    // The doodle trail is not measured: its patch is the whole page, as it always was.
    this.box = emptyBox(); this.boxM = emptyBox(); this.now = emptyBox(); this.nowM = emptyBox();
    this.whole = !SWIFT || op.tool === "trail";
    if (op.tool === "eraser" && !P._mask(op)) {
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
      // Blending with settings (20 Dec 2026): strength, hardness, keep edges. None of them: as it always was.
      this.bs = typeof op.bs === "number" && op.bs > 0 ? Math.min(100, op.bs) / 100 : 0;
      this.mask = typeof op.bh === "number" ? hardMask(op.bh) : softMask();
      this.keep = op.bk === 1;
      var withSet = this.bs > 0 || typeof op.bh === "number" || this.keep;
      // With settings, the strength is worked into the dab itself, and what a rub takes away and what it lays
      // back go through that very same dab, dot for dot. Laid like this the sums come out exact, so paint that
      // is rubbed a great deal is no longer worn thin or dulled. (Strokes with no settings: as before.)
      if (withSet) { this.cut = makeCanvas(this.m, this.m); this.cctx = this.cut.getContext("2d"); }
      // Keep edges: the layer as it is now is put by on the spare sheet, and the second spare sheet takes a
      // mark wherever the stroke rubs (a blend tool uses neither). When the stroke is done, every dot it rubbed
      // is given back exactly the amount of paint it had (_keepEdges), and no other dot is touched.
      if (this.keep) {
        P.bctx.globalAlpha = 1; P.bctx.globalCompositeOperation = "copy";
        P.bctx.drawImage(layer.canvas, 0, 0);
        P.bctx.globalCompositeOperation = "source-over";
        this.mctx = P.tctx;
        this.mctx.setTransform(1, 0, 0, 1, 0, 0);
        this.mctx.globalAlpha = 1; this.mctx.globalCompositeOperation = "source-over"; this.mctx.fillStyle = "#000";
        this.mctx.clearRect(0, 0, P.w, P.h);
      }
    } else {
      this.ctx = P.bctx;
      this.ctx.setTransform(1, 0, 0, 1, 0, 0);
      this.ctx.globalCompositeOperation = "source-over"; this.ctx.globalAlpha = 1;
      this.ctx.clearRect(0, 0, P.w, P.h);
      this.ctx.fillStyle = op.tool === "eraser" ? "#000" : op.color;
      if (op.tool === "water") {
        var c = hexRgb(op.color), s = makeCanvas(64, 64), sx = s.getContext("2d");
        var g = sx.createRadialGradient(32, 32, 0, 32, 32, 32), rgb = c[0] + "," + c[1] + "," + c[2];
        g.addColorStop(0, "rgba(" + rgb + ",1)"); g.addColorStop(0.62, "rgba(" + rgb + ",1)");
        g.addColorStop(0.9, "rgba(" + rgb + ",0.35)"); g.addColorStop(1, "rgba(" + rgb + ",0)");
        sx.fillStyle = g; sx.fillRect(0, 0, 64, 64);
        this.sprite = s;
      }
      // The dry set and the paint set (20 Dec 2026).
      var K = STICKS[op.tool], col;
      if (K) { this.K = K; this.sprite = speckDab(hexRgb(op.color), this.rand, K.cell, K.hole, K.edge); }
      if (op.tool === "airbrush") this.sprite = fadeDab(hexRgb(op.color), [[0, 1], [0.3, 0.55], [0.6, 0.18], [1, 0]]);
      if (op.tool === "neon") {
        // The line itself is the colour made pale; behind it lies a halo of the colour.
        col = hexRgb(op.color);
        this.halo = fadeDab(col, [[0, 0.9], [0.25, 0.5], [0.6, 0.14], [1, 0]]);
        this.sprite = fadeDab([Math.round(col[0] + (255 - col[0]) * 0.78), Math.round(col[1] + (255 - col[1]) * 0.78), Math.round(col[2] + (255 - col[2]) * 0.78)],
          [[0, 1], [0.55, 1], [1, 0]]);
      }
      if (op.tool === "drybrush") {
        // Its bristles, from one side of the brush to the other: where each sits, how much paint it holds,
        // how readily it runs dry, and how many dabs it is skipping now.
        var nb = Math.max(6, Math.min(48, Math.round(op.size / 2.5)));
        this.bris = [];
        for (var bi = 0; bi < nb; bi++) {
          var at = nb === 1 ? 0 : bi / (nb - 1) * 2 - 1;
          this.bris.push({ o: at + (this.rand() - 0.5) * 0.6 / nb, ink: 0.35 + 0.65 * this.rand(), dry: 0.004 + 0.016 * this.rand() * (0.5 + Math.abs(at)), gap: 0 });
        }
        this.ux = this.tx = 1; this.uy = this.ty = 0;   // the way the brush is going, and the way it is turning to
      }
      // The drip brush: the drips that are still running, how many there have been, and how far the line
      // has gone since it last let one go.
      if (op.tool === "drip") { this.drips = []; this.dripN = 0; this.wet = 0; }
      if (op.tool === "trail") {
        var all = (P.meta && P.meta.stamps) || {}, ids = Array.isArray(op.d) ? op.d : [];
        this.dood = []; this.k = 0;
        for (var di = 0; di < ids.length; di++) if (all[ids[di]] && Array.isArray(all[ids[di]].lines)) this.dood.push(all[ids[di]]);
        this.ctx.strokeStyle = op.color;
      }
    }
  }
  // One dab at x, y reaches e dots each way.
  Stroker.prototype.touch = function (x, y, e) {
    grow(this.box, x, y, e); grow(this.now, x, y, e);
    if (this.mirror) { var mx = this.W - x; grow(this.boxM, mx, y, e); grow(this.nowM, mx, y, e); }
  };
  // The patches of the whole stroke, and of what is new since this was last asked.
  Stroker.prototype.rects = function () { return patches(this.box, this.mirror ? this.boxM : null, this.W, this.H, this.whole); };
  Stroker.prototype.fresh = function () {
    var r = patches(this.now, this.mirror ? this.nowM : null, this.W, this.H, this.whole);
    this.now = emptyBox(); this.nowM = emptyBox();
    return r;
  };
  Stroker.prototype.add = function (x, y, pr, tilt) {
    if (this.n === 0) {
      // A dry brush waits to see which way it is going before its first dab (end() lays it for a tap).
      if (this.bris) { this.first = [x, y, pr, tilt]; this.carry = 0; }
      else this.carry = this.stamp(x, y, pr, tilt);
      this.lx = x; this.ly = y; this.lp = pr; this.lt = tilt; this.n = 1;
      return;
    }
    var dx = x - this.lx, dy = y - this.ly, d = Math.sqrt(dx * dx + dy * dy);
    if (d <= 0) return;
    if (this.bris) {
      this.tx = dx / d; this.ty = dy / d;
      if (this.first) { this.first = null; this.ux = this.tx; this.uy = this.ty; }
      // Going back the way it came, a flat brush does not spin round: it is the same brush, pulled the other way.
      else if (this.tx * this.ux + this.ty * this.uy < 0) { this.tx = -this.tx; this.ty = -this.ty; }
    }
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
    var ctx = this.ctx, w = this.wctx, m = this.m, d = r * 2, mask = this.mask;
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
    if (this.keep) { var k = this.mctx; k.beginPath(); k.arc(x, y, r + 1, 0, 6.2832); k.fill(); }
    if (this.cut) {
      // With settings. The dab is made as strong as this rub, the patch is cut through it, and then the layer
      // gives up exactly what the dab covers and takes the patch in its place. Nothing is laid half see-through,
      // which is the step where a browser's sums round the colours a little dull each time.
      var cx = this.cctx;
      cx.globalCompositeOperation = "copy"; cx.globalAlpha = s;
      cx.drawImage(mask, 0, 0, 64, 64, 0, 0, m, m);
      w.globalCompositeOperation = "destination-in";
      w.drawImage(this.cut, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "destination-out";
      ctx.drawImage(this.cut, 0, 0, m, m, x - r, y - r, d, d);
      ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(this.work, 0, 0, m, m, x - r, y - r, d, d);
    } else {
      w.globalCompositeOperation = "destination-in";
      w.drawImage(mask, 0, 0, 64, 64, 0, 0, m, m);
      ctx.globalAlpha = s;
      ctx.globalCompositeOperation = "destination-out";
      ctx.drawImage(mask, 0, 0, 64, 64, x - r, y - r, d, d);
      ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(this.work, 0, 0, m, m, x - r, y - r, d, d);
    }
    if (this.tool === "smudge") {   // pick up what is here now, to push it on with the next rub
      var h = this.held[side].getContext("2d");
      h.globalCompositeOperation = "copy";
      h.drawImage(this.src, x - r, y - r, d, d, 0, 0, m, m);
    }
  };
  // The end of the line, before it is laid on the layer: a dry brush that was only tapped leaves its one dab.
  Stroker.prototype.end = function () {
    if (this.first) { var f = this.first; this.first = null; this.stamp(f[0], f[1], f[2], f[3]); }
    if (this.drips && this.drips.length) this.run(1e9);
  };
  // The drip brush: every drip still running goes d further down the page (the mirror side too). A drip is
  // widest where it leaves the line, thins as it runs, and swells into a drop at its end.
  Stroker.prototype.run = function (d) {
    var ctx = this.ctx, D = this.drips, keep = [], i, k, to, at, rw, rb, mx;
    ctx.globalAlpha = 1;
    ctx.beginPath();
    for (i = 0; i < D.length; i++) {
      k = D[i]; to = Math.min(k.len, k.at + d); mx = this.W - k.x; rb = Math.max(0.7, k.w * k.bead);
      this.touch(k.x, k.y + k.at, rb + 1); this.touch(k.x, k.y + to, rb + 1);
      for (at = k.at; at < to; at += Math.max(0.4, rw * 0.35)) {
        rw = Math.max(0.5, k.w * (1 - 0.6 * at / k.len), rb * (1 - (k.len - at) / (rb * 2.6)));
        ctx.moveTo(k.x + rw, k.y + at); ctx.arc(k.x, k.y + at, rw, 0, 6.2832);
        if (this.mirror) { ctx.moveTo(mx + rw, k.y + at); ctx.arc(mx, k.y + at, rw, 0, 6.2832); }
      }
      k.at = to;
      if (to < k.len) { keep.push(k); continue; }
      rw = rb;
      this.touch(k.x, k.y + k.len, rw + 1);
      ctx.moveTo(k.x + rw, k.y + k.len); ctx.arc(k.x, k.y + k.len, rw, 0, 6.2832);
      if (this.mirror) { ctx.moveTo(mx + rw, k.y + k.len); ctx.arc(mx, k.y + k.len, rw, 0, 6.2832); }
    }
    ctx.fill();
    this.drips = keep;
  };
  Stroker.prototype.done = function () {
    if (this.work) { freeCanvas(this.work); freeCanvas(this.small); freeCanvas(this.held[0]); freeCanvas(this.held[1]); freeCanvas(this.cut); }
    if (this.K || this.halo || this.tool === "airbrush") { freeCanvas(this.sprite); freeCanvas(this.halo); }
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
        this.touch(x, y, r + dot);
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
        this.touch(x, y, r);
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832);
        if (this.mirror) { ctx.moveTo(mx + r, y); ctx.arc(mx, y, r, 0, 6.2832); }
        ctx.fill();
        return Math.max(0.35, r * 0.18);
      }
      case "water": {
        r = this.size * 0.5 * (0.6 + 0.6 * pr) * (0.9 + 0.2 * this.rand());
        this.touch(x, y, r);
        ctx.globalAlpha = 0.6;
        ctx.drawImage(this.sprite, x - r, y - r, r * 2, r * 2);
        if (this.mirror) ctx.drawImage(this.sprite, mx - r, y - r, r * 2, r * 2);
        return Math.max(1, r * 0.14);
      }
      case "trail": {
        // One doodle after another along the line, each a little turned, never overlapping.
        if (!this.dood.length) return 1e9;
        var s = this.size * (0.75 + 0.5 * pr), turn = (this.rand() - 0.5) * 0.5, dd = this.dood[this.k++ % this.dood.length];
        this.touch(x, y, s);
        QA.drawDoodle(ctx, dd, x, y, s, turn, false);
        if (this.mirror) QA.drawDoodle(ctx, dd, mx, y, s, -turn, true);
        return Math.max(6, s * 1.08);
      }
      case "soften": {
        r = Math.max(2, this.size * 0.5 * (0.7 + 0.4 * pr));
        this.touch(x, y, this.keep ? r + 2 : r);
        var so = this.bs ? Math.min(0.98, (0.06 + 0.9 * this.bs) * (0.55 + 0.45 * pr)) : 0.3 + 0.5 * pr;
        this.rub(x, y, r, so, 0);
        if (this.mirror) this.rub(mx, y, r, so, 1);
        return Math.max(1, r * 0.3);
      }
      case "smudge": {
        r = Math.max(2, this.size * 0.5);
        this.touch(x, y, this.keep ? r + 2 : r);
        var sm = this.bs ? Math.min(0.985, (0.25 + 0.74 * this.bs) * (0.85 + 0.15 * pr)) : 0.62 + 0.33 * pr;
        this.rub(x, y, r, sm, 0);
        if (this.mirror) this.rub(mx, y, r, sm, 1);
        return Math.max(1, r * 0.1);
      }
      case "charcoal": case "chalk": case "crayon": {
        // A dab of loose specks, turned a quarter, a half or three quarters each time so no pattern shows.
        var K = this.K, side = this.tool === "charcoal" && tilt > 35 ? 1 + (tilt - 35) / 55 * 1.5 : 1;   // the side of the stick
        r = Math.max(1, this.size * 0.5 * (K.w0 + K.w1 * pr) * side);
        this.touch(x, y, r + 1);
        var qt = Math.floor(this.rand() * 4), co = qt === 0 ? 1 : qt === 2 ? -1 : 0, si = qt === 1 ? 1 : qt === 3 ? -1 : 0;
        ctx.globalAlpha = (K.a0 + K.a1 * pr) / Math.sqrt(side);
        ctx.setTransform(co, si, -si, co, x, y);
        ctx.drawImage(this.sprite, -r, -r, r * 2, r * 2);
        if (this.mirror) { ctx.setTransform(-co, si, si, co, mx, y); ctx.drawImage(this.sprite, -r, -r, r * 2, r * 2); }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        return Math.max(0.8, r * 2 * K.step);
      }
      case "marker": {
        // A flat tip held at a slant: a bar across the line. Solid on the spare sheet, so one stroke is even.
        r = Math.max(1, this.size * 0.5);
        var hh = Math.max(0.8, r * 0.28 * (0.8 + 0.4 * pr)), ux = 0.7071 * r, vy = 0.7071 * hh;
        this.touch(x, y, r + hh);
        ctx.beginPath();
        ctx.moveTo(x - ux - vy, y + ux - vy); ctx.lineTo(x + ux - vy, y - ux - vy); ctx.lineTo(x + ux + vy, y - ux + vy); ctx.lineTo(x - ux + vy, y + ux + vy);
        ctx.closePath();
        if (this.mirror) {
          // (the corners go round the same way as the first bar's, so where the two cross is filled, not cut out)
          ctx.moveTo(mx + ux - vy, y + ux + vy); ctx.lineTo(mx - ux - vy, y - ux + vy); ctx.lineTo(mx - ux + vy, y - ux - vy); ctx.lineTo(mx + ux + vy, y + ux - vy);
          ctx.closePath();
        }
        ctx.fill();
        return Math.max(0.5, hh * 0.35);
      }
      case "airbrush": {
        // Since 20 Dec 2026 the airbrush goes down to 2 (AJ asked for a smaller one); the floor of 1 only reaches
        // sizes under 5, which no older drawing has (the airbrush started at 10), so older drawings replay as before.
        r = Math.max(1, this.size * 0.5 * (0.8 + 0.4 * pr));
        this.touch(x, y, r);
        ctx.globalAlpha = 0.03 + 0.13 * pr;
        ctx.drawImage(this.sprite, x - r, y - r, r * 2, r * 2);
        if (this.mirror) ctx.drawImage(this.sprite, mx - r, y - r, r * 2, r * 2);
        return Math.max(1, r * 0.12);
      }
      case "drybrush": {
        // Each bristle leaves its own streak across the way the brush is going, and now and then runs dry.
        var B = this.bris;
        r = Math.max(2, this.size * 0.5 * (0.7 + 0.5 * pr));
        var bw = Math.max(1.2, 2 * r / B.length * 1.1), hb = bw / 2, gone = Math.max(0.6, bw * 0.3);   // small steps: a streak, not a row of ticks
        // The brush turns smoothly towards the way the line is going, so its bristles do not jump at a bend.
        this.ux += (this.tx - this.ux) * 0.2; this.uy += (this.ty - this.uy) * 0.2;
        var ul = Math.sqrt(this.ux * this.ux + this.uy * this.uy) || 1, pxn = -this.uy / ul, pyn = this.ux / ul;
        this.touch(x, y, r + bw);
        for (i = 0; i < B.length; i++) {
          var br = B[i];
          if (br.gap > 0) { br.gap--; continue; }
          if (this.rand() < br.dry) { br.gap = 6 + Math.floor(this.rand() * 40); continue; }
          var bx = pxn * br.o * r, by = pyn * br.o * r;
          ctx.globalAlpha = br.ink * (0.16 + 0.3 * pr);
          ctx.fillRect(x + bx - hb, y + by - hb, bw, bw);
          if (this.mirror) ctx.fillRect(mx - bx - hb, y + by - hb, bw, bw);
        }
        return gone;
      }
      case "splatter": {
        // Drops flung around the line: most small and near, a few big or far.
        var reach = this.size * (0.6 + 0.9 * pr), big = this.size * 0.07, drops = 1 + Math.floor(this.rand() * 2);
        this.touch(x, y, reach + big * 1.8 + 1);
        ctx.beginPath();
        for (i = 0; i < drops; i++) {
          var sa = this.rand() * 6.2832, sq = this.rand(), dr = Math.max(0.6, big * (0.15 + this.rand() * this.rand() * 1.6));
          var sx2 = Math.cos(sa) * sq * sq * reach, sy2 = Math.sin(sa) * sq * sq * reach;
          ctx.moveTo(x + sx2 + dr, y + sy2); ctx.arc(x + sx2, y + sy2, dr, 0, 6.2832);
          if (this.mirror) { ctx.moveTo(mx - sx2 + dr, y + sy2); ctx.arc(mx - sx2, y + sy2, dr, 0, 6.2832); }
        }
        ctx.fill();
        return Math.max(3, this.size * 0.22);
      }
      case "drip": {
        // A wet round line. Now and then, more often when it is pressed hard, it lets a drip go, and every
        // drip runs a little further with each dab. The ones still running when the pen lifts run to their ends.
        r = Math.max(0.6, this.size * 0.5 * (0.45 + 0.75 * pr));
        var gone = Math.max(0.35, r * 0.18), luck = this.rand();
        this.touch(x, y, r);
        ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832);
        if (this.mirror) { ctx.moveTo(mx + r, y); ctx.arc(mx, y, r, 0, 6.2832); }
        ctx.fill();
        this.wet += gone;
        var apart = Math.max(r, 7);    // thin lines do not drip any closer together than thick ones
        if (this.dripN < 60 && (this.n === 0 ? luck < 0.75 : this.wet > apart * 2.4 && luck < gone / (apart * 4.5) * (0.4 + 1.6 * pr))) {
          var dw = Math.max(0.6, r * (0.3 + 0.28 * this.rand())), far = this.rand();
          this.drips.push({ x: x + (this.rand() - 0.5) * r * 0.9, y: y, w: dw, at: 0,
            len: Math.max(r * 3, this.size * (1.2 + 9 * far * far) * (0.45 + 0.85 * pr)), bead: 1.15 + 0.5 * this.rand() });
          this.dripN++; this.wet = 0;
        }
        if (this.drips.length) this.run(gone * 1.6);
        return gone;
      }
      case "neon": {
        // The halo goes behind whatever this stroke has already laid, so it never dulls the bright line.
        r = Math.max(1, this.size * 0.5 * (0.55 + 0.6 * pr));
        var hr = r * 3.2;
        this.touch(x, y, hr);
        ctx.globalCompositeOperation = "destination-over"; ctx.globalAlpha = 0.16;
        ctx.drawImage(this.halo, x - hr, y - hr, hr * 2, hr * 2);
        if (this.mirror) ctx.drawImage(this.halo, mx - hr, y - hr, hr * 2, hr * 2);
        ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
        ctx.drawImage(this.sprite, x - r, y - r, r * 2, r * 2);
        if (this.mirror) ctx.drawImage(this.sprite, mx - r, y - r, r * 2, r * 2);
        return Math.max(0.5, r * 0.2);
      }
      default: { // rubber
        r = Math.max(1, this.size * 0.5 * (0.6 + 0.5 * pr));
        this.touch(x, y, r);
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832);
        if (this.mirror) { ctx.moveTo(mx + r, y); ctx.arc(mx, y, r, 0, 6.2832); }
        ctx.fill();
        return Math.max(0.5, r * 0.15);
      }
    }
  };

  // ---------- the painting: paper, layers, undo ----------
  var SNAP_EVERY = 16, SNAP_MAX = 6;
  // How strongly a stroke's colour is laid: the tool's own strength, less if the stroke carries "a".
  function laidAlpha(op, T) { return typeof op.a === "number" && op.a >= 1 && op.a < 100 ? T.alpha * op.a / 100 : T.alpha; }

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
    this.pose = null;   // the studio's look at a layer being moved or bent (below, _lay): never part of the drawing
    this.reset();
  }
  Painting.prototype.reset = function () {
    this._dropPark();
    this.layers.forEach(function (l) { freeCanvas(l.canvas); });
    this.snaps.forEach(function (s) { freeCanvas(s.canvas); });
    this.layers = []; this.snaps = []; this.active = []; this.redo = []; this.vis = {}; this.fade = {}; this.live = null;
    this._chg = "all";
    this._addLayer(1);
  };
  // src: the layer this one starts as a copy of (20 Dec 2026). It goes just above it. A picture of how it
  // starts is kept with the undo pictures (n: 0), so an undo on it does not have to make that again.
  Painting.prototype._addLayer = function (id, src) {
    var c = makeCanvas(this.w, this.h);
    // rev: a number that changes every time the layer's picture does (the studio keeps a picture only of a layer that changed).
    var layer = { id: id, canvas: c, ctx: c.getContext("2d"), n: 0, rev: ++REV };
    if (!src) { this.layers.push(layer); return; }
    this.layers.splice(this.layers.indexOf(src) + 1, 0, layer);
    layer.ctx.drawImage(src.canvas, 0, 0);
    this._keepBase(layer);
  };
  Painting.prototype._keepBase = function (layer) {
    var c = makeCanvas(this.w, this.h);
    c.getContext("2d").drawImage(layer.canvas, 0, 0);
    this.snaps.push({ id: layer.id, n: 0, canvas: c });
    this._pinAt(layer.id, 0);
    this._trimSnaps();
  };
  // Held pictures (21 Dec 2026, speed only). Two pictures kept for Undo cost far more than a layer's own strokes
  // to make again: how a layer stood just after another was merged into it, and how a copy began. Either could
  // be let go like any other, and then one Undo drew the merged layers again from their first stroke, twice over
  // for each copy-and-merge (43 seconds, measured; the whole drawing takes 7). So the newest such picture of
  // each layer is held (pin) and is not let go to make room. n: which one, -1 for none.
  Painting.prototype._pinAt = function (id, n) {
    for (var i = 0; i < this.snaps.length; i++) if (this.snaps[i].id === id) this.snaps[i].pin = this.snaps[i].n === n;
  };
  // How strongly a layer is shown, 0 to 100.
  Painting.prototype.strength = function (id) {
    var a = this.fade[id];
    return typeof a === "number" && a >= 0 && a < 100 ? a : 100;
  };
  Painting.prototype.layer = function (id) {
    for (var i = 0; i < this.layers.length; i++) if (this.layers[i].id === id) return this.layers[i];
    return null;
  };
  Painting.prototype.isVisible = function (id) { return this.vis[id] !== false; };

  // always: whatever the count. Just before a shape or a merge (so Undo of it is at once), and just after a
  // merge whose layer was not kept aside (so an undo soon after need not make the merged layer again).
  Painting.prototype._snap = function (layer, always) {
    if (layer.n === 0 || (!always && layer.n % SNAP_EVERY)) return;
    for (var i = 0; i < this.snaps.length; i++) if (this.snaps[i].id === layer.id && this.snaps[i].n === layer.n) return;
    var c = makeCanvas(this.w, this.h);
    c.getContext("2d").drawImage(layer.canvas, 0, 0);
    this.snaps.push({ id: layer.id, n: layer.n, canvas: c });
    this._trimSnaps();
  };
  Painting.prototype._trimSnaps = function () {
    var max = this.snapMax > 0 ? this.snapMax : this.lite ? 2 : SNAP_MAX;
    var S = this.snaps, pins = 0, i, j;
    for (i = 0; i < S.length; i++) if (S[i].pin) pins++;
    // A held picture is never let go here, and there is always room beside them for some that are not held.
    if (pins) max = Math.max(max, pins + (max >= SNAP_MAX ? 3 : 1));
    while (S.length > max) {
      i = -1;
      if (!SWIFT) { for (i = 0; S[i].pin; i++) {} }
      else {
        // First those of a layer merged away and only kept aside (all but its newest). Then the oldest of the
        // layer that has the most, so every layer keeps one and an undo on it does not draw all of it again.
        var k = this.park ? this.park.layer.id : 0, mine = 0, count = {}, most = 0;
        for (j = S.length - 1; k && j >= 0; j--) if (S[j].id === k && !S[j].pin && mine++) i = j;
        if (i < 0) {
          for (j = 0; j < S.length; j++) if (!S[j].pin) { count[S[j].id] = (count[S[j].id] || 0) + 1; most = Math.max(most, count[S[j].id]); }
          for (i = 0; i < S.length; i++) if (!S[i].pin && count[S[i].id] === most) break;
        }
      }
      freeCanvas(S.splice(i, 1)[0].canvas);
    }
  };
  Painting.prototype._dropSnaps = function (id, above) {
    this.snaps = this.snaps.filter(function (s) {
      if (s.id === id && s.n > above) { freeCanvas(s.canvas); return false; }
      return true;
    });
  };

  // Lays a finished stroke onto its layer. The very same steps as ever, each held to the patches the stroke
  // touched (st.rects()): the spare sheet is empty outside them, so nothing outside them could change.
  Painting.prototype._commit = function (op, layer, st) {
    var T = QA.TOOLS[op.tool] || QA.TOOLS.pencil;
    st.end();
    layer.rev = ++REV;
    if (this._direct(op)) { layer.ctx.restore(); if (st.keep) this._keepEdges(layer, st.rects()); return; }
    var b = this.bctx, R = st.rects(), i, x = layer.ctx, t = this.tctx, al = laidAlpha(op, T), inside = op.in === 1;
    var M = this._mask(op);     // kept to an area (21 Dec 2026): the spare sheet is cut to it before it is laid
    for (i = 0; i < R.length; i++) {
      b.save(); clipTo(b, R[i]);
      b.globalAlpha = 1;
      if (op.tool === "water") {
        b.globalCompositeOperation = "destination-in";
        b.drawImage(this.grain, 0, 0);
        b.globalCompositeOperation = "source-over";
      } else if (T.tooth) {
        // The dry set: the paper's tooth bites out of the stroke, coarser or finer for each stick.
        b.globalCompositeOperation = "destination-in";
        if (!this._tooth) this._tooth = {};
        b.fillStyle = this._tooth[T.tooth] || (this._tooth[T.tooth] = b.createPattern(toothTile(T.tooth), "repeat"));
        b.fillRect(0, 0, this.w, this.h);
        b.globalCompositeOperation = "source-over";
      }
      b.restore();
      if (M) cutTo(b, R[i], M, op.ao === 1);
      x.save(); clipTo(x, R[i]);
      if (op.tool === "eraser") {
        // The rubber kept to an area: what it drew on the spare sheet is rubbed out of the layer.
        x.globalAlpha = 1; x.globalCompositeOperation = "destination-out";
        x.drawImage(this.buffer, 0, 0);
      } else if (inside && T.blend !== "source-over") {
        // Colour inside only, for watercolour: the layer with the stroke laid on it the usual way is made up
        // on the second spare sheet, and that goes onto the layer only where the layer has paint.
        t.save(); clipTo(t, R[i]);
        t.globalAlpha = 1; t.globalCompositeOperation = "source-over";
        t.clearRect(R[i][0], R[i][1], R[i][2], R[i][3]);
        t.drawImage(layer.canvas, 0, 0);
        t.globalAlpha = al; t.globalCompositeOperation = T.blend;
        t.drawImage(this.buffer, 0, 0);
        t.restore();
        x.globalAlpha = 1; x.globalCompositeOperation = "source-atop";
        x.drawImage(this.tmp, 0, 0);
      } else {
        // Colour inside only: laid "atop", which is only where the layer has paint, and as much as it has.
        x.globalAlpha = al; x.globalCompositeOperation = inside ? "source-atop" : T.blend;
        if (!inside && under(op, T)) x.globalCompositeOperation = "destination-over";
        x.drawImage(this.buffer, 0, 0);
      }
      x.restore();
    }
    b.globalAlpha = 1; b.globalCompositeOperation = "source-over";
    x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
    if (inside) { t.globalAlpha = 1; t.globalCompositeOperation = "source-over"; }
  };

  // Keep edges, at the end of a blend stroke. The layer as it was is on the spare sheet, and the second spare
  // sheet is marked wherever the stroke rubbed. The blended colours are laid over themselves until they are
  // solid, cut to the marks, and laid onto the layer as it was: only where it had paint, and only as much as
  // it had. So the colours have mixed, and the outline, the bare paper and how thin the paint is are exactly
  // as they were. A dot the stroke never rubbed is not changed at all.
  Painting.prototype._keepEdges = function (layer, R) {
    var x = layer.ctx, b = this.bctx, i, n;
    for (i = 0; i < R.length; i++) {
      x.save(); clipTo(x, R[i]);
      x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
      for (n = 0; n < 7; n++) x.drawImage(layer.canvas, 0, 0);
      x.globalCompositeOperation = "destination-in";
      x.drawImage(this.tmp, 0, 0);
      x.restore();
      b.save(); clipTo(b, R[i]);
      b.globalAlpha = 1; b.globalCompositeOperation = "source-atop";
      b.drawImage(layer.canvas, 0, 0);
      b.restore();
      x.save(); clipTo(x, R[i]);
      x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
      x.clearRect(R[i][0], R[i][1], R[i][2], R[i][3]);
      x.drawImage(this.buffer, 0, 0);
      x.restore();
    }
    b.globalAlpha = 1; b.globalCompositeOperation = "source-over";
    b.clearRect(0, 0, this.w, this.h);
  };

  // ---------- areas (21 Dec 2026, docs/ideas/areas.md) ----------
  // The sheet of an area (the top of this file): its box and one dot more all round, solid where the area is,
  // with a soft rim: each dot is as solid as the share of itself and its eight neighbours that are in the
  // area. This file's own sums, so it is the same on every device. null: not a right area.
  var RIM = [0, 28, 57, 85, 113, 142, 170, 198, 227, 255];
  function areaSheet(A, W, H) {
    var b = A && A.b, r = A && A.r, i;
    if (!numbers(b, 4) || !Array.isArray(r) || r.length > 4e6) return null;
    for (i = 0; i < 4; i++) if (b[i] !== Math.floor(b[i])) return null;
    if (b[0] < 0 || b[1] < 0 || b[2] < 1 || b[3] < 1 || b[0] + b[2] > W || b[1] + b[3] > H) return null;
    var w = b[2] + 2, h = b[3] + 2, n = w * h, on = new Uint8Array(n), k = 0, x, y, m, j, len, at;
    for (y = 0; y < b[3]; y++) {
      m = r[k++]; x = 0;
      if (!(m >= 0)) return null;
      for (j = 0; j < m; j++) {
        x += r[k++]; len = r[k++];
        if (!(x >= 0 && len >= 1 && x + len <= b[2]) || x !== Math.floor(x) || len !== Math.floor(len)) return null;
        at = (y + 1) * w + 1 + x;
        on.fill(1, at, at + len); x += len;
      }
    }
    // The dots round the edge of the sheet are never in the area, so a row's neighbours never run into the next row.
    var s = new Uint8Array(n), c = makeCanvas(w, h), cx = c.getContext("2d"), img = cx.createImageData(w, h), d = img.data;
    for (i = 1; i < n - 1; i++) s[i] = on[i - 1] + on[i] + on[i + 1];
    for (i = 0; i < n; i++) d[i * 4 + 3] = RIM[s[i] + (i >= w ? s[i - w] : 0) + (i + w < n ? s[i + w] : 0)];
    cx.putImageData(img, 0, 0);
    return { canvas: c, x: b[0] - 1, y: b[1] - 1, w: w, h: h };
  }
  // The sheet of the area a step names, or null (no "ar", no such area, or not a right one).
  Painting.prototype._mask = function (op) {
    if (typeof op.ar !== "number") return null;
    var all = this.meta && this.meta.areas, A = all && typeof all === "object" ? all[op.ar] : null;
    var K = this._masks || (this._masks = []), i, m;
    if (!A) return null;
    for (i = 0; i < K.length; i++) if (K[i].A === A) {
      m = K[i];
      if (i) { K.splice(i, 1); K.unshift(m); }
      return m.M;
    }
    m = { A: A, M: areaSheet(A, this.w, this.h) };
    K.unshift(m);
    while (K.length > 2) { i = K.pop(); if (i.M) freeCanvas(i.M.canvas); }
    return m.M;
  };
  // Cuts what a sheet holds inside the patch r to the area M (out: to everything but the area).
  function cutTo(ctx, r, M, out) {
    var x1 = r[0] + r[2], y1 = r[1] + r[3], mx1 = M.x + M.w, my1 = M.y + M.h;
    ctx.save(); clipTo(ctx, r);
    ctx.globalAlpha = 1;
    if (!out) {
      // Outside the area's box nothing stays.
      if (M.y > r[1]) ctx.clearRect(r[0], r[1], r[2], M.y - r[1]);
      if (my1 < y1) ctx.clearRect(r[0], my1, r[2], y1 - my1);
      if (M.x > r[0]) ctx.clearRect(r[0], r[1], M.x - r[0], r[3]);
      if (mx1 < x1) ctx.clearRect(mx1, r[1], x1 - mx1, r[3]);
    }
    ctx.beginPath(); ctx.rect(M.x, M.y, M.w, M.h); ctx.clip();
    ctx.globalCompositeOperation = out ? "destination-out" : "destination-in";
    ctx.drawImage(M.canvas, M.x, M.y);
    ctx.restore();
  }
  // un:1, laid UNDER what the layer already has. Only for colour laid plainly (not watercolour, not "in").
  function under(op, T) { return op.un === 1 && T.blend === "source-over"; }
  // The area's sheet, for the studio to show it: { canvas, x, y, w, h }, or null.
  Painting.prototype.areaSheet = function (id) { return this._mask({ ar: id }); };
  // The rubber kept to an area is drawn on the spare sheet first, like a stroke of colour, so it is not "direct".
  Painting.prototype._direct = function (op) { return isDirect(op.tool) && !(op.tool === "eraser" && this._mask(op)); };
  // Does what a "fill" step says: the colour (or the fade) is put on the spare sheet, and that is laid onto the
  // layer by the very code that lays a stroke (_commit): cut to the area, the paper's bite, "a" and "in".
  var HEX = /^#[0-9a-f]{6}$/i;
  Painting.prototype._fill = function (op, layer) {
    var M = this._mask(op), W = this.w, H = this.h, b = this.bctx, out = op.ao === 1, q = op.g, T = QA.TOOLS[op.tool], r, g, c;
    var rub = op.tool === "eraser", col = rub ? "#000000" : op.color;
    if (!HEX.test(col || "") || (!M && (typeof op.ar === "number" || out || rub))) return;
    r = M && !out ? [Math.max(0, M.x), Math.max(0, M.y), 0, 0] : [0, 0, W, H];
    if (M && !out) { r[2] = Math.min(W, M.x + M.w) - r[0]; r[3] = Math.min(H, M.y + M.h) - r[1]; }
    b.save(); b.setTransform(1, 0, 0, 1, 0, 0); clipTo(b, r);
    b.globalAlpha = 1; b.globalCompositeOperation = "copy";
    b.fillStyle = col;
    if (numbers(q, 5) && (q[0] === 1 || q[0] === 2) && (q[1] !== q[3] || q[2] !== q[4])) {
      q = q.map(function (v) { return Math.max(-20000, Math.min(20000, v)) / 10; });
      g = op.g[0] === 1 ? b.createLinearGradient(q[1], q[2], q[3], q[4])
        : b.createRadialGradient(q[1], q[2], 0, q[1], q[2], Math.sqrt((q[3] - q[1]) * (q[3] - q[1]) + (q[4] - q[2]) * (q[4] - q[2])));
      c = hexRgb(col);
      g.addColorStop(0, col);
      g.addColorStop(1, !rub && HEX.test(op.c2 || "") ? op.c2 : "rgba(" + c[0] + "," + c[1] + "," + c[2] + ",0)");
      b.fillStyle = g;
    }
    b.fillRect(r[0], r[1], r[2], r[3]);
    b.restore();
    this._commit({ tool: rub ? "eraser" : T && T.blend && op.tool !== "trail" ? op.tool : "ink", a: op.a, in: op.in, un: op.un, ar: op.ar, ao: op.ao },
      layer, { end: function () {}, rects: function () { return [r]; } });
    b.clearRect(r[0], r[1], r[2], r[3]);
  };

  // Draws one whole stroke onto a layer.
  Painting.prototype._stroke = function (op, layer) {
    var st = new Stroker(this, op, layer), p = op.p;
    for (var i = 0; i + STRIDE <= p.length; i += STRIDE) st.add(p[i] / 10, p[i + 1] / 10, p[i + 2] / 255, p[i + 4]);
    this._commit(op, layer, st); st.done();
  };
  // Does what a step says, without touching the undo lists.
  Painting.prototype._do = function (op) {
    var layer, i, src;
    switch (op.k) {
      case "s":
        layer = this.layer(op.layer);
        if (!layer) return;
        this._stroke(op, layer);
        layer.n++; this._snap(layer);
        break;
      case "clear":
        layer = this.layer(op.layer);
        if (!layer) return;
        layer.ctx.clearRect(0, 0, this.w, this.h);
        layer.rev = ++REV;
        this._pinAt(layer.id, -1);        // wiped: it is bare from here, so no earlier picture needs holding
        layer.n++; this._snap(layer);
        break;
      case "layer+":
        if (!this.layer(op.id)) this._addLayer(op.id, typeof op.from === "number" ? this.layer(op.from) : null);
        break;
      case "layer-":
        for (i = 0; i < this.layers.length; i++) if (this.layers[i].id === op.id) {
          freeCanvas(this.layers[i].canvas); this.layers.splice(i, 1); break;
        }
        this._dropSnaps(op.id, -1);
        break;
      case "order":
        this._reorder(op.ids);
        break;
      case "fill":
        layer = this.layer(op.layer);
        if (!layer) return;
        this._fill(op, layer);
        layer.n++; this._snap(layer);
        break;
      case "shape":
        layer = this.layer(op.layer);
        if (!layer) return;
        this._snap(layer, true);          // a picture of it as it is now, so that Undo of this step is at once
        this._shape(op, layer);
        layer.n++; this._snap(layer);
        break;
      case "merge":
        layer = this.layer(op.layer);
        if (!layer) return;
        this._snap(layer, true);          // as it is now, so that Undo of the merge is at once
        src = this.layer(op.from);
        if (src && src !== layer) {
          this._mergeOn(layer, src.canvas, op);
          // The layer that goes is kept aside as it is (one page of memory, and only the latest), so that an
          // Undo of this merge can put it straight back (_unmerge). A lite Painting keeps nothing aside.
          this._dropPark();
          i = this.layers.indexOf(src);
          this.layers.splice(i, 1);
          if (this.lite) { freeCanvas(src.canvas); this._dropSnaps(src.id, -1); }
          else { this.park = { op: op, layer: src, at: i }; this._pinAt(src.id, -1); }
        }
        layer.rev = ++REV;
        // A picture after it, held (_pinAt): an Undo of anything drawn here later starts from it.
        layer.n++; this._snap(layer, true); this._pinAt(layer.id, layer.n);
        break;
    }
  };

  // ---------- the order of the layers (24 Dec 2026, the step "order") ----------
  // A stack of layer ids, bottom first, put in the order "want" asks for. The ids that are named and there come
  // first, in that order; any layer not named stays above them, in the order it had. Names of layers that are
  // not there, and a name given twice, are passed over.
  function ordered(ids, want) {
    var out = [], i;
    if (!Array.isArray(want)) return ids.slice();
    for (i = 0; i < want.length; i++) if (ids.indexOf(want[i]) >= 0 && out.indexOf(want[i]) < 0) out.push(want[i]);
    for (i = 0; i < ids.length; i++) if (out.indexOf(ids[i]) < 0) out.push(ids[i]);
    return out;
  }
  // The stack the steps of an undo list leave, bottom first, with nothing drawn: the very rules of _do.
  function orderOf(act) {
    var ids = [1], i, o, at;
    for (i = 0; i < act.length; i++) {
      o = act[i];
      if (o.k === "layer+") {
        if (ids.indexOf(o.id) < 0) {
          at = typeof o.from === "number" ? ids.indexOf(o.from) : -1;
          if (at < 0) ids.push(o.id); else ids.splice(at + 1, 0, o.id);
        }
      } else if (o.k === "layer-") {
        at = ids.indexOf(o.id);
        if (at >= 0) ids.splice(at, 1);
      } else if (o.k === "merge") {
        at = ids.indexOf(o.from);
        if (at >= 0 && o.from !== o.layer && ids.indexOf(o.layer) >= 0) ids.splice(at, 1);
      } else if (o.k === "order") ids = ordered(ids, o.ids);
    }
    return ids;
  }
  // No layer's own picture changes: only which lies over which.
  Painting.prototype._reorder = function (want) {
    var by = {}, L = this.layers;
    L.forEach(function (l) { by[l.id] = l; });
    this.layers = ordered(L.map(function (l) { return l.id; }), want).map(function (id) { return by[id]; });
  };
  // Undo of an "order" step: the stack goes back to what the steps still standing leave. Nothing is drawn again.
  // (If the stack worked out does not hold the very layers that are there, everything is drawn again instead.)
  Painting.prototype._unorder = function () {
    var ids = orderOf(this.active), self = this;
    if (ids.length !== this.layers.length || !ids.every(function (id) { return self.layer(id); })) { this._rebuildAll(); return; }
    this._reorder(ids);
  };

  // ---------- shaping a layer (20 Dec 2026, docs/ideas/shape.md) ----------
  function onLayer(o) { return o.k === "s" || o.k === "clear" || o.k === "shape" || o.k === "merge" || o.k === "fill"; }
  Painting.prototype._dropPark = function () {
    var k = this.park;
    this.park = null;
    if (k) { freeCanvas(k.layer.canvas); this._dropSnaps(k.layer.id, -1); }
  };
  // A sheet that is not one of the drawing's layers, to make a picture on and throw away.
  Painting.prototype._spare = function () {
    var c = makeCanvas(this.w, this.h);
    return { id: 0, canvas: c, ctx: c.getContext("2d"), n: 0, rev: 0 };
  };
  // Lays a whole picture onto a layer, as strongly as the merge step says.
  Painting.prototype._mergeOn = function (layer, canvas, op) {
    var x = layer.ctx;
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = "source-over";
    x.globalAlpha = typeof op.a === "number" && op.a >= 1 && op.a < 100 ? op.a / 100 : 1;
    x.drawImage(canvas, 0, 0);
    x.restore();
    layer.rev = ++REV;
  };
  // A merge done again when the layer that was merged in is long gone (a layer being made again from its
  // steps): that layer's picture as it was at step "upto" of the undo list is made on a spare sheet first.
  Painting.prototype._remerge = function (layer, op, upto) {
    var k = this.park, s;
    if (k && k.op === op) this._mergeOn(layer, k.layer.canvas, op);   // still kept aside, exactly as it was merged
    else {
      s = this._spare();
      if (op.from !== op.layer && this._derive(s, op.from, upto)) this._mergeOn(layer, s.canvas, op);
      freeCanvas(s.canvas);
    }
    layer.rev = ++REV;
  };
  // Undo of a merge, the quick way: the layer that went was kept aside as it was, so it is put back where it
  // sat, and only the layer it was laid onto is made again. (Without it the whole drawing is drawn again.)
  Painting.prototype._unmerge = function (op) {
    var k = this.park;
    if (!k || k.op !== op || !this.layer(op.layer) || this.layer(op.from)) return false;
    this.park = null;
    this.layers.splice(Math.min(k.at, this.layers.length), 0, k.layer);
    k.layer.rev = ++REV;
    this._hold(k.layer.id);
    this._rebuildLayer(op.layer);
    return true;
  };
  function numbers(a, n) {
    if (!Array.isArray(a) || a.length !== n) return false;
    for (var i = 0; i < n; i++) if (typeof a[i] !== "number" || !isFinite(a[i])) return false;
    return true;
  }
  function warpOk(op) { return numbers(op.box, 4) && numbers(op.w, 18) && op.box[2] >= 1 && op.box[3] >= 1 && op.box[2] <= 16000 && op.box[3] <= 16000; }
  function warpPts(op) { return op.w.map(function (v) { return Math.max(-20000, Math.min(20000, v / 10)); }); }
  // Does what a "shape" step says to a layer's picture.
  Painting.prototype._shape = function (op, layer) {
    var m = op.m, x = layer.ctx, t = this.tctx, W = this.w, H = this.h;
    layer.rev = ++REV;
    if (numbers(m, 6)) {
      // Move, resize, turn, flip: the picture is put by on the second spare sheet and drawn back through m.
      t.setTransform(1, 0, 0, 1, 0, 0);
      t.globalAlpha = 1; t.globalCompositeOperation = "copy";
      t.drawImage(layer.canvas, 0, 0);
      t.globalCompositeOperation = "source-over";
      x.save();
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
      x.clearRect(0, 0, W, H);
      x.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]);
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
      x.drawImage(this.tmp, 0, 0);
      x.restore();
      return;
    }
    if (!warpOk(op)) return;
    // Warp: the dots inside the box are read, bent by this file's own sums (below) and written back.
    var b = op.box, mesh = warpMesh(b, warpPts(op), 1), D = null;
    var sx = Math.max(0, Math.floor(b[0])), sy = Math.max(0, Math.floor(b[1]));
    var sx1 = Math.min(W, Math.ceil(b[0] + b[2])), sy1 = Math.min(H, Math.ceil(b[1] + b[3]));
    var dx = Math.max(0, Math.floor(mesh.x0)), dy = Math.max(0, Math.floor(mesh.y0));
    var dx1 = Math.min(W, Math.ceil(mesh.x1) + 1), dy1 = Math.min(H, Math.ceil(mesh.y1) + 1);
    if (sx1 > sx && sy1 > sy && dx1 > dx && dy1 > dy) {
      var S = x.getImageData(sx, sy, sx1 - sx, sy1 - sy);
      D = x.createImageData(dx1 - dx, dy1 - dy);
      warpDraw(mesh, b, 1, S.data, S.width, S.height, sx, sy, D.data, D.width, D.height, dx, dy);
    }
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.restore();
    if (D) x.putImageData(D, dx, dy);
  };
  // The box round what is on a layer, [x, y, w, h] in whole dots, or null if it is bare.
  Painting.prototype.bounds = function (id) {
    var l = this.layer(id);
    if (!l) return null;
    var W = this.w, H = this.h, d = new Uint32Array(l.ctx.getImageData(0, 0, W, H).data.buffer);
    var x0 = W, y0 = H, x1 = -1, y1 = -1, x, y, p = 0;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++, p++) if (d[p] >>> 24) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      y1 = y;
    }
    return x1 < 0 ? null : [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
  };

  // ---------- warp: bending a picture dot by dot ----------
  // The box is cut into N by N small squares, and each into two triangles. Where the corners of the squares
  // land comes from the nine points (the smooth curve through three points, across and then down). Inside a
  // triangle every dot of the new picture works out where in the old picture it came from, and takes its
  // colour from the four dots round that place, each by its share and by how much paint it has. Corners are
  // held to sixteenths of a dot and the sums on them are whole numbers, so two triangles that share a side
  // agree exactly on whose each dot is: no gaps and no seams, and the same picture on every device.
  // k: the scale (1 for the real thing; the studio's quick look is a smaller picture).
  function warpMesh(box, pts, k) {
    var N = Math.max(6, Math.min(40, Math.round(Math.max(box[2], box[3]) * k / 24))), n1 = N + 1;
    var X = new Float64Array(n1 * n1), Y = new Float64Array(n1 * n1), L = [0, 0, 0], M = [0, 0, 0], i, j, a, b, u, v, x, y, f;
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (j = 0; j <= N; j++) {
      v = j / N; M[0] = 2 * (v - 0.5) * (v - 1); M[1] = -4 * v * (v - 1); M[2] = 2 * v * (v - 0.5);
      for (i = 0; i <= N; i++) {
        u = i / N; L[0] = 2 * (u - 0.5) * (u - 1); L[1] = -4 * u * (u - 1); L[2] = 2 * u * (u - 0.5);
        x = 0; y = 0;
        for (b = 0; b < 3; b++) for (a = 0; a < 3; a++) { f = L[a] * M[b]; x += f * pts[(b * 3 + a) * 2]; y += f * pts[(b * 3 + a) * 2 + 1]; }
        x = Math.round(x * k * 16); y = Math.round(y * k * 16);
        X[j * n1 + i] = x; Y[j * n1 + i] = y;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
    return { N: N, X: X, Y: Y, x0: x0 / 16, y0: y0 / 16, x1: x1 / 16, y1: y1 / 16 };
  }
  // S: the old dots (sw by sh, as getImageData gives them), whose corner is at (sx, sy). D: the new dots (dw by
  // dh, all bare to begin with), whose corner is at (dx, dy). Whole numbers, in the mesh's own scale.
  function warpDraw(mesh, box, k, S, sw, sh, sx, sy, D, dw, dh, dx, dy) {
    var N = mesh.N, n1 = N + 1, X = mesh.X, Y = mesh.Y, bx = box[0] * k, by = box[1] * k, bw = box[2] * k, bh = box[3] * k;
    var ox = dx * 16 + 8, oy = dy * 16 + 8, row = sw * 4, i, j, a, b, c, d, u0, u1, v0, v1;
    function tri(xa, ya, ua, va, xb, yb, ub, vb, xc, yc, uc, vc) {
      var area = (xb - xa) * (yc - ya) - (yb - ya) * (xc - xa);
      if (!area) return;
      var px0 = Math.max(0, Math.ceil((Math.min(xa, xb, xc) - ox) / 16)), px1 = Math.min(dw - 1, Math.floor((Math.max(xa, xb, xc) - ox) / 16));
      var py0 = Math.max(0, Math.ceil((Math.min(ya, yb, yc) - oy) / 16)), py1 = Math.min(dh - 1, Math.floor((Math.max(ya, yb, yc) - oy) / 16));
      if (px0 > px1 || py0 > py1) return;
      var sg = area > 0 ? 1 : -1, inv = 1 / (area * sg);
      var A0 = -(yc - yb) * 16 * sg, A1 = -(ya - yc) * 16 * sg, A2 = -(yb - ya) * 16 * sg;
      var px, py, cx, cy, e0, e1, e2, l0, l1, l2, fx, fy, ix, iy, tx, ty, p, q, w, al, r, g, bl;
      for (py = py0; py <= py1; py++) {
        cy = py * 16 + oy; cx = px0 * 16 + ox;
        e0 = ((xc - xb) * (cy - yb) - (yc - yb) * (cx - xb)) * sg;
        e1 = ((xa - xc) * (cy - yc) - (ya - yc) * (cx - xc)) * sg;
        e2 = ((xb - xa) * (cy - ya) - (yb - ya) * (cx - xa)) * sg;
        q = (py * dw + px0) * 4;
        for (px = px0; px <= px1; px++, e0 += A0, e1 += A1, e2 += A2, q += 4) {
          if (e0 < 0 || e1 < 0 || e2 < 0) continue;
          l0 = e0 * inv; l1 = e1 * inv; l2 = e2 * inv;
          fx = l0 * ua + l1 * ub + l2 * uc - sx - 0.5;
          fy = l0 * va + l1 * vb + l2 * vc - sy - 0.5;
          ix = Math.floor(fx); iy = Math.floor(fy);
          if (ix < -1 || iy < -1 || ix >= sw || iy >= sh) continue;
          tx = fx - ix; ty = fy - iy;
          p = iy * row + ix * 4;
          al = 0; r = 0; g = 0; bl = 0;
          if (iy >= 0) {
            if (ix >= 0 && (w = S[p + 3] * (1 - tx) * (1 - ty))) { al += w; r += S[p] * w; g += S[p + 1] * w; bl += S[p + 2] * w; }
            if (ix + 1 < sw && (w = S[p + 7] * tx * (1 - ty))) { al += w; r += S[p + 4] * w; g += S[p + 5] * w; bl += S[p + 6] * w; }
          }
          if (iy + 1 < sh) {
            p += row;
            if (ix >= 0 && (w = S[p + 3] * (1 - tx) * ty)) { al += w; r += S[p] * w; g += S[p + 1] * w; bl += S[p + 2] * w; }
            if (ix + 1 < sw && (w = S[p + 7] * tx * ty)) { al += w; r += S[p + 4] * w; g += S[p + 5] * w; bl += S[p + 6] * w; }
          }
          if (al < 0.5) { D[q + 3] = 0; continue; }
          D[q] = r / al; D[q + 1] = g / al; D[q + 2] = bl / al; D[q + 3] = al;
        }
      }
    }
    for (j = 0; j < N; j++) {
      v0 = by + bh * j / N; v1 = by + bh * (j + 1) / N;
      for (i = 0; i < N; i++) {
        u0 = bx + bw * i / N; u1 = bx + bw * (i + 1) / N;
        a = j * n1 + i; b = a + 1; c = a + n1; d = c + 1;
        tri(X[a], Y[a], u0, v0, X[b], Y[b], u1, v0, X[d], Y[d], u1, v1);
        tri(X[a], Y[a], u0, v0, X[d], Y[d], u1, v1, X[c], Y[c], u0, v1);
      }
    }
  }
  // The studio's quick look at a warp while a handle is dragged. S: a small picture of the whole layer (the
  // page times k, as getImageData gives it). D: the same size; it is filled with that picture bent as "op"
  // says. The very sums of the real thing, on fewer dots. false: op is not a warp.
  QA.warpLook = function (S, k, op, D) {
    if (!warpOk(op)) return false;
    D.data.fill(0);
    warpDraw(warpMesh(op.box, warpPts(op), k), op.box, k, S.data, S.width, S.height, 0, 0, D.data, D.width, D.height, 0, 0);
    return true;
  };

  // What a step costs to draw again, counted in strokes (a warp is worth several).
  function tollOf(o) { return o.k === "s" ? 1 : o.k === "shape" ? 8 : o.k === "fill" ? 2 : 0; }
  // How many strokes _derive (below) would draw to make layer "id" again as it was at step "upto". It doubles
  // with each copy-and-merge, so the count stops past "most".
  Painting.prototype._toll = function (id, upto, most) {
    var act = this.active, born = this._born(id, upto), n = 0, i, o;
    if (!born || ++this._tolls > 200) return born ? most + 1 : 0;
    if (born.from) n += this._toll(born.from, born.at, most);
    for (i = born.at + 1; i < upto && n <= most; i++) {
      o = act[i];
      if (o.layer !== id) continue;
      if (o.k === "merge") { if (o.from !== id && !(this.park && this.park.op === o)) n += this._toll(o.from, i, most - n); }
      else n += tollOf(o);
    }
    return n;
  };
  Painting.prototype._rebuildLayer = function (id) {
    var layer = this.layer(id);
    if (!layer) return;
    var ops = this.active.filter(function (o) { return onLayer(o) && o.layer === id; });
    var born = this._born(id, this.active.length), i, o;
    this._dropSnaps(id, ops.length);
    var best = null;
    this.snaps.forEach(function (s) { if (s.id === id && (!best || s.n > best.n)) best = s; });
    // Wiped since the best picture kept (21 Dec 2026): it is bare from the wipe on, so nothing before it is drawn.
    var from = best ? best.n : 0, wiped = 0;
    for (i = ops.length - 1; i >= from && !wiped; i--) if (ops[i].k === "clear") wiped = i + 1;
    if (wiped) { best = null; from = wiped; }
    // Must other layers be made again first (one merged in and no longer kept aside, or the one it is a copy
    // of)? If that comes to more than drawing everything that stands once, everything is drawn once instead
    // (_rebuildAll): the same picture, and every held picture is set up again.
    var toll = 0, own = 0, all = 0;
    for (i = 0; i < this.active.length; i++) all += tollOf(this.active[i]);
    this._tolls = 0;
    if (!best && !wiped && born && born.from) toll += this._toll(born.from, born.at, all);
    for (i = from; i < ops.length && toll <= all; i++) {
      o = ops[i];
      if (o.k !== "merge") own += tollOf(o);
      else if (o.from !== id && !(this.park && this.park.op === o)) toll += this._toll(o.from, this.active.indexOf(o), all);
    }
    if (toll && toll + own > all) { this._rebuildAll(); return; }
    layer.ctx.setTransform(1, 0, 0, 1, 0, 0);
    layer.ctx.globalAlpha = 1; layer.ctx.globalCompositeOperation = "source-over";
    layer.ctx.clearRect(0, 0, this.w, this.h);
    layer.n = 0; layer.rev = ++REV; this._chg = "all";
    if (best) { layer.ctx.drawImage(best.canvas, 0, 0); layer.n = best.n; }
    else if (wiped) layer.n = wiped;
    else {
      // A layer that began as a copy of another, and the picture of how it began has been let go: that
      // picture is made again from the steps, and kept again.
      if (born && born.from && this._derive(layer, born.from, born.at)) this._keepBase(layer);
    }
    for (i = layer.n; i < ops.length; i++) {
      if (ops[i].k !== "merge") { this._do(ops[i]); continue; }
      // A merge further back than any picture kept: the layer that was merged in is made again as it was then.
      this._remerge(layer, ops[i], this.active.indexOf(ops[i]));
      layer.n++; this._snap(layer, true); this._pinAt(id, layer.n);
    }
    this._hold(id);
  };
  // Holds the right picture of a layer: after the last merge into it, or how it began as a copy. None once wiped.
  Painting.prototype._hold = function (id) {
    var ops = this.active.filter(function (o) { return onLayer(o) && o.layer === id; }), born = this._born(id, this.active.length), i;
    for (i = ops.length - 1; i >= 0 && ops[i].k !== "merge" && ops[i].k !== "clear"; i--) {}
    this._pinAt(id, i >= 0 ? (ops[i].k === "merge" ? i + 1 : -1) : born && born.from ? 0 : -1);
  };
  // Where in the first "upto" steps of the undo list layer "id" came to be (at: -1 for the first layer, there
  // from the start) and which layer it was a copy of (from: 0 for none). null: there was no such layer then.
  Painting.prototype._born = function (id, upto) {
    var act = this.active, here = id === 1, at = -1, from = 0, i, o;
    for (i = 0; i < upto; i++) {
      o = act[i];
      if (o.k === "layer+" && o.id === id) { if (!here) { here = true; at = i; from = typeof o.from === "number" ? o.from : 0; } }
      else if ((o.k === "layer-" && o.id === id) || (o.k === "merge" && o.from === id && o.layer !== id)) here = false;
    }
    return here ? { at: at, from: from } : null;
  };
  // Draws onto a wiped layer the picture that layer "id" had when the first "upto" steps of the undo list
  // had been done: what it began as (if it was a copy), then every stroke and wipe of its own, in order.
  // The very same steps that made that picture the first time. false: there was no such layer then.
  Painting.prototype._derive = function (onto, id, upto) {
    var act = this.active, born = this._born(id, upto), i, o;
    if (!born) return false;
    if (born.from) this._derive(onto, born.from, born.at);
    for (i = born.at + 1; i < upto; i++) {
      o = act[i];
      if (o.layer !== id) continue;
      if (o.k === "s") this._stroke(o, onto);
      else if (o.k === "clear") onto.ctx.clearRect(0, 0, this.w, this.h);
      else if (o.k === "shape") this._shape(o, onto);
      else if (o.k === "fill") this._fill(o, onto);
      else if (o.k === "merge") this._remerge(onto, o, i);
    }
    return true;
  };
  Painting.prototype._rebuildAll = function () {
    var act = this.active, redo = this.redo, vis = this.vis, fade = this.fade;
    this.reset();
    this.active = act; this.redo = redo; this.vis = vis; this.fade = fade;
    for (var i = 0; i < act.length; i++) this._do(act[i]);
  };

  // The undo lists a log leaves behind, worked out with nothing drawn: the very rules of Painting.apply.
  function listsOf(log) {
    var act = [], redo = [], vis = {}, fade = {}, i, op;
    for (i = 0; i < log.length; i++) {
      op = log[i];
      if (op.k === "undo") { if (act.length) redo.push(act.pop()); }
      else if (op.k === "redo") { if (redo.length) act.push(redo.pop()); }
      else if (op.k === "vis") vis[op.id] = !!op.on;
      else if (op.k === "fade") fade[op.id] = Number(op.a);
      else { act.push(op); redo.length = 0; }
    }
    return { act: act, redo: redo, vis: vis, fade: fade };
  }
  // Drawing a whole drawing again, the short way (20 Dec 2026, the switch `standing`). Doing every step of the
  // log in turn draws each stroke that was later undone, and each Undo then draws part of its layer again (and
  // an Undo of a layer step draws the whole drawing again). The picture at the end is made by the steps left
  // standing and nothing else, so only those need drawing. standing() sets the undo lists the log leaves and
  // answers the standing steps; lay() draws one of them. When all are laid, the Painting is the very same as
  // after apply() of every step (it is what an Undo of a layer step has always done: _rebuildAll).
  Painting.prototype.standing = function (log) {
    var L = listsOf(log);
    this.reset();
    this.active = L.act; this.redo = L.redo; this.vis = L.vis; this.fade = L.fade;
    return L.act;
  };
  Painting.prototype.lay = function (op) { this._do(op); this._chg = "all"; };

  // Opening a drawing without drawing it (15 Dec 2026, the switch `quickopen`). The undo lists come from the log
  // with no stroke drawn; each layer is laid down from a picture kept when the studio last saved it, and the
  // pictures of its snapshots come back too, so an undo redraws from strokes only what lies past them.
  // pics: {layers: [{id, img}], snaps: [{id, n, img}]}. Answers false, and changes nothing, unless every
  // picture fits the log exactly. The result is the very same Painting that drawing every step would make.
  Painting.prototype.adopt = function (log, pics) {
    var L0 = listsOf(log), act = L0.act, redo = L0.redo, vis = L0.vis, fade = L0.fade;
    var ids = [1], copy = {}, gone = {}, n = {}, i, op, at, self = this;
    for (i = 0; i < act.length; i++) {
      op = act[i];
      if (op.k === "order") { ids = ordered(ids, op.ids); continue; }   // the layers restacked (24 Dec 2026)
      if (op.k === "layer-") {
        // A deleted layer (20 Dec 2026): it leaves the list, and its number is never used again by the studio.
        // (Until today any drawing with a deleted layer was refused here, and so was drawn again every time.)
        at = ids.indexOf(op.id);
        if (at >= 0) { ids.splice(at, 1); gone[op.id] = true; delete n[op.id]; delete copy[op.id]; }
        continue;
      }
      if (op.k === "merge") {
        // A merge (20 Dec 2026): it counts on the layer it was laid onto, and the layer merged in leaves the list.
        if (ids.indexOf(op.layer) < 0) return false;
        n[op.layer] = (n[op.layer] || 0) + 1;
        at = ids.indexOf(op.from);
        if (at >= 0 && op.from !== op.layer) { ids.splice(at, 1); gone[op.from] = true; delete n[op.from]; delete copy[op.from]; }
        continue;
      }
      if (op.k === "layer+" && gone[op.id]) return false;   // a number used twice: not the studio's doing, so it is simply drawn
      if (op.k === "layer+" && ids.indexOf(op.id) < 0) {
        // A copy of a layer sits just above it; its picture of how it began (n: 0) may come back too.
        at = typeof op.from === "number" ? ids.indexOf(op.from) : -1;
        if (at < 0) ids.push(op.id); else { ids.splice(at + 1, 0, op.id); copy[op.id] = true; }
      }
      if (op.k === "s" || op.k === "clear" || op.k === "shape" || op.k === "fill") {
        if (ids.indexOf(op.layer) < 0) return false;
        n[op.layer] = (n[op.layer] || 0) + 1;
      }
    }
    var L = pics && pics.layers, byId = {};
    if (!L || L.length !== ids.length) return false;
    for (i = 0; i < L.length; i++) {
      if (!L[i].img || L[i].img.width !== this.w || L[i].img.height !== this.h || L[i].n !== (n[L[i].id] || 0)) return false;
      byId[L[i].id] = L[i].img;
    }
    if (!ids.length || !ids.every(function (id) { return byId[id]; })) return false;
    this.reset();
    freeCanvas(this.layers[0].canvas); this.layers = [];        // the layers that are left, in their order
    ids.forEach(function (id) {
      self._addLayer(id);
      var l = self.layer(id);
      l.ctx.drawImage(byId[id], 0, 0); l.n = n[id] || 0; l.rev = ++REV;
    });
    (pics.snaps || []).forEach(function (s) {
      if (!s.img || s.img.width !== self.w || s.img.height !== self.h || !((s.n > 0 || (s.n === 0 && copy[s.id])) && s.n <= (n[s.id] || 0)) || ids.indexOf(s.id) < 0) return;
      var c = makeCanvas(self.w, self.h);
      c.getContext("2d").drawImage(s.img, 0, 0);
      self.snaps.push({ id: s.id, n: s.n, canvas: c });
    });
    this.active = act; this.redo = redo; this.vis = vis; this.fade = fade;
    ids.forEach(function (id) { self._hold(id); });   // of the pictures that came back, the one to hold for each layer
    return true;
  };

  // Applies a finished step and keeps the undo lists right.
  Painting.prototype.apply = function (op) {
    var o;
    this._chg = "all";
    switch (op.k) {
      case "undo":
        if (!this.active.length) return;
        o = this.active.pop(); this.redo.push(o);
        if (o.k === "s" || o.k === "clear" || o.k === "shape" || o.k === "fill") this._rebuildLayer(o.layer);
        else if (o.k === "order") this._unorder();
        else if (o.k !== "merge" || !this._unmerge(o)) this._rebuildAll();
        break;
      case "redo":
        if (!this.redo.length) return;
        o = this.redo.pop(); this._do(o); this.active.push(o);
        break;
      case "vis":
        this.vis[op.id] = !!op.on;
        break;
      case "fade":
        this.fade[op.id] = Number(op.a);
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
    this._commit(L.op, L.layer, L.st); L.st.done();
    this.live = null;
    // The stroke's patches are shown again: laid on the layer, watercolour has its grain.
    if (this._chg !== "all") { this._chg = this._chg.concat(L.st.rects()); if (this._chg.length > 12) this._chg = "all"; }
    L.layer.n++; this._snap(L.layer);
    this.active.push(L.op); this.redo.length = 0;
  };
  Painting.prototype.cancelStroke = function () {
    var L = this.live;
    if (!L) return;
    this.live = null; L.st.done(); this._chg = "all";
    if (this._direct(L.op)) { L.layer.ctx.restore(); this._rebuildLayer(L.layer.id); if (L.st.keep) this.bctx.clearRect(0, 0, this.w, this.h); }
    else this.bctx.clearRect(0, 0, this.w, this.h);
  };

  // Puts the whole picture onto a canvas of the same size.
  Painting.prototype.render = function (ctx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    this._lay(ctx, null);
    if (ctx === this._seen) { this._chg = []; if (this.live) this.live.st.fresh(); }
  };
  // The paper, then each layer that shows. r: one patch [x, y, w, h], and then ctx is already held to it; the
  // spare sheet for a stroke still being drawn is made up inside the patch only, in the same way as for the whole page.
  Painting.prototype._lay = function (ctx, r) {
    ctx.drawImage(this.paper, 0, 0);
    var L = this.live, po = this.pose;
    for (var i = 0; i < this.layers.length; i++) {
      var layer = this.layers[i];
      if (!this.isVisible(layer.id)) continue;
      var f = this.strength(layer.id);
      if (f < 100) ctx.globalAlpha = f / 100;       // a layer shown less strongly (the step "fade")
      if (po && po.id === layer.id) {
        // The studio is moving, turning or bending this layer: it is shown as it would be. Nothing is changed
        // yet. m: the move so far. img: a picture to show in the layer's place (the quick look at a warp).
        ctx.save();
        if (po.m) ctx.transform(po.m[0], po.m[1], po.m[2], po.m[3], po.m[4], po.m[5]);
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
        ctx.drawImage(po.img || layer.canvas, 0, 0, this.w, this.h);
        ctx.restore();
      } else if (L && L.layer === layer && !this._direct(L.op)) {
        this._wet(L, r);
        ctx.drawImage(this.tmp, 0, 0);
      } else {
        ctx.drawImage(layer.canvas, 0, 0);
      }
      if (f < 100) ctx.globalAlpha = 1;
    }
  };
  // The layer with the stroke still being drawn on it, made up on the second spare sheet (inside the patch r
  // only, or the whole page) the way the stroke will be laid for good: as strongly, and with "colour inside
  // only" only where the layer has paint. A stroke with neither is made up exactly as it always was.
  Painting.prototype._wet = function (L, r) {
    var t = this.tctx, T = QA.TOOLS[L.op.tool] || QA.TOOLS.pencil, al = laidAlpha(L.op, T), rub = L.op.tool === "eraser";
    var inside = L.op.in === 1 && !rub, buf = this.buffer, M = this._mask(L.op), c, q;
    if (M) {
      // Kept to an area: the stroke so far is cut to it on a third sheet, as it will be when it is laid for good.
      if (!this.third) { this.third = makeCanvas(this.w, this.h); this.xctx = this.third.getContext("2d"); }
      c = this.xctx; q = r || [0, 0, this.w, this.h];
      c.save(); clipTo(c, q);
      c.globalAlpha = 1; c.globalCompositeOperation = "copy"; c.drawImage(buf, 0, 0);
      c.restore();
      cutTo(c, q, M, L.op.ao === 1);
      buf = this.third;
    }
    if (r) { t.save(); clipTo(t, r); }
    if (inside && T.blend !== "source-over") {
      // Watercolour, inside only: the stroke is cut to where the layer has paint, and the layer is then
      // laid over it. (Mixed the way watercolour mixes, that comes to the same as the stroke over the layer.)
      t.globalAlpha = 1; t.globalCompositeOperation = "source-over";
      if (r) t.clearRect(r[0], r[1], r[2], r[3]); else t.clearRect(0, 0, this.w, this.h);
      t.globalAlpha = al; t.drawImage(buf, 0, 0);
      t.globalAlpha = 1; t.globalCompositeOperation = "destination-in"; t.drawImage(L.layer.canvas, 0, 0);
      t.globalCompositeOperation = T.blend; t.drawImage(L.layer.canvas, 0, 0);
    } else {
      t.globalAlpha = 1;
      if (r) { t.globalCompositeOperation = "source-over"; t.clearRect(r[0], r[1], r[2], r[3]); }
      else t.globalCompositeOperation = "copy";
      t.drawImage(L.layer.canvas, 0, 0);
      t.globalAlpha = rub ? 1 : al; t.globalCompositeOperation = rub ? "destination-out" : inside ? "source-atop" : under(L.op, T) ? "destination-over" : T.blend;
      t.drawImage(buf, 0, 0);
    }
    if (r) t.restore();
  };
  // Brings a canvas that this Painting keeps up to date (the studio's paper) up to date again, going over only
  // the patches that changed since the last time: the dabs of a stroke being drawn, and a stroke just laid
  // down. Anything else (an undo, a layer shown or hidden, a first time, another canvas) is the whole page.
  // Only for a canvas nothing else paints on. What it shows is exactly what render() would show.
  Painting.prototype.paint = function (ctx) {
    var R = null, i;
    if (SWIFT && this._seen === ctx && this._chg !== "all") {
      R = this._chg;
      if (this.live) R = R.concat(this.live.st.fresh());
    }
    if (!R) { this._seen = ctx; this.render(ctx); return; }
    this._chg = [];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    for (i = 0; i < R.length; i++) {
      ctx.save(); clipTo(ctx, R[i]);
      this._lay(ctx, R[i]);
      ctx.restore();
    }
  };

  // Lays what was drawn, with no paper, on top of whatever the canvas already shows, at the canvas's own
  // scale, place and strength. A stroke that is still being drawn is included. The pad stage mixes with this.
  Painting.prototype.drawInk = function (ctx) {
    var L = this.live, ga = ctx.globalAlpha;
    for (var i = 0; i < this.layers.length; i++) {
      var layer = this.layers[i];
      if (!this.isVisible(layer.id)) continue;
      var f = this.strength(layer.id);
      if (f < 100) ctx.globalAlpha = ga * f / 100;
      if (L && L.layer === layer && !this._direct(L.op)) {
        this._wet(L, null);
        ctx.drawImage(this.tmp, 0, 0);
      } else {
        ctx.drawImage(layer.canvas, 0, 0);
      }
      if (f < 100) ctx.globalAlpha = ga;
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
    this._dropPark();
    this.layers.forEach(function (l) { freeCanvas(l.canvas); });
    this.snaps.forEach(function (s) { freeCanvas(s.canvas); });
    this.layers = []; this.snaps = []; this.active = []; this.redo = []; this.live = null;
    freeCanvas(this.paper); freeCanvas(this.grain); freeCanvas(this.buffer); freeCanvas(this.tmp); freeCanvas(this.third);
    (this._masks || []).forEach(function (m) { if (m.M) freeCanvas(m.M.canvas); });
    this._masks = [];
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

  function plainDoc(d) {
    return !!(d && d.app === "qriousart" && Array.isArray(d.log) && d.w > 0 && d.h > 0 && d.w <= 4000 && d.h <= 4000);
  }
  // Is this a drawing? Every level of a zoom drawing is looked at (the rules are at the top of this file).
  QA.isDoc = function (d) {
    if (!plainDoc(d)) return false;
    var top = d, n = 1;
    while (d.deeper != null) {
      var z = d.deeper, b = z && z.box, nx = z && z.doc;
      if (typeof z !== "object" || !Array.isArray(b) || b.length !== 3 || !plainDoc(nx)) return false;
      if (++n > QA.MAX_LEVELS) return false;
      if (nx.w !== top.w || nx.h !== top.h || nx.paper !== top.paper) return false;
      var x = b[0], y = b[1], w = b[2], h = w * top.h / top.w;
      if (typeof x !== "number" || typeof y !== "number" || typeof w !== "number" || !isFinite(x + y + w)) return false;
      if (w < top.w * 0.1 - 0.01 || w > top.w * 0.5 + 0.01) return false;
      if (x < -0.01 || y < -0.01 || x + w > top.w + 0.01 || y + h > top.h + 0.01) return false;
      d = nx;
    }
    return true;
  };

  // ---------- infinite zoom: the levels of a drawing ----------
  // 8 levels at most: deep enough to get lost in, and a zoom drawing still fits what the locker and the shelf
  // accept (the server reads a drawing no more than 24 folds deep, and each level is two folds).
  QA.MAX_LEVELS = 8;
  QA.BOX_MIN = 0.1; QA.BOX_MAX = 0.5;     // a zoom box is between a tenth and a half of the page across
  function strokesIn(doc) {
    var n = 0, log = (doc && doc.log) || [];
    for (var i = 0; i < log.length; i++) if (log[i] && log[i].k === "s") n++;
    return n;
  }
  // The zoom box on this level, {x, y, w, h} in the level's own units, or null if nothing lies below it.
  QA.zoomBox = function (doc) {
    var z = doc && doc.deeper, b = z && z.box;
    if (!z || !z.doc || !Array.isArray(b)) return null;
    return { x: b[0], y: b[1], w: b[2], h: b[2] * doc.h / doc.w };
  };
  // Every level, the first on top. The studio works with this list.
  QA.allLevels = function (doc) {
    var out = [], d = doc;
    while (d && out.length < QA.MAX_LEVELS) { out.push(d); d = d.deeper && d.deeper.doc; }
    return out;
  };
  // The levels a replay shows. With the switch "zoom" off that is the first one only. A level at the bottom
  // with nothing drawn on it yet is left out.
  QA.levels = function (doc) {
    if (QA.isOn && !QA.isOn("zoom")) return [doc];
    var all = QA.allLevels(doc);
    while (all.length > 1 && !strokesIn(all[all.length - 1])) all.pop();
    return all;
  };
  // The strokes and the drawing time of all the levels a replay shows.
  QA.journeyFacts = function (doc) {
    var L = QA.levels(doc), out = { levels: L.length, strokes: 0, totalKeep: 0, totalSkip: 0 };
    L.forEach(function (l) { var t = QA.timeline(l.log); out.strokes += t.strokes; out.totalKeep += t.totalKeep; out.totalSkip += t.totalSkip; });
    return out;
  };
  // Draws the part of a level that is inside its zoom box, made big, onto a canvas the size of the page.
  // opts.ink: the lines only, no paper. opts.P: a Painting of that level, already drawn (or it is drawn here).
  QA.zoomGuide = function (doc, canvas, opts) {
    opts = opts || {};
    var b = QA.zoomBox(doc);
    if (!b) return false;
    var P = opts.P || QA.renderFinal(doc), full = makeCanvas(doc.w, doc.h), fx = full.getContext("2d");
    if (opts.ink) P.renderInk(fx); else P.render(fx);
    if (!opts.P) P.free();
    canvas.width = doc.w; canvas.height = doc.h;
    var x = canvas.getContext("2d");
    x.imageSmoothingQuality = "high";
    x.drawImage(full, b.x, b.y, b.w, b.h, 0, 0, doc.w, doc.h);
    freeCanvas(full);
    return true;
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
    var P = new Painting(doc), i;
    if (!QA.isOn || QA.isOn("standing")) {
      // Only the steps left standing are drawn (above): the same picture, without the undone strokes.
      var todo = P.standing(doc.log);
      for (i = 0; i < todo.length; i++) P.lay(todo[i]);
      return P;
    }
    for (i = 0; i < doc.log.length; i++) P.apply(doc.log[i]);
    return P;
  };

  // ---------- replay ----------
  function Player(doc, canvas, opts) {
    opts = opts || {};
    // With no canvas the Player only keeps time and draws nothing itself: whoever made it reads player.P
    // (a lite Painting) and draws it where it likes. The pad stage does this.
    this.doc = doc; this.canvas = canvas || null; this.ctx = null;
    if (canvas) { canvas.width = doc.w; canvas.height = doc.h; this.ctx = canvas.getContext("2d"); }
    // opts.paper: no canvas, but a whole Painting with its paper all the same (the zoom journey draws it itself).
    this.P = new Painting(doc, !canvas && !opts.paper);
    this.tl = QA.timeline(doc.log);
    this.skip = !!opts.skip; this.speed = opts.speed || 1; this.sound = !!opts.sound;
    this.onframe = opts.onframe || null; this.onend = opts.onend || null;
    // A light replay (the front page, 20 Dec 2026, the switch `herolite`). None of these change what is drawn.
    // opts.snaps: how many pictures it keeps for going back (a replay that only goes forward needs few).
    // opts.patch: each frame shows only the patches that changed (Painting.paint), not every layer again.
    // opts.rest: after each frame the page is left free for this many times as long as the frame took, so a
    // tap or a scroll on a slow phone is answered at once. work: how long the last frame took, in ms.
    if (opts.snaps > 0) this.P.snapMax = opts.snaps;
    this.patch = !!opts.patch; this.rest = opts.rest > 0 ? opts.rest : 0; this.work = 0; this._wait = 0;
    this._zero();
    this.playing = false; this._raf = 0; this._last = 0;
    // opts.keys (the replay page, 8 Dec 2026, the switch `quick`): places to jump back to. Without them, dragging
    // the bar backwards draws the whole drawing again from its first stroke, every time the bar moves.
    this._keys = opts.keys && !this.P.lite && (!QA.isOn || QA.isOn("quick")) ? [] : null;
    if (this._keys) {
      // How much drawing lies before each step, counted in points, so the places are spread by work, not by time.
      var S = this.tl.steps, work = [0];
      for (var i = 0; i < S.length; i++) work.push(work[i] + (S[i].op.k === "s" ? S[i].op.p.length : 0) + 5);
      this._work = work; this._gap = Math.max(400, work[S.length] / 9); this._keyBytes = 0;
    }
    this._show();
  }
  // A place to jump back to is a copy of every layer as it stands between two steps, with the undo lists.
  // They are never part of the picture: a replay that jumps to one and carries on draws exactly what a
  // replay from the first stroke draws. Together they are held to KEY_BYTES of memory: when they pass it,
  // every other one is let go and they are taken half as often.
  // On a tablet or phone it is 20 MB (15 Dec 2026): iPad Safari caps all canvases together and blanks them
  // past the cap, and the Painting already holds about 90 MB. There one place may take the whole 20 MB.
  var TOUCH = (navigator.maxTouchPoints || 0) > 1 || !!(window.matchMedia && matchMedia("(pointer: coarse)").matches);
  var KEY_BYTES = (TOUCH ? 20 : 64) * 1024 * 1024;
  Player.prototype._keep = function () {
    var K = this._keys, P = this.P;
    if (!K || this.inStroke || P.live || this.i <= 0 || this.i >= this.tl.steps.length) return;
    var at = this._work[this.i], j;
    for (j = 0; j < K.length; j++) if (Math.abs(this._work[K[j].i] - at) < this._gap) return;
    if (at < this._gap) return;
    var bytes = P.layers.length * P.w * P.h * 4;
    if (bytes > (TOUCH ? KEY_BYTES : KEY_BYTES / 2)) return;
    var vis = {}, fade = {}, id;
    for (id in P.vis) vis[id] = P.vis[id];
    for (id in P.fade) fade[id] = P.fade[id];
    K.push({
      i: this.i, bytes: bytes, active: P.active.slice(), redo: P.redo.slice(), vis: vis, fade: fade,
      layers: P.layers.map(function (l) {
        var c = makeCanvas(P.w, P.h);
        c.getContext("2d").drawImage(l.canvas, 0, 0);
        return { id: l.id, n: l.n, canvas: c };
      })
    });
    K.sort(function (a, b) { return a.i - b.i; });
    this._keyBytes += bytes;
    while (this._keyBytes > KEY_BYTES && K.length > 1) {
      for (j = K.length - 2; j >= 0; j -= 2) {
        this._keyBytes -= K[j].bytes;
        K[j].layers.forEach(function (l) { freeCanvas(l.canvas); });
        K.splice(j, 1);
      }
      this._gap *= 2;
    }
  };
  Player.prototype._keyTime = function (k) {
    var e = this.tl.steps[k.i - 1];
    return e[this._key()] + e.dur;
  };
  // Goes to the latest kept place at or before a time, if that is a shorter way than the one given by "from"
  // (a step number: the replay is already that far). Answers true if it went there.
  Player.prototype._jump = function (time, from) {
    var K = this._keys, best = null, P = this.P;
    if (!K) return false;
    for (var j = 0; j < K.length; j++) if (K[j].i > from && this._keyTime(K[j]) <= time) best = K[j];
    if (!best) return false;
    P.reset();
    P.layers.forEach(function (l) { freeCanvas(l.canvas); });
    P.layers = best.layers.map(function (l) {
      var c = makeCanvas(P.w, P.h), x = c.getContext("2d");
      x.drawImage(l.canvas, 0, 0);
      return { id: l.id, canvas: c, ctx: x, n: l.n };
    });
    P.active = best.active.slice(); P.redo = best.redo.slice();
    P.vis = {};
    for (var id in best.vis) P.vis[id] = best.vis[id];
    P.fade = {};
    for (id in best.fade) P.fade[id] = best.fade[id];
    this._zero();
    this.i = best.i; this.clock = this._keyTime(best);
    return true;
  };
  // Back to an earlier time: from the nearest kept place, or else from the first stroke.
  Player.prototype._back = function (time) {
    if (!this._jump(time, -1)) { this.P.reset(); this._zero(); }
  };
  Player.prototype._dropKeys = function () {
    if (!this._keys) return;
    this._keys.forEach(function (k) { k.layers.forEach(function (l) { freeCanvas(l.canvas); }); });
    this._keys = []; this._keyBytes = 0;
  };
  Player.prototype._show = function () { if (this.ctx) { if (this.patch) this.P.paint(this.ctx); else this.P.render(this.ctx); } };
  // The next frame: at once, or after a rest (opts.rest).
  function nextFrame(self, began) {
    self.work = performance.now() - began;
    var rest = self.rest ? Math.min(400, self.work * self.rest) : 0;
    if (rest < 4) { self._raf = requestAnimationFrame(function (t) { self._tick(t); }); return; }
    self._wait = setTimeout(function () { self._wait = 0; if (self.playing) self._raf = requestAnimationFrame(function (t) { self._tick(t); }); }, rest);
  }
  Player.prototype._zero = function () { this.i = 0; this.clock = 0; this.inStroke = false; this.pi = 0; this.pt = 0; this.ended = false; };
  Player.prototype._key = function () { return this.skip ? "ts" : "tk"; };
  Player.prototype.duration = function () { return this.skip ? this.tl.totalSkip : this.tl.totalKeep; };
  // Smooth controls (16 Dec 2026, the switch `smooth`): a frame draws for about this long and no longer, so a
  // tap or a drag is answered at once. A fast replay of a heavy drawing runs as fast as the device can draw.
  var FRAME_MS = 20;
  function due(ms) { return !QA.isOn || QA.isOn("smooth") ? performance.now() + (ms || FRAME_MS) : 0; }
  // Draws up to a time. With a deadline it may stop early: it then answers true, and the clock says how far it got.
  Player.prototype._advance = function (target, quiet, deadline) {
    var S = this.tl.steps, key = this._key(), P = this.P, late = false, n = 0;
    while (this.i < S.length) {
      var e = S[this.i], op = e.op;
      if (e[key] > target) break;
      if (deadline && performance.now() > deadline) { late = true; break; }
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
          if (deadline && !(++n & 15) && performance.now() > deadline) { late = true; break; }
        }
        if (!quiet && this.sound && this.speed <= 4 && moved > 0) QA.sound.move(moved / 14, 0.7);
        if (this.pi >= p.length) { P.endStroke(); this.inStroke = false; this.i++; this._keep(); }
        else break;
      } else {
        P.apply(op); this.i++; this._keep();
      }
    }
    if (late && this.i < S.length) {
      this.clock = Math.min(target, Math.max(this.clock, this.inStroke ? this.pt : S[this.i][key]));
      return true;
    }
    this.clock = target;
    if (this.i >= S.length) { this.clock = Math.min(target, this.duration()); this.ended = true; }
    return false;
  };
  Player.prototype._tick = function (now) {
    if (!this.playing) return;
    var began = performance.now();
    var dt = Math.min(250, now - this._last); this._last = now;
    this._advance(this.clock + dt * this.speed, false, due());
    this._show();
    if (this.onframe) this.onframe(this);
    if (this.ended) {
      this.playing = false; QA.sound.stop();
      if (this.onend) this.onend(this);
      return;
    }
    if (!this.playing) return;   // paused by onframe
    nextFrame(this, began);
  };
  Player.prototype.play = function () {
    if (this.playing) return;
    if (this.ended) this.seek(0);
    this.playing = true; this._last = performance.now();
    var self = this;
    this._raf = requestAnimationFrame(function (t) { self._tick(t); });
  };
  Player.prototype.pause = function () {
    this.playing = false; cancelAnimationFrame(this._raf); clearTimeout(this._wait); this._wait = 0; QA.sound.stop();
  };
  // seek(time, ms): draws for about ms at most, and answers false if it has not got there yet (ask again).
  Player.prototype.seek = function (time, ms) {
    time = Math.max(0, Math.min(time, this.duration()));
    if (time < this.clock || this.ended) this._back(time);
    else this._jump(time, this.i);          // a long way forward: a kept place further on is a shorter way
    var late = this._advance(time, true, ms ? due(ms) : 0);
    this._show();
    if (this.onframe) this.onframe(this);
    return !late;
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
  // Gives back every canvas at once (15 Dec 2026: it used to keep the paper and the work canvases).
  Player.prototype.destroy = function () { this.pause(); this._dropKeys(); this.P.free(); };
  QA.TOUCH = TOUCH;

  QA.Player = Player;

  // ---------- the journey: the replay of a zoom drawing ----------
  // The first level draws itself, the view glides into its zoom box, the big blurry piece fades while the next
  // level draws itself over it, and so on down. At the end the view comes all the way back out, each deeper
  // picture sitting inside its box. It answers the same questions as a Player (play, pause, seek, duration,
  // setSpeed, setSkip, clock, ended, playing, tl), so a page can use either.
  // Memory: one level's Painting at a time, one still picture of the level being left, and one small picture
  // of each level for the way back out.
  // Two things a page may ask for (28 Dec 2026, the main site's front door; with neither, nothing changes):
  // opts.zoom, a number: the zoom is never hurried. The holds, the glide in, the fade and the way back out run
  //   at the clock's own pace whatever the speed, and the glide and the way out last this many times as long.
  // opts.bare: on the way back out each deeper picture fades as it shrinks, so the journey ends on the first
  //   picture alone, with nothing sitting in its zoom box.
  var Z_HOLD = 1000, Z_GLIDE = 3000, Z_FADE = 2500, Z_END = 900, Z_OUT = 1000, Z_SMALL = 1024;
  function ease(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }

  function Journey(doc, canvas, opts) {
    opts = opts || {};
    this.doc = doc; this.levels = QA.levels(doc); this.canvas = canvas;
    canvas.width = doc.w; canvas.height = doc.h; this.ctx = canvas.getContext("2d");
    this.w = doc.w; this.h = doc.h;
    this.skip = !!opts.skip; this.speed = opts.speed || 1; this.sound = !!opts.sound;
    this.back = opts.back !== false; this.keys = !!opts.keys;
    this.zoom = opts.zoom > 0 ? opts.zoom : 0; this.bare = !!opts.bare; this._u = 0;
    this.onframe = opts.onframe || null; this.onend = opts.onend || null;
    this.snaps = opts.snaps > 0 ? opts.snaps : 0; this.rest = opts.rest > 0 ? opts.rest : 0; this.work = 0; this._wait = 0;   // as for a Player
    this.tls = this.levels.map(function (l) { return QA.timeline(l.log); });
    this.tl = { strokes: 0, totalKeep: 0, totalSkip: 0, levels: this.levels.length };
    for (var i = 0; i < this.tls.length; i++) {
      this.tl.strokes += this.tls[i].strokes; this.tl.totalKeep += this.tls[i].totalKeep; this.tl.totalSkip += this.tls[i].totalSkip;
    }
    this.pl = null; this.cur = -1;            // the level being drawn
    this.still = null; this.stillOf = -1;     // the finished picture of one level, full size
    this.smalls = [];                         // a small finished picture of each level, made when first needed
    this.clock = 0; this.playing = false; this.ended = false; this._raf = 0; this._last = 0;
    this._plan();
    this._draw(true);
  }
  // Lays the journey out as a row of parts, each with a start and a length.
  Journey.prototype._plan = function () {
    var n = this.levels.length, z = this.zoom, k = z || (this.skip ? 0.5 : 1), quick = this.skip && !z, t = 0, segs = [], self = this;
    function add(kind, i, len, more) {
      var s = { kind: kind, i: i, t0: t, len: len }, key;
      for (key in (more || {})) s[key] = more[key];
      segs.push(s); t += len;
    }
    for (var i = 0; i < n; i++) {
      var dur = self.skip ? self.tls[i].totalSkip : self.tls[i].totalKeep, fade = i > 0 ? Z_FADE * (z ? 1 : k) : 0;
      add("draw", i, Math.max(dur, fade, 1), { dur: dur, fade: fade });
      if (i < n - 1) { add("hold", i, quick ? 300 : Z_HOLD); add("glide", i, Z_GLIDE * k); }
    }
    if (this.back && n > 1) { add("hold", n - 1, quick ? 300 : Z_END); add("out", 0, (n - 1) * Z_OUT * k); }
    this.segs = segs; this.total = t;
  };
  Journey.prototype.duration = function () { return this.total; };
  // With opts.zoom: how much of what is left is the zoom, which the speed does not hurry. Without it, 0.
  Journey.prototype.slow = function () {
    var ms = 0, c = this.clock;
    if (this.zoom) this.segs.forEach(function (s) { if (s.kind !== "draw") ms += Math.max(0, Math.min(s.len, s.t0 + s.len - c)); });
    return ms;
  };
  Journey.prototype._seg = function (t) {
    for (var i = 0; i < this.segs.length; i++) if (t < this.segs[i].t0 + this.segs[i].len) return this.segs[i];
    return this.segs[this.segs.length - 1];
  };
  Journey.prototype._player = function (i) {
    if (this.cur === i && this.pl) return this.pl;
    if (this.pl) { this.pl._dropKeys(); this.pl.P.free(); QA.sound.stop(); }
    this.pl = new Player(this.levels[i], null, { paper: true, skip: this.skip, speed: this.speed, sound: this.sound, keys: this.keys, snaps: this.snaps });
    this.cur = i;
    return this.pl;
  };
  // Moves a level's own replay to a time on its own clock.
  Journey.prototype._to = function (pl, lt, quiet, deadline) {
    var late = false;
    lt = Math.max(0, Math.min(lt, pl.duration()));
    if (lt < pl.clock) { pl._back(lt); quiet = true; }
    else if (quiet) pl._jump(lt, pl.i);
    if (lt > pl.clock || !pl.ended) late = pl._advance(lt, quiet, deadline);
    if (quiet) QA.sound.stop();
    return late;
  };
  Journey.prototype._small = function (i, from) {
    if (this.smalls[i]) return;
    var sw = i === 0 ? this.w : Math.min(this.w, Z_SMALL), sh = Math.round(sw * this.h / this.w), c = makeCanvas(sw, sh);
    c.getContext("2d").drawImage(from, 0, 0, sw, sh);
    this.smalls[i] = c;
  };
  // The finished picture of level i, full size, on this.still.
  Journey.prototype._still = function (i) {
    if (this.stillOf === i) return;
    if (!this.still) this.still = makeCanvas(this.w, this.h);
    var x = this.still.getContext("2d");
    if (this.cur === i && this.pl) { this._to(this.pl, Infinity, true); this.pl.P.render(x); }
    else { var P = QA.renderFinal(this.levels[i]); P.render(x); P.free(); }
    this.stillOf = i;
    this._small(i, this.still);
  };
  // Where the view is, part of the way (e, 0 to 1) from the whole page of a level into its zoom box.
  Journey.prototype._view = function (i, e) {
    var b = QA.zoomBox(this.levels[i]), W = this.w, H = this.h;
    var s = Math.pow(W / b.w, e), f = b.w < W ? (1 - 1 / s) / (1 - b.w / W) : 0;
    return { x: b.x * f, y: b.y * f, w: W / s, h: H / s };
  };
  // Level i laid into a rectangle of the canvas, with every deeper level inside its box.
  Journey.prototype._nest = function (i, dx, dy, dw, dh) {
    var ctx = this.ctx, W = this.w, H = this.h;
    if (dw < 2 || dx > W || dy > H || dx + dw < 0 || dy + dh < 0) return;
    // opts.bare: level i is whole until the view is half way out of it, and gone when the view is all the way out.
    if (this.bare && i) ctx.globalAlpha = Math.max(0, Math.min(1, (this._u - i + 1) * 2));
    ctx.drawImage(this.smalls[i], dx, dy, dw, dh);
    if (i + 1 < this.levels.length) {
      var b = QA.zoomBox(this.levels[i]);
      this._nest(i + 1, dx + b.x / W * dw, dy + b.y / H * dh, b.w / W * dw, b.h / H * dh);
    }
  };
  // Draws the journey as it stands at this.clock.
  Journey.prototype._draw = function (quiet, deadline) {
    var s = this._seg(this.clock), lt = Math.max(0, Math.min(s.len, this.clock - s.t0));
    var ctx = this.ctx, W = this.w, H = this.h, pl, v, b, i, late = false;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    if (s.kind === "draw") {
      if (s.i > 0 && lt < s.fade) this._still(s.i - 1);     // made before the level below takes the Painting's place
      pl = this._player(s.i);
      late = this._to(pl, lt, quiet, deadline);
      if (late) { lt = Math.min(lt, pl.clock); this.clock = s.t0 + lt; }   // not there yet: the clock says how far
      pl.P.render(ctx);
      if (s.i > 0 && lt < s.fade && this.stillOf === s.i - 1) {
        b = QA.zoomBox(this.levels[s.i - 1]);
        ctx.globalAlpha = 1 - ease(lt / s.fade);
        ctx.drawImage(this.still, b.x, b.y, b.w, b.h, 0, 0, W, H);
        ctx.globalAlpha = 1;
        pl.P.drawInk(ctx);                                   // the new lines stay on top of the fading piece
      }
    } else if (s.kind === "hold" || s.kind === "glide") {
      this._still(s.i);
      if (s.kind === "hold") {
        ctx.drawImage(this.still, 0, 0);
        if (s.i < this.levels.length - 1) {                  // the box shows where the view is about to go
          b = QA.zoomBox(this.levels[s.i]);
          ctx.globalAlpha = ease(lt / s.len) * 0.9; ctx.lineWidth = 5; ctx.strokeStyle = "#ffffff";
          ctx.strokeRect(b.x, b.y, b.w, b.h);
          ctx.lineWidth = 2; ctx.strokeStyle = "#1f6fe0";
          ctx.strokeRect(b.x, b.y, b.w, b.h);
          ctx.globalAlpha = 1;
        }
      } else {
        v = this._view(s.i, ease(lt / s.len));
        ctx.drawImage(this.still, v.x, v.y, v.w, v.h, 0, 0, W, H);
      }
    } else {                                                 // the way back out
      var n = this.levels.length;
      for (i = 0; i < n; i++) if (!this.smalls[i]) { this._still(i); }
      if (this.pl) { this.pl._dropKeys(); this.pl.P.free(); this.pl = null; this.cur = -1; QA.sound.stop(); }
      var u = (n - 1) * (1 - ease(lt / s.len)), j = Math.min(n - 2, Math.floor(u));
      v = this._view(j, u - j);
      var k = W / v.w;
      ctx.fillStyle = (QA.PAPERS[this.doc.paper] || QA.PAPERS.white).color; ctx.fillRect(0, 0, W, H);
      this._u = u;
      this._nest(j, -v.x * k, -v.y * k, W * k, H * k);
      ctx.globalAlpha = 1;
    }
    return late;
  };
  Journey.prototype._tick = function (now) {
    if (!this.playing) return;
    var began = performance.now();
    var dt = Math.min(250, now - this._last); this._last = now;
    // The speed is for the drawing. A hold or a glide is never more than four times quicker, and a fast
    // replay stops at the end of a level's drawing, so the glide that follows is always seen.
    // With opts.zoom they are not hurried at all, and nor is the fade that opens the next level's drawing.
    var s = this._seg(this.clock), to, z = this.zoom;
    if (s.kind === "draw") to = Math.min(this.clock + dt * (z && this.clock - s.t0 < s.fade ? Math.min(this.speed, 1) : this.speed), s.t0 + s.len);
    else to = this.clock + dt * Math.min(this.speed, z ? 1 : 4);
    this.clock = Math.min(this.total, to);
    this._draw(false, due());
    if (this.onframe) this.onframe(this);
    if (this.clock >= this.total) {
      this.playing = false; this.ended = true; QA.sound.stop();
      if (this.onend) this.onend(this);
      return;
    }
    if (!this.playing) return;   // paused by onframe
    nextFrame(this, began);
  };
  Journey.prototype.play = function () {
    if (this.playing) return;
    if (this.ended) this.seek(0);
    this.playing = true; this._last = performance.now();
    var self = this;
    this._raf = requestAnimationFrame(function (t) { self._tick(t); });
  };
  Journey.prototype.pause = function () { this.playing = false; cancelAnimationFrame(this._raf); clearTimeout(this._wait); this._wait = 0; QA.sound.stop(); };
  Journey.prototype.seek = function (time, ms) {
    this.clock = Math.max(0, Math.min(time, this.total));
    this.ended = false;
    var late = this._draw(true, ms ? due(ms) : 0);
    if (this.onframe) this.onframe(this);
    return !late;
  };
  Journey.prototype.setSpeed = function (sp) { this.speed = sp; if (this.pl) this.pl.speed = sp; if (sp > 4) QA.sound.stop(); };
  // Keeps the place in the journey when the lengths of its parts change.
  Journey.prototype._replan = function (change) {
    var s = this._seg(this.clock), at = this.segs.indexOf(s), lt = this.clock - s.t0, f = s.len > 0 ? lt / s.len : 0, done = this.clock >= this.total;
    var drawn = s.kind === "draw" && this.pl && this.cur === s.i && lt <= s.dur;
    change.call(this);
    if (this.pl) this.pl.setSkip(this.skip);
    this._plan();
    var ns = this.segs[Math.min(at, this.segs.length - 1)];
    if (done && at >= this.segs.length) this.clock = this.total;
    else this.clock = ns.t0 + (drawn ? Math.min(this.pl.clock, ns.len) : Math.min(1, f) * ns.len);
    this.ended = this.ended && this.clock >= this.total;
  };
  Journey.prototype.setSkip = function (skip) {
    skip = !!skip;
    if (skip !== this.skip) this._replan(function () { this.skip = skip; });
  };
  // Whether the view comes back out to the first picture at the end.
  Journey.prototype.setBack = function (on) {
    on = !!on;
    if (on !== this.back) this._replan(function () { this.back = on; });
  };
  Journey.prototype.destroy = function () {
    this.pause();
    if (this.pl) { this.pl._dropKeys(); this.pl.P.free(); this.pl = null; this.cur = -1; }
    freeCanvas(this.still); this.still = null; this.stillOf = -1;
    this.smalls.forEach(freeCanvas); this.smalls = [];
  };
  QA.Journey = Journey;

  // The replay for a drawing on a canvas: a Journey if it has levels to zoom into, or else a plain Player.
  QA.replayer = function (doc, canvas, opts) {
    return QA.levels(doc).length > 1 ? new Journey(doc, canvas, opts) : new Player(doc, canvas, opts);
  };
})();
