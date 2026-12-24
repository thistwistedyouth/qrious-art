# Areas: fill, fade, and painting only inside the lines: a plan

Purpose: the plan for filled shapes, the fill bucket, a gradient ("fade") fill, and painting only inside a shape drawn by hand | Read when: before any leg of the `areas` run | Written: 21 Dec 2026, from the chat where Clive asked for it | BUILT on the side line `claude/affectionate-wright-91nvru` on 21 Dec 2026, all four legs (Clive: "Build all 4"). LIVE since 21 Dec 2026 (Clive: "Ok. Go live please.", save 66fb43d). What was built, and where it differs from this plan, is at the end ("As built").

## What Clive said (21 Dec 2026)
After neat lines, shapes and Perspective went live: "Plan the above as well as an option to fill or draw only inside a freehand drawn shape so sai if water colour you could colour up to a freehand shapes internal boundaries." "The above" was the session's list: a fill bucket, filled shapes, a gradient fill, hold still to straighten, draw from the middle, more shapes, a lighter and darker strip, recent colours, a round mirror.

## The one idea underneath: an AREA
Fill, fade and "paint only inside" are the same job done three ways. Each needs the studio to know one thing: WHICH PART OF THE PAGE. Call that an area. Build the area once and all three follow.

Three ways to make an area:
1. TAP INSIDE THE LINES. She has drawn an outline by hand (a petal, a face, a leaf). She taps inside it. The studio spreads out from the tap until it meets her lines, on every layer she can see, and that is the area. This is the one Clive asked for.
2. DRAW ROUND IT. She draws a loop with her finger or pencil; it closes itself; the inside is the area. Nothing is laid on the paper. Good where there are no lines to stop at.
3. A NEAT SHAPE. A box, oval or triangle from "Draw" (with Even for a square or circle) can be an area instead of an outline.

Three things to do with an area:
- FILL: the whole area takes the chosen colour, at the chosen strength.
- FADE: the area takes a colour that fades across it, to nothing or into a second colour, in a straight line or outwards from a point.
- PAINT INSIDE: the area stays switched on, and every stroke after that lands only inside it, with any tool. Watercolour washed across a petal stops at the petal's lines. This is masking fluid, or a stencil, for the screen. "Outside instead" turns it round: everything but the area.

## How it looks to her (names are AJ's to choose)
A new button on the strip, "Area".
1. She taps Area and picks how: "Tap inside lines" or "Draw round it". (A neat shape: Draw set to Box, Oval or Triangle with a new tick, "Filled".)
2. THE AREA LIGHTS UP FIRST, tinted, before anything is laid. If it has leaked through a gap in her outline and covered half the page, she sees that and nothing is spoiled: she taps somewhere else, or turns "Gaps" up.
3. A small bar: Fill, Fade, Paint inside, Outside instead, Cancel.
4. With Paint inside on, a bar stays at the top ("Painting inside an area. Done") and the edge of the area stays marked. Done switches it off.
One Undo takes a fill away, like a stroke. "Colour inside only" (Layers), which she has today, stays as it is: that one keeps colour to where a layer ALREADY has paint; this one keeps it inside lines.

## The hard parts, and the answer to each
- GAPS. A hand-drawn outline often does not quite close, and a bucket then floods the page. Answer: the preview (nothing is laid until she says), and a "Gaps" setting, None, Small, Big, which treats a small break in a line as closed.
- THE WHITE RIM. A fill that stops exactly at the edge of a line leaves a thin pale rim. Answer: the area is tucked two dots under the line it stops at.
- THE SAME ON EVERY DEVICE. Where lines sit, dot for dot, differs a little between an iPad and a phone. If a replay had to find the area again it could leak on one device and not on another. Answer: THE AREA IS FOUND ONCE, on the device she draws on, AND SAVED IN THE DRAWING FILE. A replay never searches: it lays the saved area. So the replay is exact everywhere, as it is now.
- SOFT LINES. Ink, marker and the Glow pen make firm lines the spread stops at cleanly. Pencil, charcoal and watercolour edges are broken or soft, and will need Gaps or "Draw round it". This is worth saying on the page.
- WHICH LAYERS COUNT AS LINES. Every layer she can see (so the outline can be on one layer and the colour on a layer under it, the usual way to work), with a tick for "this layer only".
- THE TOOLS THAT LAY NO COLOUR. Paint inside is simple for everything that lays colour (the engine already puts each stroke on a spare sheet first, so the sheet is cut to the area before it is laid). The rubber, the Blender and Smudge work straight on the layer and need their own handling: the rubber in the same leg, the two blend tools tried and, if awkward, left out with a note on the page.

## The format (additions only; `public/js/engine.js`, the top)
Nothing made before changes, and a drawing with none of these is drawn exactly as today.
- A drawing (each level) may carry `areas:{id: {...}}`: each area as rows of runs in whole dots, packed small. Like the doodles a trail uses, the areas a drawing uses travel inside it.
- `{k:"fill", layer, ar:id, color, a}`: the area takes the colour at `a` hundredths. With `g:[kind, x0, y0, x1, y1]` and an optional second colour it is a fade (1 straight, 2 round). Undone like a stroke.
- A stroke that lays colour may carry `ar:id`: it is laid only inside that area; with `ao:1`, only outside it.
- A filled neat shape is a `fill` whose area the studio made from the shape, with the same `sh` note the outline carries.
- A copy of the site from before this leaves a `fill` out, and draws an `ar` stroke without its edge (so it goes over the lines there). On the live site every page is updated together, so this only matters for an old copy kept somewhere.
- WHAT IT COSTS: about 5 to 40 KB in the file for each area (one area serves every stroke painted inside it); one more page-sized sheet in memory while an area is on; finding an area is one short pause (to be measured on a slow iPad, with a target of under half a second).

## The legs (one relay, each with its own switch, each live only on Clive's word)
The whole thing is a BIG job: about three times the size of neat shapes and Perspective together. Doing it as one relay is the efficient way, because the area finder is the costly piece and all three uses share it.
1. THE AREA AND FILL (switches `area`, `fill`). Tap inside lines, the preview, Gaps, Fill, the "Filled" tick on Box, Oval and Triangle, the area saved in the file. The biggest leg: it carries the foundations.
2. PAINT INSIDE (switch `keepin`). Draw round it, Paint inside and Outside instead for every tool that lays colour, and the rubber. Middle sized. This is the leg that answers "colour up to a freehand shape's internal boundaries".
3. FADE (switch `grad`). Straight and round, colour to nothing or to a second colour, in an area or across a whole layer. Small once 1 is there.
4. THE SMALL EXTRAS, none of which change the file: hold still to straighten a freehand line; a shape drawn from its middle; star, heart, arrow and a curved line; a lighter and darker strip; recent colours. Small, and can be done at any time, before or after the rest.
Not in this plan: the round mirror (it is in `docs/ideas/eyes.md`).

## How each leg is proved before "go live"
- Every older drawing draws exactly as before (the same to the dot, old engine against new, as on 21 Dec 2026).
- A drawing with fills and painted-inside strokes: the paper in the studio equals a fresh redraw from its file, after Undo and Redo, after closing and opening, and in a replay jumped to any place.
- Timed on a pretend iPad four times slower: finding an area, a fill, a stroke painted inside, Undo of each.
- The file's size with 50 areas, against the 10 MB limit.
- Each switch off: the page is as it is today.
- `tools/check.sh` gains a line for each rule above. No server change: `public/api/aj.php` and `public/js/aj.js` are not touched, and nothing new is sent anywhere.
- NOT possible from a session: a real iPad with the Apple Pencil. AJ tries each leg before the next is built.

## Questions for Clive and AJ before building
1. All four legs as one relay, or leg 1 and 2 only to start?
2. The names: "Area", "Tap inside lines", "Draw round it", "Fill", "Fade", "Paint inside", "Outside instead", "Gaps". AJ's words win.
3. Should a fill show in the replay all at once (simplest), or sweep in over a moment?

## As built (21 Dec 2026, live the same day)
Clive: "Build all 4". All four legs were built in one relay. The three questions above were not answered first, so a session chose: all four legs; the names as written here; a fill shows all at once in a replay. Each is easy to change.
- THE SWITCHES: `area`, `fill`, `keepin`, `grad` (legs 1 to 3), `neatmore`, `holdline`, `shades`, `recent` (leg 4). Each off puts that part away. `holdline` is OFF since 24 Dec 2026: it straightened lines that were only being drawn slowly, and Clive asked for that to stop.
- WHERE IT IS: `public/js/area.js` (new, the studio only: finds an area and packs it small), `public/js/engine.js` (lays a fill and keeps a stroke inside an area, in the studio and in every replay), `public/js/studio.js` and `public/studio.html` (the Area button and its bar).
- AN AREA IN THE FILE is rows of runs ("from here to here on this row"), not a picture: 3 to 15 KB each as measured, less than the 5 to 40 KB guessed above. At most 300 in one drawing; an area nothing uses is dropped before a save.
- ADDED WHILE BUILDING, not in the plan above:
  - UNDER THE LINES. When the place tapped is bare paper, the fill is laid UNDER what that layer already has and tucked two dots under the lines, so no pale gap shows between colour and line (the note `un` on the step).
  - A TAP ON A LINE chooses the line itself, so a line can be recoloured.
  - FILL WITH THE RUBBER rubs the area out.
  - WHOLE PAGE: a third way to choose, for a fade across a whole layer.
  - A SOFT RIM of one dot, so an area's edge is not jagged.
- NOT DONE: the Blender and Smudge cannot be kept inside an area (they are refused with a note while Paint inside is on). A fill does not sweep in during a replay.
- HOW IT WAS PROVED (Chromium, a pretend iPad four times slower): the tests are kept in `tools/tests/` and its `README.md` says what each proves. Old drawings the same to the dot in the old engine and the new (6 drawings); drawings with fills, fades and kept strokes the same drawn fresh, bit by bit and after Undo and Redo (5 drawings); the Area bar 39 of 39 and 10 of 10; shapes 26 of 26. Finding an area took 0.12 to 0.23 s, a fill 0.06 s. NOT tried: a real iPad, the Apple Pencil, Safari, AJ's own drawing.
- OLD DRAWINGS need no converting: nothing in them changed meaning. A drawing made with fills, opened in a copy of the site from before this, draws without error and leaves the fills out.
