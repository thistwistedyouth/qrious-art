/* QriousArt: finding an area of the page (21 Dec 2026, docs/ideas/areas.md). The studio only.
 *
 * An area is a part of the page that a fill covers, or that painting is kept inside. It is found ONCE, here, on
 * the device the drawing is made on, and saved in the drawing (areas: the top of js/engine.js), so a replay
 * never has to find it again and is the same on every device. Nothing here draws, and nothing is sent anywhere.
 *
 * Three ways to make one:
 *   inside(dots, W, H, x, y, gap): spread out from a tap until the picture changes (her lines).
 *   loop(points, W, H):            the inside of a line drawn round (or of a neat shape).
 *   pack(on, W, H):                the marked dots as the rows of runs a drawing carries.
 */
(function () {
  "use strict";
  var QA = window.QA = window.QA || {};
  var TOL = 44;          // how far a dot may differ from the tapped one and still be "the same" (0 to 255)
  var MAX_RUNS = 60000;  // an area with more runs than this is too speckled to be worth carrying (about 400 KB)
  QA.area = { MAX: 300 };   // the most areas one level of a drawing may carry

  // 1 for every dot with a marked dot within g dots of it, across or down (a square, not a round, reach).
  function spread(src, W, H, g) {
    if (!(g > 0)) return src;
    var n = W * H, a = new Uint8Array(n), b = new Uint8Array(n), x, y, i, c;
    for (y = 0; y < H; y++) {
      for (c = g + 1, x = 0, i = y * W; x < W; x++, i++) { c = src[i] ? 0 : c + 1; if (c <= g) a[i] = 1; }
      for (c = g + 1, x = W - 1, i = y * W + W - 1; x >= 0; x--, i--) { c = src[i] ? 0 : c + 1; if (c <= g) a[i] = 1; }
    }
    for (x = 0; x < W; x++) {
      for (c = g + 1, y = 0, i = x; y < H; y++, i += W) { c = a[i] ? 0 : c + 1; if (c <= g) b[i] = 1; }
      for (c = g + 1, y = H - 1, i = (H - 1) * W + x; y >= 0; y--, i -= W) { c = a[i] ? 0 : c + 1; if (c <= g) b[i] = 1; }
    }
    return b;
  }

  // The dots reached from (sx, sy) without crossing a wall, going up, down, left and right.
  function flood(wall, W, H, sx, sy) {
    var on = new Uint8Array(W * H), st = [sx, sy], x, y, l, r, i, row, up, dn, c;
    while (st.length) {
      y = st.pop(); x = st.pop(); row = y * W;
      if (on[row + x] || wall[row + x]) continue;
      for (l = x; l > 0 && !wall[row + l - 1] && !on[row + l - 1]; l--) {}
      for (r = x; r < W - 1 && !wall[row + r + 1] && !on[row + r + 1]; r++) {}
      up = dn = false;
      for (i = l; i <= r; i++) {
        on[row + i] = 1;
        if (y > 0) { c = !wall[row - W + i] && !on[row - W + i]; if (c && !up) st.push(i, y - 1); up = c; }
        if (y < H - 1) { c = !wall[row + W + i] && !on[row + W + i]; if (c && !dn) st.push(i, y + 1); dn = c; }
      }
    }
    return on;
  }

  // The area round a tap. d: the picture as dots (red, green, blue and how solid, for each dot, with no paper
  // under it). gap: breaks in a line up to twice this many dots wide count as closed (0, 2 or 5).
  // Answers { on, bare } or { err: "wall" } (the tap is on a line, or too close to one for this Gaps).
  // bare: the tapped place had nothing on it, so the fill can go UNDER the lines it stops at.
  QA.area.inside = function (d, W, H, x, y, gap) {
    x = Math.max(0, Math.min(W - 1, Math.floor(x))); y = Math.max(0, Math.min(H - 1, Math.floor(y)));
    var n = W * H, wall = new Uint8Array(n), i, j, k, a, q, m = 0, s = [0, 0, 0, 0];
    // The tapped colour: the middle of the nine dots there (watercolour is grainy, dot by dot).
    for (j = -1; j <= 1; j++) for (i = -1; i <= 1; i++) {
      if (x + i < 0 || y + j < 0 || x + i >= W || y + j >= H) continue;
      k = ((y + j) * W + x + i) * 4; a = d[k + 3];
      s[0] += d[k] * a / 255; s[1] += d[k + 1] * a / 255; s[2] += d[k + 2] * a / 255; s[3] += a; m++;
    }
    for (i = 0; i < 4; i++) s[i] /= m;
    if (s[3] < 6) {
      for (i = 0, k = 3; i < n; i++, k += 4) if (d[k] > TOL) wall[i] = 1;
    } else {
      for (i = 0, k = 0; i < n; i++, k += 4) {
        a = d[k + 3]; q = a / 255;
        if (Math.abs(a - s[3]) > TOL || Math.abs(d[k] * q - s[0]) > TOL || Math.abs(d[k + 1] * q - s[1]) > TOL || Math.abs(d[k + 2] * q - s[2]) > TOL) wall[i] = 1;
      }
    }
    gap = gap > 0 ? Math.min(12, Math.round(gap)) : 0;
    var thick = spread(wall, W, H, gap);
    if (thick[y * W + x]) return { err: "wall" };
    var bare = s[3] < 6;
    // Back out to the lines (the spread took "gap" dots off every side), then a little way under them: two dots
    // where the fill goes under the lines, one where it is laid over paint.
    return { on: spread(flood(thick, W, H, x, y), W, H, gap + (bare ? 2 : 1)), bare: bare };
  };

  // The inside of a closed line. p: [x, y, x, y, ...] in dots; the last point joins the first. A dot is inside
  // if the line goes round its middle (so a loop that crosses itself has no holes).
  QA.area.loop = function (p, W, H) {
    var on = new Uint8Array(W * H), n = Math.floor(p.length / 2), y0 = H, y1 = -1, i, j, y, cy, X, xa, xb, w, k, a, b;
    if (n < 3) return on;
    for (i = 0; i < n; i++) { y0 = Math.min(y0, p[i * 2 + 1]); y1 = Math.max(y1, p[i * 2 + 1]); }
    for (y = Math.max(0, Math.floor(y0)); y <= Math.min(H - 1, Math.ceil(y1)); y++) {
      cy = y + 0.5; X = [];
      for (i = 0; i < n; i++) {
        j = (i + 1) % n; a = p[i * 2 + 1]; b = p[j * 2 + 1];
        if ((a <= cy) === (b <= cy)) continue;
        X.push([p[i * 2] + (cy - a) / (b - a) * (p[j * 2] - p[i * 2]), b > a ? 1 : -1]);
      }
      X.sort(function (u, v) { return u[0] - v[0]; });
      for (i = 0, w = 0; i < X.length - 1; i++) {
        w += X[i][1];
        if (!w) continue;
        xa = Math.max(0, Math.ceil(X[i][0] - 0.5)); xb = Math.min(W - 1, Math.ceil(X[i + 1][0] - 0.5) - 1);
        for (k = xa; k <= xb; k++) on[y * W + k] = 1;
      }
    }
    return on;
  };

  // The marked dots as an area a drawing can carry: { b: [x, y, w, h], r: [...] } (the top of js/engine.js),
  // with dots: how many dots it covers. null: nothing is marked. { err: "busy" }: too speckled to carry.
  QA.area.pack = function (on, W, H) {
    var x0 = W, y0 = H, x1 = -1, y1 = -1, x, y, i, r = [], runs = 0, dots = 0, at, c, last;
    for (y = 0; y < H; y++) for (x = 0, i = y * W; x < W; x++, i++) if (on[i]) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      y1 = y;
    }
    if (x1 < 0) return null;
    for (y = y0; y <= y1; y++) {
      at = r.length; r.push(0); c = 0; last = x0;
      for (x = x0, i = y * W + x0; x <= x1; x++, i++) {
        if (!on[i]) continue;
        for (c = x; x < x1 && on[i + 1]; x++, i++) {}
        r.push(c - last, x - c + 1); last = x + 1; r[at]++; runs++; dots += x - c + 1;
      }
      if (runs > MAX_RUNS) return { err: "busy" };
    }
    return { b: [x0, y0, x1 - x0 + 1, y1 - y0 + 1], r: r, dots: dots };
  };

  // Puts an area into a drawing (one level of it) and answers its number. The very same area twice is kept
  // once. 0: the drawing already carries as many as it may.
  QA.area.keep = function (doc, A) {
    var all = doc.areas && typeof doc.areas === "object" ? doc.areas : (doc.areas = {}), ids = Object.keys(all), top = 0, i, B, j;
    for (i = 0; i < ids.length; i++) {
      B = all[ids[i]]; top = Math.max(top, Number(ids[i]) || 0);
      if (!B || !B.b || !B.r || B.r.length !== A.r.length || B.b.join() !== A.b.join()) continue;
      for (j = 0; j < A.r.length && B.r[j] === A.r[j]; j++) {}
      if (j === A.r.length) return Number(ids[i]);
    }
    if (ids.length >= QA.area.MAX) return 0;
    all[top + 1] = { b: A.b, r: A.r };
    return top + 1;
  };
  // Lets go of every area no step of the drawing uses (one looked at and not used, for one). Before a save.
  // spare: the number of an area to keep whatever (the one chosen just now, not yet used).
  QA.area.tidy = function (doc, spare) {
    if (!doc || !doc.areas || typeof doc.areas !== "object") return;
    var used = {}, i, o;
    for (i = 0; i < doc.log.length; i++) { o = doc.log[i]; if (o && typeof o.ar === "number") used[o.ar] = 1; }
    Object.keys(doc.areas).forEach(function (id) { if (!used[id] && Number(id) !== spare) delete doc.areas[id]; });
    if (!Object.keys(doc.areas).length) delete doc.areas;
  };
})();
