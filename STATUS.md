# Status

## Now (8 Dec 2026)
LIVE at https://qriousart.com/ since 7 Dec 2026: the front page, the studio, the replay, the paper desk, watching a paper piece, the timeline, the tiny-doodle tool (the doodle desk, the doodle trail brush in the studio, and the egg drawn from AJ's own doodles, behind the switch `doodles`), step cards and drawing along (behind the switch `lessons`), the pad stage, first and second parts (behind the switch `pads`, live since 8 Dec 2026: pads that hold a drawing, a paper piece, words or a beat, with the mirror, the kaleidoscope and Shatter), and the camera pad (behind its own switch `camera`, live since 8 Dec 2026). Since 8 Dec 2026 also infinite zoom; and the blend tools (both below). `docs/PLAN.md` says what each does. Clive said "Yes, go live" to each. A save to `main` goes straight onto the live site.

## Tidying the timeline, the camera roll, and speed: LIVE since 8 Dec 2026 (switches `tidy`, `roll`, `quick`)
Clive asked on 8 Dec 2026 for: ticking several old pieces to delete them together, a Duplicate button, a way straight to Edit from AJ's timeline, a Save to camera roll button, a way to remove a zoom picture, and for the slow pictures and slow replay bar to be looked at. He also said "On AJ's timeline" refuses, and asked for a switch to "Dad's account". Built on the side line `claude/timeline-features-performance-579ee2`. Plain page parts: nothing new is sent anywhere, and the server code and `public/js/aj.js` were not touched. Clive said "Yes, go live" and the side line was joined onto `main`.
- AFTER THE GO-LIVE on 8 Dec 2026 (save `d4640f2`), looked at on the live site in a test browser, with one made-up drawing kept in that browser only: the upload's run was green and GitHub's own read said the live scripts and styles match; the live timeline asks for the new save's scripts (`d4640f20`); "My timeline" showed Duplicate, which made "2 pieces"; Choose, "Tick all", "Really delete 2 pieces?" and both were gone. No errors. Nothing was sent to the server. NOT tried live: Save to camera roll (the test browser has no share sheet), the replay bar, and AJ's timeline (nothing is public yet).
- CHOOSE (switch `tidy`). On "My timeline" a Choose button puts a tick box on every piece. "Tick all older versions", "Tick all", "Untick all", then "Delete ticked" (it asks "Really delete 5 pieces?"), then Done. A tap on a picture ticks it too. It deletes from the device only, and says so if a public or locker copy is still there.
- DUPLICATE (switch `tidy`). Each piece on "My timeline" has Duplicate, beside the picture under its title. It makes a second copy on the device called "Name (copy)", for a drawing or a paper piece. An older version can be duplicated too, which makes it a piece of its own again.
- EDIT ON AJ'S TIMELINE (the switch `edit`, as before). A public drawing that is also on this device (one AJ put on show from here) has Edit on "AJ's timeline". It keeps the old one first and opens the studio, as Edit on "My timeline" does. The public copy then says "Public: an older copy" on "My timeline" until "Show the newer one" is pressed.
- SAVE TO CAMERA ROLL (switch `roll`). On the picture, beside Save picture, on a device that has a share sheet (tablets and phones). It hands the PNG to the device's own share sheet, where "Save Image" puts it with the photos. A website cannot write to the photos itself: this is the only way there is. If the sheet will not open on the first tap the button says "Tap again to save".
- REMOVE THE ZOOM PICTURE. In the studio the remove button was only there once the zoomed picture was opened. Now, on the first level, the levels bar has "Remove the zoom picture" (it takes out the level below and any below that, after "Really remove?").
- SPEED (switch `quick`), three things found and mended:
  1. THE REPLAY BAR. Dragging the bar backwards drew the whole drawing again from its first stroke, once for every small move of the finger, and those piled up. Now the picture is redrawn once a frame at the bar's latest place, and the replay keeps a few places to jump back to (copies of the layers, held to 64 MB), so going back starts from the nearest one. Measured on a made-up drawing with two layers and the blend tools: a step back took 2.2 s before and 0.9 s after. The picture is the same dot for dot: checked at four places and at the end, with undo, redo, hidden layers and "Skip the pauses".
  2. AJ'S TIMELINE AND THE FRONT PAGE'S GALLERY opened every public drawing and drew every stroke to make its small picture, on every visit. Now the small picture and the few facts under it are kept on the device once drawn (a browser store of its own, `qriousart-pics`), with the file's own date from the server beside them. Next visit, an unchanged drawing is not read or drawn at all. Only what is already public is kept, nothing about the visitor.
  3. THE WORDS WHEN THE SITE REFUSES now carry the number the site answered with, so the next fault can be named.
- "ON AJ'S TIMELINE" REFUSES: THE CAUSE IS FOUND, AND IT IS NOT MENDED. It is at the hosting company, not in the site. Asked from this computer, not signed in, with made-up drawings: the live site's own code answered a 38 KB drawing ("signed out", as it should), but a 760 KB one and a 2.6 MB one never reached the site's code: 20i's guard (its web application firewall) answered 403 first. The same for "Keep a copy in my locker". So any drawing bigger than a small one cannot go up, whoever is signed in. The shelf is still empty (`shelf/index.json` answers "not found"): nothing has ever gone up. A session found that the same words labelled as plain text pass the guard, but did NOT make that change: slipping past the host's guard is not a session's to do. CLIVE'S TO DO: in the 20i control panel, look at the Web Application Firewall for qriousart.com and its blocked-requests log, and either allow `/api/aj.php` or ask 20i support to raise the limit on the size of what can be sent to that one address. Until then "My timeline" now says in words that the host's guard turned the drawing away.
- "DAD'S ACCOUNT": Clive chose a second sketchbook on the device. It is built, see the next section.
- IS THE CACHE THE CAUSE? No. The live site shows 20i's speed copy is off just now ("MISS" on every script). That costs a moment when a page first loads. The slowness was the drawing work above, which happens on the device. It is safe to turn the speed copy back on: scripts and styles get a new address on every save.
- TRIED on 8 Dec 2026 in a test browser, with made-up drawings: Choose, "Tick all older versions", a tap on a picture, "Really delete 2 pieces?" and the two older versions gone with the pieces left; Duplicate; AJ's timeline with two made-up public drawings on this computer's test shelf, drawn the first time and shown from the kept pictures the second time, with Edit on the one that was also on the device; the front page's gallery from the kept pictures; "Remove the zoom picture" on the first level; the replay bar dragged back and forth and to the end; Save to camera roll with a STAND-IN share sheet (the picture was handed over as a PNG, and "Tap again to save" when the stand-in refused the first tap). The test drawings, the test shelf and the kept pictures were removed again.
- NOT TRIED: a real tablet or phone, so the real share sheet and "Save Image" have not been seen; a real long drawing by AJ in the replay; Duplicate on a paper piece; the three switches set to off; a zoom drawing's replay bar (it uses the same places to jump back to, through `Journey`).

## A second sketchbook on the device, "Dad's sketchbook": LIVE since 8 Dec 2026 (switch `books`)
Clive chose it on 8 Dec 2026 ("1: second sketchbook") so he can try things on AJ's device without his test drawings landing among hers. A plain page part: nothing new is sent anywhere, and the server code and `public/js/aj.js` were not touched.
- WHERE: Settings, on every page, a line "Sketchbook" with "AJ's sketchbook" and "Dad's sketchbook". It is offered only on a device that has signed in (AJ's sign-in or a sketchbook login), or that is already in the second sketchbook. A visitor never meets it.
- WHAT IS KEPT APART: studio drawings, paper pieces, doodles, the doodle trail, the pad stage and the egg's count. The look and the sound setting are shared. The first sketchbook keeps the names it always had in the browser (`qriousart`, `qriousart-paper`, `qa-finished` and so on); the second adds `-dad` (`QA.bookKey` in `public/js/core.js`). Nothing of AJ's moves.
- WHILE IT IS OPEN: a small label "Dad's sketchbook" sits at the bottom left of every page. Changing the sketchbook loads the page again; a page with one drawing open goes to the front page.
- IN THE SECOND SKETCHBOOK, "My timeline" does not offer the two public switches or "Keep a copy in my locker": only AJ's work is public, and the locker on the device is the first sketchbook's. The sign-ins themselves are not changed by the switch.
- NOT CLOSED OFF: on `locker.html`, "Bring to this device" puts the drawing in whichever sketchbook is open.
- TRIED in a test browser on this computer: a drawing made in each sketchbook shows only in its own, the egg's count is separate, the label shows and goes, a device that has not signed in is not offered the switch, and the first sketchbook was as it was after switching back. NOT TRIED: on AJ's tablet, paper pieces, doodles and the pad stage in the second sketchbook.
- AFTER GO-LIVE: the upload ran green and the live pages ask for the new scripts. On the live site, in a test browser, a made-up drawing kept in the second sketchbook showed there with the label, was not in the first, and was then removed. A browser that has not signed in is not offered the switch.

## AJ's sign-in: LIVE since 8 Dec 2026 (switch `signin`)
Clive said "Yes, go live". A sign-in for AJ only (`signin.html`), her button in the header, and Hide and Show again on her timeline; Delete on "My timeline" for anyone. It is the first code that runs on the server (`public/api/aj.php`). Straight after the upload Clive opens https://qriousart.com/signin.html on AJ's tablet and chooses her password with her. If that page asks to SIGN IN instead of to choose a password, somebody got there first: stop and ask a session (the README says how to reset). DONE: on 8 Dec Clive confirmed that he chose the password himself.

## The sketchbook login, leg 1 of 3: LIVE since 8 Dec 2026 (switch `locker`)
Clive asked for "a login so a sketchbook can follow its owner between devices: a sketchbook name and a password, no email, by invite word only", just AJ at first. Leg 1 is sign up, sign in and sign out, and nothing else: no drawing is sent or kept yet. Clive said "Yes, go live, this one first". It is a SAFE part.
- THE PAGE is `locker.html`. No page a visitor sees links to it, and there is no header button.
- THE INVITE WORD is set by Clive on `signin.html`, signed in as AJ, under "The sketchbook login". With no word set, nobody can sign up. One word makes one login, then it is used up.
- THE SERVER WAS CHECKED FIRST (8 Dec): the live `api/aj.php?a=ping` answers, so it runs small programs (PHP 8.3), and `api/private/` answers 403, shut.
- It lives in `public/api/aj.php` and `public/js/aj.js`, beside AJ's sign-in, which was left working as it was.
- NOW, Clive: sign in as AJ at https://qriousart.com/signin.html, set an invite word, then make AJ's login on her tablet at https://qriousart.com/locker.html (the README says how). Until a word is set, sign-up is shut, so there is no rush this time.
- LEGS 2 AND 3 are live too (below).

## Edit on the timeline, and the sketchbook login, leg 2 of 3: LIVE since 8 Dec 2026 (switches `edit` and `lockerkeep`)
Clive said "Yes, go live" to both, after trying was written up below. Built on the side line `claude/qriousart-login-leg-2-4a4f16`.
1. EDIT ON THE TIMELINE (switch `edit`). Clive: "edit buttons on the timeline and when she goes to edit also save a snapshot of the old one". On "My timeline" each piece has Edit. It keeps a copy of the piece as it is, then opens it in the studio or the paper desk. The copy shows straight under its piece, marked "Older version", with Delete. Nothing changed since the last copy means no second copy. Older versions are left out of the front page, the pads and the desks.
2. THE SKETCHBOOK LOGIN, LEG 2 OF 3 (switch `lockerkeep`). Clive: "and then build leg 2", after a plan in plain words. A SAFE part.
   - WHAT GOES: a copy of a studio drawing, only when its owner presses "Keep a copy in my locker" on "My timeline", on a device signed in to a sketchbook. Never a paper piece, a photo or sound. Never by itself.
   - HOW BIG: 3 MB a drawing, 40 drawings and 40 MB a locker.
   - WHO CAN READ IT: nobody through the site. No question hands a drawing back (that is leg 3). Only that sketchbook's login is told what is in its locker. "Take out of my locker" deletes the server's copy for good. Clive can open the files in 20i's File Manager.
   - A device that has never signed in to a sketchbook asks the server nothing and sees no locker buttons.
   - It lives in the same two files (`public/api/aj.php`, `public/js/aj.js`); the buttons are in `public/js/timeline.js` and the list on `locker.html`.

## The sketchbook login, leg 3 of 3: LIVE since 8 Dec 2026 (switch `lockerback`)
Clive asked on 8 Dec 2026: "Plan in plain words how a drawing comes down from the locker onto another device, and if possible start next leg". The plan is in `docs/PLAN.md`. Built on the side line `claude/qriousart-login-leg-3-be2208`. Clive said "Yes, go live" after the trying below was written up. A SAFE part.
- WHAT IT DOES: on the login page (`locker.html`), signed in to a sketchbook, each drawing in the locker has "Bring to this device". A tap fetches that one drawing and puts it in the device's own sketchbook, where it shows on "My timeline" and opens in the studio like any other. The copy stays in the locker.
- NEVER BY ITSELF. Nothing comes down until the button is pressed, one drawing a tap.
- NOTHING ON THE DEVICE IS LOST. A drawing the device already has, the same: "On this device too", no button. The device's one is newer: "This device has a newer one", no button. The locker's one is newer: "Bring the newer one", and the one that was on the device is kept first as an older version.
- WHO CAN FETCH: only a device signed in to that sketchbook, and only from its own locker. The question names a drawing, never a sketchbook. A visitor, AJ's own sign-in, another sketchbook, a plain link and another website get nothing. The server looks the drawing over again on the way out, so only a studio drawing can leave.
- It lives in the same two files (`public/api/aj.php`, question `locker-get`; `public/js/aj.js`, `QA.aj.locker.get`), and the button is in `public/js/locker.js`. `tools/check.sh` was changed: the check "nothing hands a drawing back" became "one question does, for the signed-in sketchbook only, asked from one tap".
- TRIED on 8 Dec 2026, on PHP's own server on this computer, with made-up test drawings, passwords and invite words: 116 questions to the server code (`tools/locker-test.sh`: the 98 from before, less two that leg 3 replaces, and 20 new), all as they should be. In a test browser: a drawing kept in the locker, removed from the device (standing in for a second device), then "Bring to this device" brought it back with its small picture and it showed on "My timeline"; "On this device too"; "Bring the newer one" kept the device's one as an older version first; "This device has a newer one"; signed out, a fetch was refused. The test files were removed again.
- NOT tried: two real devices; a real long drawing by AJ; the live server; the switch `lockerback` set to off; a browser that will not keep drawings.
- AFTER THE GO-LIVE on 8 Dec 2026, read from the live site and looked at in a browser. Nobody signed in, and nothing was sent, fetched or changed.
  - The upload's run was green, the live login page asks for the new save's scripts (`178b4fa4`), and the live `locker.js` has the new button. The page opened with no errors.
  - The live server refused a fetch: at a plain address (404), not signed in (401), without the site's header (403), from another website (403). It gave no cookie. The locker's list is still refused when not signed in (401). `api/private/` and `api/.htaccess` still answer 403.
  - AJ's password is still there (`a=state` says ready). No page a visitor sees links to the login.
  - SIGN-UP IS OPEN: the live server says an invite word is set and not yet used. Whoever has the word can make one login. Clive: make AJ's login with it, or shut it on `signin.html`.
  - NOT tried live: signing in and bringing a real drawing down. That needs a password, and a session never handles one. That is Clive's or AJ's to do.

## The tools on the picture, and "Carry on drawing": LIVE since 8 Dec 2026 (switches `tools` and `ribbon`)
Clive asked on 8 Dec 2026 for "all edit and save options to show on the image in my timeline", for Edit to load the image straight for editing, and for the latest drawings "previewed on home page ... a small carousel ribbon she clicks and it loads so she can continue working on them". Plain pages: nothing is sent anywhere. Built on the side line `claude/qriousart-login-leg-3-be2208`. Clive said "Yes, go live".
1. THE TOOLS ON THE PICTURE (switch `tools`). On "My timeline" each picture carries Edit, Replay, Save picture, Save file and Delete, along its bottom edge, and the picture is bigger. Save picture downloads a PNG and Save file the drawing or paper file, as the studio's More menu does. An older version has no Edit. The locker's buttons stay beside the picture, under the title.
2. A TAP ON THE PICTURE OPENS IT TO DRAW. Edit already opened the studio with the drawing loaded (checked). What did not was the picture itself, which went to the replay. On "My timeline" it now does what Edit does: keeps the old one, then opens the studio or the paper desk. Replay is a button. The title still goes to the replay. "AJ's timeline" is as it was.
3. CARRY ON DRAWING (switch `ribbon`). At the top of the front page, a ribbon of the twelve latest studio drawings on the device, newest first, then "New drawing". A tap opens one in the studio as it was left (no older version is kept: that is only for Edit on the timeline). Arrows show when there are more than fit; a finger can swipe it. With no drawings on the device there is no ribbon.
- TRIED on 8 Dec 2026 in a test browser, with eight made-up drawings: the ribbon, its arrows, a tap opening the studio; the five tools on a picture and four on an older version; Save picture and Save file each handing over the right file (caught before the download, so nothing was written to disk); a tap on a picture keeping the old one and opening the studio; a phone-sized screen; the ribbon gone with no drawings. The test drawings were removed again.
- NOT tried: a paper piece's Save picture and Save file; a real tablet; the switches set to off.
- AFTER THE GO-LIVE on 8 Dec 2026, looked at on the live site in a test browser, with one made-up drawing kept in that browser only: the upload's run was green and the live scripts matched the save (`8098d1fd`); the front page had no ribbon with no drawings, then "Carry on drawing" with the test drawing and "New drawing"; "My timeline" showed the five tools on the picture; a tap on the picture kept the old one and opened the studio with the drawing loaded. The test drawing was removed again. Nothing was sent to the server.

## Infinite zoom: LIVE since 8 Dec 2026 (switch `zoom`)
Clive said "Yes, go live" on 8 Dec 2026 and the side line `zoom` was joined onto `main` (save `233c69b`).
- AFTER THE GO-LIVE on 8 Dec 2026, read from the live site and looked at in a test browser, with one made-up drawing two levels deep kept in that browser only. Nothing was sent to the server.
  - The upload's run was green, the live studio asks for the new save's scripts (`233c69b8`), the live `core.js` has `zoom` on and `blend` off, and the live `engine.js` has the journey.
  - The live studio opened the drawing with "Level 1 of 2", both small pictures on the strip, the dashed box, and "Move the zoom box". The Blender and Smudge buttons were not there.
  - The live replay played the journey to the ending card ("3 strokes, 2 levels deep"), with "Zoom back out at the end" showing, and no errors.
  - The test drawing was removed again.
  - NOT tried live: GO IN by hand, a real tablet, and a zoom drawing put on show or in the locker.
Clive asked on 8 Dec 2026: "an infinite zoom feature ... she zooms into a dog's eye she has started to draw and selects an area and then expands that to a new canvas. So on playback it zooms into that area and the new picture", then "Plan this as a one shot for after the current session", then "can we do the blend tools and infinite zoom". The plan is `docs/ideas/infinite-zoom.md`; its last leg was to put it live (Clive's one-shot yes, in the plan). Built on the side line `zoom`, in five saves. A plain page part: nothing is sent anywhere.
- IN THE STUDIO. ZOOM INTO puts a box on the paper (the page's own shape, a tenth to a half of the page across). Drag it, pull its round corner, press GO IN: a new page opens with what was in the box lying over it as a faint guide, made big. A strip above the paper shows every level; a tap opens one. Each level has its own undo. "Remove this level" asks "Really remove?" and takes that level and those below it. On a level that has one below, the button says "Move the zoom box" and warns that the guide may no longer line up.
- IN THE REPLAY. The first picture draws itself, the box shows, the view glides in, the big blurry piece fades while the next level draws itself over it, and so on down. At the end the view comes back out with each deeper picture inside its box. One progress bar for the whole journey; the speed and "Skip the pauses" work on it; a new switch on the page, "Zoom back out at the end".
- EVERYWHERE ELSE. The front page's sketchbook plays the whole journey. The timelines and "My sketchbook" say "zooms 3 deep". Small pictures, the pads and step cards use the first level. The drawing file carries every level, and so does a copy sent to the locker or put on show (the server code was not touched).
- THE FORMAT (the top of `public/js/engine.js`): one new field, `deeper: {box: [x, y, w], doc: {...}}`. Nothing old changed: the example egg drawn by this save's engine and by the live engine before it came out the same, dot for dot.
- 8 LEVELS AT MOST, not the plan's 12: the server reads a drawing no more than 24 folds deep and each level is two, so 8 still fits the locker and the shelf without touching server code.
- TRIED on 8 Dec 2026. 26 rules put to the engine by `tools/zoom-test.js` (now part of the quick round): good zoom drawings pass, broken ones (too deep, another shape or paper, a box off the page or the wrong size) fail. In a test browser, with a made-up drawing three levels deep, computer-sized and phone-sized: the box, its corner, GO IN, the guide, drawing on each level, the strip, moving a box, Remove this level, saving and opening again; the replay at every part of the journey, played through to the ending card ("26 strokes, 3 levels deep"), with the speed, "Skip the pauses" and "Zoom back out at the end"; "zooms 3 deep" on the front page; the front page's player ending a journey; a pad and step cards on the first level. With the switch `zoom` off: no button, no strip, the replay showed the first level only, and drawing on the first level kept the deeper levels untouched in the saved drawing.
- NOT TRIED: a real tablet (is the glide smooth, does a finger find the box's corner); a real long drawing by AJ; a zoom drawing published in `public/art/` or put on show from "My timeline"; 8 levels of long drawings in one replay; a screen reader on the strip.

## Zoom into a drawing you already have, "Use a drawing": LIVE since 8 Dec 2026 (behind the same switch `zoom`)
Clive asked on 8 Dec 2026: "when zoom in is selected it allows you to select a pic from the gallery or to draw one", then "Add AJ's gallery too", then "Yes, go live". Built on the side line `zoom-pick` and joined onto `main` (save `bd9b96c`). A plain page part: nothing is sent anywhere.
- AFTER THE GO-LIVE on 8 Dec 2026, looked at on the live site in a test browser, with two made-up drawings kept in that browser only: the upload's run was green and the live studio asks for the new save's scripts (`bd9b96c8`); "Use a drawing" opened the list with the other drawing under "On this device"; a tap put its copy in as level 2 on this drawing's paper. "From AJ's gallery" did not show, rightly: AJ has nothing published yet. Nothing was sent to the server.
- A SLIP, MENDED: a made-up test drawing from the blend tools' live check was still in the test browser (the studio page had saved it again as it closed, after it was removed). It showed in the list here, which is how it was found. It was only ever in that test browser. All the test drawings were then removed from a page that does not save, and the list read back empty.
- WHAT IT DOES. After ZOOM INTO and placing the box there are two ways in: DRAW A NEW PAGE (as before), or USE A DRAWING. That one opens a list in two parts, each with small pictures: "On this device" (the visitor's own drawings) and "From AJ's gallery" (AJ's published drawings, marked "by AJ"). A tap puts a COPY of that drawing inside the box as the next level, and the replay zooms into it and watches it draw itself. It can be drawn on there too. The drawing it came from is not touched.
- ONLY DRAWINGS OF THE SAME SHAPE are listed (Wide, Tall or Square), because a level must be the page's shape. The copy is shown on this drawing's paper. If the drawing picked has levels of its own, they come too, as deep as 8 levels allows. Older versions and the drawing itself are not listed.
- AJ'S GALLERY IS OFFERED TOO (Clive, 8 Dec 2026: "Add AJ's gallery too"): every drawing she has published, from the project and from the shelf, wherever she has it on show, less any she has hidden. Each is opened to find its shape and draw its small picture, so the list fills one at a time; the newest 40 are looked at. It is read only: nothing is sent, and the copy stays on the visitor's device like any drawing of theirs. The studio reads the hidden list itself (`api/hidden.json`) and does not load the sign-in's script.
- TRIED on 8 Dec 2026 in a test browser, with three made-up drawings: the list showed the one of the same shape and left out the tall one; a tap put its copy inside the box on white paper (it was drawn on cream), opened it as level 2, and left the first drawing as it was; the replay played both levels to the ending card. Then with two made-up drawings put in `public/art/` on this computer only: the wide one showed under "From AJ's gallery" with its small picture and "by AJ", the tall one was left out, and a tap put its copy in as level 2 on this drawing's paper. The test drawings and files were removed again.
- NOT TRIED: a drawing from the shelf (one AJ put on show herself) and a hidden one, which need the live server; a drawing with levels of its own brought in; a device with dozens of drawings (the list shows the newest 60); a real tablet.

## The blend tools: LIVE since 8 Dec 2026 (switch `blend`)
Clive asked on 8 Dec 2026: "can we do the blend tools". Two new tools in the studio, built in the same side line. Clive said "Yes, blend live" on 8 Dec 2026, after the zoom had gone live by itself, and the switch `blend` was set to on (save `f739efa`).
- AFTER THE GO-LIVE on 8 Dec 2026, looked at on the live site in a test browser, with one made-up drawing kept in that browser only: the upload's run was green, the live studio asks for the new save's scripts (`f739efa2`) and the live `core.js` has `blend` on; the Blender and Smudge buttons are in the studio; the Blender rubbed pencil shading smooth and Smudge pushed an ink line along, both by mouse, both saved as strokes, with no errors. The test drawing was removed again. Nothing was sent to the server.
- THE BLENDER (key B) rubs what is already on the layer smooth where it is, like a paper blending stump: pencil shading goes soft, two colours melt at their edge. Press harder (or go over it again) for more.
- SMUDGE (key S) pushes what is there along the line, like a finger through wet paint.
- Neither lays colour of its own. They work on the layer that is chosen, obey Mirror, and undo like any stroke. Picking a colour goes back to the pencil, as it does from the rubber.
- THE FORMAT: two new tool names, `soften` and `smudge`, on an ordinary stroke. Nothing old changed. A drawing made with them replays the same every time: drawn at once, replayed, and after undo and redo, it came out the same dot for dot.
- TRIED on 8 Dec 2026 in a test browser, with the switch on: both tools by mouse on pencil, ink and watercolour, with Mirror, and in a replay. With the switch off: the buttons and keys are gone, and a drawing that used them still replays.
- NOT TRIED: a real tablet and pencil (pressure); a very big brush on a slow tablet; how they feel to AJ.

## AJ chooses what is public: LIVE since 8 Dec 2026 (switches `shelf` and `post`)
Clive: "can we have control on my timeline of what can be shown publicly on AJ's timeline, and can we have a main feed option also", then "can we do this as a one stop relay?", then "Yes to all". The relay `aj-public` ran its five legs on the side line `aj-public` and stopped, as planned. Clive then said "Yes, go live": the switch `post` was set to on and the side line joined onto `main` (save `1018277`).
- AFTER THE GO-LIVE on 8 Dec 2026, read from the live site. Nobody signed in, and nothing was put up, marked or taken down.
  - The upload's run was green, the live front page carries the new save's number (`10182778`), GitHub's own read said the live scripts and styles match, the live `core.js` has `post` on and the live `timeline.js` has the one place that posts.
  - The live server refused: AJ's list, putting a drawing up, changing a mark and taking down when not signed in (401); a drawing posted without the site's header (403); a drawing posted from another website (403). It gave no cookie to any of them.
  - The shelf is empty: `shelf/index.json` answers "not found", as it will until AJ's first post. The shelf's rule is working: its own `.htaccess`, a made-up program name, a made-up retired copy and the folder itself all answer 403.
  - AJ's password is still there (`a=state` says ready). `api/private/` and `api/.htaccess` still answer 403.
  - SIGN-UP FOR A SKETCHBOOK LOGIN IS STILL OPEN: an invite word is set and not yet used (the same as after the locker's leg 3). Clive: make AJ's login with it, or shut it on `signin.html`.
  - NOT PROVEN YET, AND ONLY AJ'S FIRST POST CAN PROVE IT: that the program may write in `shelf/`, how big a post 20i takes, and that a public drawing then opens at its address. One thing to know: before the folder `shelf/art/` exists, a made-up drawing address inside it answers 403, not "not found". That is how this kind of server treats a folder that is not there yet (it answered the same for a made-up folder beside it), and an address straight in `shelf/` answered "not found" as it should. If, after the first post, the drawing has its Public tag but does not show on the front page or AJ's timeline, set `post` to `false` and ask a session: the shelf's rule would need one more line.
  - NOT tried live: signing in and putting a real drawing up. That needs a password, and a session never handles one. That is Clive's or AJ's to do.
- The plan, what each leg found and the checklist are in `docs/ideas/aj-public.md`. The plan, what each leg found, and ONE CHECKLIST FOR CLIVE are in `docs/ideas/aj-public.md`. It is the SAFE part where a drawing first goes from a device to where everyone can see it.
- WHAT IT DOES. Signed in as AJ, each studio drawing on "My timeline" has two switches: ON AJ'S TIMELINE and ON THE MAIN FEED (the front page's gallery and the sketchbook that draws itself). Switching one on sends a copy to the server, where everyone can see it. The second switch only changes a mark. Both off takes the copy down. A drawing that is up carries a PUBLIC tag; changed since, it says "Public: an older copy" with "Show the newer one". AJ's sign-in page lists "What is public", each with Take down.
- WHO. Only AJ's password sign-in. A visitor and a sketchbook login are refused by the server, and their pages show none of it and ask nothing more than before.
- WHAT GOES, AND WHERE. A studio drawing only, 3 MB at most, 200 public drawings. Never a paper piece, a photo or sound. On the server, in `shelf/` beside `api/`, never in the project: `shelf/art/shelf_ID.json` (the copy, as sent), `shelf/index.json` (file name, title, date, where it shows, and nothing else), `shelf/retired/` (a drawing taken down is moved here, not wiped, and cannot be opened from a browser).
- IT INCLUDES THE SHELF, READ ONLY, from the `door-leg1` side line, joined on by hand. That side line needs no go-live of its own now.
- THE RULE CHANGED in `CLAUDE.md` and `DECISIONS.md`, as Clive agreed: only AJ's work is public, and it gets there by Clive putting a file in the project "or by AJ signed in, by a tap on My timeline".
- WHERE THE CODE IS. The server: `public/api/aj.php`, every name starting `post` (`post-list`, `post-put`, `post-mark`, `post-take`). The page's side: `QA.aj.post` in `public/js/aj.js`. The switches: `public/js/timeline.js` (`postRow`, `sendPublic`). Who sees what: `QA.published(folder, where)` in `public/js/core.js`. The list: `public/js/signin.js`. The quick round holds posting to one tap in one place, to studio drawings, to AJ's sign-in and to the limits.
- TRIED on 8 Dec 2026, on PHP's own server on this computer, with made-up test drawings and passwords made by chance and never written down.
  - 177 QUESTIONS PUT STRAIGHT TO THE SERVER CODE (`tools/locker-test.sh`: the 116 from before and 61 new), all as they should be. Refused: a visitor; a sketchbook login; no header; another website; a paper piece; not a drawing; an empty drawing; an id shaped like a path; long text inside; over 3 MB; a 201st drawing; a place that is not the timeline or the feed. Both marks off took the drawing down. A public copy read back from a browser's address exactly as sent; a mark changed the list only; a take-down moved the copy to `shelf/retired/`, where it could not be opened.
  - IN A TEST BROWSER, AS AJ, computer-sized and phone-sized: the two switches, the PUBLIC tag, "Public: an older copy" and "Show the newer one", one off, both off; the list "What is public" and Take down with "Really take it down?"; Hide and Show again on a public drawing.
  - AS A VISITOR, both sizes: no switches, no sign-in button, no cookie, and "My timeline" asked the server nothing. AJ's timeline showed only the drawings switched on for the timeline, the front page only those for the feed, the newest drawn first by the sketchbook. A public drawing with step cards was listed under "Draw along". The lesson page, the replay and the pad stage read a public drawing.
  - AS A SKETCHBOOK LOGIN: the locker's buttons as before, no switches, and every post question refused (401).
  - WITH THE SWITCH `post` OFF (as saved): signed in as AJ, no switches, no list, and the page did not ask what is public. Drawings already public still showed to everyone, which is right: `post` is AJ's controls, `shelf` is the reading.
  - A REAL DRAWING, drawn in the studio with a mouse, went up and showed with its small picture on the front page. (The code-made test drawings show blank small pictures: their made-up strokes carry no colour. That is the test data, not the site.)
  - The test files, the test drawings in the browser and the made-up sign-ins were removed again.
- NOT TRIED: the live server (does 20i let the program write in `shelf/`, and how big a post does it take); a real tablet; a real long drawing by AJ; two devices signed in as AJ at once; the switch `shelf` set to off (the `door-leg1` side line tried it before the join); a screen reader on the switches.

## Next
0. AJ'S FIRST POST (above): sign in on her tablet, switch a drawing on, and look at the front page. It is the first true test of the live shelf.
1. The podcast player (`docs/PLAN.md`, step 5). It needs the sound files of the episodes, which are not in the project yet.

PLANNED, NOT BUILT: the artist's door (`docs/DOOR.md`, 8 Dec 2026). Clive asked for a plan for a door just for AJ, to post her work and look after the site. Nothing of the door is built. AJ's password sign-in (below) went live first and the door's lock will replace it.

## Waiting for Clive or AJ
- THE HOST'S GUARD (above): Clive to allow big drawings through to `/api/aj.php` at 20i, or ask their support to. Nothing can be put on show or kept in a locker until then, unless the drawing is a small one.
- THE TIMELINE'S NEW BUTTONS AND THE SPEED WORK: live. Somebody to try Save to camera roll on a real tablet or phone, and AJ to say whether the replay bar is quick enough on a long drawing of hers.
- THE SECOND SKETCHBOOK ("Dad's sketchbook", switch `books`) is live (Clive: "Yes, go live", save `84c1f94`). Clive to try it on AJ's tablet: Settings, Sketchbook.
- "USE A DRAWING": live. Once AJ has a drawing published, somebody to check it shows under "From AJ's gallery" in the studio's list, and that a hidden one does not.
- THE BLEND TOOLS: live. AJ to try the Blender and Smudge with her pencil and say how they feel (too strong, too weak, the right size).
- INFINITE ZOOM: live. AJ to try it on her tablet: draw, ZOOM INTO, GO IN, draw again, Finish and replay, and say if the glide is smooth and the box easy to move.
- AJ CHOOSES WHAT IS PUBLIC: live. Clive or AJ to put the first real drawing up and say whether it showed (above).
- THE SKETCHBOOK LOGIN: Clive to set an invite word and make AJ's login (above).
- THE SKETCHBOOK LOGIN, LEG 3: live. Clive or AJ to try it with two real devices: keep a drawing in the locker on one, sign in on the other at `locker.html` and press "Bring to this device".
- (8 Dec 2026: `door-leg1` is now joined into `aj-public` and needs no go-live of its own. `wishes` still must be joined by hand, onto `aj-public` once that is live.) TWO OTHER SIDE LINES STILL CHANGE THE SIGN-IN'S FILES and neither is live: `wishes` and `door-leg1`. (Leg 2 went live first, so they must be joined onto it.) Each adds to `public/api/aj.php`, `public/js/aj.js`, `signin.html` or `tools/check.sh`, and the sketchbook login went live first (Clive: "this one first"). So each must now be joined onto the main line by a session, by hand, before it can go live, with `tools/locker-test.sh` run afterwards. Say which goes next.
- THE ARTIST'S DOOR: Clive has answered his four questions (posts go straight up, one login, AJ holds the switches, a door on the site with a passcode). LEG 0 IS DONE (8 Dec): the live sign-in showed the server runs a small program, keeps a private drawer and shuts a folder, so no test page was put up. Still waiting: his yes to leg 1 (the shelf, read only), and AJ's five answers (`docs/DOOR.md`).
- Somebody to try the camera pad with a real camera, on a phone or tablet and on a computer.
- The sound files for the podcast player, when that is next.
- Somebody to listen to the three beats on the pad stage and say if they are right.
- AJ's first lesson, on shading and light. Until then the example egg stands in, with captions a session wrote.
- GO FAST or SAFE? A session chose GO FAST for plain pages (`CLAUDE.md`, "The mode"), but has asked before each go-live so far. If GO FAST is right, say so and sessions will save straight to `main`.
- The list "Decided by a session" at the foot of `DECISIONS.md`: overrule anything there.
- AJ on a real tablet with a pencil: pressure, tilt, palm rejection and two-finger zoom have only met a mouse. The doodle desk too.
- AJ with a real phone video on the paper desk, and a real voice note. Both were only tried with stand-ins.
- AJ's first three to five drawings, her prompts, her doodles and her egg at each stage (the README says how each gets onto the site).

## Tried on 7 Dec 2026, in a test browser
- The front page, the studio and the replay, with a mouse.
- The paper desk, watching a paper piece, and both timelines (the details are in the save "The paper desk and the timeline").
- The live site after the first upload: every page and list answered.
- The doodle desk: drawing with a mouse, the faint lines of the egg stage before, saving, the list.
- The doodle trail: a line of doodles, one tap for one doodle, choosing doodles, the mirror, undo and redo. The picture after undo and redo, and the picture drawn afresh from the saved file, were the same as the one on screen, dot for dot.
- The egg on the front page drawn from a test set of published doodles, at the right stage (the test set was removed again).

## What went wrong on 7 Dec 2026, and the fix
The tiny-doodle save uploaded cleanly, but for a few minutes the live Doodles page was broken: the new pages were running the old scripts. The server (20i) keeps a speed copy of scripts, styles and pictures, and went on handing out the old ones. Pages and lists (`.html`, `.json`) are not kept that way. The fix: the upload now puts the save's number on the end of every script and style address (`tools/stamp.sh`), so each save is a new file to the server. The quick round checks every page can be stamped, and the upload's last step now holds the live scripts and styles against the ones it just sent, and warns if they differ.

## Tried on 7 Dec 2026, in a test browser (step cards and drawing along)
- The example lesson: seven cards, each with its picture and words.
- Drawing along: the blue ghost for each step, its own colours, hidden; Back and Next; "Show me" playing one step and handing the paper back; drawing over the ghost; leaving and coming back to the same step.
- The step card maker, on a made-up drawing with pauses and tool changes: the site's own cuts, join, cut in two (it found the pause), a stroke sooner and later, words, and all of it saved inside the drawing.
- A drawing with step cards dropped into `public/art/`: listed under "Draw along", opened, drawn along with (the test drawing was removed again). A drawing with no step cards still shows the site's own cuts.
- The switch `lessons` set to off: the links went and the pages sent the visitor home.

## Tried on 7 Dec 2026, in a test browser (the pad stage)
- Three drawings on three pads, drawing at once and mixing on the stage; strength down to nothing and back; speed; From the start; Empty the pad; the keys 1 to 4; Stop all.
- The mirror, and the kaleidoscope with 8 and 12 pieces, turning and still.
- "Start again at the end" on and off. The set-up coming back after leaving the page.
- A drawing with an undo in it replayed on a pad: its picture at the end was the same, dot for dot, as the ordinary replay. The ordinary replay was checked again too, after the engine change.
- NOT tried: four long real drawings at once on a tablet. That is the test that matters for speed and memory.

## Tried on 8 Dec 2026, in a test browser (the pad stage, second part)
- One pad of each kind playing at once: the example egg, a made-up paper piece of five pictures, two lines of words, and the Walking beat.
- The beat: the right number of thumps and taps were asked for in a bar, none after Stop all, and with "Drawing sounds" off the page said the beat was silent. Nobody has HEARD it yet: a test browser has no ears.
- Shatter, by the button and by the S key, on the plain stage and on the kaleidoscope with black card (the words turn white there).
- The set-up coming back after leaving the page, a set-up saved by the first part still opening, and a pad whose paper piece has gone staying empty without a fuss.
- The made-up paper piece was removed again.
- After the go-live: the live pad stage was opened in a browser, with the new scripts, the new chooser, a beat on a pad and Shatter all working.

## Tried on 8 Dec 2026, in a test browser (the camera pad)
- With a STAND-IN camera (a moving picture made by code, handed to the page in place of a real camera): the camera was not asked for when it was put on a pad, only when the pad was tapped; the picture filled the stage with a drawing over it; a second tap, Stop all and Empty the pad each switched it off; switching it on again asked again.
- A camera that says no: the pad stayed off and the page said why.
- NOT tried: a real camera. A session does not answer the browser's "allow the camera?" question for anyone.
- After the go-live: the same checks passed on the live page, again with the stand-in camera.

## Tried on 8 Dec 2026, in a test browser (AJ's sign-in, on PHP's own server on this computer)
- A visitor: both test drawings on the front page and the timeline, no sign-in button, no Hide buttons, no cookie.
- The first visit to the sign-in page: choosing the password, the two not matching, then signed in, with the egg hopping and "Hi AJ" in the header straight away.
- The cookie: only for `/api/`, unreadable by scripts (HttpOnly), SameSite Strict.
- Hide on the timeline: the piece faded with "Hidden: only you can see it", the count said "1 piece, 1 hidden", and `api/hidden.json` listed it. A visitor then saw one piece on the timeline and the front page.
- Show again from the sign-in page; the header button on another page; signing out.
- Five wrong passwords: the count down, then the 15 minute pause, which held even for the right password. Signing in once the pause was over.
- The server refusing: Hide when signed out (401), a question without the site's header (403), choosing a password a second time (409).
- Delete on "My timeline" with "Really delete?". A phone-sized screen in the magic look.
- The test drawings and test files were removed again.
- After the go-live on 8 Dec 2026: the upload's own check said "AJ's sign-in answers" (20i runs PHP), the live `api/aj.php?a=state` answered with no password chosen yet, and the server refused to hand out `api/.htaccess`. The upload's last step reads `api/aj.php?a=ping` every time and warns if the server ever shows the code instead of running it.

## Tried on 8 Dec 2026 (the sketchbook login, on PHP's own server on this computer)
With made-up test passwords and invite words, made by chance on each run and never written down.
- 59 QUESTIONS PUT STRAIGHT TO THE SERVER CODE, all answered as they should be. A visitor: told nothing but "sign-up shut", given no cookie. Refused: sign-up with no invite word set, a wrong invite word, the word a second time, a name too short, too long or with odd marks, a short password, a password the same as the invite word, a taken name, a question without the site's header, a question from another website, and setting the invite word when not signed in as AJ.
- The right invite word made the login and signed in; signing out; a wrong password; a name that does not exist getting the very same answer as a wrong password; signing in on a second device.
- Five wrong passwords: the 15 minute rest, which held even for the right password, did not rest another name, and did not sign out a device already in. Signing in once the rest was over. The same for five wrong invite words.
- A sketchbook login could not hide a piece or set an invite word.
- On the test server's disk: the password, the invite word and the sign-in key were each kept scrambled, never as typed.
- The cookie: for `/api/` only, unreadable by scripts, SameSite Strict.
- AJ's own sign-in afterwards: sign in, sign out, Hide, Show again and "cannot choose a password twice" all as before.
- IN A TEST BROWSER: the login page as a visitor ("no invite is open just now"); the invite word set on AJ's sign-in page; a wrong invite word, then the right one in small letters; "Hi" with the sketchbook name; sign out; a wrong password; signing in again; the sign-in page then saying "One sketchbook login exists"; a phone-sized screen.
- `tools/check.sh` was shown to fail when a link to `locker.html` was put on the front page (and the link was taken out again).
- NOT tried: the switch `locker` set to off, a real tablet, and a password keeper offering to save the login.
- The test files were removed again.
- AFTER THE GO-LIVE on 8 Dec 2026, read from the live site and looked at in a browser. Nobody signed in and nothing was made or changed.
  - The upload's run was green, the front page carried the new save's number, and the live scripts and styles were the same as the ones saved.
  - https://qriousart.com/locker.html opened with the new scripts and no errors, and said "New logins are by invite only, and no invite is open just now."
  - The server said: sign-up shut, not signed in, and it gave a visitor no cookie. AJ's password was still there (`a=state` says ready), so the upload did not touch the private drawer.
  - The live server refused: sign-up with no invite word set (403), setting the invite word when not signed in (401), a question without the site's header (403). `api/private/` and `api/.htaccess` still answer 403.
  - No page a visitor sees links to the login, and the front page's header is as it was.
  - AJ's sign-in page still asks for her password. The invite box is in the page and shows only once signed in.
  - NOT tried live: signing in, setting an invite word and making a login. Those need a password, and a session never handles one. That is Clive's to do.

## Tried on 8 Dec 2026 (Edit on the timeline and the locker, leg 2, on PHP's own server on this computer)
With made-up test drawings, passwords and invite words, made by chance and never written down.
- 98 QUESTIONS PUT STRAIGHT TO THE SERVER CODE (`tools/locker-test.sh`: the 59 from leg 1, still passing, and 39 new ones), all answered as they should be.
  - Refused: a visitor, AJ's own sign-in and a question without the site's header putting a drawing in; a paper piece; something that is not a drawing; an empty drawing; an id shaped like a path; a drawing with a very long piece of text in it; a drawing over 3 MB; a forty-first drawing; a drawing when 40 MB is used (the test fakes the count).
  - A drawing is kept exactly as sent, in the private folder, and its file shows nothing if asked for. The server's answer is the card only, never the drawing. No question hands a drawing back.
  - A second sketchbook saw an empty locker, could not take the first one's drawing out, and kept one of its own under the same id in a separate folder.
  - A newer copy replaces the old one, even in a full locker. Taking out deletes the file. A visitor ended with no cookie.
- IN A TEST BROWSER, Edit: on a studio drawing it kept the old one and opened the studio; pressed again with nothing changed it kept no second copy; after a change it kept another; the same for a paper piece. "My timeline" showed "2 pieces, 3 older versions" with each older version under its own piece.
- IN A TEST BROWSER, the locker: a device not signed in to a sketchbook showed no locker buttons and asked the server nothing. Signed in: the line about the locker, "Keep a copy in my locker", then "In my locker" and "Take out of my locker"; after a change, "In my locker: an older copy" and "Send the newer one"; the list on the login page, and Take out there. Signed out again: the buttons went, and a send was refused.
- `tools/check.sh` was shown to fail when another script sends a drawing, and when a limit is changed (both put back).
- NOT tried: a real tablet; a real long drawing by AJ, so the sizes are still estimates; the live server (how big a send 20i accepts is not known until a made-up drawing is tried there); the switches `edit` and `lockerkeep` set to off; coming back from the studio with the Back button.
- The test files were removed again.
- AFTER THE GO-LIVE on 8 Dec 2026, read from the live site and looked at in a browser. Nobody signed in, and nothing was sent to or kept on the server.
  - The upload's run was green, the front page carried the new save's number, and the live scripts and styles were the same as the ones saved.
  - On the live "My timeline", with a made-up drawing kept in the test browser only: Edit kept the old one and opened the studio, and the timeline then said "1 piece, 1 older version". No errors. The drawing was removed again.
  - A visitor's timeline showed no locker buttons and asked the server nothing.
  - The live server refused: the locker's list, putting a drawing in and taking one out when not signed in (401), a drawing sent without the site's header (403), and a question asking for a drawing back (404, there is none). `api/private/` and `api/.htaccess` still answer 403.
  - AJ's password is still there (`a=state` says ready) and sign-up is still shut. No page a visitor sees links to the login.
  - NOT tried live: signing in to a sketchbook and keeping a real drawing. That needs a password, and a session never handles one. That is Clive's to do, and it is the first true test of how big a send 20i accepts.

## Known issues
- THE HOST'S GUARD TURNS BIG DRAWINGS AWAY (8 Dec 2026): 20i answers 403 to a drawing of 760 KB sent to `api/aj.php`, before the site's code runs. A 38 KB one gets through. Where the line is between the two is not known. It stops "On AJ's timeline", "On the main feed" and "Keep a copy in my locker".
- THE REPLAY BAR on a very long drawing is quicker, not instant: going back starts from the nearest kept place, and a drawing with several layers gets fewer of them (64 MB in all). An undo just after a jump back redraws that layer from its start.
- SAVE TO CAMERA ROLL shows on a computer whose browser has a share sheet too (Windows has one), where it does not lead to photos.
- THE TOOLS ON THE PICTURE are six buttons now on a tablet, so they cover a little more of the picture.
- KEPT SMALL PICTURES (`qriousart-pics`) are never cleared: one small picture for each public drawing a device has seen, tens of KB each. A drawing taken down leaves its small picture behind on devices that saw it, unseen.
- ZOOM: once a level lies below, the piece of the picture inside the box is covered by the deeper picture when the replay comes back out. That is the idea (the eye becomes the detailed eye), but anything else that was in the box is covered too.
- ZOOM: the way back out uses a small copy of each deeper level (1024 across), so it is a little soft while it moves. The first level is kept sharp.
- ZOOM: dragging the progress bar a long way in a deep drawing can pause for a moment: the levels passed over are drawn at once.
- ZOOM: pads, step cards, lessons and small pictures know only the first level. A locker card and the "What is public" list count the first level's strokes only.
- ZOOM: "Remove this level" cannot be undone. Edit on "My timeline" keeps the whole drawing first, levels and all.
- ZOOM: a level drawn on and then left empty at the bottom stays in the studio's strip but is left out of the replay.
- THE BLEND TOOLS work on one layer at a time: they cannot pull colour from the layer underneath.
- THE BLEND TOOLS near the very edge of the paper rub a little unevenly.
- AJ CHOOSES WHAT IS PUBLIC. A tablet left signed in as AJ can post until it is signed out: whoever holds it can put a drawing on show. The passcode of the artist's door is the mend, and is not built.
- PUBLIC: nobody looks at a drawing before it is public. Clive chose that ("no is fine can trust"). Studio drawings only, so it cannot be a photo.
- PUBLIC: a copy does not follow the drawing. A drawing changed after it went up shows "Public: an older copy" until "Show the newer one" is pressed, and a drawing deleted from the device stays public until it is taken down on the sign-in page.
- PUBLIC: the switches show only on the device that holds the drawing. On another device signed in as AJ, the way to take one down is the list on the sign-in page.
- PUBLIC: once the shelf is read, every visitor's page asks for `shelf/index.json`. Until AJ's first post that file does not exist, so the browser's own log shows one more harmless "not found", like `api/hidden.json`.
- PUBLIC: AJ's list reads each public drawing to say which copy is up. Fine for tens; with close to 200 big drawings the list on "My timeline" could take a few seconds to come.
- PUBLIC: a retired copy stays on the server for good, in `shelf/retired/`. Clive can delete it in 20i's File Manager. It is as sent, not scrambled.
- PUBLIC: on this computer's test server a retired copy answers "not found"; on the real server the shelf's rule should answer 403. That is read from the live site at go-live.
- THE TOOLS ON THE PICTURE cover the bottom strip of it, two rows deep on a narrow picture.
- CARRY ON DRAWING shows studio drawings only, not paper pieces, and pushes the sketchbook that draws itself further down the front page on a device with drawings.
- EDIT: each Edit after a change keeps another older version, and nothing clears them but Delete. A paper piece is big, so its older versions fill a device's space fastest.
- EDIT: an older version opened by "Keep drawing" after its replay can be drawn on. It stays marked as an older version.
- THE LOCKER: a copy does not follow the drawing. A drawing changed after it was sent shows "an older copy" until "Send the newer one" is pressed, and a drawing deleted from the device stays in the locker until it is taken out.
- THE LOCKER: the copies are kept as sent, not scrambled, so whoever holds the 20i account can open them.
- THE LOCKER, LEG 3: the one kept when "Bring the newer one" is pressed is marked "Kept before an edit", though it was kept before a newer copy came down. Paper pieces, doodles and the pad set-up do not travel: studio drawings only. A drawing brought down counts as finished only if that device finished it, so the egg does not follow the sketchbook.
- THE LOCKER: a login made again after a forgotten password starts empty, and the old copies stay on the server until Clive deletes the old `locker-book-` folder.
- THE SKETCHBOOK LOGIN: somebody who knows a sketchbook name can type five wrong passwords and rest that name for 15 minutes, again and again. Devices already signed in are not affected. AJ's own sign-in has the same weakness.
- THE SKETCHBOOK LOGIN: a forgotten password cannot be reset by its owner. Clive does it in 20i's File Manager (the README says how), and that way only works while AJ's is the only login.
- THE SKETCHBOOK LOGIN does nothing yet but sign in and out. The page says so.
- AJ'S PASSWORD IS NOT CHOSEN until Clive opens https://qriousart.com/signin.html. Until then, whoever opens that page first chooses it. Do it straight away.
- Until AJ hides something, `api/hidden.json` does not exist, so every page's quiet check for it gets a "not found" in the browser's own log. Harmless.
- A hidden piece can still be opened by a direct link to it, and its file is still in the public project. Hiding is "off the shelves", not secret.
- THE PAD STAGE ON A TABLET IS UNTESTED. Four big drawings replay at once. It was built to use about half the memory of four ordinary replays, but only a real tablet will say if it is smooth.
- A drawing on a pad plays with the pauses skipped and makes no sound. The only sound on the stage is a beat pad.
- THE CAMERA PAD HAS NOT MET A REAL CAMERA, on a computer, a phone or a tablet. An iPad or iPhone is the one most likely to be fussy.
- The camera pad has no way to choose between the front and the back camera. It asks for the back one.
- THE BEATS HAVE NOT BEEN HEARD BY A PERSON. They are a first guess at three patterns; AJ may want them changed, or others added.
- A paper piece on a pad covers the whole stage like a photo, so turn its strength down to see the drawings through it. Its voice note is not played on the stage.
- Shatter is not kept in the downloaded picture unless the button is pressed while the pieces are apart.
- On the pad stage a drawing with several layers shows its lower layers through its upper ones when its strength is turned down.
- On a phone the lesson bar in the studio takes about a third of the screen. It is made for a tablet or a computer.
- The step cards of a very long drawing (thousands of strokes) take a few seconds to draw their pictures.
- The site's own cuts are a first guess (a five second pause, or a change of tool). Nobody has tried them on a real drawing by AJ yet.
- A PICTURE THAT CHANGES NEEDS A NEW NAME. The server's speed copy still covers pictures (`public/img/`, and the small pictures of paper pieces). Putting a different picture up under an old name can show the old one for a while. Scripts, styles, pages, lists and pieces are not affected.
- The front page shows an example egg made by code, labelled as such, until AJ's first piece is in `public/art/`.
- The egg counts finished drawings on each device, not across all visitors.
- A phone video in a format the browser cannot play (some iPhone videos on a Windows computer) cannot be read. The desk says so and offers photos.
- A timelapse runs slowly in a browser tab that is not in front.
- AJ's timeline opens every published studio drawing to draw its small picture. Fine for tens of pieces.
- In the studio on a narrow screen the bottom strip wraps onto two rows when the doodle trail is chosen.
- GitHub warns that the upload tool runs on an older engine. It works today.

## For the next session (handover)
- Before every save: `node tools/build-index.js`, then `bash tools/check.sh`.
- To see the site on this computer: `python -m http.server 8791 --bind 127.0.0.1 --directory public`.
- The formats are at the top of `public/js/engine.js` (a drawing, and since 7 Dec the doodle trail, step cards and "along"), `public/js/paper.js` (a paper piece) and `public/js/doodles.js` (a doodle). Add to them, never change what is there.
- On a device: drawings are in the browser store `qriousart`, paper pieces in `qriousart-paper`, doodles in `qa-doodles` and the chosen trail in `qa-trail` (both small, in the browser's simple storage).
- A changed doodle gets a new id, so a drawing that used the old one never changes.
- The pads use a replay that keeps time but draws nothing itself (`new QA.Player(doc, null, ...)`, `public/js/engine.js`); the stage reads `player.P` and lays it down with `drawInk`. The set-up is kept in `qa-pads` in the browser's simple storage. Since 8 Dec each pad holds an "item" (a drawing, a paper piece, words or a beat) and every kind answers the same questions (the list is at "what a pad can hold" in `public/js/pads.js`), so a new kind, such as a camera, is one more item. A line in `qa-pads` with no `what` is a drawing, as the first part saved it.
- Step cards never touch the strokes: they are a list of places in the recording, with words. The ghost choice is kept in `qa-ghost` in the browser's simple storage.
- The lists (`art/index.json` and the others) are now asked for afresh on every visit, so a browser cannot show an old list after AJ adds a piece.
- `public/.htaccess` tells browsers to check pages and lists with the server on every visit (7 Dec 2026, Clive said yes). Before that, a visitor's own browser could go on showing an old page after a save; a browser that visited before that day may still do so for a short while. If the site ever shows an error 500 straight after a change to that file, take the new lines out again.
- The branches `first-upload`, `tiny-doodle`, `step-cards` and `pad-stage` on GitHub are all already on `main` and are no longer needed. So is `pads-two`. So is `camera-pad`.
- After a save, look at the live site in a browser, not only at the green tick: the tick on 7 Dec was green while the Doodles page was broken.
- How the site was built is written up on qriouscoding.com (its journals 074, 075 and 076). That site does not name the artist; keep it so until Clive says.
- AJ's sign-in: the rules are in `CLAUDE.md` ("AJ's sign-in") and the top of `public/api/aj.php`. `tools/check.sh` allows server code, a cookie and a sending script only in those two files. Try it on this computer with `php -S 127.0.0.1:8791 -t public`. The device remembers it has signed in with `qa-aj-key` in the browser's simple storage (that is only what shows the button; the cookie is the sign-in).
- The sketchbook login: the rules are in `CLAUDE.md` ("The sketchbook login") and the top of `public/api/aj.php`. Everything of its own in that file starts with `locker` or `invite`, so it cannot clash with the `wishes` side line's names. Its answers carry `locker: {...}` and never a top-level `signedIn`, which belongs to AJ's sign-in. The page asks through `QA.aj.locker` (`public/js/aj.js`). Before and after changing it, or joining it to another side line, run the 59 questions: start `php -S 127.0.0.1:8791 -t public`, then `bash tools/locker-test.sh`. It asks this computer only, never the live site, makes up its own test passwords on each run and keeps none, and it covers AJ's own sign-in too.
- Edit and older versions: `QA.store.snapshot(id)` (`public/js/core.js`) and `QA.paper.store.snapshot(id)` (`public/js/paper.js`). An older version carries `snapOf:{id, at, was}` in the piece and on its card. `list()` leaves them out; `list(true)` gives them too, and only the timeline asks for that.
- The locker, leg 2: on the server everything starts with `locker` (`lockerBook`, `lockerDrawing`, the questions `locker-list`, `locker-put`, `locker-take`). A drawing is sent only by `QA.aj.locker.put`, called in one place in `public/js/timeline.js`; `tools/check.sh` holds that, the three limits, and that nothing reads a drawing back. To try it: start `php -S 127.0.0.1:8791 -t public`, then `bash tools/locker-test.sh` (116 questions with leg 3).
- The locker, leg 3: the server's question is `locker-get` (POST, `{id}`), the page's is `QA.aj.locker.get`, called in one place in `public/js/locker.js` (`LK.get(`). `locker.html` now loads `js/engine.js` too, to draw the small picture of a drawing that comes down.
- AJ chooses what is public (live): the rules are in `CLAUDE.md` ("AJ's sign-in"), the plan and every decision in `docs/ideas/aj-public.md`. On the server everything starts with `post`; on the page, `QA.aj.post`. A drawing is put on show only by `PO.put(`, called in one place in `public/js/timeline.js` (`sendPublic`). `tools/locker-test.sh` now asks 177 questions and empties this computer's test shelf (`public/shelf/`, all but `.htaccess`) as well as the private folder. Run it BEFORE `bash tools/check.sh`: the quick round fails, rightly, while test drawings are on this computer's shelf. The branches `aj-public` and `door-leg1` on GitHub are both on `main` now and are no longer needed.
- Infinite zoom: the rules are at the top of `public/js/engine.js` ("infinite zoom") and in `docs/ideas/infinite-zoom.md`. `QA.allLevels(doc)` is every level (the studio), `QA.levels(doc)` the ones a replay shows (one with the switch off). `QA.replayer(doc, canvas, opts)` gives a `QA.Journey` for a zoom drawing and a plain `QA.Player` for any other, and both answer the same questions. In `public/js/studio.js`, `root` is the drawing and `doc` the level on the paper: save, name and finish use `root`. The guide choice is `qa-zoomguide` and the zoom-back choice `qa-zoomback`, in the browser's simple storage. Before changing any of it run `node tools/zoom-test.js`. The branch `zoom` on GitHub is on `main` now and is no longer needed.
- The blend tools: `soften` and `smudge` in `QA.TOOLS`, marked `direct` like the rubber (they work straight on the layer). `Stroker.prototype.rub` in `public/js/engine.js` is one rub.
- "Use a drawing" (`openUse`, `useDoc` in `public/js/studio.js`): the studio reads AJ's published drawings with `QA.published("art")` and the hidden list straight from `api/hidden.json`; it does not load `js/aj.js`. The branch `zoom-pick` on GitHub is on `main` now and is no longer needed.
- The timeline's tidying and speed (8 Dec 2026): Choose, Duplicate, the camera roll and Edit on AJ's timeline are all in `public/js/timeline.js` (`setTick`, `duplicate`, `rollBtn`, `pictureBlob`, the top of `actsFor`). The kept small pictures are `QA.piece(folder, file)`, `QA.pieceKeep` and `QA.pics` in `public/js/core.js`; the timeline and the front page's gallery use them. The replay's places to jump back to are in `public/js/engine.js` (`Player.prototype._keep`, `_jump`, `_back`, `_dropKeys`), on only when a page asks with `keys: true` (the replay page does; the front page and the pads do not). Before changing them, check a replay that jumps still ends on the same picture as `QA.renderFinal`.
- To see this side line on this computer while another session's server holds port 8791, use another port: `python -m http.server 8796 --bind 127.0.0.1 --directory public`.
- WHEN TRYING THE STUDIO WITH A MADE-UP DRAWING: leave the studio page before removing the drawing. The studio saves the open drawing again as its page closes.
- No `docs/MAP.md` yet. The README's table is the map for now.
