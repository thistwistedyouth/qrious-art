/* QriousArt lesson page: a drawing shown as step cards, with the way in to drawing along. */
(function () {
  "use strict";
  var QA = window.QA, ST = QA.steps;
  function $(id) { return document.getElementById(id); }
  if (!QA.isOn("lessons")) { location.replace("index.html"); return; }

  QA.mountSettings($("settingsBox"));
  var src = ST.fromQuery(new URLSearchParams(location.search)), qs = ST.query(src);

  function fail(msg) {
    $("cards").textContent = "";
    $("cards").appendChild(QA.el("p", { class: "empty", text: msg }));
  }

  function show(doc) {
    var got = ST.of(doc), steps = got.steps, R = ST.ranges(doc, steps);
    var title = doc.title || "Untitled drawing";
    $("lTitle").textContent = title;
    document.title = title + ", step by step · QriousArt";
    $("lBy").textContent = ST.by(src, doc) + (steps.length ? " " + steps.length + (steps.length === 1 ? " step." : " steps.") : "");
    if (!steps.length) { fail("There is nothing drawn in this one yet, so there are no steps to show."); return; }

    $("lActs").hidden = false;
    $("alongBtn").href = "studio.html?along=" + src.kind + (src.ref ? "&ref=" + encodeURIComponent(src.ref) : "");
    $("watchBtn").href = "replay.html" + (qs ? "?" + qs : "");
    if (src.kind === "local") { $("editBtn").hidden = false; $("editBtn").href = "steps.html?" + qs; }
    if (!got.saved) {
      $("lNote").hidden = false;
      $("lNote").textContent = "The site cut these steps by itself, wherever the pencil paused or the tool changed." +
        (src.kind === "local" ? " Change the step cards to move the cuts and add your own words." : "");
    }

    var box = $("cards"), thumbs = [];
    box.textContent = "";
    steps.forEach(function (s, k) {
      var c = QA.el("canvas", { width: 8, height: 6 });
      var thumb = QA.el("a", {
        class: "thumb", href: "replay.html?" + (qs ? qs + "&" : "") + "step=" + (k + 1),
        "aria-label": "Watch step " + (k + 1) + " being drawn"
      }, [c]);
      thumb.style.aspectRatio = doc.w + " / " + doc.h;
      thumbs.push(c);
      box.appendChild(QA.el("div", { class: "piece step-card" }, [
        thumb,
        QA.el("div", { class: "meta" }, [
          QA.el("div", { class: "name", text: "Step " + (k + 1) }),
          s.cap ? QA.el("p", { class: "cap", text: s.cap }) : null,
          QA.el("div", { class: "when", text: R[k].strokes + (R[k].strokes === 1 ? " stroke" : " strokes") })
        ])
      ]));
    });
    // The pictures take a moment to draw, so the words go up first.
    if (!(QA.isOn("stepquick") && ST.picturesSlow)) {
      setTimeout(function () {
        ST.pictures(doc, steps, 480, function (k, pic) {
          var c = thumbs[k];
          c.width = pic.width; c.height = pic.height;
          c.getContext("2d").drawImage(pic, 0, 0);
          pic.width = 0;
        });
      }, 60);
      return;
    }
    // The switch `stepquick`: the pictures of one of AJ's public drawings are kept in this browser once drawn
    // (the same store as the small pictures, js/core.js), under a mark made from the drawing and its cuts. While
    // the mark is the same, the next visit shows them at once and draws nothing. Otherwise they are drawn a little
    // at a time, each shown as it is reached.
    var key = src.kind === "art" && QA.pics ? "steps:" + QA.pieceUrl("art", src.ref) : "";
    var mark = [doc.id, doc.updated || 0, doc.log.length, doc.w, doc.h, steps.map(function (s) { return s.at; }).join(",")].join("|");
    function drawThem() {
      var kept = [];
      ST.picturesSlow(doc, steps, 480, function (k, pic) {
        var c = thumbs[k];
        c.width = pic.width; c.height = pic.height;
        c.getContext("2d").drawImage(pic, 0, 0);
        if (key) { try { kept[k] = pic.toDataURL("image/jpeg", 0.8); } catch (e) { key = ""; } }
        pic.width = 0;
      }, function () {
        if (key && kept.length === steps.length) QA.pics.put({ url: key, tag: mark, pics: kept, at: Date.now() });
      });
    }
    if (!key) { drawThem(); return; }
    QA.pics.get(key).then(function (rec) {
      if (!rec || rec.tag !== mark || !Array.isArray(rec.pics) || rec.pics.length !== steps.length) { drawThem(); return; }
      thumbs.forEach(function (c, k) {
        if (typeof rec.pics[k] === "string" && /^data:image\/jpeg;base64,/.test(rec.pics[k])) c.parentNode.replaceChild(QA.el("img", { src: rec.pics[k], alt: "" }), c);
      });
    }, drawThem);
  }

  ST.load(src).then(show, function () {
    fail(src.kind === "local" ? "That drawing can't be found on this device." : "That lesson couldn't be loaded.");
  });
})();
