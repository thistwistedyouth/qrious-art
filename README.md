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
| `public/paper.html` + `js/paper-desk.js` | The paper desk: a video or photos of a paper drawing become a timelapse with notes and a voice note |
| `public/paper-replay.html` + `js/paper-replay.js` | Watching a paper piece |
| `public/timeline.html` + `js/timeline.js` | The timeline: every piece in date order, studio and paper together |
| `public/js/paper.js` | What a paper piece is, its player, and saving paper pieces on the device |
| `public/paper/` | AJ's published paper pieces |
| `public/doodles.html` + `js/doodle-desk.js` | The doodle desk: draw tiny doodles and keep them on the device |
| `public/js/doodles.js` | What a doodle is, the starter doodles, and reading AJ's published ones |
| `public/doodles/` | AJ's published doodles: her brush stamps and her drawings of the egg |
| `public/lesson.html` + `js/lesson.js` | A drawing shown as step cards, with the way in to drawing along |
| `public/steps.html` + `js/steps-desk.js` | The step card maker: move the cuts in a drawing and add words to each step |
| `public/js/steps.js` | What step cards are, the site's own cuts, the pictures on the cards and the ghost lines |
| `public/pads.html` + `js/pads.js` | The pad stage: four pads that each play a drawing, a paper piece, words, a beat or the live camera, mixed on one stage, with a mirror, a kaleidoscope and Shatter |
| `public/signin.html` + `js/signin.js` | AJ's sign-in page: choosing her password the first time, signing in and out, her hidden pieces |
| `public/js/aj.js` | AJ's sign-in button in the header, the list of hidden pieces every page reads, and the only script that talks to the server |
| `public/api/aj.php` | The only code that runs on the server: AJ's password, her sign-in and her hidden pieces. It says at the top what it keeps and how to reset a forgotten password |
| `tools/collect-wishes.sh` + `.github/workflows/wishes.yml` | Every hour: the wishes waiting on the server become to-do cards in the private project `qrious-art-wishes` |
| `tools/build-index.js` | Makes the lists of published pieces. GitHub runs it before every upload. |
| `tools/stamp.sh` | Puts the save's number on the pages and on every script and style address, on GitHub's copy only, so the server never hands out an old script. |
| `CLAUDE.md`, `STATUS.md`, `DECISIONS.md`, `IDEAS.md`, `docs/PLAN.md` | The rules, where things stand, what was decided, parked ideas, the plan |

## The artist's door (planned)

Today AJ has a sign-in that hides and shows her pieces (below). A plan for a bigger door just for her, to post her own work and look after the site, is in `docs/DOOR.md`. Nothing in it is built.

## How the site gets onto qriousart.com

Every save to the `main` branch on GitHub runs the checks (`tools/check.sh`) and then uploads `public/` to the server by itself. The server's login is kept in GitHub's locked settings and nowhere else. The Actions tab on GitHub shows each upload with a green tick or a red cross.

## How AJ puts a drawing on the front page

1. Draw it in the studio.
2. Choose **More**, then **Download drawing file**. You get a file ending in `.qriousart.json`.
3. On GitHub, open the folder `public/art`, choose **Add file**, then **Upload files**, and drop the file in.
4. Save (the green **Commit changes** button). The site uploads itself in a minute or two, and the new drawing goes to the front: it is the one the sketchbook draws first.

That is all. The list of drawings (`public/art/index.json`) is filled in for you. To change a title, the date shown or the order, edit that list with the pencil button on GitHub: lines already in it are left as you wrote them.

File names may use letters, numbers, dots, dashes and underscores only.

## How AJ makes a lesson

A lesson is a studio drawing with step cards inside it. Nothing else is needed.

1. Draw the picture in the studio, the way she wants it taught. Pause between the parts: the site cuts a new step wherever the pencil rests for five seconds or the tool changes.
2. On the front page, in **My sketchbook**, press **Step cards** on that drawing.
3. Tidy the steps: **Join with the step before**, **Cut in two**, **End a stroke sooner** or **later**. Write a few words for each step.
4. Press **See it as a lesson**, then **Draw along**, to try it the way a learner will.
5. Back on the step cards page, press **Download the drawing file**, and put that file in `public/art` on GitHub, exactly like any drawing.

It then shows on the front page under "Draw along" as well as in the gallery. Until the first one is there, the example egg stands in, labelled as an example made by code.

## How AJ puts a paper drawing on the site

1. Film the drawing from above (hands and paper only), or take photos as it grows.
2. On the site, open **Paper desk**, choose the video or the photos, fill in the notes, record a voice note if she wants one.
3. Choose **Download paper file**. You get a file ending in `.qriouspaper.json`.
4. On GitHub, open the folder `public/paper`, choose **Add file**, then **Upload files**, drop the file in, and save.

It then shows on the front page under "From the paper desk" and on the timeline, by its date.

## How AJ puts her doodles and her egg on the site

1. On the site, open **Doodles** and draw each doodle. Tick **Put it in my doodle brush** for the ones the brush should leave.
2. For the creature: draw the egg, choose **The egg, no cracks** under "Is it part of the creature?", and save. Then draw each next stage. The faint lines show the stage before, so the cracks line up.
3. Choose **Download my doodles**. You get a file ending in `.qriousdoodles.json`.
4. On GitHub, open the folder `public/doodles`, choose **Add file**, then **Upload files**, drop the file in, and save.

Her doodles are then in everyone's doodle brush in the studio, and her egg takes the place of the picture on the front page and draws itself. Dropping a newer file in later adds to them; where two files carry the same stage of the egg, the newer file wins.

## How AJ hides a piece

1. On AJ's tablet, open https://qriousart.com/signin.html and sign in. (The very first time, it asks for her password to be chosen instead.)
2. Open the timeline. Each of her pieces has a **Hide** button. A hidden piece goes faded, and nobody else sees it any more: not on the front page, the timeline or the pads.
3. **Show again**, on the timeline or on the sign-in page, brings it back.

Nothing is deleted: the file stays in `public/art` or `public/paper`. To take a piece off for good, delete its file on GitHub.

A forgotten password: in 20i's File Manager, open the folder `qriousart-private` beside the site's folder (or `api/private` inside it) and delete `password.php` and `signins.php`. The sign-in page then asks for a new password. Hidden pieces stay hidden.

## How a wish reaches Clive

AJ and her friends press **Make a wish** at the top of the site, write their wish and type AJ's friend word. AJ chooses the friend word on her sign-in page (and can change it, or leave it empty to close wishes). Every hour GitHub collects the new wishes and makes a to-do card for each in the private project `qrious-art-wishes`, under its **Issues** tab. Nothing is shown on the site.

Setting it up, once (Clive):
1. Make the private project: open https://github.com/new, type `qrious-art-wishes` as the name, choose **Private**, tick **Add a README file**, press **Create repository**.
2. Make the key: open https://github.com/settings/personal-access-tokens/new. Name: `QriousArt wishes`. Expiration: the longest it offers. Under **Repository access** choose **Only select repositories** and pick `qrious-art-wishes`. Under **Permissions**, **Repository permissions**, set **Issues** to **Read and write**. Press **Generate token** and copy it. Do not paste it anywhere else.
3. Put the key in this project's locked settings: open https://github.com/thistwistedyouth/qrious-art/settings/secrets/actions/new. Name: `WISHES_TOKEN`. Secret: paste. Press **Add secret**.
4. To try it at once instead of waiting for the hour: https://github.com/thistwistedyouth/qrious-art/actions/workflows/wishes.yml, **Run workflow**.

When the key runs out, the collection says so in the Actions tab and the wishes wait on the server; make a new key the same way and replace `WISHES_TOKEN`.

## Turning a part off

Every new part has a switch at the top of `public/js/core.js` (`QA.SWITCHES`). Set `paper` to `false` and the paper desk, the paper pieces and the timeline go away: their links are hidden and their pages send the visitor home. Set `wishes` to `false` and the Make a wish button goes away. Set `signin` to `false` and AJ's button and the sign-in page go away; pieces she has hidden stay hidden. Set `doodles` to `false` and the doodle desk and the doodle trail brush go away, and the egg goes back to its picture. Drawings already made with the doodle trail still replay.

## The egg

The egg cracks as drawings are finished on the visitor's own device. The numbers are in `public/js/home.js` (`EGG_STEPS`).
A count shared by every visitor needs a small online service, which is not built yet.

## How a drawing is saved

A drawing is a list of steps, not a picture. Every stroke keeps its tool, colour, size and each point's
position, pressure, tilt and timing. The same code draws a stroke in the studio and in a replay, which is
why a replay is exact. The format is described at the top of `public/js/engine.js`.
