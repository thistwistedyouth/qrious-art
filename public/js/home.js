/* QriousArt front page: the sketchbook that draws itself, today's prompt, the egg, and the two galleries. */
(function () {
  "use strict";
  var QA = window.QA;
  function $(id) { return document.getElementById(id); }

  QA.mountSettings($("settingsBox"));

  // ---------- the front page in one frame (the switches `frame` and `along`, 16 Dec 2026) ----------
  // Clive: "tidy the front page to have the timeline images scroll vertically at the side of the drawing image,
  // but have it that if someone clicks one of them it changes the image being drawn. This should look like it is
  // on one nicely laid out frame all visible on the screen without scroll even on a mobile. Then below have The
  // daily challenge and the egg. then beneath that draw along with the egg but also include the apple dog and
  // heart and make this a carousel."
  // The page is written in the new order. With `frame` off it is put back as it was: Carry on drawing first, the
  // heading above the book, AJ's gallery as a grid, and no pictures down the side.
  var FRAME = QA.isOn("frame"), ALONG = FRAME && QA.isOn("along");
  // The simple front page (the switch `simple`, 20 Dec 2026; Clive: "Can we just simplify it? Say to just showing
  // the apple being drawn then link to the pics of the others which then gives the option to watch them stroke
  // by stroke ... I think we need a redesign", then "maybe use the face yesterday image ... make as a one stop relay").
  // - ONE drawing is drawn: the newest on the Main timeline, once, 30 seconds at most. Then its finished picture
  //   stays, with "Watch it again". No page turns to the next one: each new drawing meant reading a whole file
  //   and setting up its layers again, a pause of seconds on a slow phone, and more memory each time.
  // - Below it, the small pictures of the others (the ones the server keeps, 360 px across). A tap opens the
  //   timeline's lightbox on that drawing (timeline.html?line=main&see=...), where it can be watched stroke by stroke.
  // - The front page's own lightbox, the pictures down the side and the Draw along carousel are not used, and
  //   nothing on this page is ever drawn from a drawing's strokes except the one drawing being drawn.
  // With the switch off, the page is as it was.
  var SIMPLE = FRAME && QA.isOn("simple");
  if (SIMPLE) {
    $("alongSec").hidden = true;
    $("main").insertBefore($("galSec"), $("hero").nextSibling);
    $("galH").textContent = "More of AJ's pictures";
    $("gallery").classList.add("pics");
    $("galSec").querySelector(".section-head .soft").textContent = "Tap one to see it large, then watch it being drawn stroke by stroke.";
  }
  // The front page as a gallery (the switch `gallery`, 20 Dec 2026; Clive: "Are we better off just showing her pics
  // as a normal gallery on the home page with option to see it being drawn when it loads", then "Yes build it as
  // one relay"). A phone (a touch screen under 600 px across) starts on the newest drawing's finished picture, with
  // "Watch it being drawn"; nothing is drawn or read until that tap. A computer or an iPad still draws it by itself.
  // Every picture opens the full-screen lightbox here (js/lightbox.js), where the drawing can be drawn.
  var GALLERY = SIMPLE && QA.isOn("gallery") && !!QA.lightbox;
  var PHONEPIC = GALLERY && navigator.maxTouchPoints > 0 && Math.min(screen.width || 9999, screen.height || 9999) < 600;
  // The timeline page, opened on one drawing in its lightbox.
  function seeHref(piece) { return "timeline.html?line=main&see=" + encodeURIComponent(piece.file); }
  if (!FRAME) {
    var mainEl = $("main"), frameEl = $("frame");
    mainEl.classList.remove("fr");
    mainEl.insertBefore($("ribbon"), mainEl.firstChild);
    Array.prototype.slice.call(frameEl.querySelectorAll("h1, .lead")).forEach(function (e) { $("heroCol").insertBefore(e, frameEl); });
    mainEl.insertBefore($("galSec"), $("alongSec"));
    $("galSec").hidden = false;
    $("frAll").remove();
  }
  // The drawing may be as tall as the screen leaves room for, so the whole frame shows without scrolling.
  function fit() {
    if (!FRAME) return;
    var row = $("frRow"), box = $("frame"), vh = document.documentElement.clientHeight || window.innerHeight || 0;
    if (!vh) return;
    var r = row.getBoundingClientRect(), under = box.getBoundingClientRect().bottom - r.bottom;
    var h = Math.floor(vh - (r.top + (window.pageYOffset || 0)) - under - 26);
    box.style.setProperty("--fr-h", Math.max(130, Math.min(640, h)) + "px");
  }
  if (FRAME) { fit(); window.addEventListener("resize", fit); window.addEventListener("load", fit); }

  // ---------- today's prompt ----------
  var pi = QA.promptIndex();
  $("promptText").textContent = QA.PROMPTS[pi];
  $("promptBtn").href = "studio.html?prompt=" + pi;
  try {
    $("promptDate").textContent = (FRAME ? "The daily challenge, " : "Today's prompt, ") + new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  } catch (e) {}

  // ---------- the egg ----------
  // How many finished drawings each crack needs. The last number is when it hatches.
  var EGG_STEPS = [0, 1, 2, 4, 7, 10];
  (function () {
    var n = QA.finished.count(), stage = 0;
    for (var i = 0; i < EGG_STEPS.length; i++) if (n >= EGG_STEPS[i]) stage = i;
    $("eggImg").src = "img/egg-" + stage + ".svg";
    var text;
    if (stage >= EGG_STEPS.length - 1) {
      text = "It hatched! AJ is still drawing what was inside.";
      $("eggImg").alt = "A hatched egg with two eyes peeking out";
    } else {
      var left = EGG_STEPS[stage + 1] - n;
      text = (n === 0 ? "Finish a drawing and the egg starts to crack."
        : "You have finished " + n + (n === 1 ? " drawing" : " drawings") + " on this device. " + left + " more for the next crack.");
      $("eggImg").alt = stage === 0 ? "An egg with no cracks" : "An egg with " + stage + (stage === 1 ? " crack" : " cracks");
    }
    $("eggText").textContent = text;

    // If AJ has drawn the egg herself (on the doodle desk), her drawing takes the place of the picture,
    // and draws itself. The nearest stage she has drawn, at or below this one, is used.
    if (!QA.doodles || !QA.isOn("doodles")) return;
    QA.doodles.published().then(function (list) {
      var best = null;
      list.forEach(function (d) { if (d.egg != null && d.egg <= stage && (!best || d.egg > best.egg)) best = d; });
      if (!best) return;
      var img = $("eggImg"), c = QA.el("canvas", { width: 276, height: 276, role: "img", "aria-label": img.alt });
      img.parentNode.replaceChild(c, img);
      var x = c.getContext("2d"), total = QA.doodlePoints(best), t0 = 0;
      var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      function draw(n) {
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.clearRect(0, 0, 276, 276);
        x.strokeStyle = "#2b2b33";
        QA.drawDoodle(x, best, 138, 138, 250, 0, false, n);
      }
      if (still) { draw(); return; }
      (function step(now) {
        if (!t0) t0 = now || performance.now();
        var f = Math.min(1, ((now || t0) - t0) / 1800);
        draw(Math.max(1, total * f));
        if (f < 1) requestAnimationFrame(step); else draw();
      })(0);
    });
  })();

  // ---------- AJ's pieces (the art folder) ----------
  var pieces = [], cache = {}, hero = null, heroIndex = 0, heroTimer = 0;

  // A friend's drawing that AJ chose to show carries the friend's sketchbook name (15 Dec 2026). Every other is AJ's.
  function byOf(piece) { return piece && typeof piece.by === "string" && piece.by ? piece.by : "AJ"; }

  function getDoc(piece) {
    if (piece.demo) return Promise.resolve(cache.demo || (cache.demo = QA.demoDoc()));
    if (cache[piece.file]) return Promise.resolve(cache[piece.file]);
    return fetch(QA.pieceUrl("art", piece.file)).then(function (r) { if (!r.ok) throw new Error("missing"); return r.json(); })
      .then(function (d) { if (!QA.isDoc(d)) throw new Error("not a drawing"); cache[piece.file] = d; return d; });
  }

  // The small picture of a published piece, for the strip beside the drawing and for the Draw along carousel:
  // the one AJ's device sent with it, or the device's own speed copy, or drawn here once and kept.
  function paintSmall(d, c) {
    var P = QA.renderFinal(d), full = QA.el("canvas", { width: d.w, height: d.h });
    P.render(full.getContext("2d"));
    c.width = 400; c.height = Math.round(400 * d.h / d.w);
    c.getContext("2d").drawImage(full, 0, 0, c.width, c.height);
    P.free(); full.width = 0;
  }
  // A drawing put on show before 15 Dec 2026 has no small picture of its own. On a phone or tablet (the switch
  // `herolite`) it is never drawn from its strokes here: that took the whole drawing, all at once, twice, and
  // locked a phone. It shows its name on plain paper until the big frame has drawn it, and then the frame's
  // finished picture is made small, shown and kept on the device for next time.
  var PHONE = QA.isOn("herolite") && navigator.maxTouchPoints > 0, pcs = {}, waiting = {};
  function pieceOf(file) { return pcs[file] || (pcs[file] = QA.piece("art", file)); }
  function plain(c, piece) {
    c.width = 400; c.height = 300;
    var x = c.getContext("2d");
    x.fillStyle = "#fbfbf8"; x.fillRect(0, 0, 400, 300);
    x.fillStyle = "#8a8a95"; x.font = "600 26px system-ui, sans-serif"; x.textAlign = "center";
    x.fillText(piece.title || "Untitled", 200, 160, 360);
  }
  function keepFromFrame(piece) {
    var w = waiting[piece.file], big = $("heroCanvas");
    if (!w || !big.width) return;
    delete waiting[piece.file];
    var c = QA.el("canvas", { width: 400, height: Math.round(400 * big.height / big.width) });
    c.getContext("2d").drawImage(big, 0, 0, c.width, c.height);
    w.cs.forEach(function (k) { k.width = c.width; k.height = c.height; k.getContext("2d").drawImage(c, 0, 0); });
    QA.pieceKeep(w.pc, c);
  }
  function smallPic(piece, c, wait, gone) {
    if (piece.demo) { setTimeout(function () { getDoc(piece).then(function (d) { paintSmall(d, c); }); }, wait); return; }
    if (piece.pic && piece.thumb) { c.parentNode.replaceChild(QA.el("img", { src: QA.pieceUrl("art", piece.thumb), alt: "", loading: "lazy", decoding: "async" }), c); return; }
    if (PHONE) {
      plain(c, piece);
      pieceOf(piece.file).then(function (pc) {
        if (pc.card.img) { if (c.parentNode) c.parentNode.replaceChild(QA.el("img", { src: pc.card.img, alt: "" }), c); return; }
        (waiting[piece.file] = waiting[piece.file] || { pc: pc, cs: [] }).cs.push(c);
        if (pieces[heroIndex] === piece && hero && hero.ended) keepFromFrame(piece);
      }, gone || function () {});
      return;
    }
    QA.piece("art", piece.file).then(function (pc) {
      if (pc.card.img) { c.parentNode.replaceChild(QA.el("img", { src: pc.card.img, alt: "" }), c); return; }
      if (!cache[piece.file]) cache[piece.file] = pc.doc;
      setTimeout(function () { paintSmall(pc.doc, c); QA.pieceKeep(pc, c); }, wait);
    }, gone || function () {});
  }

  // The pictures down the side of the drawing (the switch `frame`): the Main timeline, newest first. A tap on one
  // changes the drawing that is being drawn. The strip scrolls by itself; the page does not.
  function markStrip() {
    if (!FRAME) return;
    var s = $("frStrip");
    Array.prototype.forEach.call(s.children, function (b, i) {
      var on = i === heroIndex;
      b.setAttribute("aria-pressed", on ? "true" : "false");
      if (!on) return;
      if (b.offsetTop < s.scrollTop) s.scrollTop = b.offsetTop - 4;
      else if (b.offsetTop + b.offsetHeight > s.scrollTop + s.clientHeight) s.scrollTop = b.offsetTop + b.offsetHeight - s.clientHeight + 4;
    });
  }
  function buildStrip() {
    if (!FRAME || SIMPLE) return;
    var s = $("frStrip"), real = pieces.filter(function (p) { return !p.demo; });
    s.textContent = "";
    $("frSide").hidden = real.length < 2;
    $("frRow").classList.toggle("has-side", real.length >= 2);
    if (real.length < 2) { fit(); return; }
    pieces.forEach(function (piece, i) {
      var c = QA.el("canvas", { width: 200, height: 150 });
      var b = QA.el("button", { class: "fr-pick", type: "button", "aria-pressed": "false", title: piece.title || "Untitled",
        "aria-label": "Watch " + (piece.title || "this drawing") + " being drawn here" }, [c]);
      b.addEventListener("click", function () { var at = pieces.indexOf(piece); if (at >= 0) playHero(at, "tap"); });
      s.appendChild(b);
      smallPic(piece, c, 500 + i * 300);
    });
    fit();
    markStrip();
  }

  // The cover (the switch `cover`, 20 Dec 2026). A drawing's file can be several megabytes, and until it had all
  // arrived the frame stood empty. A drawing put on show with its finished picture now shows that picture at
  // once, with its name, and the drawing starts when the file is here (never sooner than COVER_MS, so the
  // picture is not a flash). A drawing with no picture of its own starts as it always did.
  var COVER = QA.isOn("cover"), COVER_MS = 900, coverAt = 0, coverOff = 0;
  if ($("heroPic")) $("heroPic").addEventListener("error", function () { this.hidden = true; });
  function names(piece, d) {
    $("heroTitle").textContent = piece.title || (d && d.title) || "Untitled";
    $("heroBy").textContent = piece.demo ? "An example made by code. AJ's first piece will go here." : "by " + byOf(piece) + (piece.date ? ", " + piece.date : "");
    $("heroLink").href = piece.demo ? "replay.html" : "replay.html?art=" + encodeURIComponent(piece.file);
  }
  function cover(piece) {
    var img = $("heroPic"), c = $("heroCanvas");
    if (!img) return;
    clearTimeout(coverOff);
    if (!piece) {   // the drawing starts under the picture as it fades
      if (!img.hidden) { img.classList.add("gone"); coverOff = setTimeout(function () { img.hidden = true; }, 380); }
      coverAt = 0;
      return;
    }
    img.classList.remove("gone");
    if (hero) { hero.destroy(); hero = null; }
    if (piece.w > 0 && piece.h > 0 && (c.width !== piece.w || c.height !== piece.h)) { c.width = piece.w; c.height = piece.h; }   // the frame takes the picture's shape
    img.src = QA.pieceUrl("art", piece.pic);
    img.hidden = false;
    coverAt = Date.now();
    names(piece);
    fit();
  }

  // See the picture (the switch `seepic`, 20 Dec 2026; Clive: "can we have an option that it just loads the image
  // and shows the finished piece"). A tap on the big picture, or "See the picture", opens the finished picture
  // large: the one sent with the drawing, or, for a drawing with none, drawn here once from its strokes.
  var SEEPIC = !SIMPLE && QA.isOn("seepic") && !!$("picDlg");
  // The lightbox (the switch `swipe`, 20 Dec 2026; Clive: "Should it load in a light box and allow swipe to next
  // image?"). It goes through the Main timeline in the order of the pictures down the side: the arrows, a swipe
  // sideways, or the arrow keys. A drawing that is not on the Main timeline (the example egg) is shown alone.
  var SWIPE = SEEPIC && QA.isOn("swipe"), seeList = [], seeAt = 0;
  function picTitle(piece) { return piece.demo ? "The egg" : piece.title || "Untitled"; }
  function seeOne(piece, from) {
    var box = $("picBox"), title = picTitle(piece);
    var q = piece.demo ? "" : "?art=" + encodeURIComponent(piece.file);
    box.textContent = "";
    box.className = "pic-box" + (from ? " from-" + from : "");
    $("picH").textContent = title;
    $("picBy").textContent = piece.demo ? "" : "by " + byOf(piece) + (piece.date ? ", " + piece.date : "");
    $("picSteps").href = "lesson.html" + q;
    $("picWatch").href = "replay.html" + q;
    var many = SWIPE && seeList.length > 1;
    $("picBack").hidden = $("picNext").hidden = $("picCount").hidden = !many;
    if (many) $("picCount").textContent = (seeAt + 1) + " of " + seeList.length;
    var framed = PHONE && !piece.pic && hero && hero.ended && pieces[heroIndex] === piece;
    // The sharp picture when the drawing has one (the switch `sharp`), except in the still pictures for a phone short of memory.
    if (piece.pic) box.appendChild(QA.el("img", { src: QA.pieceUrl("art", piece.full && !still ? piece.full : piece.pic), alt: title }));
    else if (framed) {   // on a phone: the big frame has just drawn it, so its picture is copied, nothing is drawn again
      var big = $("heroCanvas"), cc = QA.el("canvas", { width: big.width, height: big.height, role: "img", "aria-label": title });
      cc.getContext("2d").drawImage(big, 0, 0);
      box.appendChild(cc);
    } else {
      var note = QA.el("p", { class: "soft", text: "Drawing the picture..." });
      box.appendChild(note);
      getDoc(piece).then(function (d) {
        setTimeout(function () {
          if (note.parentNode !== box) return;   // closed, or another picture was asked for
          var c = QA.el("canvas", { width: d.w, height: d.h, role: "img", "aria-label": title }), P = QA.renderFinal(d);
          P.render(c.getContext("2d"));
          P.free();
          box.replaceChild(c, note);
        }, 40);
      }, function () { if (note.parentNode === box) note.textContent = "This picture could not be opened."; });
    }
    // The pictures either side are asked for now, so a swipe shows the next one at once.
    if (many) [seeAt - 1, seeAt + 1].forEach(function (k) {
      var p = seeList[(k + seeList.length) % seeList.length];
      if (p && p.pic) new Image().src = QA.pieceUrl("art", p.full && !still ? p.full : p.pic);
    });
  }
  function seeStep(dir) {
    if (!(SWIPE && seeList.length > 1)) return;
    seeAt = (seeAt + dir + seeList.length) % seeList.length;
    seeOne(seeList[seeAt], dir > 0 ? "right" : "left");
  }
  function showPic(piece) {
    if (!SEEPIC || !piece) return;
    var dlg = $("picDlg"), at = pieces.indexOf(piece);
    seeList = at >= 0 ? pieces.slice() : [piece];
    seeAt = Math.max(0, at);
    seeOne(piece);
    if (dlg.showModal) { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute("open", "");
  }
  if (SEEPIC) {
    $("picClose").addEventListener("click", function () { $("picDlg").close(); });
    $("picDlg").addEventListener("click", function (e) { if (e.target === this) this.close(); });   // a tap beside the picture
    $("picDlg").addEventListener("close", function () { $("picBox").textContent = ""; seeList = []; });
    $("page").classList.add("see");
    $("page").addEventListener("click", function () { showPic(pieces[heroIndex]); });
    $("heroSee").addEventListener("click", function () { showPic(pieces[heroIndex]); });
  }
  // The simple front page: the big picture, and "See the picture", open the timeline's lightbox on it.
  if (SIMPLE) {
    var seeIt = function () { var p = pieces[heroIndex]; if (p && !p.demo) { if (GALLERY) openFront(p); else location.href = seeHref(p); } };
    $("page").classList.add("see");
    $("page").addEventListener("click", seeIt);
    $("heroSee").addEventListener("click", seeIt);
  }
  if (SWIPE) {
    $("picBack").addEventListener("click", function () { seeStep(-1); });
    $("picNext").addEventListener("click", function () { seeStep(1); });
    $("picDlg").addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { seeStep(-1); e.preventDefault(); }
      else if (e.key === "ArrowRight") { seeStep(1); e.preventDefault(); }
    });
    // A swipe: one finger, mostly sideways, at least 40 px. Not while the page is pinched bigger, when a finger
    // moving sideways is looking round the picture.
    var sx = 0, sy = 0, st = 0, one = false;
    $("picDlg").addEventListener("touchstart", function (e) {
      one = e.touches.length === 1;
      if (one) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); }
    }, { passive: true });
    $("picDlg").addEventListener("touchmove", function (e) { if (e.touches.length > 1) one = false; }, { passive: true });
    $("picDlg").addEventListener("touchend", function (e) {
      if (!one || e.touches.length) return;
      one = false;
      var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (window.visualViewport && window.visualViewport.scale > 1.05) return;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5 || Date.now() - st > 900) return;
      seeStep(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  var heroAsk = 0, HERO_MS = 28000, HERO_MAX = 30000;

  // The front page made light for phones (the switch `herolite`, 20 Dec 2026; Clive: "on my daughter's phone it
  // is just locking on the homepage ... we do not want it to be a heavy loading page"). Measured on a pretend
  // slow phone, the drawing kept the page busy almost every moment and held about 123 MB of pictures.
  // - The replay keeps 2 pictures for going back, not 6, shows only the patches that changed, and rests after
  //   each frame as long as the frame took, so a tap or a scroll is always answered (engine.js, opts.rest).
  // - It waits while the drawing is off the screen, while the lightbox is open, and while the tab is hidden.
  // - A tap on a picture down the side shows its finished picture at once, then it draws itself.
  // - STILL: on a phone that says it has little memory (Chrome tells, 2 GB or less) or asks to save data, and on
  //   one found struggling (its frames take STRUGGLE_MS or more, most of the time), the front page shows the finished pictures,
  //   turning the page every STILL_MS, with "Watch it draw" for whoever wants the drawing.
  var LITE = QA.isOn("herolite"), STRUGGLE_MS = 90, STILL_MS = 7000, TAP_HOLD = 1800;
  var heroSeen = true, heroRan = 0, heroSince = 0, heroLive = false, still = false;
  if (LITE) {
    var mem = navigator.deviceMemory, save = navigator.connection && navigator.connection.saveData;
    still = (typeof mem === "number" && mem > 0 && mem <= 2) || !!save;
  }
  function heroGone() { return heroRan + (heroSince ? Date.now() - heroSince : 0); }
  // Plays or waits, as the page is now. Only a replay that should be running (heroLive) is started again.
  function heroHold() {
    if (!LITE || !hero) return;
    var wait = !heroSeen || document.hidden || ($("picDlg") && $("picDlg").open) || (GALLERY && QA.lightbox.isOpen());
    if (wait && hero.playing) { hero.pause(); heroRan = heroGone(); heroSince = 0; }
    else if (!wait && heroLive && !hero.playing && !hero.ended) { heroSince = Date.now(); hero.play(); }
  }
  if (LITE) {
    if (window.IntersectionObserver) new IntersectionObserver(function (es) {
      heroSeen = es[es.length - 1].isIntersecting;
      heroHold();
    }, { threshold: 0.2 }).observe($("page"));
    document.addEventListener("visibilitychange", heroHold);
    if ($("picDlg")) {
      $("picDlg").addEventListener("close", heroHold);
      new MutationObserver(heroHold).observe($("picDlg"), { attributes: true, attributeFilter: ["open"] });
    }
    $("heroPlay").addEventListener("click", function () { if (PHONEPIC) openFront(pieces[heroIndex], true); else playHero(heroIndex, "watch"); });
  } else if (SIMPLE) $("heroPlay").addEventListener("click", function () { if (PHONEPIC) openFront(pieces[heroIndex], true); else playHero(heroIndex, "watch"); });
  // The simple front page: once the drawing has been drawn (or was shown still), "Watch it again" (or "Watch it draw").
  var heroDrawn = false, heroComing = false;   // heroComing: a drawing asked for, its file still on its way
  function stillBar() {
    var p = pieces[heroIndex];
    if (PHONEPIC) { $("heroPlay").hidden = !p || p.demo; $("heroPlay").textContent = "Watch it being drawn"; return; }
    if (SIMPLE) {
      $("heroPlay").hidden = heroLive || heroComing || !p || p.demo || !(heroDrawn || still);
      $("heroPlay").textContent = heroDrawn ? "Watch it again" : "Watch it draw";
      return;
    }
    if (LITE) $("heroPlay").hidden = !still || !(p && p.pic) || heroLive;
  }
  // The simple front page: a drawing that has finished is let go (its layers and its file), and the frame keeps
  // its last picture. Watch it again reads the file afresh (the browser usually still has it).
  function nameCard(piece, words) {
    var hc = $("heroCanvas"), hx = hc.getContext("2d");
    if (hero) { hero.destroy(); hero = null; }
    names(piece);
    hx.fillStyle = "#fbfbf8"; hx.fillRect(0, 0, hc.width, hc.height);
    hx.fillStyle = "#8a8a95"; hx.textAlign = "center";
    hx.font = "600 " + Math.round(hc.width / 22) + "px system-ui, sans-serif";
    hx.fillText(piece.title || "Untitled", hc.width / 2, hc.height / 2, hc.width * 0.9);
    hx.font = Math.round(hc.width / 34) + "px system-ui, sans-serif";
    hx.fillText(words, hc.width / 2, hc.height / 2 + hc.width / 14, hc.width * 0.9);
  }
  // The full-screen lightbox on the front page (the switch `gallery`): every drawing on the Main timeline, in the
  // order shown, the sharp picture when there is one. "Watch it being drawn" reads the drawing then, not before.
  function frontItem(piece) {
    var q = "?art=" + encodeURIComponent(piece.file);
    var it = { title: piece.title || "Untitled", by: "by " + byOf(piece) + (piece.date ? ", " + piece.date : ""),
      links: [{ text: QA.isOn("boxwatch") ? "Full replay" : "Watch it being drawn", href: "replay.html" + q }] };
    if (QA.isOn("lessons")) it.links.push({ text: "See the steps", href: "lesson.html" + q });
    it.watch = function () {
      return fetch(QA.pieceUrl("art", piece.file)).then(function (r) { if (!r.ok) throw new Error("missing"); return r.json(); });
    };
    it.share = { file: piece.file, title: piece.title, by: byOf(piece), pic: piece.pic ? QA.pieceUrl("art", piece.full || piece.pic) : "" };
    if (piece.pic) it.src = QA.pieceUrl("art", piece.full || piece.pic);
    else it.note = "The big picture of this drawing has not been made yet. Tap Watch it being drawn.";
    return it;
  }
  function openFront(piece, play) {
    if (!GALLERY || !piece || piece.demo) return;
    var real = pieces.filter(function (p) { return !p.demo; }), i = real.indexOf(piece);
    if (i < 0) { real = [piece]; i = 0; }
    QA.lightbox.open(real.map(frontItem), i, { play: !!play, onclose: heroHold });
    heroHold();
  }
  function letGo(piece) {
    if (!SIMPLE) return;
    if (hero) { hero.destroy(); hero = null; }
    if (piece && !piece.demo) delete cache[piece.file];
  }

  function endWithPic(piece) {
    var img = $("heroPic");
    heroLive = false;
    cover(piece);                                    // the replay is put away, the picture stands in the frame
    img.classList.add("gone");
    requestAnimationFrame(function () { requestAnimationFrame(function () { img.classList.remove("gone"); }); });
    coverAt = 0;
    if (SIMPLE) { heroDrawn = heroDrawn || !still; letGo(piece); stillBar(); return; }
    stillBar();
    heroTimer = setTimeout(turnPage, still ? STILL_MS : 4000);
  }
  // how: "tap" (a picture down the side), "watch" (the Watch it draw button), or nothing.
  function playHero(index, how) {
    clearTimeout(heroTimer);
    $("page").classList.remove("turn");
    heroIndex = index % pieces.length;
    var piece = pieces[heroIndex], asked = ++heroAsk;
    markStrip();
    heroLive = false; heroComing = true;
    if (LITE && still && piece.pic && how !== "watch") { heroComing = false; endWithPic(piece); names(piece); return; }   // the finished picture only
    var hold = LITE && how === "tap" ? TAP_HOLD : COVER_MS;
    cover(COVER && piece.pic && (LITE ? how !== "watch" : !cache[piece.file]) ? piece : null);
    // The front page as a gallery, on a phone: the finished picture, or the name of a drawing that has none, and
    // nothing is read or drawn until "Watch it being drawn" is tapped.
    if (PHONEPIC && how !== "watch" && !piece.demo) {
      heroComing = false;
      if (piece.pic) { cover(piece); coverAt = 0; } else nameCard(piece, "Tap Watch it being drawn");
      names(piece); stillBar();
      return;
    }
    // The simple front page: a drawing with no picture of its own shows its name while its file comes, not blank paper.
    if (SIMPLE && !piece.pic && !piece.demo && !cache[piece.file] && how !== "watch") nameCard(piece, "Getting it ready...");
    stillBar();
    getDoc(piece).then(function (d) {
      if (asked !== heroAsk) return;   // another picture was tapped while this one was on its way
      var wait = coverAt ? hold - (Date.now() - coverAt) : 0;
      if (wait > 0) return new Promise(function (go) { heroTimer = setTimeout(go, wait); }).then(function () { return d; });
      return d;
    }).then(function (d) {
      if (!d || asked !== heroAsk) return;
      if (hero) hero.destroy();
      if (LITE) for (var f in cache) if (f !== piece.file && f !== "demo") delete cache[f];   // one drawing held at a time
      names(piece, d);
      var tl = QA.journeyFacts(d);   // a zoom drawing plays its whole journey here
      // 30 seconds at most (the switch `hero30`, 20 Dec 2026; Clive: "can we have it play back in a max of 30
      // seconds?"). A drawing shorter than that plays at its real speed, a longer one quicker, so it takes about
      // HERO_MS. A slow device can fall behind on a big stroke, so each frame the speed is raised if it must be.
      // If it is still not finished at HERO_MAX, the finished picture the drawing carries fades in over it and the
      // page turns as usual. Drawing what is left all at once would freeze a slow device for a minute or more.
      // Only the time it is playing counts (it waits off the screen and behind the lightbox).
      var limit = QA.isOn("hero30"), stopped = false, frames = 0, slow = [];
      heroRan = 0; heroSince = Date.now();
      hero = QA.replayer(d, $("heroCanvas"), {
        // 40% slower since 16 Dec 2026 (the switch `heroslow`; Clive: "on the front page reduce the speed of drawing by 40%").
        skip: true, speed: limit ? Math.max(1, tl.totalSkip / HERO_MS) : Math.max(1, tl.totalSkip / 38000 * (QA.isOn("heroslow") ? 0.6 : 1)), sound: false,
        snaps: LITE ? 2 : 0, patch: LITE, rest: LITE ? 1 : 0,
        onframe: limit || LITE ? function (pl) {
          if (stopped || pl.ended) return;
          // Struggling: the middle one of the last 12 frames took STRUGGLE_MS or more (the first few, while
          // the page is still settling, do not count). An odd quick frame cannot hide a phone that is stuck.
          if (LITE && !still && how !== "watch" && piece.pic && ++frames > 4) {
            slow.push(pl.work); if (slow.length > 12) slow.shift();
            if (slow.length === 12 && slow.slice().sort(function (x, y) { return x - y; })[6] >= STRUGGLE_MS) {
              still = true; stopped = true; pl.pause(); setTimeout(function () { if (asked === heroAsk) endWithPic(piece); }, 0); return;
            }
          }
          if (!limit) return;
          var gone = heroGone(), left = pl.duration() - pl.clock, time = HERO_MS - gone;
          if (gone >= HERO_MAX && piece.pic) { stopped = true; pl.pause(); setTimeout(function () { if (asked === heroAsk) endWithPic(piece); }, 0); return; }
          if (left > 0 && left / pl.speed > Math.max(time, 400)) pl.setSpeed(left / Math.max(time, 400));
        } : null,
        onend: function () {
          heroLive = false;
          if (SIMPLE) { heroDrawn = true; setTimeout(function () { if (asked === heroAsk) letGo(piece); }, 0); stillBar(); return; }
          if (PHONE && !piece.pic) keepFromFrame(piece); stillBar(); heroTimer = setTimeout(turnPage, 4000);
        }
      });
      heroLive = true; heroComing = false;
      hero.play();
      heroHold();
      stillBar();
      cover(null);
      fit();
    }, function () {
      if (asked !== heroAsk) return;
      heroComing = false;
      cover(null);
      if (pieces.length > 1) { pieces.splice(heroIndex, 1); buildStrip(); playHero(heroIndex); }
      else { pieces = [{ demo: true }]; buildStrip(); playHero(0); }
    });
  }
  function turnPage() {
    var page = $("page"), reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (LITE && !heroSeen) { heroTimer = setTimeout(turnPage, 2000); return; }   // no page turns while nobody can see them
    if (reduce) { playHero(heroIndex + 1); return; }
    page.classList.add("turn");
    heroTimer = setTimeout(function () { page.classList.remove("turn"); playHero(heroIndex + 1); }, 900);
  }

  // The shelf's list does not say whether a drawing carries step cards, so the front page finds out when it
  // opens the drawing for its small picture, and then lists it under "Draw along" like any other lesson.
  var lessonTimer = 0;
  function noteSteps(piece, d) {
    if (!piece.shelf || Number(piece.steps) > 0 || !Array.isArray(d.steps) || !d.steps.length) return;
    piece.steps = Math.min(24, d.steps.length);
    clearTimeout(lessonTimer);
    lessonTimer = setTimeout(buildLessons, 300);
  }

  function buildGallery() {
    var box = $("gallery");
    box.textContent = "";
    var real = pieces.filter(function (p) { return !p.demo; });
    if (!real.length) {
      box.appendChild(QA.el("p", { class: "empty", text: "AJ's finished pieces will hang here. The first one is on its way." }));
      return;
    }
    real.forEach(function (piece, i) {
      var c = QA.el("canvas", { width: 400, height: 300 });
      var card = QA.el("div", { class: "piece" }, [
        QA.el("a", { class: "thumb", href: "replay.html?art=" + encodeURIComponent(piece.file), "aria-label": "Watch " + (piece.title || "this drawing") + " being drawn" }, [c]),
        QA.el("div", { class: "meta" }, [
          QA.el("div", { class: "name", text: piece.title || "Untitled" }),
          QA.el("div", { class: "when", text: (piece.by ? "by " + byOf(piece) + (piece.date ? ", " : "") : "") + (piece.date || "") })
        ])
      ]);
      box.appendChild(card);
      // A drawing put up with its pictures (15 Dec 2026): its picture is shown as it is, nothing is drawn.
      var own = QA.picOf(piece);
      if (own) {
        if (piece.w > 0 && piece.h > 0) c.parentNode.style.aspectRatio = piece.w + " / " + piece.h;
        c.parentNode.replaceChild(own, c);
        return;
      }
      // Draw the finished picture for the thumbnail, one piece at a time so the page stays smooth.
      // The small picture: from the device's own speed copy if the drawing has not changed (QA.piece, js/core.js).
      // Otherwise the finished picture is drawn here, one piece at a time so the page stays smooth, and kept.
      QA.piece("art", piece.file).then(function (pc) {
        var k = pc.card;
        if (piece.shelf && !(Number(piece.steps) > 0) && k.steps > 0) { piece.steps = k.steps; clearTimeout(lessonTimer); lessonTimer = setTimeout(buildLessons, 300); }
        c.parentNode.style.aspectRatio = k.w + " / " + k.h;
        if (k.img) { c.parentNode.replaceChild(QA.el("img", { src: k.img, alt: "" }), c); return; }
        var d = pc.doc;
        if (!cache[piece.file]) cache[piece.file] = d;
        setTimeout(function () {
          var P = QA.renderFinal(d), full = QA.el("canvas", { width: d.w, height: d.h });
          P.render(full.getContext("2d"));
          c.width = 400; c.height = Math.round(400 * d.h / d.w);
          c.getContext("2d").drawImage(full, 0, 0, c.width, c.height);
          P.free(); full.width = 0;
          QA.pieceKeep(pc, c);
        }, 600 + i * 400);
      }, function () { card.remove(); });
    });
  }

  // The simple front page: the small pictures of the others on the Main timeline, newest first. Only pictures the
  // server keeps are shown; a drawing put on show without one shows its name on plain paper. Nothing is drawn here.
  var PICS_MAX = 12;
  function buildPics() {
    var box = $("gallery"), others = pieces.filter(function (p, i) { return !p.demo && i !== 0; });
    box.textContent = "";
    $("galSec").hidden = !others.length;
    others.slice(0, PICS_MAX).forEach(function (piece) {
      var title = piece.title || "Untitled", own = QA.picOf(piece);
      var a = QA.el("a", { class: "thumb", href: seeHref(piece), "aria-label": "See " + title + " large" },
        [own || QA.el("span", { class: "thumb-name", text: title })]);
      if (piece.w > 0 && piece.h > 0) a.style.aspectRatio = piece.w + " / " + piece.h;
      if (GALLERY) a.addEventListener("click", function (ev) { ev.preventDefault(); openFront(piece); });
      box.appendChild(QA.el("div", { class: "piece" }, [a, QA.el("div", { class: "meta" }, [
        QA.el("div", { class: "name", text: title }),
        QA.el("div", { class: "when", text: (piece.by ? "by " + byOf(piece) + (piece.date ? ", " : "") : "") + (piece.date || "") })
      ])]));
    });
    if (others.length > PICS_MAX) box.appendChild(QA.el("p", { class: "more" }, [QA.el("a", { class: "btn small", href: "timeline.html?line=main", text: "See all " + (others.length + 1) + " on the timeline" })]));
  }

  // ---------- lessons: AJ's pieces that carry step cards ----------
  // Until she publishes one, the example drawing stands in, labelled as an example.
  // A row that scrolls sideways, with its two arrow buttons: Carry on drawing, and the Draw along carousel.
  function arrows(s, back, next) {
    function paint() {
      var more = s.scrollWidth > s.clientWidth + 4;
      back.hidden = next.hidden = !more;
      back.disabled = s.scrollLeft < 4;
      next.disabled = s.scrollLeft + s.clientWidth > s.scrollWidth - 4;
    }
    function move(dir) { s.scrollBy({ left: dir * Math.max(140, s.clientWidth * 0.8), behavior: "smooth" }); }
    back.addEventListener("click", function () { move(-1); });
    next.addEventListener("click", function () { move(1); });
    s.addEventListener("scroll", paint);
    window.addEventListener("resize", paint);
    return paint;
  }
  // The Draw along carousel (the switch `along`): the example egg, then every drawing on the Main timeline. A
  // drawing with no step cards of its own is cut into steps by the site (QA.steps.auto), as lesson.html always did.
  var alPaint = null;
  function buildAlong() {
    var box = $("lessons");
    if (!alPaint) { box.className = "al-strip"; alPaint = arrows(box, $("alBack"), $("alNext")); }
    box.textContent = "";
    [{ demo: true }].concat(pieces.filter(function (p) { return !p.demo; })).forEach(function (piece, i) {
      var c = QA.el("canvas", { width: 400, height: 300 });
      var href = piece.demo ? "lesson.html" : "lesson.html?art=" + encodeURIComponent(piece.file);
      var title = piece.demo ? "The egg" : piece.title || "Untitled";
      var see = SEEPIC ? QA.el("button", { class: "btn small", type: "button", text: "See the picture" }) : null;
      if (see) see.addEventListener("click", function () { showPic(piece); });
      var card = QA.el("div", { class: "piece" }, [
        QA.el("a", { class: "thumb", href: href, "aria-label": "Draw along with " + title }, [c]),
        QA.el("div", { class: "meta" }, [
          QA.el("div", { class: "name", text: title }),
          QA.el("div", { class: "when", text: piece.demo ? "An example made by code, about shading and light." : Number(piece.steps) > 0 ? piece.steps + " steps" : "Step by step" }),
          QA.el("div", { class: "acts" }, [QA.el("a", { class: "btn small", href: href, text: "See the steps" }), see])
        ])
      ]);
      box.appendChild(card);
      smallPic(piece, c, 900 + i * 300, function () { card.remove(); alPaint(); });
    });
    box.scrollLeft = 0;
    alPaint();
  }

  function buildLessons() {
    var box = $("lessons");
    if (!box || !QA.steps || !QA.isOn("lessons") || SIMPLE) return;
    if (ALONG) { buildAlong(); return; }
    var list = pieces.filter(function (p) { return !p.demo && Number(p.steps) > 0; });
    if (!list.length) list = [{ demo: true }];
    box.textContent = "";
    list.forEach(function (piece, i) {
      var c = QA.el("canvas", { width: 400, height: 300 });
      var href = piece.demo ? "lesson.html" : "lesson.html?art=" + encodeURIComponent(piece.file);
      var name = QA.el("div", { class: "name", text: piece.title || "" });
      var when = QA.el("div", { class: "when", text: piece.demo ? "An example made by code. AJ's first lesson will go here." : piece.steps + " steps" });
      var card = QA.el("div", { class: "piece" }, [
        QA.el("a", { class: "thumb", href: href, "aria-label": "Open this lesson" }, [c]),
        QA.el("div", { class: "meta" }, [name, when, QA.el("div", { class: "acts" }, [QA.el("a", { class: "btn small", href: href, text: "See the steps" })])])
      ]);
      box.appendChild(card);
      var own = QA.picOf(piece);
      if (own && piece.title) {
        if (piece.w > 0 && piece.h > 0) c.parentNode.style.aspectRatio = piece.w + " / " + piece.h;
        c.parentNode.replaceChild(own, c);
        return;
      }
      setTimeout(function () {
        getDoc(piece).then(function (d) {
          if (!name.textContent) name.textContent = d.title || "Untitled";
          if (piece.demo) when.textContent = QA.steps.of(d).steps.length + " steps. " + when.textContent;
          var P = QA.renderFinal(d), full = QA.el("canvas", { width: d.w, height: d.h });
          P.render(full.getContext("2d"));
          c.width = 400; c.height = Math.round(400 * d.h / d.w);
          c.getContext("2d").drawImage(full, 0, 0, c.width, c.height);
          c.parentNode.style.aspectRatio = d.w + " / " + d.h;
          P.free(); full.width = 0;
        }, function () { card.remove(); });
      }, 900 + i * 400);
    });
  }

  // AJ's published drawings, with any she has hidden left out (js/aj.js). This is the main feed: the project's
  // pieces, and the drawings AJ has switched on for the feed (the shelf), which come first, newest first.
  // One login (16 Dec 2026, the switch `lines`): the front page shows the Main timeline, AJ's own chosen work.
  var FEED = QA.isOn("onelogin") && QA.isOn("lines") ? "line:main" : "feed";
  // The list is read when the page opens, and again when the page is come back to (the switch `homefresh`,
  // 20 Dec 2026): a browser's Back button shows the page as it was left, so a drawing put on show or taken down
  // on the timeline did not show here until the page was loaded afresh. If nothing changed, nothing is touched.
  var feedWas = null;
  function mark(list) { return list.map(function (p) { return [p.file, p.pic || "", p.title || "", p.by || ""].join("|"); }).join("\n"); }
  function readFeed(again) {
    if (again) QA.shelfAgain();
    return (QA.aj ? QA.aj.published("art", false, FEED) : QA.published("art", FEED))
    .then(function (list) {
      list = list.filter(function (p) { return p && typeof p.file === "string" && /^[a-z0-9][a-z0-9._-]*\.json$/i.test(p.file); });
      var now = mark(list);
      if (again && now === feedWas) return false;
      feedWas = now;
      pieces = list;
      pieces.forEach(function (p) {
        // A drawing from the shelf carries the day it was drawn, not the words "December 2026".
        if (!p.date && typeof p.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(p.day)) {
          try { p.date = new Date(p.day + "T12:00:00").toLocaleDateString("en-GB", { month: "long", year: "numeric" }); } catch (e) {}
        }
      });
      return true;
    }, function () { if (again) return false; pieces = []; return true; })
    .then(function (changed) {
      if (!changed) return;
      if (again) cache = {};   // a drawing may have been saved again under the same name
      if (!FRAME) buildGallery();
      if (SIMPLE) buildPics();
      buildLessons();
      if (!pieces.length) pieces = [{ demo: true }];
      buildStrip();
      playHero(0);
    });
  }
  readFeed(false);

  // ---------- AJ's paper pieces (the paper folder) ----------
  (function () {
    var box = $("paperGallery"), PP = QA.paper;
    if (!box || !PP || !QA.isOn("paper")) return;
    function none() {
      box.textContent = "";
      box.appendChild(QA.el("p", { class: "empty", text: "AJ's paper drawings will be shown here as timelapses. Got one of your own? The paper desk turns a video of it into one." }));
    }
    (QA.aj ? QA.aj.published("paper") : Promise.reject(new Error("none"))).then(function (all) {
      var list = all.filter(function (p) { return p && PP.okFile(p.file); });
      if (!list.length) { none(); return; }
      box.textContent = "";
      list.forEach(function (p) {
        var href = "paper-replay.html?paper=" + encodeURIComponent(p.file);
        var thumb = QA.el("a", { class: "thumb", href: href, "aria-label": "Watch " + (p.title || "this paper piece") + " being drawn" });
        if (p.w > 0 && p.h > 0) thumb.style.aspectRatio = Number(p.w) + " / " + Number(p.h);
        if (typeof p.thumb === "string" && /^[a-z0-9][a-z0-9._-]*\.jpg$/i.test(p.thumb)) {
          thumb.appendChild(QA.el("img", { src: QA.pieceUrl("paper", p.thumb), alt: "", loading: "lazy" }));
        }
        box.appendChild(QA.el("div", { class: "piece" }, [
          thumb,
          QA.el("div", { class: "meta" }, [
            QA.el("div", { class: "name", text: String(p.title || "Untitled") }),
            QA.el("div", { class: "when", text: PP.fmtDay(p.day) || String(p.date || "") })
          ])
        ]));
      });
    }).catch(none);
  })();

  // ---------- my sketchbook (this device) ----------
  // "Carry on drawing": the latest drawings on this device, in a ribbon at the top. A tap opens one in the
  // studio as it was left. Only shown when there is something to carry on with.
  var RIBBON = 12;
  function ribArrows() {
    var s = $("ribStrip"), more = s.scrollWidth > s.clientWidth + 4;
    $("ribBack").hidden = $("ribNext").hidden = !more;
    $("ribBack").disabled = s.scrollLeft < 4;
    $("ribNext").disabled = s.scrollLeft + s.clientWidth > s.scrollWidth - 4;
  }
  function buildRibbon(list) {
    var sec = $("ribbon"), strip = $("ribStrip");
    strip.textContent = "";
    if (!QA.isOn("ribbon") || !list.length) { sec.hidden = true; return; }
    list.slice(0, RIBBON).forEach(function (m) {
      var name = m.title || "Untitled";
      var pic = QA.el("span", { class: "rib-pic" });
      if (m.thumb && /^data:image\//.test(m.thumb)) pic.appendChild(QA.el("img", { src: m.thumb, alt: "" }));
      strip.appendChild(QA.el("a", { class: "rib-item", href: "studio.html?id=" + encodeURIComponent(m.id), "aria-label": "Carry on with " + name, title: name + ", " + QA.fmtDate(m.updated) }, [
        pic, QA.el("span", { class: "rib-name", text: name })
      ]));
    });
    strip.appendChild(QA.el("a", { class: "rib-item new", href: "studio.html", "aria-label": "Start a new drawing" }, [
      QA.el("span", { class: "rib-pic", "aria-hidden": "true", text: "+" }), QA.el("span", { class: "rib-name", text: "New drawing" })
    ]));
    sec.hidden = false;
    strip.scrollLeft = 0;
    ribArrows();
  }
  function ribMove(dir) { var s = $("ribStrip"); s.scrollBy({ left: dir * Math.max(140, s.clientWidth * 0.8), behavior: "smooth" }); }
  $("ribBack").addEventListener("click", function () { ribMove(-1); });
  $("ribNext").addEventListener("click", function () { ribMove(1); });
  $("ribStrip").addEventListener("scroll", ribArrows);
  window.addEventListener("resize", ribArrows);

  function buildMine() {
    var box = $("mine");
    QA.store.list().then(function (list) {
      box.textContent = "";
      buildRibbon(list);
      if (!list.length) {
        box.appendChild(QA.el("p", { class: "empty", text: "Nothing here yet. Open the studio and your drawings will be kept here, on this device." }));
        return;
      }
      list.forEach(function (m) {
        var del = QA.el("button", { class: "btn small", type: "button", text: "Delete" });
        var armed = false;
        del.addEventListener("click", function () {
          if (!armed) { armed = true; del.textContent = "Really delete?"; del.classList.add("danger"); setTimeout(function () { armed = false; del.textContent = "Delete"; del.classList.remove("danger"); }, 4000); return; }
          QA.store.remove(m.id).then(buildMine);
        });
        var thumb = QA.el("a", { class: "thumb", href: "studio.html?id=" + encodeURIComponent(m.id), "aria-label": "Open " + (m.title || "this drawing") });
        if (m.w && m.h) thumb.style.aspectRatio = m.w + " / " + m.h;
        if (m.thumb && /^data:image\//.test(m.thumb)) thumb.appendChild(QA.el("img", { src: m.thumb, alt: "" }));
        box.appendChild(QA.el("div", { class: "piece" }, [
          thumb,
          QA.el("div", { class: "meta" }, [
            QA.el("div", { class: "name", text: m.title || "Untitled" }),
            QA.el("div", { class: "when", text: QA.fmtDate(m.updated) + " · " + (m.strokes || 0) + " strokes" + (m.levels > 1 && QA.isOn("zoom") ? " · zooms " + m.levels + " deep" : "") + (m.finished ? " · finished" : "") }),
            QA.el("div", { class: "acts" }, [
              QA.el("a", { class: "btn small", href: "studio.html?id=" + encodeURIComponent(m.id), text: "Open" }),
              QA.el("a", { class: "btn small", href: "replay.html?local=" + encodeURIComponent(m.id), text: "Replay" }),
              QA.isOn("lessons") ? QA.el("a", { class: "btn small", href: "steps.html?local=" + encodeURIComponent(m.id), text: "Step cards" }) : null,
              del
            ])
          ])
        ]));
      });
    }, function () {
      box.textContent = "";
      $("ribbon").hidden = true;
      box.appendChild(QA.el("p", { class: "empty", text: "This browser won't let QriousArt save drawings. You can still draw and download your picture." }));
    });
  }
  buildMine();
  // Coming back from the studio with the Back button: show the sketchbook and the ribbon as they are now.
  window.addEventListener("pageshow", function (ev) { if (ev.persisted) { buildMine(); if (QA.isOn("homefresh")) readFeed(true); } });

  $("importFile").addEventListener("change", function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    f.text().then(function (txt) {
      var d = JSON.parse(txt);
      if (!QA.isDoc(d) || typeof d.id !== "string") throw new Error("not a drawing");
      var P = QA.renderFinal(d), full = QA.el("canvas", { width: d.w, height: d.h }), strokes = 0;
      P.render(full.getContext("2d"));
      var t = QA.el("canvas", { width: 360, height: Math.round(360 * d.h / d.w) });
      t.getContext("2d").drawImage(full, 0, 0, t.width, t.height);
      d.log.forEach(function (op) { if (op.k === "s") strokes++; });
      d.updated = Date.now();
      return QA.store.save(d, { id: d.id, title: String(d.title || ""), created: d.created, updated: d.updated, w: d.w, h: d.h, strokes: strokes, thumb: t.toDataURL("image/jpeg", 0.82), finished: false });
    }).then(function () { QA.toast("Drawing added to your sketchbook."); buildMine(); },
      function () { QA.toast("That file isn't a QriousArt drawing."); });
    e.target.value = "";
  });
})();
