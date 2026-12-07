/* QriousArt paper desk: turns a video (or some photos) of a drawing on paper into a paper piece.
 * Everything happens on this device. Nothing is sent anywhere. */
(function () {
  "use strict";
  var QA = window.QA, PP = QA.paper;
  function $(id) { return document.getElementById(id); }
  if (!QA.isOn("paper")) { location.replace("index.html"); return; }

  QA.mountSettings($("settingsBox"));

  var piece = null, images = [], flip = null, job = null, dirty = false, rec = null, busy = false;

  function show(which) {
    $("chooseBox").hidden = which !== "choose";
    $("workBox").hidden = which !== "work";
    $("editBox").hidden = which !== "edit";
  }
  function setWork(head, text, pct) {
    $("workHead").textContent = head; $("workText").textContent = text; $("workBar").value = pct;
  }
  function makeCanvas(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function wait(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }

  // ---------- from a video ----------
  // A video that was recorded in a browser can say its length is "endless" until it is asked to jump to the end.
  function trueDuration(v) {
    if (isFinite(v.duration) && v.duration > 0) return Promise.resolve(v.duration);
    return new Promise(function (res) {
      var t = setTimeout(fin, 6000);
      function fin() { clearTimeout(t); v.removeEventListener("durationchange", chk); res(isFinite(v.duration) ? v.duration : 0); }
      function chk() { if (isFinite(v.duration) && v.duration > 0) fin(); }
      v.addEventListener("durationchange", chk);
      try { v.currentTime = 1e7; } catch (e) { fin(); }
    });
  }
  function seek(v, t) {
    return new Promise(function (res, rej) {
      var timer = setTimeout(function () { v.removeEventListener("seeked", ok); rej(new Error("slow")); }, 15000);
      function ok() {
        v.removeEventListener("seeked", ok);
        var tries = 0;
        (function ready() {
          if (v.readyState >= 2 || tries++ > 150) { clearTimeout(timer); setTimeout(res, 20); }
          else setTimeout(ready, 20);
        })();
      }
      v.addEventListener("seeked", ok);
      v.currentTime = t;
    });
  }
  function readVideo(file, token) {
    var url = URL.createObjectURL(file), v = document.createElement("video");
    v.muted = true; v.playsInline = true; v.preload = "auto";
    v.setAttribute("playsinline", ""); v.setAttribute("muted", "");
    function done() { try { v.pause(); v.removeAttribute("src"); v.load(); } catch (e) {} URL.revokeObjectURL(url); }
    var ready = new Promise(function (res, rej) {
      v.addEventListener("loadedmetadata", function () { res(); }, { once: true });
      v.addEventListener("error", function () { rej(new Error("unreadable")); }, { once: true });
      setTimeout(function () { rej(new Error("unreadable")); }, 20000);
    });
    v.src = url;
    return ready.then(function () { return trueDuration(v); }).then(function (dur) {
      if (!(v.videoWidth > 0 && v.videoHeight > 0) || !(dur > 0)) throw new Error("unreadable");
      // Some tablets show nothing from a video that has never been played, so play it for a moment first.
      var kick = Promise.resolve().then(function () { return v.play(); }).then(function () { v.pause(); }, function () {});
      return Promise.race([kick, wait(2500)]).then(function () { return dur; });
    }).then(function (dur) {
      var s = Math.min(1, PP.MAX_SIDE / Math.max(v.videoWidth, v.videoHeight));
      var w = Math.round(v.videoWidth * s), h = Math.round(v.videoHeight * s);
      var n = dur < 6 ? Math.max(2, Math.floor(dur * 2)) : Math.max(12, Math.min(PP.MAX_FRAMES, Math.round(dur)));
      var c = makeCanvas(w, h), ctx = c.getContext("2d"), frames = [], i = 0;
      function next() {
        if (token.stop) throw new Error("stopped");
        if (i >= n) { c.width = 0; return { frames: frames, w: w, h: h, took: Math.round(dur * 1000), from: "video" }; }
        var t = Math.max(0, Math.min(dur - 0.05, dur * (i + 0.5) / n));
        return seek(v, t).then(function () {
          ctx.drawImage(v, 0, 0, w, h);
          frames.push(c.toDataURL("image/jpeg", 0.72));
          i++;
          setWork("Making the timelapse", "Picture " + i + " of " + n, Math.round(100 * i / n));
          return next();
        });
      }
      return next();
    }).then(function (out) { done(); return out; }, function (e) { done(); throw e; });
  }

  // ---------- from photos ----------
  function decodePhoto(file) {
    var viaImg = function () {
      var url = URL.createObjectURL(file);
      return PP.loadImage(url).then(function (im) { return { src: im, w: im.naturalWidth, h: im.naturalHeight, free: function () { URL.revokeObjectURL(url); } }; },
        function (e) { URL.revokeObjectURL(url); throw e; });
    };
    if (!window.createImageBitmap) return viaImg();
    return createImageBitmap(file).then(function (b) { return { src: b, w: b.width, h: b.height, free: function () { if (b.close) b.close(); } }; }, viaImg);
  }
  function readPhotos(fileList, token) {
    var list = Array.prototype.slice.call(fileList).filter(function (f) { return /^image\//.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name); });
    if (!list.length) return Promise.reject(new Error("unreadable"));
    // In the order they were taken: camera names count upwards.
    list.sort(function (a, b) { return a.name.localeCompare(b.name, undefined, { numeric: true }); });
    if (list.length > PP.MAX_FRAMES) {
      var pick = [];
      for (var k = 0; k < PP.MAX_FRAMES; k++) pick.push(list[Math.round(k * (list.length - 1) / (PP.MAX_FRAMES - 1))]);
      list = pick;
    }
    var frames = [], w = 0, h = 0, c = null, ctx = null, i = 0, skipped = 0;
    function next() {
      if (token.stop) throw new Error("stopped");
      if (i >= list.length) {
        if (c) c.width = 0;
        if (!frames.length) throw new Error("unreadable");
        return { frames: frames, w: w, h: h, took: 0, from: "photos", skipped: skipped };
      }
      return decodePhoto(list[i]).then(function (ph) {
        if (!c) {
          var s = Math.min(1, PP.MAX_SIDE / Math.max(ph.w, ph.h));
          w = Math.max(1, Math.round(ph.w * s)); h = Math.max(1, Math.round(ph.h * s));
          c = makeCanvas(w, h); ctx = c.getContext("2d");
        }
        // Every photo is fitted inside the first one's shape, so the timelapse does not jump about.
        var f = Math.min(w / ph.w, h / ph.h), dw = ph.w * f, dh = ph.h * f;
        ctx.fillStyle = PP.PAPER; ctx.fillRect(0, 0, w, h);
        ctx.drawImage(ph.src, (w - dw) / 2, (h - dh) / 2, dw, dh);
        frames.push(c.toDataURL("image/jpeg", 0.78));
        ph.free();
      }, function () { skipped++; }).then(function () {
        i++;
        setWork("Putting the photos in order", "Photo " + i + " of " + list.length, Math.round(100 * i / list.length));
        return next();
      });
    }
    return next();
  }

  function startJob(maker, day) {
    if (job) job.stop = true;
    var token = job = { stop: false };
    stopFlip();
    setWork("Making the timelapse", "Opening it...", 0);
    show("work");
    maker(token).then(function (out) {
      if (token.stop) return;
      job = null;
      var now = Date.now();
      dirty = true;
      return openPiece({
        app: "qriousart", kind: "paper", v: 1, id: PP.newId(), title: "", day: day || PP.today(),
        used: "", learned: "", change: "", created: now, updated: now,
        w: out.w, h: out.h, from: out.from, took: out.took, frames: out.frames, voice: null
      }).then(function () {
        if (out.skipped) QA.toast(out.skipped + (out.skipped === 1 ? " photo" : " photos") + " could not be read and was left out.");
      });
    }).catch(function (e) {
      if (token.stop || (e && e.message === "stopped")) return;
      job = null;
      show(piece ? "edit" : "choose");
      QA.toast(e && e.message === "slow"
        ? "The video stopped answering part way. Try a shorter video, or photos."
        : "This browser could not read that. Try photos, or a video saved as MP4.");
    });
  }

  $("videoFile").addEventListener("change", function (e) {
    var f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    startJob(function (token) { return readVideo(f, token); }, f.lastModified ? PP.dayOf(f.lastModified) : "");
  });
  $("photoFiles").addEventListener("change", function (e) {
    var files = e.target.files ? Array.prototype.slice.call(e.target.files) : [];
    e.target.value = "";
    if (!files.length) return;
    startJob(function (token) { return readPhotos(files, token); }, "");
  });
  $("pieceFile").addEventListener("change", function (e) {
    var f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    f.text().then(function (txt) {
      var d = JSON.parse(txt);
      if (!PP.isPiece(d)) throw new Error("not a piece");
      return PP.store.save(d);
    }).then(function (p) { QA.toast("Paper piece added to this device."); buildMine(); return openPiece(p); },
      function () { QA.toast("That file isn't a QriousArt paper piece."); });
  });
  $("cancelBtn").addEventListener("click", function () {
    if (job) job.stop = true;
    job = null;
    show(piece ? "edit" : "choose");
  });

  // ---------- the piece on the desk ----------
  function stopFlip() { if (flip) { flip.destroy(); flip = null; } $("playBtn").textContent = "Play"; }

  function mountFlip() {
    stopFlip();
    flip = new PP.Flip($("flip"), images, {
      w: piece.w, h: piece.h, hold: Number($("pace").value) || 500,
      onframe: function (f) { $("scrub").value = String(Math.round(1000 * f.clock / Math.max(1, f.duration()))); },
      onend: function () { $("playBtn").textContent = "Play again"; }
    });
    flip.seek(flip.duration());   // rest on the finished drawing
    $("flipInfo").textContent = images.length + (images.length === 1 ? " picture" : " pictures") +
      (piece.took ? ", filmed over " + QA.fmtTime(piece.took) : "");
  }

  function openPiece(p) {
    piece = PP.clean(p);
    return PP.loadFrames(piece).then(function (ims) {
      images = ims;
      $("fTitle").value = piece.title; $("fDay").value = piece.day; $("fDay").max = PP.today();
      $("fUsed").value = piece.used; $("fLearned").value = piece.learned; $("fChange").value = piece.change;
      showVoice();
      show("edit");
      mountFlip();
      sizeNote();
      $("editBox").scrollIntoView({ block: "start" });
    }, function () {
      piece = null; show("choose");
      QA.toast("Those pictures could not be opened.");
    });
  }

  function readForm() {
    piece.title = $("fTitle").value; piece.used = $("fUsed").value;
    piece.learned = $("fLearned").value; piece.change = $("fChange").value;
    if (PP.isDay($("fDay").value) && $("fDay").value <= PP.today()) piece.day = $("fDay").value;
  }
  function sizeNote() {
    var mb = PP.toBlob(piece).size / 1048576;
    $("saveNote").textContent = "Saved pieces live in this browser on this device. Download the paper file (about " +
      (mb < 1 ? "1" : String(Math.round(mb))) + " MB) to keep a copy that can't be lost.";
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

  // A phone held above a desk often films sideways or upside down. Each tap turns the picture a quarter turn.
  $("turnBtn").addEventListener("click", function () {
    if (!piece || busy) return;
    busy = true; stopFlip();
    var w = piece.h, h = piece.w, c = makeCanvas(w, h), ctx = c.getContext("2d"), out = [];
    ctx.setTransform(0, 1, -1, 0, w, 0);
    images.forEach(function (im) {
      ctx.drawImage(im, 0, 0, piece.w, piece.h);
      out.push(c.toDataURL("image/jpeg", 0.86));
    });
    c.width = 0;
    piece.frames = out; piece.w = w; piece.h = h; dirty = true;
    PP.loadFrames(piece).then(function (ims) { images = ims; mountFlip(); busy = false; }, function () { busy = false; });
  });

  var againArmed = false;
  $("againBtn").addEventListener("click", function () {
    var b = $("againBtn");
    if (dirty && !againArmed) {
      againArmed = true; b.textContent = "Really? This one isn't saved"; b.classList.add("danger");
      setTimeout(function () { againArmed = false; b.textContent = "Start again"; b.classList.remove("danger"); }, 4000);
      return;
    }
    againArmed = false; b.textContent = "Start again"; b.classList.remove("danger");
    stopRec(true); stopFlip();
    piece = null; images = []; dirty = false;
    history.replaceState(null, "", "paper.html");
    show("choose");
    $("chooseBox").scrollIntoView({ block: "start" });
  });

  ["fTitle", "fDay", "fUsed", "fLearned", "fChange"].forEach(function (id) {
    $(id).addEventListener("input", function () { dirty = true; });
  });

  // ---------- the voice note ----------
  function voiceMsg(msg) { $("voiceHelp").textContent = msg; }
  function showVoice() {
    var has = !!(piece && piece.voice), a = $("voicePlay");
    a.hidden = !has; $("voiceDel").hidden = !has;
    if (has) a.src = piece.voice.data; else { a.removeAttribute("src"); try { a.load(); } catch (e) {} }
    if (!rec) $("recBtn").textContent = has ? "Record it again" : "Record a voice note";
  }
  function clock(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60); }

  function stopRec(discard) {
    if (!rec) return;
    rec.discard = !!discard;
    try { rec.mr.stop(); } catch (e) { rec.stream.getTracks().forEach(function (t) { t.stop(); }); clearInterval(rec.timer); rec = null; showVoice(); }
  }
  function startRec() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      voiceMsg("This browser can't record sound on this page."); return;
    }
    $("recBtn").disabled = true;
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      $("recBtn").disabled = false;
      var type = "";
      ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].some(function (t) {
        if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) { type = t; return true; }
        return false;
      });
      var mr;
      try { mr = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 48000 } : { audioBitsPerSecond: 48000 }); }
      catch (e) { mr = new MediaRecorder(stream); }
      var chunks = [], t0 = Date.now(), mine = { mr: mr, stream: stream, discard: false, timer: 0 };
      rec = mine;
      function tick() {
        var ms = Date.now() - t0;
        $("recBtn").textContent = "Stop recording (" + clock(ms) + ")";
        if (ms >= PP.VOICE_MS) stopRec(false);
      }
      mine.timer = setInterval(tick, 250);
      mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      mr.onstop = function () {
        clearInterval(mine.timer);
        stream.getTracks().forEach(function (t) { t.stop(); });   // the microphone goes off here
        var ms = Date.now() - t0;
        if (rec === mine) rec = null;
        $("recBtn").classList.remove("danger");
        if (mine.discard || !piece) { showVoice(); return; }
        var blob = new Blob(chunks, { type: mr.mimeType || type || "audio/webm" });
        if (!blob.size) { voiceMsg("Nothing was recorded. Try again."); showVoice(); return; }
        var kind = String(blob.type).split(";")[0].toLowerCase();
        if (!/^audio\/[a-z0-9.+-]+$/.test(kind)) kind = "audio/webm";
        var fr = new FileReader();
        fr.onload = function () {
          var b64 = String(fr.result).split(",")[1] || "";
          if (!b64 || !piece) { showVoice(); return; }
          piece.voice = { type: kind, ms: ms, data: "data:" + kind + ";base64," + b64 };
          dirty = true;
          voiceMsg("Voice note recorded (" + clock(ms) + "). Listen back, then save.");
          showVoice(); sizeNote();
        };
        fr.onerror = function () { voiceMsg("The recording could not be kept. Try again."); showVoice(); };
        fr.readAsDataURL(blob);
      };
      mr.start();
      $("recBtn").classList.add("danger");
      voiceMsg("Recording. The microphone goes off when you stop.");
      tick();
    }, function () {
      $("recBtn").disabled = false;
      voiceMsg("The microphone was not allowed, so nothing was recorded. You can allow it for this site in the browser's settings.");
    });
  }
  $("recBtn").addEventListener("click", function () { if (!piece) return; if (rec) stopRec(false); else startRec(); });
  $("voiceDel").addEventListener("click", function () {
    if (!piece) return;
    piece.voice = null; dirty = true;
    voiceMsg("Voice note removed.");
    showVoice(); sizeNote();
  });

  // ---------- keeping it ----------
  function save() {
    if (!piece) return Promise.resolve();
    readForm();
    piece.updated = Date.now();
    $("saveBtn").disabled = true;
    return PP.store.save(piece).then(function (p) {
      piece.title = p.title; piece.used = p.used; piece.learned = p.learned; piece.change = p.change; piece.id = p.id;
      dirty = false;
      $("saveBtn").disabled = false;
      history.replaceState(null, "", "paper.html?id=" + encodeURIComponent(piece.id));
      $("watchBtn").hidden = false; $("watchBtn").href = "paper-replay.html?local=" + encodeURIComponent(piece.id);
      QA.toast("Saved on this device.");
      buildMine();
    }, function () {
      $("saveBtn").disabled = false;
      QA.toast("This browser won't save it here. Download the paper file instead.");
    });
  }
  $("notes").addEventListener("submit", function (e) { e.preventDefault(); save(); });
  $("dlBtn").addEventListener("click", function () {
    if (!piece) return;
    readForm();
    QA.download(PP.fileName(piece), PP.toBlob(piece));
  });

  window.addEventListener("beforeunload", function (e) {
    if (dirty && piece) { e.preventDefault(); e.returnValue = ""; }
  });

  // ---------- my paper pieces (this device) ----------
  function buildMine() {
    var box = $("mine");
    PP.store.list().then(function (list) {
      box.textContent = "";
      if (!list.length) {
        box.appendChild(QA.el("p", { class: "empty", text: "Nothing here yet. Your saved paper pieces will be kept here, on this device." }));
        return;
      }
      list.forEach(function (m) {
        var del = QA.el("button", { class: "btn small", type: "button", text: "Delete" }), armed = false;
        del.addEventListener("click", function () {
          if (!armed) {
            armed = true; del.textContent = "Really delete?"; del.classList.add("danger");
            setTimeout(function () { armed = false; del.textContent = "Delete"; del.classList.remove("danger"); }, 4000);
            return;
          }
          PP.store.remove(m.id).then(function () {
            if (piece && piece.id === m.id) { dirty = true; $("watchBtn").hidden = true; }
            buildMine();
          });
        });
        var watch = "paper-replay.html?local=" + encodeURIComponent(m.id);
        var thumb = QA.el("a", { class: "thumb", href: watch, "aria-label": "Watch " + (m.title || "this paper piece") });
        if (m.w && m.h) thumb.style.aspectRatio = m.w + " / " + m.h;
        if (m.thumb && /^data:image\//.test(m.thumb)) thumb.appendChild(QA.el("img", { src: m.thumb, alt: "" }));
        box.appendChild(QA.el("div", { class: "piece" }, [
          thumb,
          QA.el("div", { class: "meta" }, [
            QA.el("div", { class: "name", text: m.title || "Untitled" }),
            QA.el("div", { class: "when", text: PP.fmtDay(m.day) + " · " + (m.frames || 0) + " pictures" + (m.voice ? " · voice note" : "") }),
            QA.el("div", { class: "acts" }, [
              QA.el("a", { class: "btn small", href: "paper.html?id=" + encodeURIComponent(m.id), text: "Open" }),
              QA.el("a", { class: "btn small", href: watch, text: "Watch" }),
              del
            ])
          ])
        ]));
      });
    }, function () {
      box.textContent = "";
      box.appendChild(QA.el("p", { class: "empty", text: "This browser won't let QriousArt save paper pieces. You can still make one and download the paper file." }));
    });
  }
  buildMine();

  // ---------- open one that is already saved ----------
  var id = new URLSearchParams(location.search).get("id");
  if (id) {
    PP.store.get(id).then(function (p) {
      if (!p || !PP.isPiece(p)) { QA.toast("That paper piece isn't on this device."); return; }
      return openPiece(p).then(function () {
        $("watchBtn").hidden = false; $("watchBtn").href = "paper-replay.html?local=" + encodeURIComponent(p.id);
      });
    }, function () {});
  }
})();
