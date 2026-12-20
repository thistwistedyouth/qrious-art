# Eyes: a plan

Purpose: the plan for one relay that makes eyes easier to draw in the studio | Read when: before any leg of the `eyes` run | Written: 20 Dec 2026, from the chat where Clive asked for it

## What Clive said (20 Dec 2026)
AJ sent a picture of an eye she is drawing in the studio (a yellow iris, a dark pupil, a white shine, black lashes, layers named Hair, Face and Outline). Clive: "my daughter would like the airbrush to go down to a smaller size ... she is also interested how she could draw the iris of the eye better and what tools might help". A session suggested four tools (a circle tool, a round mirror, a soft round fill, an eye guide) and said 1 and 2 first. Clive: "Can you make a one stop relay for the air brush job and 1 and 2 ... Suggest 10" more that could be sneaked in.

## The core of the run (always built)

### 0. A smaller airbrush (no switch: a slider number only)
DONE before the run, 20 Dec 2026, saved straight to `main`: the Airbrush size slider goes from 2 to 300 (it was 10 to 300), and the smallest spray dot is 1 instead of 2 (`public/js/engine.js`). The floor only reaches sizes under 5, which no older drawing has, so older drawings replay as before.

### 1. The circle tool (switch `circle`)
A tile on the rail, "Circle". Press on the paper where the middle goes and drag out: a neat circle follows the finger. With "Oval" ticked the drag sets the width and height separately. Lifting lays it with the brush, colour, size and strength last chosen (pencil, ink, airbrush and the rest), so an iris can be outlined in ink or misted in with the airbrush. Mirror, Colour inside only and layers all work as for a hand-drawn line.
- THE FORMAT: the plan's first choice is that a circle is kept as an ordinary stroke whose points run round the circle, made by the studio at even steps, with one added field `sh:{c:"o", cx, cy, rx, ry}` that says it came from the circle tool. Then a copy of the site from before this still draws it, and replay is exact. The leg that writes the contract decides, and writes the choice at the top of `public/js/engine.js`.
- Pressure: a made-up even pressure (the middle), so a circle is the same all the way round.

### 2. The round mirror (switch `roundmirror`)
Beside Mirror on the strip, "Round": tap it, then tap the paper to set the middle (a small cross shows it, and can be dragged). Every line drawn is repeated round that middle, 12 times to start, with a choice of 4, 6, 8, 12, 16 or 24. Made for iris spokes: draw one streak from the pupil outwards and the whole iris fills round.
- THE FORMAT: one stroke carries `rm:{cx, cy, n}`. It is ONE step, so one Undo takes away all the copies. A copy of the site from before this draws only the first streak.
- With the plain Mirror on too, each copy is mirrored as well. The patch a stroke touches (the switch `swift`) must cover every copy.

## The ten extras (only the ones Clive names in the baton are built)
Each is small and sends nothing anywhere. A rough size is given: S small, M medium.
1. RING AND FILL for the circle tool (S/M): outline, filled, or a ring (a thick band, for the darker edge round an iris).
2. SHINE (S): one tap lays a soft white highlight dot, the catchlight that makes an eye look wet. Its own size.
3. SOFT ROUND FILL (M): drag out a circle that fills with the chosen colour, darker at the edge and lighter in the middle, or the other way round.
4. LIGHTER AND DARKER (S): beside the chosen colour, a strip of five shades of it, from lighter to darker, one tap each. For shading an iris in its own colour.
5. RECENT COLOURS (S): a row of the last eight colours used in this drawing.
6. QUICK SIZES (S): five small buttons by the Size slider (for example 2, 5, 10, 20, 40) for the brush chosen, so a small size is one tap and not a fiddly slide.
7. STRAIGHT LINE (S/M): hold the pen still at the end of a line for half a second and it becomes straight. (Today a held finger picks a colour, so the leg decides how the two live together, for example straight line with a pencil, colour pick with a finger.)
8. EYE GUIDE (S): one more guide beside Grid, Thirds, Cross and Face: a faint eye outline with the iris circle, to draw over. Not paint: it is never saved in the drawing.
9. NEAT SHAPE (M): draw a wobbly circle by hand, hold still at the end, and it snaps to a neat circle or oval.
10. LASH PEN (M): a pen whose line starts full and thins away to a point at the end, for lashes and hair. One more tool name in the Brushes tray.

## What exists today (read from the code)
- A drawing is a list of steps (`public/js/engine.js`, the top). A stroke names its tool, colour, size, layer and mirror; the plain Mirror is left and right only (`mx = W - x`).
- Brush sizes and limits: `QA.TOOLS` in `public/js/engine.js`. The size slider is set from them in `setTool` (`public/js/studio.js`).
- Guides (Grid, Thirds, Cross, Face) are drawn in `drawGuides` in `public/js/studio.js`, on their own sheet, never saved.
- The pads already have a kaleidoscope; the round mirror is the studio's own and shares no code it would have to change.
- Nothing here touches the server, `public/api/aj.php` or `public/js/aj.js`.

## What the build chose (20 Dec 2026)
- Clive's extras: 2 (Shine), 4 (lighter and darker), 6 (quick sizes), 8 (eye guide).
- CIRCLE AND ROUND ARE TICK BOXES ON THE STRIP, beside Mirror, not tiles on the rail: both work with whichever brush is chosen, as Mirror does, so a tile (which chooses a tool) would have been the wrong kind of control. With Circle ticked an "Oval" box shows; with Round ticked a list of how many times round (4, 6, 8, 12, 16, 24) shows.
- THE ROUND MIRROR'S MIDDLE starts in the middle of the page and is shown by a small pink cross with a short spoke for each copy. Press on the cross and drag to move it (no extra tap to set it). Each level of a zoom drawing has its own middle. The rubber and the blend tools never go round.
- THE CIRCLE is drawn when the finger lifts, so nothing is laid while it is being sized; a dotted pink ring shows it. A drag shorter than 2 dots says "Drag out from the middle to make a circle" and draws nothing. Points every 3 dots or so, 24 at least, 720 at most, a made-up even pressure, 6 thousandths of a second apart (so a replay draws it round).
- SHINE is a brush in the Brushes tray (paint set), always white whatever colour is chosen; a tap leaves one shine dot. Its little sample in the tray is shown on a grey band, as white on white paper cannot be seen.
- SHADES sit under the colours with a small "Shades" label: two lighter, the colour, two darker. They are worked out from the colour last chosen from the colours or the colour box, so tapping a shade does not move the shades along.
- QUICK SIZES are 2, 5, 10, 20, 40, only those the chosen brush can be (the pencil, for example, has 2, 5, 10, 20, 40; the glow pen 2 to 40).
- THE ROUND MIRROR'S SPEED: every copy is made up on its own round sheet, and only where the stroke has just been. Many small patches of the page are gone over as one, which made it 5 to 8 times quicker than gone over one by one. When the stroke ends it is made up afresh from the whole stroke, so the dots laid are the same in the studio and in a replay.

## Rules for the run
- GO FAST parts, but built on the side line and live only with Clive's "go live", as the last four runs were.
- The format is only added to. A drawing with none of the new things is drawn exactly as before: the old six made-up drawings must come out the same to the dot.
- Every new part has its own switch in `QA.SWITCHES` (`public/js/core.js`); off, its part is gone and drawings that have it still replay.
- No em dashes. AJ is only ever "AJ".
