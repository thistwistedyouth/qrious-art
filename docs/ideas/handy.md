# The handy tools: a plan

Purpose: the plan for one relay that adds six small tools to the studio | Read when: before any leg of the `handy` run | Written: 20 Dec 2026, from the chat where Clive asked for it

## What Clive said (20 Dec 2026)
"Yes go live and make and suggestions for the next session of things to add in one relay." A session suggested six, and he answered: "Run the handy tools relay please."

The six, as they were put to him:
1. A strength slider for every colour brush.
2. Pick up a colour: hold a finger on the paper to take the colour under it.
3. Two-finger tap for Undo, three fingers for Redo.
4. The drip brush (his own ask of 19 Dec 2026: "Would also like a drip effect").
5. A layer's see-through slider, and Duplicate layer (his ask of 19 Dec 2026: "A way to duplicate ... layers").
6. A colour-inside lock for a layer.

## What exists today (read from the code)
- A drawing is a list of steps (`public/js/engine.js`, the top). A stroke names its tool, colour, size and layer. A colour tool draws on a spare sheet, and the sheet is laid onto the layer when the stroke ends, at the tool's own strength (`Painting._commit`).
- Layers: `layer+` adds an empty one on top, `layer-` deletes one, `vis` shows or hides one. `vis` is how a layer is shown, not paint, so Undo does not touch it.
- Undo redraws one layer from the nearest kept picture of it (`_rebuildLayer`), or the whole drawing for a layer step (`_rebuildAll`).
- Fingers (`public/js/studio.js`, the switch `fingers`): one finger draws or moves the paper, two together move and zoom it, Lock stops that.
- The server does not know tools or steps by name, so nothing changes there. Nothing here sends anything anywhere.

## The design, in plain words

### 1. Strength for every brush (switch `strength`)
A Strength slider on the bottom strip, 5 to 100, for every brush that lays colour. Each brush remembers its own number on the device. 100 is as before. Under 100, the stroke carries `a` and is laid that much fainter. The rubber has none. The Blender and Smudge keep their own Strength.

### 2. Pick up a colour (switch `pick`)
Two ways, because a tablet can be set so that fingers do nothing:
- HOLD STILL: a finger (or the mouse) held on the paper for about half a second, without moving, becomes the picker. The dot it began is thrown away. A ring above the finger shows the colour under it, and can be slid about. Lifting chooses that colour.
- THE "PICK UP" BUTTON above the colours: press it, then touch the picture. This works with anything, a pencil too.
A pencil never picks by holding, since a pencil may rest on the page. A second finger landing ends a pick that began by holding (it was a resting hand). The colour is read from the picture as it shows on screen, paper and all. Nothing is drawn and nothing is written into the drawing.

### 3. Two fingers tapped: Undo. Three: Redo (switch `taps`)
A tap is two or three fingers that land together, stay where they landed and are up again within 0.4 seconds. Anything a finger began meanwhile is thrown away, and the paper is put back exactly where it was. Undo or Redo flashes to show what happened. A pencil touching the page during it means it was not a tap. It works with the paper locked or free.

### 4. The drip brush (switch `drip`)
In the Brushes tray, in the paint set: "Drip". A wet round line that lets drips go, more often when pressed hard. Each drip runs straight down, thins as it goes and ends in a drop. Drips run a little further with every dab, and the ones still running when the pen lifts run to their ends. With Mirror on, both sides drip.

### 5. More for a layer (switch `layerplus`)
Under the list of layers, for the layer chosen:
- STRENGTH, 5 to 100: how strongly the whole layer shows. Good for a sketch layer under the real drawing. The paper follows the slider as it moves, and the step `fade` is written once, when it is let go. Like Shown and Hidden, Undo does not touch it.
- "COPY THIS LAYER": a new layer just above it that starts as a copy (the step `layer+` with `from`). It takes the name with "copy", the strength and the lock. Undo takes it away. Six layers at most, as before.

### 6. Colour inside only (switch `inside`)
A tick box under the list, for the layer chosen. While it is on, every stroke of colour on that layer carries `in:1` and is laid only where the layer already has paint: shade a shape without going over its edge. The rubber and the blend tools are not changed. On a layer with nothing on it nothing could be coloured, so the studio says so instead of drawing nothing in silence.

## The rules this must keep
- A DRAWING MADE BEFORE MUST REPLAY EXACTLY AS BEFORE. Nothing about a stroke or step that carries none of the new things changes.
- ADDED TO THE FORMAT, nothing changed: `a` and `in` on a colour stroke; the tool `drip`; the step `fade`; `from` on `layer+`; `locks` on a drawing (a studio setting, like `names`).
- A stroke looks the same every time it is drawn, in the studio and in a replay. Every chance choice of the drip brush comes from the stroke's own seed.
- A copied layer must come back exactly the same after Undo, after a quick open, and when its first picture has been let go to save memory. So that first picture can always be made again from the steps (`Painting._derive`).
- No new memory: the copy's first picture is kept among the six undo pictures there already are, not beside them.
- Nothing is sent anywhere, nothing loads from another site, no server change. GO FAST mode.
- Six switches, one for each part. With a switch off the engine still draws those strokes and steps, so a drawing that has them still replays.
- A copy of the site from before today leaves the new things out: full strength, an empty layer where a copy was, colour everywhere, a drip stroke as plain round dots.

## What the build found (20 Dec 2026)
- WATERCOLOUR, INSIDE ONLY, had to be done in two steps: watercolour darkens what is under it rather than covering it, and a browser can do "darken" or "only where there is paint", not both at once. So the layer with the stroke laid the usual way is made up on the second spare sheet, and that goes onto the layer only where the layer has paint. The layer's outline is kept exactly.
- THE LIVE PREVIEW of that came out wrong at first (it dimmed thin paint all over the layer while the pen was down). The test that compares the two painters caught it. It is now made up another way that gives the same picture.
- THE DRIPS first looked like sticks with a ball on the end, and thin lines dripped too often. They now swell into a drop, and thin lines drip no closer together than thick ones.

## The legs
ALL BUILT on 20 Dec 2026, in one go as Clive asked, and LIVE the same day (Clive: "Go live please", save `d5966ee`). The state of each leg is in `docs/RELAY.md`.
| Leg | What |
|---|---|
| 0 | Catch up: the side line and `main` |
| 1 | The contract: `a`, `in`, `drip`, `fade`, `from`, `locks`, and the six switches |
| 2 | The engine: brush strength, the drip brush |
| 3 | The engine: a layer's strength, copying a layer, colour inside only |
| 4 | The studio: the sliders, the layer controls, Pick up and its ring, the finger taps |
| 5 | The walk, the notes, STOP for Clive's yes |
