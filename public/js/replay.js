/* QriousArt replay page: plays a drawing back, stroke by stroke. */
(function () {
  "use strict";
  var QA = window.QA;
  function $(id) { return document.getElementById(id); }

  var q = new URLSearchParams(location.search);
  var localId = q.get("local"), art = q.get("art"), justDone = q.get("done") === "1";
  var stepNo = Math.round(Number(q.get("step"))) || 0;   // step=3 starts the replay at the third step card
  var player = null, doc = null, scrubbing = false;

  QA.mountSettings($("settingsBox"));

  function clockFmt(ms) {
    var s = Math.floor(ms / 1000), m = Math.floor(s / 60);
    s = s % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }
  function fail(msg) {
    $("canvas").hidden = true;
    $("rMsg").hidden = false; $("rMsg").textContent = msg;
  }

  function fitCanvas() {
    var st = $("rstage"), c = $("canvas");
    var s = Math.min((st.clientWidth - 28) / c.width, (st.clientHeight - 28) / c.height);
    if (!(s > 0)) return;
    c.style.width = Math.floor(c.width * s) + "px"; c.style.height = Math.floor(c.height * s) + "px";
  }
  window.addEventListener("resize", fitCanvas);

  function load() {
    if (localId) return QA.store.get(localId);
    if (art && /^[a-z0-9][a-z0-9._-]*\.json$/i.test(art)) {
      return fetch(QA.pieceUrl("art", art)).then(function (r) { if (!r.ok) throw new Error("missing"); return r.json(); });
    }
    return Promise.resolve(QA.demoDoc());
  }

  function start(d) {
    if (!QA.isDoc(d)) { fail("That drawing can't be found on this device."); return; }
    doc = d;
    $("rTitle").textContent = d.title || "Untitled drawing";
    $("rBy").textContent = art ? "by AJ" : (d.demo ? "an example made by code" : "");
    // A friend's drawing that AJ chose to show is by that friend (15 Dec 2026): the shelf's list says whose.
    if (art && QA.onShelf(art) && QA.shelf) QA.shelf().then(function (j) {
      (Array.isArray(j.art) ? j.art : []).forEach(function (p) {
        if (p && p.file === art && typeof p.by === "string" && p.by) $("rBy").textContent = "by " + p.by;
        // The name AJ gave it on the public timeline (the switch `lines`) is the name everyone sees here too.
        if (p && p.file === art && QA.isOn("lines") && typeof p.title === "string" && p.title) {
          $("rTitle").textContent = p.title; document.title = p.title + " \u00b7 QriousArt";
        }
        // Share (the switch `share`): only for a drawing on the public list, as it is named there.
        if (p && p.file === art && QA.share) {
          var pic = p.full || p.pic, it = { file: art, title: p.title || d.title, by: p.by || "", pic: pic ? QA.pieceUrl("art", pic) : "" };
          var one = QA.share.one(it);
          if (one) $("stepsLink").parentNode.insertBefore(one, $("stepsLink"));
          QA.share.buttons(it).forEach(function (b) { b.classList.remove("small"); $("newBtn").parentNode.insertBefore(b, $("newBtn")); });
        }
      });
    });
    document.title = (d.title || "Replay") + " · QriousArt";

    // A drawing with levels to zoom into plays its whole journey. Any other drawing plays as it always has.
    var back = true;
    try { back = localStorage.getItem("qa-zoomback") !== "off"; } catch (e) {}
    $("zback").checked = back;
    player = QA.replayer(d, $("canvas"), {
      speed: 1, skip: false, sound: true, back: back, keys: true,
      onframe: function (p) {
        if (!scrubbing) $("scrub").value = String(Math.round(1000 * p.clock / Math.max(1, p.duration())));
        $("clock").textContent = clockFmt(p.clock) + " / " + clockFmt(p.duration());
      },
      onend: function () { showEnd(); $("playBtn").textContent = "Play"; }
    });
    $("clock").textContent = "0:00 / " + clockFmt(player.duration());
    $("zbackLab").hidden = !player.setBack;
    fitCanvas();
    if (QA.steps && QA.isOn("lessons")) {
      var src = QA.steps.fromQuery(q), qs = QA.steps.query(src);
      $("stepsLink").href = "lesson.html" + (qs ? "?" + qs : "");
      if (stepNo > 1) {
        var R = QA.steps.ranges(d, QA.steps.of(d).steps)[stepNo - 1];
        if (R) player.seek(R.tk0);
      }
    }
    // From a shared link (quick=1): no pauses, and as fast as it takes to last about half a minute.
    if (q.get("quick") === "1" && QA.isOn("share")) {
      player.setSkip(true); $("skip").checked = true;
      var n = Math.max(0, Math.min(6, Math.ceil(Math.log(player.duration() / 40000) / Math.LN2)));
      $("speed").value = String(n); $("speed").dispatchEvent(new Event("input"));
      $("clock").textContent = "0:00 / " + clockFmt(player.duration());
    }
    player.play();
  }

  $("bkBtn").addEventListener("click", function () {
    if (doc) QA.download(QA.slug(doc.title) + ".qriousart.json", new Blob([JSON.stringify(doc)], { type: "application/json" }));
  });
  function showEnd() {
    var tl = player.tl;
    $("endHead").textContent = justDone ? "Finished" : "The end";
    $("endTime").textContent = "Drawn in " + QA.fmtTime(tl.totalKeep);
    $("endStrokes").textContent = tl.strokes + (tl.strokes === 1 ? " stroke" : " strokes") + (tl.levels > 1 ? ", " + tl.levels + " levels deep" : "");
    if (justDone) {
      var n = QA.finished.count();
      $("endNote").hidden = false;
      $("endNote").textContent = "You have finished " + n + (n === 1 ? " drawing" : " drawings") + " on this device. Go and look at the egg.";
      // Not signed in (the switch `backup`, 16 Dec 2026): it lives in this browser only, so a file of it is offered.
      if (localId && doc && QA.isOn("onelogin") && QA.isOn("backup") && !(QA.aj && QA.aj.locker.remembered())) {
        $("endNote").textContent += " You're not signed in, so it is saved in this browser only: save a backup file to be safe.";
        $("bkBtn").hidden = false;
      }
    }
    if (localId) {
      $("keepBtn").hidden = false; $("keepBtn").href = "studio.html?id=" + encodeURIComponent(localId);
      $("newBtn").textContent = "Draw another";
    }
    endShow(true);
  }
  // The end card sits where the controls are, so the picture stays in full view; the picture is fitted again.
  function endShow(on) {
    if ($("endcard").hidden === !on) return;
    $("endcard").hidden = !on;
    $("controls").classList.toggle("ended", on);
    fitCanvas();
  }
  $("endHide").addEventListener("click", function () { endShow(false); });

  $("playBtn").addEventListener("click", function () {
    if (!player) return;
    if (player.playing) { player.pause(); $("playBtn").textContent = "Play"; }
    else { endShow(false); player.play(); $("playBtn").textContent = "Pause"; }
  });
  $("againBtn").addEventListener("click", function () {
    endShow(false); player.seek(0); player.play(); $("playBtn").textContent = "Pause";
  });
  // Dragging the bar: the picture is redrawn once for each frame the screen shows, at the bar's latest place,
  // not once for every small move of the finger (8 Dec 2026: that queued up more drawing than a tablet can do).
  // Since 16 Dec 2026 (the switch `smooth`) a long jump is drawn a little each frame, so the bar follows the
  // finger at once and the picture catches up. The replay waits while the bar is held, then carries on.
  var scrubTo = -1, scrubRaf = 0, held = false, resume = false;
  function scrubEnd() {
    if (held || scrubTo >= 0) return;
    scrubbing = false;
    if (resume) { resume = false; player.play(); }
  }
  function scrubNow() {
    scrubRaf = 0;
    if (!player || scrubTo < 0) return;
    if (player.seek(player.duration() * scrubTo / 1000, 24) === false) { scrubRaf = requestAnimationFrame(scrubNow); return; }
    scrubTo = -1;
    scrubEnd();
  }
  $("scrub").addEventListener("input", function (e) {
    if (!player) return;
    if (!scrubbing) { resume = player.playing; if (resume) player.pause(); }
    scrubbing = true; held = true; endShow(false);
    scrubTo = Number(e.target.value);
    if (!scrubRaf) scrubRaf = requestAnimationFrame(scrubNow);
  });
  $("scrub").addEventListener("change", function () { held = false; scrubEnd(); });
  $("speed").addEventListener("input", function (e) {
    var sp = Math.pow(2, Number(e.target.value));
    $("speedOut").textContent = sp === 1 ? "Real speed" : sp + " times faster";
    if (player) player.setSpeed(sp);
  });
  $("skip").addEventListener("change", function (e) {
    if (!player) return;
    player.setSkip(e.target.checked);
    $("clock").textContent = clockFmt(player.clock) + " / " + clockFmt(player.duration());
  });
  $("zback").addEventListener("change", function (e) {
    try { localStorage.setItem("qa-zoomback", e.target.checked ? "on" : "off"); } catch (err) {}
    if (!player || !player.setBack) return;
    player.setBack(e.target.checked);
    $("clock").textContent = clockFmt(player.clock) + " / " + clockFmt(player.duration());
    if (!player.playing) player.seek(player.clock);
  });
  $("pngBtn").addEventListener("click", function () {
    if (!doc) return;
    $("canvas").toBlob(function (b) { if (b) QA.download(QA.slug(doc.title) + ".png", b); }, "image/png");
  });

  // Edit, always in view (15 Dec 2026, the switch `rerun`): for a drawing on this device, or one of AJ's public
  // drawings that came from this device. As on My timeline, the old one is kept first, then the studio opens.
  function offerEdit(id) {
    if (!QA.isOn("rerun") || !QA.isOn("edit") || !id) return;
    QA.store.get(id).then(function (d) {
      if (!QA.isDoc(d) || d.snapOf) return;
      // Two ways in (15 Dec 2026, Clive: "Can we have an option to update to new version?"): keep this version
      // first as an older version, as Edit on My timeline does, or open it to change it as it is.
      var b = $("editBtn"), now = $("editNowBtn");
      b.hidden = false; now.hidden = false;
      now.addEventListener("click", function () {
        if (player) player.pause();
        location.href = "studio.html?id=" + encodeURIComponent(id);
      });
      b.addEventListener("click", function () {
        b.disabled = true; b.textContent = "Keeping this version";
        if (player) player.pause();
        QA.store.snapshot(id).then(function () { location.href = "studio.html?id=" + encodeURIComponent(id); }, function () {
          b.disabled = false; b.textContent = "Edit, keeping this version";
          QA.toast("The old one couldn't be kept, so nothing was opened. Make some room on this device and try again.");
        });
      });
    }, function () {});
  }
  offerEdit(localId || (/^shelf_([A-Za-z][A-Za-z0-9_-]{0,63})\.json$/.exec(art || "") || [])[1]);
  // Leaving the page lets go of the places to jump back to at once: on a tablet they are a lot of memory.
  window.addEventListener("pagehide", function () { if (player) { player.pause(); if (player._dropKeys) player._dropKeys(); else if (player.pl && player.pl._dropKeys) player.pl._dropKeys(); } });

  load().then(start, function () { fail("That drawing couldn't be loaded."); });
})();
