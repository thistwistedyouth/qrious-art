# Notes moved out of the scripts

Moved here on 15 Dec 2026, word for word, from the top of three scripts, so that the site's own files stay under the
500 KB weight the quick round held them to then (800 KB since 16 Dec 2026) (`tools/check.sh`, section 4). A visitor's browser downloads every
script, but never this file. Each script's top comment points here. Nothing was changed but where it lives.

## js/aj.js

Added 19 Dec 2026 (the switch `calm`): `keepHere(d, had, pic)` no longer draws the whole drawing in one go for its
card. `lockerBring(id, pic)` fetches the small picture the server already holds (`lockerSmall`, the question
`locker-thumb`, the same address the timeline shows it from) when the timeline says it is as new as the drawing;
without one the drawing is drawn in 40 ms turns. `akGoing()` names the drawing whose copy is going up now and
`akDrop(id)` lets a waiting copy go (My timeline's Delete uses both). Neither sends anything.

For a sketchbook login (the locker, further down): signing up with the invite word, signing in and out.
Leg 2 (8 Dec 2026, behind the switch `lockerkeep`): a signed-in sketchbook can put a copy of a studio drawing
in its locker, see what is there and take one out. A drawing is sent only by QA.aj.locker.put, and only
the button on "My timeline" calls it (tools/check.sh fails on any other). Nothing is ever sent by itself.
Leg 3 (8 Dec 2026, behind the switch `lockerback`): a signed-in sketchbook can bring a drawing back down from
its own locker. A drawing is fetched only by QA.aj.locker.get, and only the button "Bring to this device" on
the login page calls it (tools/check.sh fails on any other). Nothing is ever fetched by itself.

AJ chooses what is public (8 Dec 2026, behind the switch `post`; docs/ideas/aj-public.md): signed in as AJ,
QA.aj.post puts one of her studio drawings on show, changes where it shows, takes it down and lists what is
public. A drawing is put on show only by QA.aj.post.put, and only the switches on "My timeline" call it
(tools/check.sh fails on any other). Nothing is ever put on show by itself.

Added 15 Dec 2026 (Clive: "Studio drawings", "Both", and quick pictures; built on a side line):
- THE LOCKER KEPT UP TO DATE BY ITSELF (switch `lockerauto`): on a device signed in to a sketchbook, each time
  the studio saves, a copy follows to the locker in the background (autoKeep, called by js/studio.js only).
  Studio drawings only, first sketchbook only, never an older version. It replaces "only by a tap" for this one
  case, which Clive chose. Failures are tried again quietly and told in words on "My timeline".
- PACKED SMALL (switch `pack`): a drawing goes as a gzip file, 4 to 5 times smaller; unpacked on the server.
- QUICK PICTURES (switch `pics`): putting a drawing on show also sends its finished picture and a small one,
  so pages show those and read the strokes only for a replay. QA.aj.post.publish does both, and only the
  two taps "Put on my timeline" (js/timeline.js, js/studio.js) call it (tools/check.sh holds that).

Added 15 Dec 2026 (Clive: 20i's memory raised, "just build live is fine"):
- THE LIMIT COUNTS WHAT IS SENT (switch `packlimit`): a packed drawing may be 10 MB packed and unpack to 40 MB
  (the server says which in max.unpacked). sizeOf measures a drawing exactly that way, for the pop-up.
- HER FRIENDS (switch `friends`): a "Sign in" button on every page, to the sketchbook login; and QA.aj.friend,
  with which a friend asks AJ to show a drawing on the main gallery and AJ says yes or no. A friend's drawing is
  sent only by QA.aj.friend.ask, and only the tap "Ask AJ to show this" on "My timeline" calls it.

The button only shows on a device that has opened the sign-in page (signin.html) once. That is not the lock,
only tidiness, so visitors are not offered a sign-in that is not for them. The lock is her password,
checked on the server.

- ONE LOGIN (switch `onelogin`, 16 Dec 2026): `QA.aj.me()` says who is signed in (AJ's sign-in or a sketchbook). `QA.aj.locker` gains `mark` (a drawing to My timeline, the scrapbook or the bin; the server takes it off every public timeline when it leaves My timeline), `bring` (one drawing down to this device, what was here kept as an older version), `keepMany` (the tap on "Save them now"), `thumbUrl` (the small picture kept beside a drawing), `names` and `reset` (AJ only: the logins by name, a new password for one), `seen`, and `who` / `owner`. `QA.aj.post` gains `line`, `facts`, `lineMake`, `lineName`, `lineDrop`; `publish` takes a timeline's id. `QA.aj.friend.yes(key, line)`.
- THE MENU (switch `menu`, 16 Dec 2026): `QA.aj.menu(box)` is called by `QA.mountSettings` (`js/core.js`) with the box that holds the settings. It puts the links above them and Sign out below, renames the button, and asks `me()` who is signed in. `MENU()` also keeps the Sign in button out of sight for someone who is signed in. The backup rows go to `timeline.html?who=mine&backup=get` or `backup=open`; the recycle bin to `timeline.html?who=bin`.
- A DEVICE TWO PEOPLE USE: `qa-who` (the sketchbook this device last signed in to, "-" after Sign out) and `qa-owner` (which sketchbook each drawing was saved to or brought from), both in this browser only. `lockerPut` refuses a drawing that belongs to another sketchbook; `QA.store.list` in `js/core.js` leaves those out on every page.

## js/timeline.js

Added 20 Dec 2026, Edit picture and Edit as a new copy (the switch `editcopy`). `goEdit` opens a piece as it is: no
older version is written first (with the switch off it keeps one, as since 8 Dec 2026). `copyEditBtn` makes a copy
with `duplicate` (which now answers with the copy's id) and opens the copy. A page brought back by the browser's
Back sets `opening` to false, so Edit works again.

Added 19 Dec 2026, My timeline stays still (the switch `calm`). `work(b, words, job, limit, slowWords)` runs a
button's job: its words show on the button, it cannot be pressed twice, a failure frees it with a note, and after
`limit` (45 seconds, 3 minutes for Duplicate) it stops waiting and reads the list afresh. Delete, Move and Duplicate
use it. `holding()` is true while a finger is down, a button is at work or one asks "Really?"; `quietRefresh()` is
the only rebuild the background may ask for and waits while `holding()` (a minute at most). The save bar's 5 second
timer rebuilds only when `sigNow()` (what the server holds, how each waiting copy is doing) differs from `shownSig`.
`moveTo` waits (`copyLanded`) for a copy of the same drawing that is going up at that moment and then moves it on the
server; a copy still waiting its turn is let go (`LK.drop`). `need` hands `LK.bring` the time of the server's small
picture when it is as new as the drawing, so the card takes that picture instead of the drawing being drawn again.

Added 16 Dec 2026, one login (the switches `onelogin`, `lines`, `backup`): a tab for each public timeline, then
My timeline and My scrapbook. Signed in, My timeline also lists what is in the sketchbook on the server and not on
this device (a small picture; the drawing comes down when it is opened: `need`, `getDoc`). `moveTo` moves a piece
to the scrapbook or the bin, warning first if it is public. `lineRow` is "Who can see it". `publicActs` is what AJ
has on a public tab: Edit, Change name or day, the timeline it is on, Take it off. `saveBar` is "Save them now".
`BK` is the backup box for a visitor who is not signed in: download, open, the reminder, the ask to the browser.

Added 8 Dec 2026, Edit (the switch `edit`): on "My timeline" each piece has Edit, which first keeps a copy
of the piece as it is (an "older version", shown under it) and then opens it in the studio or the paper desk.
Added 8 Dec 2026, the locker, leg 2 (the switch `lockerkeep`): on a device signed in to a sketchbook login,
each studio drawing on "My timeline" has "Keep a copy in my locker". A drawing is only ever sent by that tap.
A device that has never signed in to a sketchbook asks the server nothing and sees none of it.
Added 8 Dec 2026, the tools on the picture (the switch `tools`): on "My timeline" each picture carries Edit,
Replay, Save picture, Save file and Delete, and a tap on the picture itself opens it to carry on drawing
(the old one is kept first, as Edit does). Saving is a download to the device: nothing is sent anywhere.
Added 8 Dec 2026, AJ chooses what is public (the switch `post`; docs/ideas/aj-public.md): on a device signed in
as AJ, each studio drawing on "My timeline" has two switches, ON AJ'S TIMELINE and ON THE MAIN FEED. Switching
one on sends a copy to the server, where everyone can see it; both off takes the copy down. A drawing is only
ever put on show by one of those taps. A device not signed in as AJ sees none of it and asks nothing more.
Added 8 Dec 2026, tidying (the switch `tidy`): on "My timeline", Choose puts a tick box on every piece, with
"Tick all older versions", and Delete ticked removes the ticked ones from this device. Duplicate makes a
second copy of a piece on this device, to try something on without touching the first.
Added 8 Dec 2026, Save to camera roll (the switch `roll`): hands the picture to the device's own share sheet,
where "Save Image" puts it with the photos. The site sends it nowhere itself. Only shown where a device has one.
Added 8 Dec 2026: on "AJ's timeline" a drawing that is also on this device has Edit, as on "My timeline".
Added 8 Dec 2026, speed (the switch `quick`): a published drawing's small picture is kept on the device once
drawn (QA.piece in js/core.js), so AJ's timeline does not open and redraw every drawing on every visit.
Added 15 Dec 2026, the recycle bin (the switch `bin`; Clive: "can delete go to a recycle bin?"): Delete, and
Delete ticked, move pieces to a bin on this device in one tap (QA.bin in js/core.js). "Recycle bin" shows what
is in it, with Restore, and "Delete for good" or "Empty the bin", each asked twice. This also mended Delete,
whose "Really delete?" was lost when the list was drawn again while it waited for the second tap.

## js/slim.js

The size shown is the size that counts, worked out, not guessed, by js/aj.js (QA.aj.sizeOf) exactly as it
measures before sending: since 15 Dec 2026 (the switch `packlimit`) that is the drawing packed, as it is sent,
10 MB at most, and it may unpack to 40 MB at most. With that switch off, the unpacked size, 10 MB at most.

Saving makes a NEW drawing, "Name (smaller)". The first one is never changed. The copy is an ordinary drawing in
the same format as every other (engine.js), so it replays anywhere, today and later.

The slider, from the right (as it is) to the left:
  10      as it is.
  9       leaves out the strokes that were undone and never brought back. The picture is exactly the same;
          the replay no longer shows those strokes being drawn and undone.
  8 to 0  also leaves out pen points that lie on the line between their neighbours, a little more at each
          step to the left: under a quarter of a pixel off the line at 8, up to 6 pixels at 0. Further left the
          curves get straighter. The time a left-out point took goes to the next point, so the replay keeps its
          pace. The first and last point of every stroke always stay.
The preview is the copy itself, drawn by the same code that replays it, and is compared with the original
pixel by pixel, so "Looks the same" is measured, not promised.

## js/engine.js and js/studio.js: the brushes and the blend settings

Added 20 Dec 2026 (the switches `brushes` and `blendset`, the plan `docs/ideas/brushes.md`).
- `QA.TOOLS` has eight more tools, each with `set` ("dry" or "paint"), which is what puts it in the studio's tray.
  `tooth` is how coarse the paper's bite is for that stick. The engine draws them whatever the switches say.
- `Stroker.stamp` has a case for each. Every chance choice comes from the stroke's own `rand`, and each case calls
  `touch` with the farthest it lays anything: what lies outside is cut off when the stroke is laid on its layer.
- THE DRY SET lays a dab of loose specks (`speckDab`, `STICKS`), turned a quarter each time. When the stroke is
  laid on the layer, `_commit` cuts it with the tooth (`toothTile`), worked out dot by dot so it is the same on
  every device and is laid with no stretching. (A stretched pattern came out a shade different depending on the
  patch it was held to, which a test caught.)
- THE DRY BRUSH does not lay its first dab until it knows which way it is going (`this.first`). `Stroker.end`,
  called at the top of `_commit`, lays that dab for a tap. It turns towards the line a fifth of the way each dab,
  and a line that doubles back does not turn it round.
- THE GLOW PEN lays its halo behind what the stroke has already laid (`destination-over`), then its pale core.
- BLENDING. `rub` has two ways. A stroke with none of `bs`, `bh`, `bk` goes the old way, word for word, so an old
  drawing replays as it was. A stroke with any of them (`this.cut`) has the strength worked into the dab, and the
  layer gives up exactly what the dab covers (`destination-out`) before it takes the patch (`lighter`), both with
  no see-through-ness. Laid like that a browser's sums are exact, so colour and paint are not worn away. Do not
  put `globalAlpha` back into that path: that is the step that dulled the colours.
- KEEP EDGES (`bk`). When the stroke begins, the layer is copied to the spare sheet (`P.buffer`) and the second
  spare sheet (`P.tmp`) is wiped; each rub marks a round on it. `Painting._keepEdges`, called from `_commit`, lays
  the blended colours over themselves seven times (so thin paint counts as solid colour), cuts that to the marks,
  lays it `source-atop` the layer as it was, and puts the result back. A dot with no mark is not changed at all.
  `cancelStroke` wipes the spare sheet. A blend tool uses neither spare sheet for anything else.
- THE STUDIO (`js/studio.js`): `openTray` builds the tray each time from `QA.TOOLS`, with a sample of each brush
  drawn by the engine itself (`traySamples`: one small made-up drawing, cut into strips) in the colour chosen on
  this drawing's paper. `setTool` lights the Brushes tile and names it. The last tray brush is kept on the device
  (`qa-brush`), and so are the blend settings for each of the two tools (`qa-blendset`). `startDraw` writes `bs`,
  `bh` and, when ticked, `bk` into a blend stroke.

## js/engine.js and js/studio.js: the handy tools
Added 20 Dec 2026 (the switches `strength`, `drip`, `layerplus`, `inside`, `pick`, `taps`; the plan is
`docs/ideas/handy.md`). The format notes are at the top of `js/engine.js`.

- BRUSH STRENGTH (`a` on a colour stroke). `laidAlpha(op, T)` is the one place that reads it: the tool's own
  strength times a hundredths. `_commit` and the live preview (`_wet`) both use it. No `a` is `T.alpha`, as before.
- THE DRIP BRUSH (`drip`). `Stroker.stamp` lays a round dab and, by the stroke's own seeded chance, starts a drip
  (`this.drips`: where, how wide, how long, how far it has run). `Stroker.run(d)` runs every drip d further and
  tells the patch (`touch`) how far it reached; `Stroker.end`, called by `_commit`, runs them all to their ends.
  The studio's tray gives the drip brush the bottom strip of its sample sheet, so drips run off the sheet.
- A LAYER'S STRENGTH (the step `fade`). Kept in `Painting.fade`, exactly as `vis` is kept in `Painting.vis`: set by
  `apply`, carried through `_rebuildAll` and `adopt`, saved and put back by the Player's kept places, kept by
  `js/slim.js`. It is not in the undo list. `_lay` and `drawInk` show the layer through `globalAlpha`; the layer's
  own picture never changes. `Painting.strength(id)` answers 0 to 100.
- COPYING A LAYER (`layer+` with `from`). `_addLayer(id, src)` puts the new layer just above `src`, copies its
  picture, and keeps that first picture among the undo pictures as `{id, n: 0}` (`_keepBase`). `_rebuildLayer`
  starts from it. If it has been let go (there are only six undo pictures in all, shared), `_born` finds the step
  that made the layer and `_derive` draws the first picture again from the steps: the source's own first picture
  if it was a copy too, then every stroke and wipe of the source up to that moment, onto the layer being rebuilt
  (`_stroke(op, layer)` draws a stroke onto any layer). `adopt` (quick open) puts a copy just above its source
  and takes back an `n: 0` picture only for a layer that is a copy.
- COLOUR INSIDE ONLY (`in:1` on a colour stroke). In `_commit`: an ordinary brush is laid `source-atop`, which is
  only where the layer has paint and as much as it has. Watercolour (`multiply`) cannot be both in one step, so
  the layer with the stroke laid the usual way is made up on `P.tmp` and that is laid `source-atop`. The live
  preview (`_wet`) makes watercolour up another way (the stroke cut to the layer, then the layer laid over it
  with `multiply`): do not use `destination-in` with the layer on a sheet that already holds the layer, it dims
  thin paint everywhere and the patch painter then disagrees with the whole-page one.
- THE STUDIO (`js/studio.js`). Strength for each brush is kept on the device (`qa-strength`) and written by
  `startDraw`. The lock is `doc.locks`, read by `lockedIn`; `startDraw` writes `in:1`, and refuses with words on
  a layer with nothing on it (`layerHasPaint`). The layer's Strength slider changes `P.fade` as it moves and
  records one `fade` step on `change`. "Copy this layer" records `layer+` with `from`, then a `fade` for the copy
  if the source had one, and copies the name and the lock.
- PICK UP A COLOUR. `armHold` starts a timer when a finger or the mouse begins a line (never a pencil), or when one
  finger alone begins to move the paper; if the pointer has not moved `HOLD_FAR` by `HOLD_MS`, the line is
  cancelled and the pointer's role becomes "drop". `colourAt` reads one dot of the paper canvas (`showNow` first,
  so the cancelled dot is not on it). The "Pick up" button arms the next touch instead (`dropArmed`). Nothing is
  written into the drawing.
- FINGER TAPS. `tapDown`, `tapMove`, `tapUp` keep their own small list of the touches that are down, apart from
  the list the drawing code keeps, so they work whatever fingers are set to do. `release` cancels (not ends) a
  line a finger drew while a tap was still possible, and `tapUp` puts the view back before it calls `undo` or
  `redo`. A pencil coming down, a finger landing late, moving or staying too long makes it not a tap.

## js/engine.js and js/studio.js: quicker opening
Added 20 Dec 2026 (the switches `catchup` and `standing`). Three ways a drawing reaches the paper in the studio
(`showLevel`), tried in this order:
- QUICK: the kept layer pictures are of this very log (`pics.n` and `pics.sig`): `Painting.adopt`, nothing drawn.
- CATCH UP (`catchup`): the kept pictures are of an earlier moment of the same drawing (`logSig(d, pics.n)` is the
  sum of the first `pics.n` steps). `adopt` takes the log cut to that length, then the steps since are done with
  `apply`, as they were made. This is the usual case after leaving the studio straight after a stroke: the
  pictures are only made a few seconds after a save (`keepSoon`), and stop if anything is drawn meanwhile.
- THE LONG WAY (`standing`): `Painting.standing(log)` works out the undo lists the log leaves (`listsOf`, the
  rules of `apply`, shared with `adopt`) and answers the steps left standing; `Painting.lay(op)` draws one. A
  stroke that was undone is never drawn, and no Undo redraws anything. The result is the same Painting as after
  `apply` of every step: it is what `_rebuildAll` has always made. `QA.renderFinal` goes the same way, so every
  small picture made from strokes on any page is quicker too. A replay still plays every step.
- `adopt` now takes a drawing with a deleted layer (`layer-`): the layer leaves the list of layers. It still
  answers false for a layer number used twice, which the studio never makes.
- `QA.lastOpen` says how it went: `quick`, `from` (how many steps old the pictures were), `why` (why none could
  be used), `drawn`, and `slow` (the one step that took over a second, if any). After a slow opening the note on
  screen says the same in words and stays 12 seconds (`QA.toast(msg, ms)`).

## js/engine.js and js/studio.js: shaping a layer (merge, move, warp)
Purpose: what a later session needs to know before touching the steps `merge` and `shape` | Written: 20 Dec 2026 | The plan: `docs/ideas/shape.md`

- THE RULE THAT HOLDS IT TOGETHER: both steps carry `layer` and count towards that layer's `n` (the count of steps that changed its picture), exactly like a stroke and a wipe. `onLayer(o)` in `engine.js` is the one list of such steps. Anything that counts or filters a layer's steps must use the same list: `_rebuildLayer`, `adopt` (quick open), `_derive`. A merge counts on the layer it was laid ONTO, even if the layer merged in was not there.
- UNDO OF A SHAPE is undo of a stroke: `_rebuildLayer`. A picture of the layer is kept just BEFORE each shape and merge (`_snap(layer, true)`), so that undo is one picture laid down. (First it was kept after, which pushed out the useful one and made Undo redraw the whole layer: 1.1 seconds became 20 thousandths. Only six such pictures are kept in all, `SNAP_MAX`, and the layer with the most loses its oldest, so a picture after a merge is made only when the merged layer was NOT kept aside.)
- UNDO OF A MERGE: the layer that went is not thrown away, it is kept aside (`this.park`, one page of memory, only the latest merge, never in a lite Painting). `_unmerge` puts it back where it sat and makes only the other layer again. No park (an older merge, or after the drawing was opened again): `_rebuildAll`, the whole drawing, as for a deleted layer. The park is only ever right for the very step that made it (`k.op === op`), and `reset()` drops it, so a replay's jump or a quick open can never use a stale one.
- A MERGE DONE AGAIN LATER (`_remerge`): when a layer is made again from its steps and passes a merge, the layer that was merged in no longer exists. If it is still kept aside it is used; if not, its picture as it was then is made on a spare sheet from its own steps (`_derive`, which follows copies, shapes and earlier merges).
- THE STRENGTH IS IN THE STEP (`a`), not read from `fade`: a layer's strength is not part of Undo, so on a rebuild `this.fade` holds the latest strengths, not those at the time.
- MOVE: `_shape` puts the layer by on the second spare sheet and draws it back through the six numbers with the browser's own smoothing (set to "high"). The studio's preview draws the layer through the same six numbers (`Painting.pose`, read in `_lay`), so what is seen is what Done makes. Whole dots for a plain move, a flip and a quarter turn come from `poseM()` in `studio.js` (it rounds e and f when a, b, c, d are all 0 or 1 or -1).
- WARP: the site's own sums, not the browser's (`warpMesh`, `warpDraw`). The nine points give a smooth surface (the curve through three points, across then down). The box is cut into up to 40 by 40 squares, each into two triangles; corners are held to sixteenths of a dot and the inside test is on whole numbers, so two triangles that share a side agree exactly: no gaps, no seams. Each new dot takes its colour from the four old dots round where it came from, weighted by how much paint each has (or colours go dark at soft edges). Dots are WRITTEN, not laid over, so a dot on a shared side being written twice changes nothing. The studio's box is two dots bigger than the paint so the rim is bare.
- THE QUICK LOOK (`QA.warpLook`): the same sums on a small copy of the layer (160,000 dots while dragging, a million at rest). It is only shown, never kept.
- THE POSE IN THE STUDIO: `pose` is the one state. `body.posing` makes everything but the paper, the bar and the zoom buttons wait. `record()` finishes a pose (keeping it) before any other step, so no step can ever be written in the middle of one. `keepPose()` sets `pose` to nothing while it records, so the step is done on the layer itself and not shown through the preview as well.
- THE POINTER RULES WHILE POSING (`poseDown`): the pencil and the mouse drag; a finger drags only if a finger would draw (the same test as drawing, `fingerDraws()`), otherwise it moves the paper; a second finger puts the drag back as it was and the two move the paper (not with the paper locked); taps do nothing.
- TESTS (the scratch folder of the session that built it, not in the project): eight made-up drawings with merges, moves and warps compared every way; the older drawings on the live code against the new; the studio by pretend mouse; pretend fingers; each switch off; speed.

## js/home.js: the cover, See the picture, the list again (20 Dec 2026)
- `cover(piece)` shows `#heroPic` (the drawing's own 800 px picture) over `#heroCanvas` and sets the canvas to the drawing's shape; `cover(null)` fades it (class `gone`, then `hidden`). `playHero` shows it only for a drawing that carries `pic` and whose file is not yet in `cache`, and waits `COVER_MS` from the moment it showed before the replay starts.
- `showPic(piece)` fills `#picDlg`: the `pic` as an `<img>`, or a canvas drawn with `QA.renderFinal` for a drawing with none. The dialog empties itself on close.
- `readFeed(again)`: the one place the list is read. `mark(list)` is the list as a string (file, pic, title, by); on coming back (`pageshow`, `persisted`) `QA.shelfAgain()` is called, and nothing is rebuilt if the string is the same. A changed list empties `cache`, because a drawing saved again keeps its file name.
- The lightbox (`swipe`): `showPic(piece)` copies `pieces` into `seeList` (or the one piece if it is not in it), `seeOne(piece, from)` fills it, `seeStep(dir)` moves round. Swipes are touch events on the dialog (passive), one finger, at least 40 px, mostly sideways, under 0.9 s, not while `visualViewport.scale` is over 1.05.
- 30 seconds (`hero30`): the replay's `onframe` raises `pl.speed` to what is left over the time left (never less than 0.4 s), and at `HERO_MAX` pauses it and calls `endWithPic(piece)`, which puts the drawing's `pic` over the frame (`cover`) and turns the page in 4 s. Never `seek` to the end here: with no time budget it draws everything left in one go and froze a slowed browser for a minute.

## The light front page (20 Dec 2026, switch herolite)
- engine.js, Player and Journey: `opts.snaps` (sets `Painting.snapMax`), `opts.patch` (`_show` uses `Painting.paint`), `opts.rest` (`nextFrame`: a pause of rest times the frame's work, 400 ms at most, before the next frame; `pause()` clears it), `work` (the last frame's ms). A replay that `onframe` pauses no longer asks for another frame.
- home.js: `heroHold()` pauses or plays the replay from `heroSeen` (an IntersectionObserver on #page), `document.hidden` and the lightbox's `open`; `heroLive` says whether a replay should be running; `heroGone()` is the playing time for the 30 seconds. `still` is the still-picture mode: `playHero` then calls `endWithPic` for a drawing with a picture, and "watch" (the #heroPlay button) plays one anyway. Struggling is the middle of the last 12 `pl.work` values at `STRUGGLE_MS` or more, after the first 4 frames.
- `PHONE` (herolite and a touch screen): `smallPic` never draws a drawing without a picture; `plain()` puts its name on paper, `waiting[file]` holds its canvases and `QA.piece` record, and `keepFromFrame(piece)` (the replay's onend) copies #heroCanvas to them and keeps it with `QA.pieceKeep`. `pieceOf(file)` asks `QA.piece` once per file.

## The timeline lightbox and sharp pictures (20 Dec 2026, switches tlbox, sharp)
- js/lightbox.js: `QA.lightbox.open(items, at)`, `QA.lightbox.isOpen()`. An item is `{title, by, links: [{text, href, onclick}], src}`, or `{small, make}` where `make()` gives a canvas or an address; a made canvas is set to width 0 when it is no longer shown. It never talks to the server.
- js/timeline.js: `boxItem(e)` turns a list entry into an item (src is `e.full || e.big`; otherwise paper's last frame, or `wholeOf(d)`); `wholeOf(d)` lays down the studio's kept layer pictures (`QA.layerPics`, same `n` and log sum, one level only) or draws the drawing; `openBox(e)` goes through `shownList` (older versions left out); `boxPic(e)` is a public card's picture; `sharpBar(entries)` is AJ's "Make sharp pictures" (`PO.sharp(d, !e.big)`, once in the file); `seeNow(entries)` opens the lightbox once for `?see=FILE`.
- js/aj.js: `postPics` also sends `size=full` (1600, 1.5 MB) when `sharp` is on; `post.sharp(doc, all)` sends only the sharp one, or all three when `all`.
- api/aj.php: `post-pic&size=full`, `POST_FULL = 1572864`, kept as `shelf_ID_STAMP_f.jpg`, listed as `full`; `postPicsGone` removes it with the others. core.js: `QA.published` keeps `full` only when it is a good name, the drawing has `pic`, and `sharp` is on.

## The simple front page (20 Dec 2026, switch simple)
- home.js: `SIMPLE` (needs `frame`). `seeHref(piece)` is `timeline.html?line=main&see=FILE`. `buildPics()` fills #gallery (moved under the hero, class `pics`) with `QA.picOf` or a `.thumb-name` card, never drawing. The strip, `buildLessons` and the front page lightbox (`SEEPIC`) are off. `heroDrawn` and `stillBar()` show "Watch it draw" or "Watch it again"; `letGo(piece)` destroys the replay and drops the file once it has finished (onend, or `endWithPic`), so the frame keeps the last picture and no page turns.
- `heroComing` (home.js, simple): a drawing asked for whose file is still coming; "Watch it again" stays hidden. A drawing with no picture paints its name and "Getting it ready..." on #heroCanvas meanwhile.
- `NOSTROKES` (timeline.js, switch `nostrokes`, a touch screen): `thumbFor` puts a public drawing without a picture as a `.thumb-name` card, and `boxItem` gives it `{small, note}` with no `make`; lightbox.js shows such an item as it is, with the note.

## The gallery front page and the full-screen lightbox (20 Dec 2026, switches gallery, fullbox, boxwatch, picwarn)
- lightbox.js: `open(items, at, {play, onclose})`; an item may have `watch()` giving the drawing (the page fetches it; the lightbox never does). `watch()` plays it on its own canvas with `QA.replayer` (`snaps: 2, patch: true, rest: 1`, about `WATCH_MS`), `pausePlay`, `resumePlay`, `stopPlay` (on close, step and a new watch). The class `pic-full` on the dialog and `pic-open` on the page. The arrow keys listen on the document while it is open.
- home.js: `GALLERY` (needs `simple`), `PHONEPIC` (touch, screen under 600). `frontItem(piece)` and `openFront(piece, play)`; `nameCard(piece, words)` paints a name on #heroCanvas; `heroHold()` also waits while the lightbox is open.
- timeline.js: `boxItem` gives a studio drawing `watch` (not one still to come down from the locker); the link is then "Full replay". aj.js `postPublish` answers `noPics: true` when the drawing went up but its pictures did not; timeline.js `postDone` and studio.js say so for 9 s.


## js/move.js

Moved here on 27 Dec 2026 (the run `newhome`), word for word, from the top of `public/js/move.js`, to keep the site's own files under their weight.

QriousArt: "Move my things" (27 Dec 2026, the switch `move`; the run newhome, docs/ideas/newhome.md).

A browser keeps what a person makes under the address it was made at. So when the site moves to a new
address, the same device starts empty there, and its things stay behind under the old one. This page carries
them: ONE FILE of everything kept only on this device, for every sketchbook on it, signed in or not, and the
way to open that file again. NOTHING IS SENT ANYWHERE: the file is made in this browser and goes to this
device's downloads. This script never asks the server anything.

THE FILE is plain text, one thing on each line, so a very big one is read a line at a time:
  line 1      {app:"qriousart", kind:"move", v:1, made, from, lines}
  {k:"note", key, value}            a small note from the browser's simple storage, as it was kept
  {k:"drawing", book, doc, meta}    a studio drawing, whole (the steps written since its last whole copy are
                                    joined on), and its card. book is "" or "dad". Older versions come too
  {k:"paper", book, piece, meta}    a paper piece and its card
  {k:"bin", book, item}             a piece in the recycle bin, as it lies there
  last line   {k:"end", lines}      so a file cut short on the way is noticed
A sign-in is never in it, nor the pictures a device keeps only for speed.

OPENING A FILE NEVER REPLACES ANYTHING, AND NEVER CHANGES WHAT IS ALREADY HERE. A thing that is not here is
added. One that is here and the same is left. One that is here and different stays as it is, and the one
from the file comes in beside it as "Name (moved)", under a name made from its own, so opening the same file
twice makes no doubles. A setting already chosen here is kept. The page then says what it did, in numbers.

The stores that hold a person's own work, by name (the second sketchbook's gain -dad): `qriousart` (docs, meta), `qriousart-paper` (pieces, meta), `qriousart-bin` (items). main: the things; card: their cards for lists; key: what tells one from another. `js/core.js` and `js/paper.js` make them the same way.

Left behind on purpose, because each is made again by itself: `qriousart-steps` (joined into each drawing here), `qriousart-bincards`, `qriousart-layers`, `qriousart-pics`.

The small notes, by name without -dad, and how each is opened at the other end. never: not carried (a sign-in, or a number learnt again): `qa-aj-key`, `qa-locker-key`, `qa-unpacked`, `qa-moved-at`. list, ids, map: joined, what is here first: `qa-doodles`, `qa-finished`, `qa-scrap`, `qa-owner`, `qa-autokeep`. Every other `qa-` note is "one": taken if nothing is here; if something different is here, that stays (`qa-settings`, `qa-book`, `qa-who`, `qa-pads`, `qa-trail`, `qa-brush`, `qa-blendset`, `qa-strength`, `qa-rescue`, `qa-backup-at`, `qa-fingers`, `qa-ghost`, `qa-ghost-fade`, `qa-zoomback`, `qa-zoomguide`).

Opening a store: when a file is being opened, a store that is not here yet is made, exactly as the site makes it. Otherwise a store that is not here is left unmade, and the answer is null.

A thing that is here and different: the one here stays. The one from the file comes in beside it, under a name made from its own (its name, then "m", then when it was last changed), so the same file opened again finds it and makes no second one.

Making the file reads one thing at a time, never a whole store at once: a device may keep hundreds of MB. Opening a file hands it over one line at a time (`eachLine`), so even a very big file is never held whole. `thing()` takes one drawing, paper piece or bin piece, and nothing already here is ever changed by it.

## js/core.js (the run `newhome`, 27 Dec 2026)

`QA.ADDRESS` is this copy's own address. `QA.MOVED` is empty where the site lives. At the OLD address it says "paused" (the server changes nothing for a while: a note at the top of every page says so) or "moved" (the site lives at `to`). `tools/address.js` writes both lines from the one setting, `tools/site.json`.

THE MAIN SITE (28 Dec 2026, the run `mainsite`, `docs/ideas/mainsite.md`): a third thing `QA.MOVED` can say is "front". Then `QA.FRONT` is true, only the pages in `QA.FRONT_PAGES` work at that address (the front door from `main/`, the studio, the replay, step cards, the lesson page, the timeline, "Move my things") and every other page goes on to `to`. There `public/js/aj.js` asks the server nothing and makes no Sign in button, the public list is empty, the studio starts a new drawing only while the device keeps fewer than `QA.FRONT_KEEP`, and `html[data-front]` lets the styles drop what belongs to AJ's address. `main/js/front.js` is the front door's own script: it fetches one drawing from its own address, reads the device's list, and writes the look chosen into the settings (`front`). With the switch `front` off, a "front" copy counts as "moved". `QA.MAIN` is the third line `tools/address.js` writes: the main site's address, where the site lives, once the setting says "front" (empty before, and in every copy made for the first address). With it set, at the site's own address and with the switch `friendsonly` on, `QA.FRIENDS_ONLY` is true and the studio (`friendRoom`, `friendOnly` in `public/js/studio.js`) starts a new drawing only for someone signed in.
THE SMALL PRINT (28 Dec 2026, the run `mainsite`, leg 2; the switch `smallprint`, off until Clive's go): `main/smallprint.html` is a page of words that runs `js/core.js` and `main/js/front.js` only. With the switch on, `js/core.js` adds `smallprint.html` to `QA.FRONT_PAGES`, and `main/js/front.js` shows whatever in a page of the main site carries `data-small` (it is `hidden` in the page). `public/robots.txt` asks the robots that gather pages to train AI to keep out; it is the same file at both addresses.

`QA.kept()`: how many things of a person's own this device keeps, in every sketchbook on it: drawings (older versions too), paper pieces, pieces in the bin, doodles, a rescue copy.

At the old address after the move: every page goes to the same page at the new address, with the rest of its address carried along whole and unread (an invitation's word rides in the part that never reaches a server, and still does not: nothing is kept). But a device that keeps things here is sent to "Move my things" first, so nobody is taken past their own drawings. The page itself stops where it is: none of its scripts run.
FREE ACCOUNTS AT THE MAIN SITE (28 Dec 2026, the run `accounts`, `docs/ideas/mainsite.md` "Leg 3 as built"; switches `accounts` and `joinopen`, both off until Clive's go): `main/js/front.js` shows, in the small print, the parts marked `data-acct="on"` when `accounts` is on and those marked `data-acct="off"` when it is off (one line beside the one for `data-small`). The quick round's rule 3d holds that every "on" part is `hidden` in the page itself.
THE PAGES OF FREE ACCOUNTS (leg A4, 28 Dec 2026). `public/js/aj.js` knows three states at the main site: `FRONT` (it is the main site), `ACCT` (the main site with the switch `accounts` on) and `QUIET` (the main site with it off: nothing is asked, as before). `mayAsk(action)` is the one gate: at the main site only the questions that start `acct` and the locker's eight drawing questions ever go, and only with `ACCT`. AN ACCOUNT'S SIGN-IN STANDS WHERE THE SKETCHBOOK LOGIN STANDS: `lockerState()` asks `?a=acct` there and hands back the locker's shape (`acctNorm`), so My timeline, the studio and the menu use the handles they already have (`QA.aj.locker`). The note `qa-who` on the device holds, at the main site, a key the server made for the account (16 letters and numbers), not its name, because two accounts may have the same made-up name; no new note is kept on a device. `QA.aj.acct` holds the twelve account doors (join, code, signIn, signOut, forgot, fresh, pass, mail, mailCode, name, tell, close) and `room()`, which counts what the account keeps. `main/js/account.js` is the account page's script: it asks the server nothing itself, only through `QA.aj.acct`; a password is read from its box, put in the question that needs it, and the box emptied; a sign-up's password waits in the page's memory (`held`) until its code is typed, and is let go when that page is left. The chosen drawings go up by the same line of copies as My timeline's "Save them now" (`QA.aj.locker.keepMany`), only by the tap. `main/js/front.js` shows what is marked `data-join` only with both switches on. In `public/js/timeline.js` the handles for AJ's sign-in, what is on show and friends (`AJ`, `PO`, `FR`) are empty at the main site. In `public/js/studio.js`, `frontRoom()` counts the account's drawings and the device's together when an account is signed in.
