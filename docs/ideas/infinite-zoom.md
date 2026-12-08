# Infinite zoom: a plan

Purpose: the plan for one relay that builds infinite zoom in the studio and the replay | Read when: before any leg of the zoom run | Written: 8 Dec 2026, from the chat where Clive asked for it

BUILT AND LIVE (8 Dec 2026, Clive: "Yes, go live"). What was tried and not tried is in `STATUS.md`. Where the build differs from this plan is listed at the foot, with ONE CHECKLIST for Clive and AJ.

## What Clive said (8 Dec 2026)
"Can we make an infinite zoom feature in qrious art where my daughter say zooms into a dog's eye she has started to draw and selects an area and then expands that to a new canvas? So on playback it zooms into that area and the new picture." Then: "Plan this as a one shot for after the current session."

## What exists today (read from the code, 8 Dec 2026)
- A drawing is a list of strokes (`public/js/engine.js`, the top). `QA.newDoc` makes one, `QA.renderFinal` draws it all at once, `QA.Player` replays it onto a canvas.
- The studio (`public/js/studio.js`) already zooms the VIEW in and out (`zoomAt`, the buttons `zoomIn`, `zoomOut`, `zoomFit`). That is only looking closer. It does not make a new page.
- Drawing along (`studio.js`, "drawing along with a lesson") already lays a faint ghost canvas (`#ghost`) over the paper. The zoom's guide borrows this.
- The replay page is `public/replay.html` with `public/js/replay.js`. Players are also used by the front page (`home.js`, the hero), the pads (`pads.js`), step cards (`steps.js`) and the timeline thumbnails (`timeline.js`).
- Drawings are kept on the device by `QA.store` (`public/js/core.js`). Published ones are files in `public/art/`, checked by `tools/check-pieces.js`.

## The design, in plain words

### In the studio
1. AJ draws (the dog). She taps a new button, ZOOM INTO.
2. A box appears on the paper. She drags it and pulls a corner to size it. The box keeps the same shape as the page (Wide, Tall or Square), so the new page fits it exactly. Smallest box: one tenth of the page across. Biggest: half.
3. She taps GO IN. A new page of the same shape and paper opens. What was inside the box (the eye) lies over it as a faint guide, made big, so she can carry the lines on. The guide uses the same "blue, own colours, hidden" choice as Draw along, with "own colours" the starting choice here.
4. She can go in again from the new page, and again.
5. A LEVELS STRIP above the paper shows a small picture of each level (dog, eye, what is in the eye...). Tapping one opens that level to draw on. Each level has its own undo. "Remove this level" takes away that level and every level below it, after "Really remove?".
6. Moving or resizing the box on a level that already has a level below it: allowed, with a warning that the level below may no longer line up with its guide.

### In the replay
1. The first picture draws itself, as now.
2. A short hold (1 second), then the view glides into the box (about 3 seconds, slow at the start and the end).
3. As the view arrives, the next page appears underneath the big blurry eye. The blurry eye fades out while the new picture draws itself over it, so the eye seems to turn into the new drawing.
4. Repeat for every level.
5. At the end, the view zooms all the way back out to the first picture (about 1 second a level), with each deeper picture now sitting sharp inside its box. Then the ending card, as now, which counts the strokes and time of all levels.
6. The progress bar covers the whole journey. Dragging it lands in the right level. "Skip the pauses" and the speed work as now and also speed up the glides.
7. A switch on the replay page, "Zoom back out at the end", on to start with, remembered on the device.

### Everywhere else (the last building leg)
- FRONT PAGE SKETCHBOOK and AJ'S GALLERY: a zoom drawing plays its whole journey.
- TIMELINE and MY SKETCHBOOK: the small picture is the first level, with a little badge "Zooms 3 deep".
- PADS and STEP CARDS: the first level only, for now. A card in the plan for later.
- DOWNLOAD DRAWING FILE: carries every level. DOWNLOAD PICTURE: whatever is on screen.
- PUBLISHING: a zoom drawing dropped in `public/art/` works like any other. `tools/check-pieces.js` checks every level.

## The format (the drawing file)
A rule of the site: a drawing made on day one must still replay in every later version. Add, never change.

- A drawing may carry one new field, `deeper: { box: [x, y, w], doc: {...} }`.
  - `box` is the zoom box on THIS level, in this level's own units (the same units as the strokes, the page being `w` by `h`). Its height is worked out from the page shape, so it can never be the wrong shape.
  - `doc` is the next level: an ordinary drawing in every way (its own `log`, layers, `w`, `h`, `paper`), which may carry its own `deeper`.
- No `deeper` means no zoom. Every drawing made before today has none, so nothing old changes.
- An older copy of the site, meeting a zoom drawing, simply shows the first level.
- Most levels: 12. A level's `w`, `h` and `paper` are always the same as the first level's.
- Write the field and these rules into the comment at the top of `engine.js`, beside the doodle trail and step card notes.

## What is stored
Nothing new on the server. Nothing leaves the device unless the visitor downloads a file, as now. A zoom drawing is a bigger drawing in the same place (`QA.store`). No new cookie, no new page that talks to the server. This is a plain page part, not a SAFE part.

## The rules kept
- No em dashes. AJ is only "AJ". Nothing loads from another site. No AI.
- A new switch, `zoom`, in `QA.SWITCHES` (`public/js/core.js`). Off: the ZOOM INTO button and the levels strip are gone, and a zoom drawing replays its first level only.
- `bash tools/check.sh` and `node tools/build-index.js` pass before every save.
- Retire, do not delete.
- The replay keeps no more than two levels drawn in memory at once (the one being left and the one arriving), because a tablet runs out of memory before a computer does.

## The legs
Built on the side line (branch) `zoom`. The last leg joins it onto `main`, which puts it live (Clive's one-shot yes, 8 Dec 2026). If any check fails twice, the run stops there and nothing goes live.

0. CATCH UP. Fetch `main` fresh. Read `CLAUDE.md`, `STATUS.md`, `DECISIONS.md`, this plan. Another session was working on the site when this plan was written: if `STATUS.md` shows its work half done on `engine.js`, `studio.js` or `replay.js`, stop and say so. Make the branch `zoom` from the newest `main`.
1. THE CONTRACT. Nothing a visitor sees changes. The `deeper` field and its rules in `engine.js`: `QA.levels(doc)` (the list of levels, top first), `QA.isDoc` checking every level (most 12, same `w`, `h`, `paper`, a box inside the page and the right size), `QA.zoomGuide(doc)` (draws the box's part of a level, made big, onto a canvas the size of the page). The switch `zoom`. `tools/check-pieces.js` checks every level. Tests first: an old drawing still replays dot for dot the same; a made-up three-level drawing passes `QA.isDoc`; a broken one (wrong shape, box off the page, 13 levels) fails.
2. THE STUDIO. ZOOM INTO, the box, GO IN, the guide, the levels strip, opening a level, Remove this level, saving all levels as one drawing. Undo stays per level.
3. THE REPLAY. The glide in, the fade, each level drawing itself, the zoom back out, the progress bar across all levels, the speed and skip, the switch "Zoom back out at the end".
4. THE REST. Front page hero and AJ's gallery play the journey; the badge on the timeline and My sketchbook; pads and step cards use the first level; download and publish carry all levels.
5. THE WALK AND GO-LIVE. Walk every screen in a test browser with a made-up three-level drawing, on a computer-sized and a phone-sized screen. Old drawings replay as before. The switch `zoom` off and on. Then join `zoom` onto `main`, watch the upload, read the live page. `STATUS.md`, `docs/PLAN.md` (a "Built: infinite zoom" section) and the foot of `DECISIONS.md` brought up to date. Remove the made-up drawing. The report, with ONE checklist for Clive and AJ.

## Decided for AJ by this plan (she can overrule any)
1. The box keeps the page's shape. (Any shape would leave a stretched or cut join.)
2. In the replay the new picture draws itself after the glide, over the fading eye. (Not a jump straight to the finished picture.)
3. The replay zooms all the way back out at the end, with a switch to turn that off.
4. Up to 12 levels.
5. The guide on a new level starts in the picture's own colours, not blue.
6. Pads and step cards show the first level only, for now.

## What the build decided (8 Dec 2026), for Clive or AJ to overrule
1. 8 levels at most, not 12. The server reads a drawing no more than 24 folds deep, and each level is two folds. 8 fits the locker and the shelf with room to spare, and the server code was not touched.
2. The box is moved by dragging it and sized by one round corner (bottom right). A tap outside brings the box there.
3. ZOOM INTO needs something drawn on the level first.
4. The guide is the LINES of the level above (no paper), faint. Its choice (own colours, blue, hidden) is remembered apart from Draw along's.
5. In the replay, the box shows for a second before the glide, so the eye knows where it is going.
6. The speed is for the drawing. A hold or a glide is never more than four times quicker, so a fast replay still shows the zoom.
7. An empty level at the bottom is left out of the replay.
8. On the way back out each deeper level is a small copy (1024 across); the first level stays sharp.
9. "Remove this level" cannot be undone, and takes the levels below with it.
10. Step cards on a zoom drawing are for its first level, and "Draw along" follows the first level only.

11. (Added later on 8 Dec 2026, Clive: "select a pic from the gallery or to draw one"; on the side line `zoom-pick`.) GO IN became two buttons: "Draw a new page" and "Use a drawing". The second puts a copy of a drawing inside the box, from this device or from AJ's gallery (Clive: "Add AJ's gallery too"): same shape only, on this drawing's paper.

## One checklist for Clive and AJ
1. Open https://qriousart.com/studio.html and draw something. Press ZOOM INTO, drag the box onto a small part, press GO IN.
2. Draw over the faint guide. Press ZOOM INTO again if you like.
3. Tap the small pictures above the paper to go between levels.
4. Press Finish and replay. Watch it glide in and come back out. Try the switch "Zoom back out at the end".
5. On a tablet: is the glide smooth? Is the round corner easy to catch with a finger or the pencil?

## Cards (parked, not in this run)
- A loop: the deepest picture has a box that leads back to the first, so it zooms forever. (In `IDEAS.md` already in spirit; add one line.)
- Pads and step cards that know about levels.
- Zooming OUT to make a bigger picture around the first one.
- Real tablet: is the glide smooth with big drawings? Only a real tablet will say.
