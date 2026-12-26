/* QriousArt: Share this replay and Share this image (26 Dec 2026, the switch `share`; Clive: "share this replay or
   share this image. So it shares on WhatsApp with nice preview image and explanation").
   FOR A DRAWING ON SHOW ONLY (a shelf piece): never one from this device, a locker or the waiting list.
   Nothing is sent to the server. A tap hands a link, or the public picture, to the device's own share menu.
   The link is a small page the server writes (?a=share in api/aj.php), because WhatsApp runs no scripts. */
(function () {
  "use strict";
  var QA = window.QA;
  if (!QA) return;
  function idOf(file) { return (/^shelf_([A-Za-z][A-Za-z0-9_-]{0,63})\.json$/.exec(file || "") || [])[1] || ""; }
  function link(file) { return new URL("api/aj.php?a=share&d=" + encodeURIComponent(idOf(file)), location.href).href; }

  function replayBtn(it) {
    var b = QA.el("button", { class: "btn small", type: "button", text: "Share this replay" });
    var url = link(it.file), words = (it.title || "A drawing") + ", by " + (it.by || "AJ") + ". Watch it draw itself:";
    function copy() {
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () {
        QA.toast("The link is copied. Paste it into a message.", 4000);
      }, function () { window.prompt("Copy this link:", url); });
    }
    b.addEventListener("click", function () {
      if (!navigator.share) { copy(); return; }
      navigator.share({ title: it.title || "A drawing", text: words, url: url }).catch(function (err) {
        if (!err || err.name !== "AbortError") copy();   // AbortError: the menu was closed without sharing
      });
    });
    return b;
  }
  function imageBtn(it) {
    var can = false, ready = null, word;
    try { can = !!navigator.share && !!navigator.canShare && navigator.canShare({ files: [new File(["x"], "p.jpg", { type: "image/jpeg" })] }); } catch (e) {}
    word = can ? "Share this image" : "Save this image";
    var b = QA.el("button", { class: "btn small", type: "button", text: word });
    function rest() { ready = null; b.textContent = word; }
    // Some devices open the menu only straight from a tap. If fetching the picture took too long, a second tap does it.
    function hand(f) {
      return navigator.share({ files: [f] }).then(rest, function (err) {
        if (err && err.name === "AbortError") { rest(); return; }
        if (!ready) { ready = f; b.textContent = "Tap again to share"; return; }
        rest(); QA.download(f.name, f);
      });
    }
    b.addEventListener("click", function () {
      if (ready) { hand(ready); return; }
      b.disabled = true;
      fetch(it.pic).then(function (r) { if (!r.ok) throw new Error("missing"); return r.blob(); }).then(function (blob) {
        var name = QA.slug(it.title || "drawing") + ".jpg";
        b.disabled = false;
        if (!can) { QA.download(name, blob); return; }
        return hand(new File([blob], name, { type: "image/jpeg" }));
      }).catch(function () { b.disabled = false; QA.toast("That picture couldn't be opened. Try again."); });
    });
    return b;
  }
  QA.share = {
    // it: { file, title, by, pic: the public picture's address, or "" }. No buttons for anything not on show.
    buttons: function (it) {
      if (!QA.isOn("share") || !QA.isOn("shelf") || !it || !idOf(it.file)) return [];
      return it.pic ? [replayBtn(it), imageBtn(it)] : [replayBtn(it)];
    },
    // One Share button that opens into the two, where room is short.
    one: function (it) {
      var two = QA.share.buttons(it);
      if (!two.length) return null;
      var b = QA.el("button", { class: "btn small", type: "button", text: "Share", "aria-expanded": "false" });
      var box = QA.el("span", { class: "share-box" }, [b]);
      b.addEventListener("click", function () {
        box.removeChild(b);
        two.forEach(function (x) { box.appendChild(x); });
        two[0].focus();
      });
      return box;
    }
  };
})();
