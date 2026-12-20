# Shaping a layer: a plan

Purpose: the plan for one relay that adds Merge down, then Move (move, resize, turn, flip), then Warp, to the studio's layers | Read when: before any leg of the `shape` run | Written: 20 Dec 2026, from the chat where Clive asked for it | BUILT AND LIVE 20 Dec 2026 (Clive: "Go live.")

## What Clive said (20 Dec 2026)
"Okay please put quicker opening on the site and the merge down and move resize turn and flip a then warp as a one stop relay." Before that he had asked to "duplicate, resize and warp layers" (19 Dec), and whether merging a layer "when happy with it" could help with speed and size.

## The three parts, each with its own switch

### 1. Merge down (switch `merge`)
A button in Layers, "Merge down": the layer chosen is laid onto the layer just below it and is gone. It frees one of the six layers, so more can be added. Undo brings both back as they were.
- THE FORMAT: `{k:"merge", layer, from, a}`. Layer `from` is laid onto layer `layer`, at `a` hundredths of its strength (1 to 99; none is full strength: the strength the layer was shown at, so the picture on the screen does not change), and layer `from` is gone. The step carries the strength itself because a layer's strength is not part of Undo.
- Both layers must be showing. If the layer below is itself shown below full strength, what was merged is then shown as faintly as it is, and a note says so.
- Speed: the layer that goes is kept aside in memory (one page) so Undo of the merge is quick. After the drawing has been closed and opened again, Undo of a merge draws the drawing again (as Undo of a deleted layer always has).
- It does not make the file smaller: every stroke is still kept for the replay.

### 2. Move, resize, turn, flip (switch `shape`)
A button in Layers, "Move or resize". A frame with handles goes round what is on the layer chosen:
- drag anywhere: move. A corner: bigger or smaller, in proportion. A side: stretch. The knob above: turn (it clicks into place at each quarter turn).
- Buttons on a bar: Flip left-right, Flip up-down, Quarter turn, Start again, Cancel, Done.
- Two fingers still move and zoom the paper. Everything else on the page waits until Done or Cancel.
- THE FORMAT: `{k:"shape", layer, m:[a, b, c, d, e, f]}`: each dot (x, y) of the layer's picture goes to (a x + c y + e, b x + d y + f). One step for the whole pose, written on Done. Undo puts the layer back.
- A plain move, a flip and a quarter turn land on whole dots, so nothing goes soft. A resize or a free turn softens the picture a very little each time (it is a picture of dots being redrawn).
- What is moved off the page is gone once Done is pressed (Undo brings it back).

### 3. Warp (switch `warp`)
The same bar has "Warp" (and Layers has a "Warp" button). Nine round handles sit on the layer's picture (corners, middles of the sides, the middle). Drag any and the picture bends smoothly to follow.
- THE FORMAT: `{k:"shape", layer, box:[x, y, w, h], w:[18 numbers]}`: the nine grid points of `box` go to the nine points in `w` (x then y, in tenths of a dot, row by row), and all between follows a smooth curve through them. Only what was inside the box is kept.
- The bend is worked out dot by dot by the site's own sums (not by the browser's picture stretcher), so it comes out the same on every device.
- While a handle is dragged a small quick picture is shown; the full one is made on Done.

## What it touches
- `public/js/engine.js`: the two new steps in `_do`, undo of each, `_rebuildLayer`, `_derive`, `_born`, `adopt` (quick open), the kept-aside layer for a merge, the warp sums, and `Painting.pose` for the studio's preview.
- `public/js/studio.js`: three buttons in Layers, the pose bar, the frame and its handles, the pointer rules while posing.
- `public/studio.html`, `public/css/site.css`, `public/js/core.js` (the switches), `tools/check.sh`.
- No server change: nothing is sent anywhere, `public/api/aj.php` and `public/js/aj.js` are not touched. The server accepts the new steps as they are (it does not read the kinds of step; no text in them).

## Rules for the run
- GO FAST parts, but built on the side line and live only with Clive's "go live".
- The format is only added to. A drawing with none of the new steps is drawn exactly as before: the made-up drawings must come out the same to the dot between the live code and the new code.
- A copy of the site from before this leaves the new steps out (the layer is not merged, moved or bent).
- Each part has its own switch; off, its buttons are gone and drawings that have the steps still replay.
- No em dashes. AJ is only ever "AJ".
- The `eyes` run (`docs/ideas/eyes.md`, side line `side/eyes`) touches the same two scripts. Whichever goes live second joins the other in first and runs every check again.

## The legs
| Leg | What |
|---|---|
| 1 | The contract (the top of `public/js/engine.js`) and the switches |
| 2 | The engine: merge, shape, warp, undo of each, quick open, the preview |
| 3 | The studio: the buttons, the bar, the frame, the handles |
| 4 | The walk: old drawings the same to the dot, new ones the same every way (drawn whole, replayed, undone, opened quickly), each switch off, speed |
| 5 | The notes, and STOP for Clive's yes |
