/* QriousArt core: settings, themes, saving on this device, sounds, small helpers. */
(function () {
  "use strict";
  var QA = window.QA = window.QA || {};

  // ---------- settings ----------
  var DEFAULTS = { theme: "night", sound: true };
  var cache = null;
  function load() {
    if (cache) return cache;
    cache = {};
    try { cache = JSON.parse(localStorage.getItem("qa-settings") || "{}") || {}; } catch (e) { cache = {}; }
    return cache;
  }
  QA.settings = {
    get: function (k) { var s = load(); return k in s ? s[k] : DEFAULTS[k]; },
    set: function (k, v) {
      var s = load(); s[k] = v;
      try { localStorage.setItem("qa-settings", JSON.stringify(s)); } catch (e) {}
    }
  };

  QA.THEMES = [["night", "Night gallery"], ["day", "Daylight"], ["magic", "Magical"], ["neon", "Neon"]];
  QA.applyTheme = function () {
    document.documentElement.setAttribute("data-theme", QA.settings.get("theme"));
  };
  QA.applyTheme();

  // ---------- switches ----------
  // Every new part of the site has a switch. Set one to false and that part goes away:
  // its links are hidden on every page and its own pages send the visitor home.
  QA.SWITCHES = {
    paper: true,    // the paper desk, paper pieces and the timeline (7 Dec 2026)
    doodles: true,  // the doodle desk, the doodle trail brush, and the egg drawn from AJ's doodles (7 Dec 2026)
    lessons: true,  // step cards, the step card maker, and drawing along with a ghost in the studio (7 Dec 2026)
    pads: true,     // the pad stage: four pads that play drawings, mixed on one stage (7 Dec 2026)
    camera: true,   // the camera pad on the pad stage: the device's camera, live, on by a tap only (8 Dec 2026)
    locker: true,   // the sketchbook login: locker.html and the invite word on AJ's sign-in page (8 Dec 2026)
    lockerkeep: true, // leg 2 of the sketchbook login: "Keep a copy in my locker" on My timeline, for a signed-in sketchbook (8 Dec 2026)
    lockerback: true, // leg 3 of the sketchbook login: "Bring to this device" on the login page, for a signed-in sketchbook (8 Dec 2026)
    tools: true,    // My timeline: Edit, Replay, Save picture, Save file and Delete sit on the picture, and a tap on the picture opens it to draw (8 Dec 2026)
    ribbon: true,   // the front page: "Carry on drawing", a ribbon of the latest drawings on this device (8 Dec 2026)
    edit: true,     // Edit on My timeline, which keeps the old version first (8 Dec 2026)
    signin: true,   // AJ's sign-in: her button in the header, signin.html, and Hide on her timeline (8 Dec 2026)
    shelf: true,    // the shelf: pieces kept on the server in shelf/, read beside the project's own (8 Dec 2026)
    zoom: true,     // infinite zoom: Zoom into in the studio, the levels strip, and the journey in a replay (8 Dec 2026, docs/ideas/infinite-zoom.md)
    blend: true,    // the blend tools in the studio: the Blender and Smudge (8 Dec 2026)
    tidy: true,     // My timeline: Choose (tick pieces, then delete the ticked ones) and Duplicate (8 Dec 2026)
    roll: true,     // My timeline: Save to camera roll, through the device's own share sheet, where the device has one (8 Dec 2026)
    books: true,    // a second sketchbook on this device, kept apart from the first, with its switch in Settings (8 Dec 2026)
    quick: true,    // speed: a replay keeps places to jump back to, and a published drawing's small picture is kept on the device (8 Dec 2026)
    post: true,     // AJ chooses what is public: the two switches on My timeline and the list on her sign-in page, for AJ signed in (8 Dec 2026, docs/ideas/aj-public.md)
    // 15 Dec 2026, Clive: "Go live":
    lockerauto: true, // the studio keeps a signed-in sketchbook's locker up to date by itself, studio drawings only (js/aj.js)
    pack: true,     // a drawing is sent to the server packed small with gzip, and unpacked there
    pics: true,     // a public drawing carries its finished picture and a small one, so lists show those instead of drawing strokes
    puton: true,    // "Put on my timeline": one tap on My timeline and in the studio, for AJ signed in
    rerun: true,    // Replay in the studio, with "Back to drawing"; and Edit always in view on a replay of a drawing on this device
    quickopen: true, // the studio keeps a picture of each layer, so opening a drawing does not redraw every stroke
    bin: true,      // Delete on My timeline moves a piece to a recycle bin on this device, to restore or empty (15 Dec 2026)
    neat: true,     // the studio's Draw choice: Straight line, Box, Oval, Triangle, each an ordinary stroke (21 Dec 2026)
    persp: true,    // Warp has Perspective: drag the four corners (21 Dec 2026)
    stepsave: true, // the studio saves each step by itself and a whole copy now and then; QA.store.get joins them (docs/ideas/step-save.md, 21 Dec 2026)
    stepsend: true, // signed in, the new steps go to the sketchbook on the server straight from the open page, a few at a time (one question on the server, in js/aj.js); a SAFE part
    moments: true,  // a drawing keeps a note of earlier moments (a time and how many steps), and My timeline can make a copy from one
    savesafe: true, // a save can never fail without a word: the device store is given a time limit and opened afresh, the studio says Saved or NOT SAVED, a warning stays, and a rescue copy comes back by itself (21 Dec 2026)
    binquick: true, // Delete does not wait for a copy that is going up; the bin is counted from small cards (21 Dec 2026)
    area: true,     // the studio's Area button: a part of the page, found by a tap inside lines (docs/ideas/areas.md, 21 Dec 2026)
    fill: true,     // Fill an area, and the Filled tick on Box, Oval, Triangle, Star and Heart: the step "fill"
    keepin: true,   // Draw round it, Paint inside and Outside instead: strokes kept to an area ("ar")
    grad: true,     // Fade (a fill that fades, straight or round) and Whole page
    choosesteps: true, // the step card maker: Choose the steps myself, by sliding through the drawing and pressing Make a step here (24 Dec 2026)
    fade2: true,    // a fade between two colours she chooses: From and To on the Area bar, To nothing, Swap (24 Dec 2026)
    neatmore: true, // Draw: Star, Heart, Arrow, Curved line, and From the middle
    holdline: false, // a line held still at its end becomes a straight line. OFF since 24 Dec 2026: a line drawn slowly was taken for one held still and was straightened (Clive asked for that to stop). Draw: Straight line is the way to a straight line
    shades: true,   // under the colours: two lighter and two darker shades of the colour chosen
    recent: true,   // under the colours: the six colours last laid on this drawing
    saveas: true,   // the studio's More: "Save and close" and "Save as a copy" (15 Dec 2026)
    // 15 Dec 2026, Clive: "Yes, go live with side/slim-drawings":
    slim: true,     // near the 10 MB limit: a pop-up with a slider that makes a smaller copy (js/slim.js)
    // 15 Dec 2026, Clive: "just build live is fine":
    packlimit: true, // the 10 MB limit counts a drawing packed, as it is sent; it may unpack to 40 MB (js/aj.js)
    friends: true,  // a Sign in button on every page; friends ask AJ to show a drawing, and AJ decides (js/aj.js, js/timeline.js)
    // 15 Dec 2026, Clive: "Can aj have a screen so she can see which words have been given with a note":
    // 16 Dec 2026, the run one-login (docs/ideas/one-login.md), Clive: "Yes to both, start the relay":
    onelogin: true, // one sign-in page for everybody; AJ's sign-in is her sketchbook too; My timeline is saved to the server; My scrapbook
    lines: true,    // public timelines: Main, Community and ones AJ makes; AJ chooses which one a drawing shows on (js/timeline.js, js/signin.js)
    names: true,    // AJ sees the sketchbook login names on her page and can set a new password for one (js/signin.js)
    backup: true,   // not signed in: a plain warning, one backup file of every drawing, opening it again, and a reminder (js/timeline.js)
    smooth: true,   // a replay's frame draws for a short while only, so its bar and buttons answer at once; the end card sits over the controls (16 Dec 2026)
    frame: true,    // the front page in one frame that fits the screen: the drawing with the Main timeline's pictures down its side, then the daily challenge and the egg (16 Dec 2026)
    along: true,    // the front page's Draw along is a carousel: the egg, then every drawing on the Main timeline (16 Dec 2026)
    ghostfade: true, // drawing along in the studio: a slider for how strongly the ghost lines show (16 Dec 2026)
    heroslow: true,  // the front page's drawing draws itself 40% slower (16 Dec 2026)
    cover: true,    // the front page shows a drawing's finished picture at once, and the drawing starts when its file has arrived (20 Dec 2026)
    seepic: true,   // the front page: a tap on the big picture, or "See the picture", opens the finished picture large (20 Dec 2026)
    homefresh: true, // the front page reads the list of public drawings again when it is come back to with the Back button (20 Dec 2026)
    swipe: true,    // the front page's picture viewer is a lightbox: arrows, a swipe sideways or the arrow keys go through the Main timeline (20 Dec 2026)
    hero30: true,   // the front page's drawing draws itself in 30 seconds at most (20 Dec 2026)
    sharp: true,    // a public drawing also carries a sharp picture (1600 across) for the lightbox; AJ can make them for older ones (20 Dec 2026)
    nostrokes: true, // a phone or tablet never draws a whole public drawing from its strokes on the timeline (its small picture and its big view): with no picture of its own it shows its name, or its small picture, and "Watch it being drawn" (20 Dec 2026). Off, it is drawn as before
    tlbox: true,    // the timeline page has the lightbox: a tap on a public drawing's picture, or See the picture on My timeline (20 Dec 2026)
    gallery: true,  // the front page is a gallery: a phone starts on the newest drawing's picture (a computer or iPad still draws it by itself), and every picture opens the full-screen lightbox on the front page itself (20 Dec 2026). Off, as the simple front page was
    fullbox: true,  // the lightbox covers the whole screen (20 Dec 2026). Off, it is a box in the middle as before
    boxwatch: true, // "Watch it being drawn" draws a studio drawing inside the lightbox, in about 30 seconds (20 Dec 2026). Off, the link goes to the replay page
    picwarn: true,  // AJ is told when a drawing went on show but its pictures could not be made on her device, and what to do (20 Dec 2026)
    simple: true,   // the simple front page: one drawing drawn once, the small pictures of the others below it opening the timeline's lightbox; no lightbox, side pictures or Draw along on the front page (20 Dec 2026). Off, the front page is as it was
    herolite: true, // the front page is light on phones: the drawing rests between frames, waits when it cannot be seen, and a struggling phone shows the finished pictures (20 Dec 2026)
    stepquick: true, // the step cards page draws its pictures a little at a time and keeps them on the device, so the next visit shows them at once (16 Dec 2026)
    menu: true,     // the header's Settings button is a menu: My timeline, My scrapbook, Recycle bin, the settings, Sign out; signed in, the Sign in button is gone (16 Dec 2026)
    suggest: true,  // a friend asking AJ to show a drawing says where they would like it, and may suggest a NEW timeline; AJ can make it, and it then says "suggested by" (24 Dec 2026, js/timeline.js, js/signin.js, one question on the server; a SAFE part)
    invitecard: true, // AJ's page: "Copy the invitation" beside a new invite word, and its link opens the sign-up page with the word typed in (24 Dec 2026, js/signin.js, js/locker.js)
    invites: true,  // AJ's invite words on her sign-in page: several open at once, each with a note, claimed by whom, Cancel (js/signin.js)
    fingers: true,  // the studio on a touch screen: a resting hand or a lost finger no longer zooms the paper, Lock paper, and what one finger does (19 Dec 2026)
    swift: true,    // speed, no picture changes: a stroke is laid down and shown inside the patch it touched, and a layer's kept picture is made again only when it changed (19 Dec 2026, js/engine.js)
    keeptool: true, // the studio: picking a colour while on the rubber or a blend tool goes back to the last colour tool used, not always the pencil (19 Dec 2026)
    gentle: true,   // the studio: a drawing that must be drawn again opens in short turns with a note, never frozen; layer pictures are kept one at a time (19 Dec 2026)
    minefirst: true, // the timeline page opens on My timeline on a device signed in to a sketchbook (19 Dec 2026)
    layerdrag: true, // the studio: a layer is moved up or down the list by dragging its small picture, the step "order" (24 Dec 2026). Off, the handle and the two buttons are gone (a drawing that has the step still draws)
    layernames: true, // the studio: a layer can be given a name, kept in the drawing as names:{id: text} (19 Dec 2026)
    calm: true, // My timeline stays still: the list is no longer rebuilt every 5 seconds while a copy waits, its buttons say what they are doing and never stay stuck, and a dropped device store is opened afresh (19 Dec 2026)
    toolside: true, // My timeline: the picture's buttons (Edit, Replay, See the picture, Save, Delete) sit beside the picture with its title, or under it on a phone, and the picture is left clear (28 Dec 2026, Clive: "can we move all the pic options to the right of the pic"). Off: they sit on the picture, as since 8 Dec 2026 (the switch `tools`)
    editcopy: true, // My timeline: "Edit picture" opens a piece as it is, with no older version kept first, and "Edit as a new copy" opens a copy and leaves the piece alone (20 Dec 2026)
    brushes: true, // the studio: a Brushes tile with a tray of eight more brushes, the dry set (charcoal, chalk, crayon, marker) and the paint set (airbrush, dry brush, splatter, glow pen) (20 Dec 2026). Off, the tile is gone; drawings made with them still replay
    blendset: true, // the studio: the Blender and Smudge have Strength, Hardness and Keep edges on the strip, kept in each stroke as bs, bh, bk (20 Dec 2026). Off, they blend as they always did
    strength: true, // the studio: a Strength slider for every brush that lays colour, kept in each stroke as a (20 Dec 2026). Off, every stroke is laid at full strength; strokes that carry it still draw as made
    drip: true, // the studio: the Drip brush in the Brushes tray (20 Dec 2026). Off, it is not in the tray; drawings that have it still draw
    layerplus: true, // the studio: a layer has a Strength slider (the step fade) and "Copy this layer" (layer+ with from) (20 Dec 2026). Off, both are gone; drawings that have them still draw
    inside: true, // the studio: "Colour inside only" for a layer, kept as locks:{id: 1} and in each stroke as in:1 (20 Dec 2026). Off, the tick box is gone and colour goes everywhere
    pick: true, // the studio: pick up a colour from the picture, by the Pick up button or by holding a finger still on the paper (20 Dec 2026). Off, both are gone
    taps: true, // the studio: two fingers tapped on the paper is Undo, three is Redo (20 Dec 2026). Off, taps do nothing
    catchup: true, // the studio: kept layer pictures of an earlier moment of the same drawing are used, and only the steps since are done (20 Dec 2026). Off, pictures that are even one step behind are not used
    standing: true, // a drawing drawn again whole (the studio's long way, and every small picture made from strokes) draws only the steps left standing, not the undone ones (20 Dec 2026). Off, every step is done in turn
    merge: true, // the studio: Merge down in Layers, the step "merge" (20 Dec 2026, docs/ideas/shape.md). Off, the button is gone (a drawing that has merges still draws)
    shape: true, // the studio: Move or resize in Layers (move, resize, turn, flip), the step "shape" with m (20 Dec 2026). Off, the button is gone
    move: true,  // "Move my things": one file of everything kept on this device, for every sketchbook on it, and opening it again (27 Dec 2026, move.html, js/move.js; the run newhome). Off, the page and its links are gone; a moved site still forwards
    front: true, // THE MAIN SITE (28 Dec 2026, the run mainsite; docs/ideas/mainsite.md): only counts at the first address, in a copy stamped "front" (the front door, main/, and a studio that keeps three drawings on the device). Off, that copy behaves as a "moved" one again: every page goes on to AJ's address
    smallprint: true, // THE SMALL PRINT of the main site (the run mainsite, leg 2, LIVE since 28 Dec 2026; main/smallprint.html, docs/ideas/mainsite.md): who runs it, the privacy words and the terms. Off, the page is not one of the main site's pages (it goes on to AJ's address like any other) and the front door does not link to it. tools/check.sh will not let it be on while the page has a blank left to fill in
    friendsonly: true, // AJ's studio is for AJ and her friends (28 Dec 2026, the run mainsite): only counts once the main site is live (QA.MAIN is set by tools/address.js). A new studio drawing is then started only for someone signed in; everyone else is shown the way to the main site. Off, anyone can start one, as before
    accounts: true, // FREE ACCOUNTS AT THE MAIN SITE (the run accounts, the main site's leg 3; docs/ideas/mainsite.md, THE CONTRACT). It only counts in a copy stamped "front". On: the server's program in that copy says the state "front" (tools/address.js gives it only then), the account questions answer there, and the small print says what is kept. Off: the first address is as it was, its program says "moved" and refuses everything. OFF until Clive's "Yes, go live"
    joinopen: true, // the front door's two buttons, "Make a free account" and "Sign in" (the run accounts). It only counts with `accounts` on. Off, nothing on the front door points at the account page. OFF until Clive has made the first real account and says the code arrived
    paying: true, // MEMBERSHIPS AND THE FAMILY ACCOUNT AT THE MAIN SITE (the run paying, the main site's leg 4; docs/ideas/paying.md, THE CONTRACT). It only counts in a copy stamped "front" with `accounts` on. On: the server's program in that copy answers the questions that start pay and fam (tools/address.js tells it only then), the account page shows its membership and family parts, and the small print says what is kept and a membership's terms as plain fact. Off: every answer and every page is as it was. tools/check.sh will not let it be on while the small print's date is not set. ON, LIVE since 29 Dec 2026 (Clive: "Yes, go live"): step one, with nothing pointing at it
    payopen: false, // the buttons that lead to paying, on the front door and the account page, and the one letter "Memberships are open" (the run paying). It only counts with `paying` on. Off, nothing points at paying: the membership part is reached only by typing #member after the account page's address. OFF until Clive has paid once for real and says so
    share: true, // Share this replay and Share this image, for drawings on show only (26 Dec 2026, js/share.js; the page WhatsApp reads is ?a=share in api/aj.php). Off, the buttons are gone
    warp: true // the studio: Warp in Layers and on the Move bar, the step "shape" with box and w (20 Dec 2026). Off, the button is gone
  };
  QA.isOn = function (name) { return QA.SWITCHES[name] !== false; };

  // ---------- a second sketchbook on this device (the switch `books`, 8 Dec 2026) ----------
  // So that Dad can try things on AJ's device without his test drawings landing among hers. Each sketchbook
  // has its own drawings, paper pieces, doodles, pad stage and egg, all kept in this browser under their own
  // names. The first sketchbook keeps the names it always had, so nothing of AJ's moves. Nothing is sent
  // anywhere, and in the second sketchbook the buttons that send a drawing to the server are not offered.
  QA.BOOKS = [["", "AJ's sketchbook"], ["dad", "Dad's sketchbook"]];
  QA.book = function () {
    if (!QA.isOn("books")) return "";
    try { return localStorage.getItem("qa-book") === "dad" ? "dad" : ""; } catch (e) { return ""; }
  };
  // The name a thing is kept under in this browser: its old name in the first sketchbook, name-dad in the second.
  QA.bookKey = function (name) { var b = QA.book(); return b ? name + "-" + b : name; };
  // ---------- the site's address, and a move to a new one (the run newhome, 27 Dec 2026; docs/ideas/newhome.md) ----------
  // tools/address.js writes the next three lines from the one setting, tools/site.json: never by hand.
  // QA.MOVED is empty where the site lives; at the OLD address it says "paused" or "moved" (docs/SCRIPT-NOTES.md, js/core.js).
  QA.ADDRESS = "https://aj.qriousart.com";
  QA.MOVED = { mode: "", to: "" };
  QA.MAIN = "https://qriousart.com";
  QA.host = function (a) { return String(a || QA.ADDRESS).replace(/^https?:\/\//, ""); };
  // THE MAIN SITE (the run mainsite, 28 Dec 2026; docs/ideas/mainsite.md). At the first address a copy can say
  // "front": the front door and the pages named here work there; every other page goes on to QA.MOVED.to.
  if (QA.MOVED.mode === "front" && !QA.isOn("front")) QA.MOVED.mode = "moved";   // (the switch `front`, off: forward everything, as before)
  QA.FRONT = QA.MOVED.mode === "front";
  QA.FRONT_PAGES = ["", "index.html", "studio.html", "replay.html", "steps.html", "lesson.html", "timeline.html", "move.html"];
  if (QA.isOn("smallprint")) QA.FRONT_PAGES.push("smallprint.html");   // (the switch `smallprint`: the main site's small print, leg 2)
  if (QA.isOn("accounts")) QA.FRONT_PAGES.push("account.html");        // (the switch `accounts`: the main site's account page, leg 3)
  QA.frontPage = function (href) { return QA.FRONT_PAGES.indexOf(String(href || "").split(/[?#]/)[0].split("/").pop()) !== -1; };
  // AJ AND HER FRIENDS ONLY (the switch `friendsonly`; Clive, 27 and 28 Dec 2026: "Yes", and "Just studio"). Where
  // the site lives, ONCE THE MAIN SITE IS LIVE (QA.MAIN says its address), the studio starts a new drawing only for
  // someone signed in: AJ, or a friend she invited. Everyone else is shown the way to the main site. A drawing the
  // device already keeps still opens. Before the main site is live this is false and nothing changes. It counts only
  // AT THE ADDRESS THE SITE LIVES AT: on a computer where the site is only being looked at or tested, anyone draws.
  QA.FRIENDS_ONLY = !QA.MOVED.mode && /^https?:\/\/[a-z0-9.:-]+$/.test(QA.MAIN) && QA.MAIN !== QA.ADDRESS && location.origin === QA.ADDRESS && QA.isOn("friendsonly");
  QA.FRONT_KEEP = 3;   // how many studio drawings a device keeps at the main site before an account (Clive, 27 Dec 2026)
  // How many things of a person's own this device keeps, in every sketchbook on it. A store that is not there
  // is never made by looking. If the device will not say, the answer is -1, which counts as "something".
  QA.kept = function () {
    function count(name, store) {
      return new Promise(function (res) {
        var rq;
        try { rq = indexedDB.open(name); } catch (e) { res(-1); return; }
        rq.onupgradeneeded = function () { try { rq.transaction.abort(); } catch (e) {} };   // not there: leave it so
        rq.onerror = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); res(rq.error && rq.error.name === "AbortError" ? 0 : -1); };
        rq.onsuccess = function () {
          var db = rq.result, c;
          try { c = db.transaction(store, "readonly").objectStore(store).count(); } catch (e) { db.close(); res(0); return; }
          c.onsuccess = function () { db.close(); res(c.result || 0); };
          c.onerror = function () { db.close(); res(-1); };
        };
      });
    }
    var jobs = [], n = 0;
    QA.BOOKS.forEach(function (b) {
      var s = b[0] ? "-" + b[0] : "";
      jobs.push(count("qriousart" + s, "meta"), count("qriousart-paper" + s, "meta"), count("qriousart-bin" + s, "items"));
      try {
        if ((JSON.parse(localStorage.getItem("qa-doodles" + s) || "[]") || []).length) n++;
        if (localStorage.getItem("qa-rescue" + s)) n++;
      } catch (e) { n++; }
    });
    var all = Promise.all(jobs).then(function (r) { return r.some(function (x) { return x < 0; }) ? -1 : r.reduce(function (a, x) { return a + x; }, n); });
    return Promise.race([all, new Promise(function (res) { setTimeout(function () { res(-1); }, 4000); })]);
  };
  // AT THE OLD ADDRESS AFTER THE MOVE: every page goes to the same page at the new address, the rest of its
  // address carried along whole and unread. A device that keeps things here goes to "Move my things" first.
  (function () {
    var M = QA.MOVED;
    if (QA.FRONT && /^https?:\/\/[a-z0-9.:-]+$/.test(M.to)) {
      // The main site: its own pages stay; any other page goes on, and nobody is sent to "Move my things" first.
      if (QA.FRONT_PAGES.indexOf(location.pathname.split("/").pop()) !== -1) { document.documentElement.setAttribute("data-front", ""); return; }
      document.documentElement.style.visibility = "hidden";
      try { window.stop(); } catch (e) {}
      location.replace(M.to + location.href.slice(location.origin.length));
      return;
    }
    if (M.mode !== "moved" || !/^https?:\/\/[a-z0-9.:-]+$/.test(M.to) || /(^|\/)move\.html$/.test(location.pathname)) return;
    document.documentElement.style.visibility = "hidden";
    try { window.stop(); } catch (e) {}
    var on = M.to + location.href.slice(location.origin.length);
    QA.movedGo = QA.kept().then(function (n) { location.replace(n && QA.isOn("move") ? "move.html" : on); },
      function () { location.replace(QA.isOn("move") ? "move.html" : on); });
  })();
  document.addEventListener("DOMContentLoaded", function () {
    if (QA.MOVED.mode !== "paused" || document.getElementById("qa-moving")) return;
    document.body.insertBefore(QA.el("p", { id: "qa-moving", role: "status",
      text: "QriousArt is moving to a new address today. Your drawings are still saved on this device. Signing in, and saving to a sketchbook, are resting for a little while." }), document.body.firstChild);
  });
  document.addEventListener("DOMContentLoaded", function () {
    Array.prototype.forEach.call(document.querySelectorAll("[data-switch]"), function (e) {
      if (!QA.isOn(e.getAttribute("data-switch"))) e.hidden = true;
    });
  });

  // ---------- the shelf (leg 1 of docs/DOOR.md, 8 Dec 2026) ----------
  // What AJ puts on show lives on the server in shelf/, never in the project, so that an upload
  // from the project cannot touch it. One list, shelf/index.json, says what is on it: {art:[...], paper:[...]},
  // each line shaped like a line of art/index.json or paper/index.json. Only AJ's sign-in writes to it
  // (api/aj.php, the questions that start post). A line carries on: {timeline, feed}: where that drawing shows.
  // A piece on the shelf has a name that starts "shelf_", which no piece in the project may. So a name says
  // where a piece is, and every link to a piece works for both without knowing which it is.
  var SHELF_PIECE = /^shelf_[a-z0-9][a-z0-9._-]{0,150}\.json$/i, SHELF_PIC = /^shelf_[a-z0-9][a-z0-9._-]{0,150}\.jpg$/i;
  QA.onShelf = function (name) { return typeof name === "string" && /^shelf_/i.test(name); };
  // Where a published piece, or its small picture, is: QA.pieceUrl("art", "egg.qriousart.json").
  QA.pieceUrl = function (folder, name) { return (QA.onShelf(name) && QA.isOn("shelf") ? "shelf/" : "") + folder + "/" + name; };
  function getList(url) {
    return fetch(url, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error("none"); return r.json(); });
  }
  var shelfP = null;
  QA.shelf = function () {
    if (!QA.isOn("shelf")) return Promise.resolve({});
    if (!shelfP && QA.FRONT) shelfP = Promise.resolve({});   // the main site shows only the pieces put in the project for it
    if (!shelfP) shelfP = getList("shelf/index.json").then(function (j) { return j && typeof j === "object" ? j : {}; }, function () { return {}; });
    return shelfP;
  };
  // A public drawing's own picture (the switch `pics`, 15 Dec 2026), or null if it has none: the small one, or the
  // bigger one on a sharp screen, fetched only when it scrolls near. Nothing is drawn from strokes.
  QA.picOf = function (p) {
    if (!p || !p.pic || !p.thumb) return null;
    var s = QA.pieceUrl("art", p.thumb);
    return QA.el("img", { src: s, srcset: s + " 360w, " + QA.pieceUrl("art", p.pic) + " 800w", sizes: "(max-width: 700px) 92vw, 400px",
      alt: "", loading: "lazy", decoding: "async" });
  };
  // After AJ changes what is public, the next read asks the server for the shelf's list afresh.
  QA.shelfAgain = function () { shelfP = null; };
  // ---------- the public timelines, "lines" (the switch `lines`, 16 Dec 2026) ----------
  // The shelf's list names them: lines: [{id, name}], Main and Community always there and first. Each public
  // drawing carries its line. One put up before there were any reads as Community if it is a friend's (it has
  // "by"), otherwise Main: the same rule as the server's (api/aj.php, postIndex).
  var LINE_ID = /^[a-z][a-z0-9]{1,15}$/;
  QA.lines = function () {
    return QA.shelf().then(function (j) {
      var out = [{ id: "main", name: "Main timeline" }, { id: "community", name: "Community timeline" }];
      (Array.isArray(j.lines) ? j.lines : []).forEach(function (l) {
        if (!l || typeof l.id !== "string" || !LINE_ID.test(l.id) || typeof l.name !== "string" || !l.name.trim()) return;
        var name = l.name.trim().slice(0, 30), had = null;
        out.forEach(function (o) { if (o.id === l.id) had = o; });
        if (had) had.name = name;
        // by: the sketchbook name of the friend who suggested this timeline (24 Dec 2026, the switch `suggest`)
        else out.push(typeof l.by === "string" && /^[A-Za-z0-9][A-Za-z0-9 _-]{0,22}[A-Za-z0-9]$/.test(l.by) && QA.isOn("suggest") ? { id: l.id, name: name, by: l.by } : { id: l.id, name: name });
      });
      return out.slice(0, 10);
    });
  };
  QA.lineOf = function (p, lines) {
    var ok = p && typeof p.line === "string" && LINE_ID.test(p.line) && (!lines || lines.some(function (l) { return l.id === p.line; }));
    return ok ? p.line : p && typeof p.by === "string" && p.by ? "community" : "main";
  };
  // ---------- My scrapbook, for a piece that is not in a sketchbook on the server (the switch `onelogin`) ----------
  // A piece moved off My timeline but kept. For a drawing in a signed-in sketchbook the server remembers this
  // (its `where`); for everything else (paper pieces, a visitor who is not signed in) this browser does, here.
  QA.scrap = {
    read: function () { try { var m = JSON.parse(localStorage.getItem(QA.bookKey("qa-scrap"))); return m && typeof m === "object" ? m : {}; } catch (e) { return {}; } },
    has: function (kind, id) { return QA.scrap.read()[kind + ":" + id] === 1; },
    set: function (kind, id, on) {
      var m = QA.scrap.read();
      if (on) m[kind + ":" + id] = 1; else delete m[kind + ":" + id];
      try { localStorage.setItem(QA.bookKey("qa-scrap"), JSON.stringify(m)); } catch (e) {}
    }
  };
  // AJ's published pieces in one folder ("art" or "paper"): the shelf's first, then the project's.
  // where is "timeline" (AJ's timeline) or "feed" (the front page): a shelf piece AJ has not switched on for
  // that place is left out. With no where, every public piece is given. The project's pieces show everywhere.
  QA.published = function (folder, where) {
    var own = getList(folder + "/index.json").then(function (j) { return j && Array.isArray(j.pieces) ? j.pieces : []; }, function () { return []; });
    // where can also be "line:main": the drawings on that public timeline. The project's own pieces count as Main's.
    var line = typeof where === "string" && where.slice(0, 5) === "line:" ? where.slice(5) : "";
    return Promise.all([own, QA.shelf(), line ? QA.lines() : null]).then(function (r) {
      var mine = r[0].filter(function (p) { return p && typeof p.file === "string" && !QA.onShelf(p.file) && (!line || line === "main"); });
      var up = (Array.isArray(r[1][folder]) ? r[1][folder] : []).filter(function (p) {
        if (!(p && typeof p === "object" && typeof p.file === "string" && SHELF_PIECE.test(p.file))) return false;
        if (line) return QA.lineOf(p, r[2]) === line;   // one public timeline (the switch `lines`)
        return !where || !p.on || typeof p.on !== "object" || p.on[where] === true;
      }).slice(0, 2000).map(function (p) {
        var q = {}, k;
        for (k in p) if (Object.prototype.hasOwnProperty.call(p, k)) q[k] = p[k];
        if (!(typeof q.thumb === "string" && SHELF_PIC.test(q.thumb))) delete q.thumb;
        if (!(typeof q.pic === "string" && SHELF_PIC.test(q.pic)) || !q.thumb || !QA.isOn("pics")) { delete q.pic; delete q.thumb; }
        if (!(typeof q.full === "string" && SHELF_PIC.test(q.full)) || !q.pic || !QA.isOn("sharp")) delete q.full;   // the sharp one (20 Dec 2026)
        q.shelf = true;
        return q;
      });
      return up.concat(mine);
    });
  };

  // ---------- small pictures of published drawings, kept on the device (the switch `quick`, 8 Dec 2026) ----------
  // A published drawing has no small picture of its own: a page opens the whole drawing and draws every stroke
  // to make one. That is slow, so the picture and the few facts a list shows are kept here once made, in a
  // browser store of their own (qriousart-pics). The file's own stamp from the server (when it last changed)
  // is kept beside them: a drawing that has changed is drawn afresh. Only what is already public is kept,
  // nothing about the visitor, and nothing is sent anywhere.
  var picDb = null;
  function picOpen() {
    if (picDb) return picDb;
    picDb = new Promise(function (res, rej) {
      var rq;
      try { rq = indexedDB.open("qriousart-pics", 1); } catch (e) { rej(e); return; }
      rq.onupgradeneeded = function () { if (!rq.result.objectStoreNames.contains("pics")) rq.result.createObjectStore("pics", { keyPath: "url" }); };
      rq.onsuccess = function () { res(rq.result); };
      rq.onerror = function () { rej(rq.error); };
    });
    return picDb;
  }
  QA.PICS_WAIT = 3000;
  QA.pics = {
    // (the switch `savesafe`) This store only saves time: a drawing whose kept picture does not come is read
    // and drawn instead. So it is given three seconds and no more. Before, a store that never answered left
    // the front page and the timelines with no pictures at all until the page was loaded again.
    get: function (url) {
      if (!QA.isOn("quick")) return Promise.resolve(null);
      var asked = picOpen().then(function (db) {
        return new Promise(function (res) {
          var rq = db.transaction("pics", "readonly").objectStore("pics").get(url);
          rq.onsuccess = function () { res(rq.result || null); };
          rq.onerror = function () { res(null); };
        });
      }).catch(function () { return null; });
      if (!QA.isOn("savesafe")) return asked;
      return new Promise(function (res) {
        var t = setTimeout(function () { picDb = null; res(null); }, QA.PICS_WAIT);
        asked.then(function (v) { clearTimeout(t); res(v); });
      });
    },
    put: function (rec) {
      if (!QA.isOn("quick") || !rec || !rec.url || !rec.tag) return;
      picOpen().then(function (db) { db.transaction("pics", "readwrite").objectStore("pics").put(rec); }).catch(function () {});
    }
  };
  // One published drawing, for a list: {url, tag, card, doc}. card is {img, w, h, title, created, strokes,
  // totalKeep, levels, steps}. If the small picture is already kept and the file has not changed, the drawing
  // itself is not read at all (doc is null). Otherwise doc is the drawing, card.img is "", and whoever draws
  // the small picture hands it back with QA.pieceKeep.
  QA.piece = function (folder, file) {
    var url = QA.pieceUrl(folder, file);
    return Promise.all([fetch(url, { cache: "no-cache" }), QA.pics.get(url)]).then(function (r) {
      var res = r[0], rec = r[1];
      if (!res.ok) throw new Error("missing");
      var tag = res.headers.get("ETag") || res.headers.get("Last-Modified") || "";
      if (rec && tag && rec.tag === tag && rec.card && rec.card.img) {
        try { if (res.body && res.body.cancel) res.body.cancel(); } catch (e) {}
        return { url: url, tag: tag, card: rec.card, doc: null };
      }
      return res.json().then(function (d) {
        if (!QA.isDoc(d)) throw new Error("not a drawing");
        var f = QA.journeyFacts(d);
        return { url: url, tag: tag, doc: d, card: {
          img: "", w: d.w, h: d.h, title: String(d.title || ""), created: Number(d.created) || 0,
          strokes: f.strokes, totalKeep: f.totalKeep, levels: f.levels,
          steps: Array.isArray(d.steps) ? Math.min(24, d.steps.length) : 0
        } };
      });
    });
  };
  // The small picture just drawn on a canvas is kept for next time.
  QA.pieceKeep = function (piece, canvas) {
    if (!piece || !piece.tag || !QA.isOn("quick")) return;
    try { piece.card.img = canvas.toDataURL("image/jpeg", 0.82); } catch (e) { return; }
    QA.pics.put({ url: piece.url, tag: piece.tag, card: piece.card, at: Date.now() });
  };

  // ---------- helpers ----------
  QA.el = function (tag, attrs, kids) {
    var e = document.createElement(tag), k;
    if (attrs) for (k in attrs) {
      if (k === "text") e.textContent = attrs[k];
      else if (k === "class") e.className = attrs[k];
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== false && attrs[k] != null) e.setAttribute(k, attrs[k] === true ? "" : attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  };

  QA.fmtTime = function (ms) {
    var s = Math.round(ms / 1000);
    if (s < 60) return s + " s";
    var m = Math.floor(s / 60); s = s % 60;
    if (m < 60) return m + " min " + (s ? s + " s" : "");
    var h = Math.floor(m / 60); m = m % 60;
    return h + " h " + m + " min";
  };

  QA.fmtDate = function (ts) {
    try { return new Date(ts).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); }
    catch (e) { return ""; }
  };

  QA.slug = function (s) {
    return (String(s || "drawing").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "drawing").slice(0, 50);
  };

  QA.download = function (name, blob) {
    var url = URL.createObjectURL(blob);
    var a = QA.el("a", { href: url, download: name });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  };

  var toastTimer = null;
  // ms: how long the note stays (a long note that is meant to be read out needs longer than the usual 2.6 seconds).
  QA.toast = function (msg, ms) {
    var t = document.getElementById("qa-toast");
    if (!t) { t = QA.el("div", { id: "qa-toast", role: "status" }); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, ms > 0 ? ms : 2600);
  };

  // Theme picker and sound switch, used on every page.
  QA.mountSettings = function (box) {
    var sel = QA.el("select", { id: "set-theme" });
    QA.THEMES.forEach(function (t) { sel.appendChild(QA.el("option", { value: t[0], text: t[1] })); });
    sel.value = QA.settings.get("theme");
    sel.addEventListener("change", function () { QA.settings.set("theme", sel.value); QA.applyTheme(); });
    var chk = QA.el("input", { type: "checkbox", id: "set-sound" });
    chk.checked = !!QA.settings.get("sound");
    chk.addEventListener("change", function () { QA.settings.set("sound", chk.checked); if (!chk.checked) QA.sound.stop(); });
    box.appendChild(QA.el("label", { class: "set-row", for: "set-theme" }, ["Look ", sel]));
    box.appendChild(QA.el("label", { class: "set-row", for: "set-sound" }, [chk, " Drawing sounds"]));
    // The sketchbook switch is offered only on a device that has signed in (AJ's sign-in or a sketchbook
    // login), or that is already in the second sketchbook: a visitor never meets it.
    var b = QA.book(), known = false;
    try { known = !!(QA.aj && (QA.aj.remembered() || (QA.aj.locker && QA.aj.locker.remembered()))); } catch (e) {}
    if (QA.isOn("books") && (b || known)) {
      var bk = QA.el("select", { id: "set-book" });
      QA.BOOKS.forEach(function (t) { bk.appendChild(QA.el("option", { value: t[0], text: t[1] })); });
      bk.value = b;
      bk.addEventListener("change", function () {
        try { if (bk.value) localStorage.setItem("qa-book", bk.value); else localStorage.removeItem("qa-book"); } catch (e) { return; }
        // A page that has one drawing open would not find it in the other sketchbook, so it goes home.
        if (/[?&](id|local|d|along)=/.test(location.search)) location.href = "index.html"; else location.reload();
      });
      box.appendChild(QA.el("label", { class: "set-row", for: "set-book" }, ["Sketchbook ", bk]));
    }
    if (b && !document.getElementById("qa-book")) {
      document.body.appendChild(QA.el("div", { id: "qa-book", text: "Dad's sketchbook" }));
    }
    // The menu (the switch `menu`): js/aj.js fills in the rest, since it knows who is signed in.
    if (QA.isOn("menu") && QA.aj && QA.aj.menu) QA.aj.menu(box);
  };

  // ---------- drawings saved on this device (IndexedDB) ----------
  // A store on this device is opened once and kept. Safari on an iPad can drop that connection when the page
  // has been left in the background, and every question after that failed until the page was loaded again.
  // Since 19 Dec 2026 (the switch `calm`): a question that finds the connection dropped opens the store afresh
  // and is asked once more. open() gives the store, forget() lets the kept one go, and ask(db, gone) answers a
  // promise, calling gone() first if the store would not take the question at all.
  // A STORE THAT NEVER ANSWERS (21 Dec 2026, the switch `savesafe`; Clive: "she reloaded it and she lost an hours
  // work ... it only seems to have saved an old state", on an iPad, with no message). After the page has been
  // away and come back, Safari can leave the kept connection neither working nor failing: a question is taken
  // and no answer ever comes. Nothing was thrown, so nothing was tried again and nothing was said, and every
  // save after that waited for ever. Now each question has a time limit (QA.IDB_WAIT: the first try, then the
  // try on a store opened afresh). Out of time counts as a dropped connection: the store is closed and
  // forgotten and the question asked once more; if that runs out too, the caller is told it failed.
  QA.IDB_WAIT = [6000, 25000];
  // WHEN THE PAGE COMES BACK (from the background, or by the Back button out of the browser's kept pages): the
  // connections it kept are the ones Safari may have left dead, so each store lets its own go and the next
  // question opens it afresh. What was already asked of the old one is finished first; that is how a store closes.
  var fresh = [];
  QA.idbFresh = function (take) {                      // take(): gives the kept connection (a promise) and forgets it
    fresh.push(take);
  };
  function freshAll() {
    if (!QA.isOn("savesafe")) return;
    fresh.forEach(function (take) {
      var was = take();
      if (was) was.then(function (db) { try { db.close(); } catch (e) {} }, function () {});
    });
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) freshAll(); });
  window.addEventListener("pageshow", function (ev) { if (ev.persisted) freshAll(); });
  QA.idbFresh(function () { var was = picDb; picDb = null; return was; });   // the pictures kept of public drawings (above)
  QA.idbAgain = function (open, forget, ask) {
    var safe = QA.isOn("savesafe");
    function limit(p, ms, late) {
      if (!safe) return p;
      return new Promise(function (res, rej) {
        var over = false, t = setTimeout(function () {
          if (over) return;
          over = true; late(); rej(new Error("The device's store did not answer."));
        }, ms);
        p.then(function (v) { if (!over) { over = true; clearTimeout(t); res(v); } },
          function (e) { if (!over) { over = true; clearTimeout(t); rej(e); } });
      });
    }
    function go(last) {
      var lost = false, ms = QA.IDB_WAIT[last ? 1 : 0];
      return limit(open(), ms, function () { lost = true; }).then(function (db) {
        return limit(ask(db, function () { lost = true; }), ms, function () { lost = true; try { db.close(); } catch (e) {} });
      }, function (e) { lost = true; throw e; }).catch(function (e) {
        if (safe && lost) forget();                    // the next question opens the store afresh, whatever happens here
        if (last || !lost || !QA.isOn("calm")) throw e;
        forget();
        return go(true);
      });
    }
    return go(false);
  };
  // A RESCUE COPY (the switch `savesafe`). When the studio cannot save a drawing in the device's store, one
  // copy of it is kept another way in this browser (localStorage, packed small when the browser can), and the
  // studio brings it back by itself the next time that drawing is opened. One drawing at most: the last one
  // that could not be saved. It is let go as soon as the drawing is saved properly. Nothing is sent anywhere.
  QA.rescue = (function () {
    function key() { return QA.bookKey("qa-rescue"); }
    function b64(buf) {
      var s = "", u = new Uint8Array(buf), i;
      for (i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
      return btoa(s);
    }
    function keep(doc, z, d) {
      try { localStorage.setItem(key(), JSON.stringify({ id: doc.id, updated: doc.updated || 0, z: z, d: d })); return true; } catch (e) { return false; }
    }
    function read() { try { var r = JSON.parse(localStorage.getItem(key())); return r && typeof r === "object" && typeof r.id === "string" && typeof r.d === "string" ? r : null; } catch (e) { return null; } }
    return {
      // At once, unpacked: for the moment the page is going away. true if it was kept.
      now: function (doc) {
        if (!QA.isOn("savesafe") || !doc) return false;
        try { return keep(doc, 0, JSON.stringify(doc)); } catch (e) { return false; }
      },
      // Packed small if the browser can. Answers true if it was kept.
      put: function (doc) {
        if (!QA.isOn("savesafe") || !doc) return Promise.resolve(false);
        var json;
        try { json = JSON.stringify(doc); } catch (e) { return Promise.resolve(false); }
        if (!window.CompressionStream || !window.Response) return Promise.resolve(keep(doc, 0, json));
        return new Response(new Blob([json]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer()
          .then(function (b) { return keep(doc, 1, b64(b)) || keep(doc, 0, json); }, function () { return keep(doc, 0, json); });
      },
      // The rescue copy of this drawing, or null.
      get: function (id) {
        var r = QA.isOn("savesafe") ? read() : null;
        if (!r || r.id !== id) return Promise.resolve(null);
        var text;
        if (!r.z) text = Promise.resolve(r.d);
        else if (!window.DecompressionStream || !window.Response) return Promise.resolve(null);
        else {
          var s = atob(r.d), u = new Uint8Array(s.length), i;
          for (i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
          text = new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
        }
        return text.then(function (t) { var d = JSON.parse(t); return QA.isDoc && QA.isDoc(d) && d.id === id ? d : null; }).catch(function () { return null; });
      },
      drop: function (id) { var r = read(); if (r && (!id || r.id === id)) { try { localStorage.removeItem(key()); } catch (e) {} } }
    };
  })();
  var dbp = null;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      var rq;
      try { rq = indexedDB.open(QA.bookKey("qriousart"), 1); } catch (e) { rej(e); return; }
      rq.onupgradeneeded = function () {
        var db = rq.result;
        if (!db.objectStoreNames.contains("docs")) db.createObjectStore("docs", { keyPath: "id" });
        if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "id" });
      };
      rq.onsuccess = function () { res(rq.result); };
      rq.onerror = function () { rej(rq.error); };
    });
    return dbp;
  }
  QA.idbFresh(function () { var was = dbp; dbp = null; return was; });
  function tx(names, mode, fn) {
    return QA.idbAgain(open, function () { dbp = null; }, function (db, gone) {
      return new Promise(function (res, rej) {
        var t, out;
        try { t = db.transaction(names, mode); } catch (e) { gone(); rej(e); return; }
        t.oncomplete = function () { res(out); };
        t.onerror = t.onabort = function () { rej(t.error); };
        out = fn(t);
      });
    });
  }
  // ---------- a step at a time (21 Dec 2026, the switch `stepsave`; docs/ideas/step-save.md) ----------
  // A drawing is a list of steps that is only ever added to. So the studio need not write the whole drawing
  // after every stroke: it writes THE NEW STEPS, a few KB, into a small store of their own (qriousart-steps),
  // and a whole copy only now and then. QA.store.get joins the whole copy and the steps written since, so
  // every other part of the site is handed a whole drawing exactly as before. Nothing is sent anywhere.
  //   A part is {lv, from, prev, ops, head}: for level lv of the drawing (0 is the first), the steps from
  //   number `from` on; prev is the time (t) of the step before them, so steps are only ever joined onto the
  //   very list they were made for; head, when it is there, is everything about that level that is not a step
  //   (its name, layer names, locks, areas, the zoom box), whole.
  QA.parts = {
    levels: function (root) { var out = [], d = root; while (d && out.length < 16) { out.push(d); d = d.deeper && d.deeper.doc; } return out; },
    head: function (d) {
      var h = {}, k;
      // ("updated" changes with every stroke and travels beside the parts, so a head only changes when something else does)
      for (k in d) if (Object.prototype.hasOwnProperty.call(d, k) && k !== "log" && k !== "updated") h[k] = d[k];
      if (d.deeper) { h.deeper = {}; for (k in d.deeper) if (k !== "doc") h.deeper[k] = d.deeper[k]; }
      return h;
    },
    // What is on the page now: how many steps each level has, the time of each level's last step, and each head as text.
    state: function (root) {
      var L = QA.parts.levels(root);
      return {
        n: L.map(function (d) { return d.log.length; }),
        last: L.map(function (d) { var o = d.log[d.log.length - 1]; return (o && o.t) || 0; }),
        heads: L.map(function (d) { return JSON.stringify(QA.parts.head(d)); })
      };
    },
    // The parts that turn `was` (a state) into the drawing as it is now, or null if that cannot be said in
    // parts (a level added or removed, a list grown shorter): then a whole copy is the answer.
    // heads: was.heads may be missing (not known): then every head is sent.
    diff: function (root, was) {
      var L = QA.parts.levels(root), now = QA.parts.state(root), parts = [], k, p;
      if (!was || !was.n || was.n.length !== L.length) return null;
      for (k = 0; k < L.length; k++) {
        if (L[k].log.length < was.n[k]) return null;
        p = null;
        if (L[k].log.length > was.n[k]) {
          var b = L[k].log[was.n[k] - 1];
          p = { lv: k, from: was.n[k], prev: (b && b.t) || 0, ops: L[k].log.slice(was.n[k]) };
        }
        if (!was.heads || was.heads[k] !== now.heads[k]) {
          if (!p) { var e = L[k].log[L[k].log.length - 1]; p = { lv: k, from: L[k].log.length, prev: (e && e.t) || 0, ops: [] }; }
          p.head = QA.parts.head(L[k]);
        }
        if (p) parts.push(p);
      }
      return { parts: parts, now: now };
    },
    // Joins parts onto a drawing, in order. A part is taken only if it joins on EXACTLY where its level's list
    // ends, after the very step it was made after; anything else is left out (it is already in, or it belongs
    // to another copy of the drawing). updated: when these parts were made; each level they touch, and the
    // drawing, take it. Answers how many parts were taken.
    apply: function (root, parts, updated) {
      var taken = 0;
      (parts || []).forEach(function (p) {
        var L = QA.parts.levels(root), d = p && L[p.lv], k;
        if (!d || !Array.isArray(p.ops) || p.from !== d.log.length) return;
        var e = d.log[d.log.length - 1];
        if (((e && e.t) || 0) !== (p.prev || 0)) return;
        for (k = 0; k < p.ops.length; k++) d.log.push(p.ops[k]);
        if (p.head && typeof p.head === "object") {
          // (what the level already has keeps its place, so a drawing joined from parts reads the same, line for line)
          var deep = d.deeper && d.deeper.doc;
          for (k in d) if (Object.prototype.hasOwnProperty.call(d, k) && k !== "log" && k !== "updated" && k !== "deeper" && !(k in p.head)) delete d[k];
          for (k in p.head) if (k !== "log" && k !== "deeper" && k !== "updated") d[k] = p.head[k];
          if (deep && p.head.deeper && typeof p.head.deeper === "object") {
            d.deeper = {};
            for (k in p.head.deeper) if (k !== "doc") d.deeper[k] = p.head.deeper[k];
            d.deeper.doc = deep;
          }
        }
        if (updated > (d.updated || 0)) d.updated = updated;
        taken++;
      });
      if (taken && updated > (root.updated || 0)) root.updated = updated;
      return taken;
    }
  };
  // ---------- earlier moments (21 Dec 2026, the switch `moments`; docs/ideas/step-save.md, leg 3) ----------
  // A drawing keeps a short list of moments: a time, and how many steps each level had then. A few bytes each.
  // The studio notes one when a drawing is opened and every ten minutes of drawing. My timeline can show the
  // drawing as it was at a moment and make a COPY from there. The drawing itself is never cut back.
  QA.moments = {
    MAX: 60, EVERY: 600000,
    counts: function (root) { return QA.parts.levels(root).map(function (d) { return d.log.length; }); },
    // Notes this moment, unless nothing is drawn or nothing has changed since the last one. True if it did.
    note: function (root) {
      var n = QA.moments.counts(root), all = Array.isArray(root.moments) ? root.moments : [], last = all[all.length - 1];
      if (!n.some(function (x) { return x > 0; })) return false;
      if (last && Array.isArray(last.n) && last.n.join() === n.join()) return false;
      all.push({ at: Date.now(), n: n });
      if (all.length > QA.moments.MAX) all.splice(1, all.length - QA.moments.MAX);   // the first one stays, then the newest
      root.moments = all;
      return true;
    },
    // The moments worth showing: each earlier than the drawing is now, one for each place, the newest first.
    list: function (root) {
      var now = QA.moments.counts(root), seen = {}, out = [];
      (Array.isArray(root && root.moments) ? root.moments : []).forEach(function (m) {
        var n = m && m.n, k, sum = 0, less = false;
        if (!m || typeof m.at !== "number" || !Array.isArray(n) || !n.length || n.length > now.length) return;
        for (k = 0; k < n.length; k++) {
          if (typeof n[k] !== "number" || n[k] < 0 || n[k] > now[k] || n[k] !== Math.floor(n[k])) return;
          sum += n[k]; if (n[k] < now[k]) less = true;
        }
        if (!sum || (!less && n.length === now.length) || seen[n.join()]) return;
        seen[n.join()] = true;
        out.push({ at: m.at, n: n.slice() });
      });
      return out.sort(function (a, b) { return b.at - a.at; });
    },
    // A copy of the drawing as it was at a moment: each level's steps up to that count, and no level that was
    // not there yet. (The steps themselves are shared with the drawing, not copied: neither is ever changed.)
    cut: function (root, m) {
      function level(d, k) {
        var c = {}, key;
        for (key in d) if (Object.prototype.hasOwnProperty.call(d, key) && key !== "log" && key !== "deeper" && key !== "moments") c[key] = d[key];
        c.log = d.log.slice(0, m.n[k]);
        if (d.deeper && d.deeper.doc && k + 1 < m.n.length) {
          c.deeper = {};
          for (key in d.deeper) if (key !== "doc") c.deeper[key] = d.deeper[key];
          c.deeper.doc = level(d.deeper.doc, k + 1);
        }
        return c;
      }
      var copy = level(root, 0);
      copy.moments = (Array.isArray(root.moments) ? root.moments : []).filter(function (x) { return x && x.at <= m.at; });
      return copy;
    }
  };

  var stepDb = null;
  QA.idbFresh(function () { var was = stepDb; stepDb = null; return was; });
  function stepOpen() {
    if (stepDb) return stepDb;
    stepDb = new Promise(function (res, rej) {
      var rq;
      try { rq = indexedDB.open(QA.bookKey("qriousart-steps"), 1); } catch (e) { rej(e); return; }
      rq.onupgradeneeded = function () {
        var db = rq.result;
        if (!db.objectStoreNames.contains("steps")) db.createObjectStore("steps", { keyPath: "n", autoIncrement: true }).createIndex("id", "id");
        if (!db.objectStoreNames.contains("marks")) db.createObjectStore("marks", { keyPath: "id" });
      };
      rq.onsuccess = function () { res(rq.result); };
      rq.onerror = function () { rej(rq.error); };
    });
    return stepDb;
  }
  function stepTx(mode, fn) {
    return QA.idbAgain(stepOpen, function () { stepDb = null; }, function (db, gone) {
      return new Promise(function (res, rej) {
        var t, out = {};
        try { t = db.transaction(["steps", "marks"], mode); } catch (e) { gone(); rej(e); return; }
        t.oncomplete = function () { if (out.err) rej(out.err); else res(out); };
        t.onerror = t.onabort = function () { rej(out.err || t.error); };
        fn(t, out);
      });
    });
  }
  // SOMEWHERE ELSE: the drawing in the store is newer than this page knows (another tab, or a newer one brought
  // down from the server). The page must not write its older one over it. seen: the drawing's "updated" as this
  // page last read or wrote it; without it nothing is checked (a page that replaces a drawing on purpose).
  function elsewhere() { var e = new Error("This drawing was changed somewhere else."); e.elsewhere = true; return e; }
  function stepsOn() { return QA.isOn("stepsave") && QA.isOn("savesafe"); }
  // THE SMALL STORE NEVER HOLDS A SAVE UP. If it is slow to answer, the whole copy is written without it
  // (QA.STEPS_WAIT), and the studio falls back to a whole copy when a step is slow (QA.STEP_WAIT, js/studio.js).
  QA.STEPS_WAIT = 2500;
  function soon(p, ms, late) {
    return new Promise(function (res) {
      var t = setTimeout(function () { res(late); }, ms);
      p.then(function (v) { clearTimeout(t); res(v); }, function () { clearTimeout(t); res(late); });
    });
  }
  // Each record carries a stamp of when this page asked for it to be written, always rising. A whole copy lets
  // go only of the records asked for before it was, so a slow clearing can never take a newer step with it.
  var lastStamp = 0;
  function stamp() { lastStamp = Math.max(Date.now(), lastStamp + 1); return lastStamp; }
  function markOf(id) {
    if (!stepsOn()) return Promise.resolve(0);
    return soon(stepTx("readonly", function (t, out) { out.rq = t.objectStore("marks").get(id); })
      .then(function (out) { return (out.rq.result && out.rq.result.updated) || 0; }), QA.STEPS_WAIT, 0);
  }
  // After a whole copy is written: the steps kept for that drawing are let go (they are all in it), and its mark is set.
  function stepsClear(id, updated, cut) {
    if (!stepsOn()) return Promise.resolve();
    return soon(stepTx("readwrite", function (t, out) {
      var st = t.objectStore("steps"), rq = st.index("id").openCursor(IDBKeyRange.only(id));
      rq.onsuccess = function () { var c = rq.result; if (c) { if (!cut || !(c.value.at >= cut)) c["delete"](); c["continue"](); } };
      if (updated === null) t.objectStore("marks")["delete"](id); else t.objectStore("marks").put({ id: id, updated: updated || 0 });
    }), QA.STEPS_WAIT, null);
  }
  QA.store = {
    // seen (optional, the studio gives it): see elsewhere(), above.
    save: function (doc, meta, seen) {
      var id = doc.id, updated = doc.updated || 0, cut = stamp();
      var guard = typeof seen === "number" ? markOf(id).then(function (m) { if (m > seen) throw elsewhere(); }) : Promise.resolve();
      return guard.then(function () {
        return tx(["docs", "meta"], "readwrite", function (t) {
          t.objectStore("docs").put(doc);
          t.objectStore("meta").put(meta);
        });
      }).then(function (r) { return stepsClear(id, updated, cut).then(function () { return r; }); });
    },
    // The new steps of a drawing, written by themselves (the switch `stepsave`). rec: {parts, updated}. The
    // card (meta) is brought up to date too, so My timeline shows the newest small picture and stroke count.
    step: function (id, rec, meta, seen) {
      var at = stamp();
      return stepTx("readwrite", function (t, out) {
        var marks = t.objectStore("marks"), rq = marks.get(id);
        rq.onsuccess = function () {
          if (typeof seen === "number" && rq.result && (rq.result.updated || 0) > seen) { out.err = elsewhere(); try { t.abort(); } catch (e) {} return; }
          t.objectStore("steps").add({ id: id, parts: rec.parts, updated: rec.updated || 0, at: at });
          marks.put({ id: id, updated: rec.updated || 0 });
        };
      }).then(function () {
        return tx(["meta"], "readwrite", function (t) { t.objectStore("meta").put(meta); });
      });
    },
    get: function (id) {
      var r;
      return tx(["docs"], "readonly", function (t) { r = t.objectStore("docs").get(id); }).then(function () {
        var doc = r.result || null;
        if (!doc || !stepsOn()) return doc;
        // The steps written since that whole copy, in the order they were written, are joined on.
        return stepTx("readonly", function (t, out) { out.rq = t.objectStore("steps").index("id").getAll(IDBKeyRange.only(id)); }).then(function (out) {
          var base = doc.updated || 0;      // (a record older than the whole copy is already in it)
          (out.rq.result || []).sort(function (a, b) { return a.n - b.n; }).forEach(function (rec) {
            if ((rec.updated || 0) >= base) QA.parts.apply(doc, rec.parts, rec.updated || 0);
          });
          return doc;
        }, function () { return doc; });
      });
    },
    // The cards of the drawings on this device, newest first. An older version kept before an edit
    // (a card with snapOf) is left out unless withOld is true: only the timeline shows those.
    // One login (16 Dec 2026), a device two people use: a drawing here that was saved to or brought from a
    // sketchbook OTHER than the one this device last signed in to is left out, on every page, and after Sign out
    // every sketchbook's drawings are, until a sign-in. Unless everyone is true (the timeline asks for all of
    // them so it can say how many it left out). js/aj.js keeps the two notes this reads. Nothing is removed.
    list: function (withOld, everyone) {
      var r;
      return tx(["meta"], "readonly", function (t) { r = t.objectStore("meta").getAll(); }).then(function () {
        var who = "", own = {};
        if (!everyone && QA.isOn("onelogin")) {
          try { who = localStorage.getItem("qa-who") || ""; own = (who && JSON.parse(localStorage.getItem("qa-owner"))) || {}; } catch (e) { own = {}; }
        }
        return (r.result || []).filter(function (m) {
          if (!withOld && m.snapOf) return false;
          var o = who ? own[m.snapOf ? m.snapOf.id : m.id] : "";
          return !o || typeof o !== "string" || o === who;
        }).sort(function (a, b) { return (b.updated || 0) - (a.updated || 0); });
      });
    },
    // Keeps a copy of a drawing as it is now, before it is edited. The copy is a drawing of its own with
    // snapOf:{id, at, was}: whose older version it is, when it was kept, and that drawing's "updated" then.
    // If the drawing has not changed since its last copy, no second copy is made. Answers true if one was.
    snapshot: function (id) {
      return Promise.all([QA.store.get(id), QA.store.list(true)]).then(function (r) {
        var doc = r[0], metas = r[1], meta = null, same = false;
        if (!doc) return false;
        metas.forEach(function (m) {
          if (m.id === id) meta = m;
          if (m.snapOf && m.snapOf.id === id && m.snapOf.was === (doc.updated || 0)) same = true;
        });
        if (same) return false;
        var now = Date.now(), copy = JSON.parse(JSON.stringify(doc)), card = {}, k;
        copy.id = "d" + now.toString(36) + Math.floor(Math.random() * 46656).toString(36);
        copy.snapOf = { id: id, at: now, was: doc.updated || 0 };
        for (k in (meta || {})) card[k] = meta[k];
        card.id = copy.id; card.title = copy.title; card.created = copy.created; card.updated = copy.updated;
        card.w = copy.w; card.h = copy.h; card.finished = false; card.snapOf = copy.snapOf;
        return QA.store.save(copy, card).then(function () { return true; });
      });
    },
    remove: function (id) {
      QA.layerPics.del(id);
      stepsClear(id, null, 0);
      return tx(["docs", "meta"], "readwrite", function (t) {
        t.objectStore("docs").delete(id);
        t.objectStore("meta").delete(id);
      });
    }
  };

  // ---------- the recycle bin (the switch `bin`, 15 Dec 2026, Clive: "can delete go to a recycle bin?") ----------
  // Delete on "My timeline" moves a piece here, whole: the drawing or paper piece and its card, as they were.
  // Restore puts it back exactly. Only "Empty" (one piece or all, each asked twice) takes it away for good.
  // A store of its own on this device (`qriousart-bin`, `-dad` for the second sketchbook). Nothing is sent anywhere.
  var binDb = null;
  QA.idbFresh(function () { var was = binDb; binDb = null; return was; });
  function binOpen() {
    if (binDb) return binDb;
    binDb = new Promise(function (res, rej) {
      var rq;
      try { rq = indexedDB.open(QA.bookKey("qriousart-bin"), 1); } catch (e) { rej(e); return; }
      rq.onupgradeneeded = function () { if (!rq.result.objectStoreNames.contains("items")) rq.result.createObjectStore("items", { keyPath: "key" }); };
      rq.onsuccess = function () { res(rq.result); };
      rq.onerror = function () { rej(rq.error); };
    });
    return binDb;
  }
  function binTx(mode, fn) {
    return QA.idbAgain(binOpen, function () { binDb = null; }, function (db, gone) {
      return new Promise(function (res, rej) {
        var t, out;
        try { t = db.transaction("items", mode); } catch (e) { gone(); rej(e); return; }
        t.oncomplete = function () { res(out); };
        t.onerror = t.onabort = function () { rej(t.error); };
        out = fn(t.objectStore("items"));
      });
    });
  }
  function binStore(kind) { return kind === "paper" ? QA.paper.store : QA.store; }
  // The bin's cards, kept apart (21 Dec 2026, the switch `binquick`; Clive: "delete seems to get stuck on big
  // images"). My timeline counts the bin each time it is shown, which read every piece in it whole: a second
  // for each big drawing on an iPad. Now a small card of each piece is kept in a store of its own
  // (`qriousart-bincards`) and only the cards are read. The pieces stay as they were. A piece with no card yet
  // is read once and given one; a card whose piece is gone is let go.
  var cardDb = null;
  QA.idbFresh(function () { var was = cardDb; cardDb = null; return was; });
  function cardOpen() {
    if (cardDb) return cardDb;
    cardDb = new Promise(function (res, rej) {
      var rq;
      try { rq = indexedDB.open(QA.bookKey("qriousart-bincards"), 1); } catch (e) { rej(e); return; }
      rq.onupgradeneeded = function () { if (!rq.result.objectStoreNames.contains("cards")) rq.result.createObjectStore("cards", { keyPath: "key" }); };
      rq.onsuccess = function () { res(rq.result); };
      rq.onerror = function () { rej(rq.error); };
    });
    return cardDb;
  }
  function cardTx(mode, fn) {
    return QA.idbAgain(cardOpen, function () { cardDb = null; }, function (db, gone) {
      return new Promise(function (res, rej) {
        var t;
        try { t = db.transaction("cards", mode); } catch (e) { gone(); rej(e); return; }
        t.oncomplete = function () { res(); };
        t.onerror = t.onabort = function () { rej(t.error); };
        fn(t.objectStore("cards"));
      });
    });
  }
  function binCard(it) {
    return { key: it.key, kind: it.kind, id: it.id, at: it.at, title: (it.meta && it.meta.title) || (it.doc && it.doc.title) || "Untitled", thumb: it.meta && it.meta.thumb, snap: !!(it.doc && it.doc.snapOf) };
  }
  function newestFirst(a, b) { return b.at - a.at; }
  function binCards() {
    var keys, cards;
    return Promise.all([binTx("readonly", function (s) { keys = s.getAllKeys(); }), cardTx("readonly", function (s) { cards = s.getAll(); })]).then(function () {
      var have = {}, there = {}, out = [], extra = [], chain = Promise.resolve();
      (cards.result || []).forEach(function (c) { have[c.key] = c; });
      (keys.result || []).forEach(function (k) {
        there[k] = 1;
        if (have[k]) { out.push(have[k]); return; }
        chain = chain.then(function () {               // no card yet: this one piece is read, once
          var r;
          return binTx("readonly", function (s) { r = s.get(k); }).then(function () {
            if (!r.result) return;
            var c = binCard(r.result);
            out.push(c);
            return cardTx("readwrite", function (s) { s.put(c); }).then(null, function () {});
          });
        });
      });
      Object.keys(have).forEach(function (k) { if (!there[k]) extra.push(k); });
      if (extra.length) cardTx("readwrite", function (s) { extra.forEach(function (k) { s["delete"](k); }); }).then(null, function () {});
      return chain.then(function () { return out.sort(newestFirst); });
    });
  }
  function cardsOn() { return QA.isOn("binquick"); }
  function cardDrop(key) {      // key: one card, or none for every card. It never fails the job it follows.
    if (!cardsOn()) return Promise.resolve();
    return cardTx("readwrite", function (s) { if (key) s["delete"](key); else s.clear(); }).then(null, function () {});
  }
  QA.bin = {
    // Moves one piece into the bin. It leaves its store only once the bin holds it safely.
    put: function (kind, id) {
      var S = binStore(kind);
      return Promise.all([S.get(id), S.list(true)]).then(function (r) {
        var doc = r[0], meta = null;
        if (!doc) throw new Error("gone");
        r[1].forEach(function (m) { if (m.id === id) meta = m; });
        var item = { key: kind + ":" + id, kind: kind, id: id, at: Date.now(), doc: doc, meta: meta || { id: id, title: doc.title } };
        return binTx("readwrite", function (s) { s.put(item); }).then(function () {
          return cardsOn() ? cardTx("readwrite", function (s) { s.put(binCard(item)); }).then(null, function () {}) : null;
        }).then(function () { return S.remove(id); });
      });
    },
    // What is in the bin, newest first: the cards only, never the pieces themselves.
    list: function () {
      var r;
      function whole() {       // as it was: every piece is read whole
        return binTx("readonly", function (s) { r = s.getAll(); }).then(function () {
          return (r.result || []).map(binCard).sort(newestFirst);
        }, function () { return []; });
      }
      return cardsOn() ? binCards().then(null, whole) : whole();
    },
    // Puts a piece back as it was. If the device has a piece with the same id again, it comes back as a copy.
    restore: function (key) {
      var r;
      return binTx("readonly", function (s) { r = s.get(key); }).then(function () {
        var it = r.result;
        if (!it) throw new Error("gone");
        var S = binStore(it.kind);
        return S.get(it.id).then(function (there) {
          var doc = it.doc, meta = it.meta;
          if (there) {
            doc = JSON.parse(JSON.stringify(doc)); meta = JSON.parse(JSON.stringify(meta));
            doc.id = meta.id = it.kind === "paper" ? QA.paper.newId() : QA.newDoc().id;
          }
          return (it.kind === "paper" ? S.save(doc) : S.save(doc, meta)).then(function () {
            return binTx("readwrite", function (s) { s["delete"](key); });
          }).then(function () { return cardDrop(key); });
        });
      });
    },
    // Takes pieces away for good: one (key), or every one in the bin (no key).
    empty: function (key) {
      return binTx("readwrite", function (s) { if (key) s["delete"](key); else s.clear(); }).then(function () { return cardDrop(key); });
    }
  };

  // ---------- pictures of a drawing's layers (the switch `quickopen`, 15 Dec 2026) ----------
  // So the studio opens a drawing without drawing every stroke again. Kept in a store of their own, never
  // inside the drawing, so the drawing file is as it always was. One line per drawing (its first level):
  // {id, n: steps in the log, sig, w, h, layers: [{id, n, blob}], snaps: [{id, n, blob}]}. Nothing is sent anywhere.
  var lpp = null;
  QA.idbFresh(function () { var was = lpp; lpp = null; return was; });
  function lpOpen() {
    if (!lpp) lpp = new Promise(function (res, rej) {
      var rq;
      try { rq = indexedDB.open(QA.bookKey("qriousart-layers"), 1); } catch (e) { rej(e); return; }
      rq.onupgradeneeded = function () { if (!rq.result.objectStoreNames.contains("levels")) rq.result.createObjectStore("levels", { keyPath: "id" }); };
      rq.onsuccess = function () { res(rq.result); };
      rq.onerror = function () { rej(rq.error); };
    });
    return lpp;
  }
  function lpTx(mode, fn) {
    return QA.idbAgain(lpOpen, function () { lpp = null; }, function (db, gone) {
      return new Promise(function (res, rej) {
        var t, r;
        try { t = db.transaction("levels", mode); } catch (e) { gone(); rej(e); return; }
        r = fn(t.objectStore("levels"));
        t.oncomplete = function () { res(r && r.result); };
        t.onerror = t.onabort = function () { rej(t.error); };
      });
    });
  }
  QA.layerPics = {
    get: function (id) { return QA.isOn("quickopen") ? lpTx("readonly", function (s) { return s.get(id); }).catch(function () { return null; }) : Promise.resolve(null); },
    put: function (rec) { return lpTx("readwrite", function (s) { s.put(rec); }).catch(function () {}); },
    del: function (id) { return lpTx("readwrite", function (s) { s.delete(id); }).catch(function () {}); }
  };

  // Which drawings have been finished on this device (the egg counts these).
  QA.finished = {
    ids: function () {
      try { var a = JSON.parse(localStorage.getItem(QA.bookKey("qa-finished")) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; }
    },
    count: function () { return QA.finished.ids().length; },
    add: function (id) {
      var a = QA.finished.ids();
      if (a.indexOf(id) === -1) { a.push(id); try { localStorage.setItem(QA.bookKey("qa-finished"), JSON.stringify(a)); } catch (e) {} }
    }
  };

  // ---------- drawing sounds ----------
  var ac = null, filt = null, gain = null, cur = null;
  var PROF = {
    pencil: { f: 2600, q: 0.8, v: 0.16 },
    ink: { f: 5200, q: 1.4, v: 0.05 },
    water: { f: 700, q: 0.5, v: 0.09 },
    eraser: { f: 1400, q: 0.6, v: 0.12 },
    soften: { f: 480, q: 0.4, v: 0.07 },
    smudge: { f: 380, q: 0.4, v: 0.07 },
    charcoal: { f: 1500, q: 0.5, v: 0.17 },
    chalk: { f: 2100, q: 0.6, v: 0.15 },
    crayon: { f: 1800, q: 0.9, v: 0.12 },
    marker: { f: 3600, q: 1.6, v: 0.06 },
    airbrush: { f: 6200, q: 0.3, v: 0.07 },
    drybrush: { f: 900, q: 0.5, v: 0.1 },
    splatter: { f: 1100, q: 2.2, v: 0.06 },
    neon: { f: 4400, q: 1.2, v: 0.04 },
    drip: { f: 420, q: 0.6, v: 0.07 }
  };
  function ensureAudio() {
    if (ac) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ac = new AC();
      var len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      var src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
      filt = ac.createBiquadFilter(); filt.type = "bandpass";
      gain = ac.createGain(); gain.gain.value = 0;
      src.connect(filt); filt.connect(gain); gain.connect(ac.destination);
      src.start();
      return true;
    } catch (e) { ac = null; return false; }
  }
  QA.sound = {
    start: function (tool) {
      if (!QA.settings.get("sound") || !ensureAudio()) { cur = null; return; }
      if (ac.state === "suspended") { try { ac.resume(); } catch (e) {} }
      cur = PROF[tool] || PROF.pencil;
      filt.frequency.setTargetAtTime(cur.f, ac.currentTime, 0.01);
      filt.Q.value = cur.q;
    },
    move: function (speed, pressure) {
      if (!ac || !cur || ac.state !== "running") return;
      var g = Math.min(1, speed / 1.2) * (0.4 + 0.6 * pressure) * cur.v, now = ac.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(g, now, 0.02);
      gain.gain.setTargetAtTime(0, now + 0.07, 0.06);
    },
    stop: function () {
      if (ac && gain) { gain.gain.cancelScheduledValues(ac.currentTime); gain.gain.setTargetAtTime(0, ac.currentTime, 0.04); }
      cur = null;
    }
  };
})();
