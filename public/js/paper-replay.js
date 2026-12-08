/* QriousArt paper replay: shows a paper piece growing, picture by picture, with its notes and voice note. */
(function () {
  "use strict";
  var QA = window.QA, PP = QA.paper;
  function $(id) { return document.getElementById(id); }
  if (!QA.isOn("paper")) { location.replace("index.html"); return; }

  var q = new URLSearchParams(location.search);
  var localId = q.get("local"), file = q.get("paper");
  var flip = null, piece = null;

  QA.mountSettings($("settingsBox"));

  function fail(msg) {
    $("canvas").hidden = true;
    $("rMsg").hidden = false; $("rMsg").textContent = msg;
  }

  function load() {
    if (localId) return PP.store.get(localId);
    if (file && PP.okFile(file)) {
      return fetch(QA.pieceUrl("paper", file)).then(function (r) { if (!r.ok) throw new Error("missing"); return r.json(); });
    }
    return Promise.resolve(null);
  }

  function note(dl, label, value) {
    if (!value) return;
    dl.appendChild(QA.el("dt", { text: label }));
    dl.appendChild(QA.el("dd", { text: value }));
  }

  function start(p) {
    if (!PP.isPiece(p)) { fail(localId ? "That paper piece can't be found on this device." : "That paper piece can't be found."); return; }
    piece = PP.clean(p);
    $("rTitle").textContent = piece.title || "Untitled paper piece";
    $("rBy").textContent = file ? "by AJ, on paper" : "on paper";
    document.title = (piece.title || "Paper piece") + " · QriousArt";

    $("aWhen").textContent = PP.fmtDay(piece.day);
    $("aFacts").textContent = piece.frames.length + (piece.frames.length === 1 ? " picture" : " pictures") +
      (piece.took ? ", filmed over " + QA.fmtTime(piece.took) : "");
    var dl = $("aNotes");
    note(dl, "What I used", piece.used);
    note(dl, "What I learned", piece.learned);
    note(dl, "What I would change next time", piece.change);
    if (piece.voice) { $("aVoice").hidden = false; $("voicePlay").src = piece.voice.data; }
    if (localId) { $("editBtn").hidden = false; $("editBtn").href = "paper.html?id=" + encodeURIComponent(piece.id); }
    $("about").hidden = false;

    PP.loadFrames(piece).then(function (images) {
      flip = new PP.Flip($("canvas"), images, {
        w: piece.w, h: piece.h, hold: Number($("pace").value) || 500,
        onframe: function (f) { $("scrub").value = String(Math.round(1000 * f.clock / Math.max(1, f.duration()))); },
        onend: function () { $("playBtn").textContent = "Watch again"; }
      });
      $("controls").hidden = false;
      if (images.length > 1) flip.play(); else $("playBtn").textContent = "Watch again";
    }, function () { fail("The pictures in this piece could not be opened."); });
  }

  $("playBtn").addEventListener("click", function () {
    if (!flip) return;
    if (flip.playing) { flip.pause(); $("playBtn").textContent = "Play"; }
    else { flip.play(); $("playBtn").textContent = "Pause"; }
  });
  $("scrub").addEventListener("input", function (e) {
    if (!flip) return;
    flip.pause(); $("playBtn").textContent = "Play";
    flip.seek(flip.duration() * Number(e.target.value) / 1000);
  });
  $("pace").addEventListener("change", function () { if (flip) flip.setHold(Number($("pace").value) || 500); });
  $("pngBtn").addEventListener("click", function () {
    if (!flip || !piece) return;
    flip.pause(); $("playBtn").textContent = "Watch again";
    flip.seek(flip.duration());
    $("canvas").toBlob(function (b) { if (b) QA.download(QA.slug(piece.title || "paper-piece") + ".png", b); }, "image/png");
  });

  load().then(start, function () { fail("That paper piece couldn't be loaded."); });
})();
