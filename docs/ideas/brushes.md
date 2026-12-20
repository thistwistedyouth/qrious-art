# New brushes and better blending: a plan

Purpose: the plan for one relay that adds eight brushes to the studio and gives the blend tools settings | Read when: before any leg of the brushes run | Written: 20 Dec 2026, from the chat where Clive asked for it

## What Clive said (20 Dec 2026)
"Ok can we do a one stop relay for points 9 and 10 on the initial plan to add charcoal dry and neon and paint affect brushes to the art pad. Could we also improve the blend options as it is just really blurring things together a bit so maybe some settings like hardness and opacity and any you recommend. Can you plan this and run it in one go."

Points 9 and 10 were, in the list of twenty a session gave him on 19 Dec 2026: "Dry set: charcoal, chalk, crayon, marker" and "Paint set: airbrush, dry brush, splatter, glow pen".

## What exists today (read from the code)
- A drawing is a list of strokes (`public/js/engine.js`, the top). Each stroke names its tool. `QA.TOOLS` lists them: pencil, ink, water, eraser, trail, soften (the Blender), smudge.
- A colour tool draws its dabs on a spare sheet (`Stroker.stamp`), and the sheet is laid onto the layer when the stroke ends (`Painting._commit`), with the tool's strength and, for watercolour, the paper's grain.
- The Blender and Smudge rub what is already on the layer through one soft round dab (`Stroker.rub`). Their strength comes from pressure only, and the dab's edge is always soft. On a finger every rub is the same.
- The studio's rail (`public/studio.html`) has seven tool buttons and is full. The strip at the bottom has Size, Steady hand, Mirror, Guide and the zoom buttons.
- The server does not know the tools by name (`public/api/aj.php`, `lockerDrawing`), so nothing changes there.

## The design, in plain words

### Eight new brushes
One new tile on the rail, "Brushes", opens a small tray with two sets. Each brush in the tray shows a little line drawn with it. Choosing one closes the tray, and the tile then carries that brush's name.

THE DRY SET
1. CHARCOAL (`charcoal`): dark, grainy and smudgy. Press harder for darker; lean the pencil over for the wide side of the stick.
2. CHALK (`chalk`): dry and dusty, with holes where it skips. Best on dark or brown paper.
3. CRAYON (`crayon`): waxy, with the paper showing through in flecks.
4. MARKER (`marker`): a flat slanted tip, even colour inside one stroke, darker where two strokes cross.

THE PAINT SET
5. AIRBRUSH (`airbrush`): a soft mist that builds up the longer it stays.
6. DRY BRUSH (`drybrush`): streaks from separate bristles, some running dry.
7. SPLATTER (`splatter`): drops flung around the line, a few big, many small.
8. GLOW PEN (`neon`): a bright pale line with a halo of its colour. Best on black card.

### Blending with settings
When the Blender or Smudge is chosen, the strip shows three more controls. They are kept on the device per tool.
- STRENGTH (1 to 100): how much each rub does. For Smudge it is how far the paint is dragged. This is the "opacity".
- HARDNESS (0 to 100): 0 is a very soft edge, 100 is a crisp tip that pushes paint like a finger in oil paint.
- KEEP EDGES (a tick box, the one a session recommends): the colours inside a shape mix, but nothing spreads onto bare paper, so the outline stays sharp. This is what stops blending from looking like plain blur.

### What the build found (20 Dec 2026)
- WHY BLENDING LOOKED WASHED OUT. Measured in a test browser: the old Blender and Smudge do not only blur, they wear the paint away. After a few passes over one place a solid red (200, 50, 75) was a pale pink (248, 226, 229) with nearly half its paint gone. The cause is one step of the rub: the patch was laid back half see-through, and a browser rounds that sum a little each time, hundreds of times a stroke. That is very likely what Clive saw as "just really blurring things together".
- THE MEND, for strokes with settings only: the strength is worked into the dab first, and the layer gives up exactly what the dab covers before it takes the patch. Those sums come out exact. The same test then left the red at (201, 50, 75), all its paint there, on solid paint and on see-through paint alike.
- OLD STROKES ARE NOT MENDED, on purpose: a blend stroke in a drawing made before today is rubbed with the old sums, so the drawing replays exactly as it was drawn. Only new strokes get the true colours.
- KEEP EDGES is done once, when the stroke ends, not in every rub: the layer as it was is put by, and every dot the stroke rubbed is given back exactly the amount of paint it had. While the pen is down the paint can be seen spreading; on lifting it snaps back inside its edges. It takes about 0.2 seconds at lifting, at iPad-like speed in the test.
- THE TOOTH of the dry set is worked out dot by dot in the site's own code, so charcoal, chalk and crayon come out the same on every device.
- THE DRY BRUSH waits to see which way it is going before its first dab, and does not spin round when a line doubles back.

## The rules this must keep
- A DRAWING MADE BEFORE MUST REPLAY EXACTLY AS BEFORE. The seven old tools are not touched. A blend stroke with none of the new numbers is rubbed exactly as it always was.
- ADDED TO THE FORMAT, nothing changed: eight new tool names; and a blend stroke may carry `bs` (strength, 1 to 100), `bh` (hardness, 0 to 100) and `bk` (1 for keep edges).
- A stroke must look the same every time it is drawn (the stroke's own seed makes every chance choice), and the same in the studio as in a replay.
- Each brush tells the engine the patch it touched (the switch `swift`), wide enough for everything it laid.
- Nothing is sent anywhere, nothing loads from another site, no server change. GO FAST mode.
- Two switches: `brushes` (the tile and its tray) and `blendset` (the three controls). With a switch off the engine still draws those strokes, so a drawing that has them still replays.
- A copy of the site from before today shows a new brush's stroke as plain round dots. Nothing breaks.

## The legs
ALL BUILT on 20 Dec 2026, in one go as Clive asked, on the side line `claude/wizardly-goldberg-ukwq7i`. NOT LIVE: it waits for Clive's "go live". The state of each leg is in `docs/RELAY.md`.
| Leg | What |
|---|---|
| 0 | Catch up, the side line |
| 1 | The contract: the tool names, the three numbers, the switches, the notes at the top of `engine.js` |
| 2 | The engine: the eight brushes |
| 3 | The engine: the blend settings |
| 4 | The studio: the Brushes tile and tray, the blend controls, sounds |
| 5 | The walk: old drawings unchanged to the dot, each new brush the same in studio, replay and patch, pictures looked at, speed, the notes. STOP for Clive's "go live" |

## Going live
Join the side line onto `main`, watch the upload ("Check and upload"), and write it into `STATUS.md`. Both switches are already on in the side line's code. To take either part away afterwards, set `brushes` or `blendset` to false in `public/js/core.js`: drawings made with them still replay.

## What is not in this run
A strength slider for the colour brushes (point 8), drips, layer tools. Each is its own job.
