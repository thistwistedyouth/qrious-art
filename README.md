# QriousArt, by AJ

A sketchbook that remembers every stroke. Draw with pencil, ink and watercolour, then replay the drawing.

It is a plain website: no build step, no sign-up, no server code. The site is the folder `public/`.

## What is where

| File | What it does |
| --- | --- |
| `public/index.html` + `js/home.js` | Front page: the sketchbook that draws itself, today's prompt, the egg, the galleries |
| `public/studio.html` + `js/studio.js` | The studio |
| `public/replay.html` + `js/replay.js` | The replay page |
| `public/js/engine.js` | Papers, brushes, layers, undo and the replay player |
| `public/js/core.js` | Settings, themes, saving on the device, drawing sounds |
| `public/js/prompts.js` | The daily prompts. **AJ: edit this list to make them yours.** |
| `public/js/demo.js` | The example egg shown until AJ's first piece is added |
| `public/css/site.css` | All the styling, including the four looks (night, day, magic, neon) |
| `public/img/egg-0.svg` to `egg-5.svg` | The egg at each stage. Replace them with AJ's own drawings, same names. |
| `public/art/` | AJ's published studio drawings |
| `CLAUDE.md`, `STATUS.md`, `DECISIONS.md`, `IDEAS.md`, `docs/PLAN.md` | The rules, where things stand, what was decided, parked ideas, the plan |

## How the site gets onto qriousart.com

Every save to the `main` branch on GitHub runs the checks (`tools/check.sh`) and then uploads `public/` to the server by itself. The server's login is kept in GitHub's locked settings and nowhere else. The Actions tab on GitHub shows each upload with a green tick or a red cross.

## How AJ puts a drawing on the front page

1. Draw it in the studio.
2. Choose **More**, then **Download drawing file**. You get a file ending in `.qriousart.json`.
3. On GitHub, open the folder `public/art`, choose **Add file**, then **Upload files**, and drop the file in.
4. Add a line for it in `public/art/index.json` (the pencil button on GitHub edits it). The first piece in the list is the one the sketchbook draws first:

```json
{
  "pieces": [
    { "file": "my-first-face.qriousart.json", "title": "My first face", "date": "December 2026" }
  ]
}
```

5. Save. The site uploads itself in a minute or two.

File names may use letters, numbers, dots, dashes and underscores only. If a file is in the folder but not in the list, or the other way round, the checks stop the upload and say which.

## The egg

The egg cracks as drawings are finished on the visitor's own device. The numbers are in `public/js/home.js` (`EGG_STEPS`).
A count shared by every visitor needs a small online service, which is not built yet.

## How a drawing is saved

A drawing is a list of steps, not a picture. Every stroke keeps its tool, colour, size and each point's
position, pressure, tilt and timing. The same code draws a stroke in the studio and in a replay, which is
why a replay is exact. The format is described at the top of `public/js/engine.js`.
