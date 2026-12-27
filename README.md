# QriousArt, by AJ

A sketchbook that remembers every stroke. Draw with pencil, ink and watercolour, then replay the drawing.

It is a plain website: no build step, and no sign-up for visitors. One small program runs on the server, for AJ's sign-in and the sketchbook login (by invite only). The site is the folder `public/`.

## What is where

| File | What it does |
| --- | --- |
| `public/index.html` + `js/home.js` | Front page: the sketchbook that draws itself, today's prompt, the egg, the galleries |
| `public/studio.html` + `js/studio.js` | The studio |
| `public/replay.html` + `js/replay.js` | The replay page |
| `public/js/engine.js` | Papers, brushes, layers, undo and the replay player |
| `public/js/area.js` | The studio's area finder (21 Dec 2026): works out which part of the page a tap inside the lines, a loop or a neat shape means, for Fill, Fade and Paint inside. Sends nothing anywhere |
| `public/js/core.js` | Settings, themes, saving on the device, drawing sounds |
| `public/js/prompts.js` | The daily prompts. **AJ: edit this list to make them yours.** |
| `public/js/demo.js` | The example egg shown until AJ's first piece is added |
| `public/css/site.css` | All the styling, including the four looks (night, day, magic, neon) |
| `public/img/egg-0.svg` to `egg-5.svg` | The egg at each stage. Replace them with AJ's own drawings, same names. |
| `public/art/` | AJ's published studio drawings |
| `public/shelf/` | Only its rule (`.htaccess`). The shelf itself is on the server: the drawings AJ puts on show from "My timeline" are kept there, with their list (`docs/ideas/aj-public.md`). Never put a piece here |
| `public/paper.html` + `js/paper-desk.js` | The paper desk: a video or photos of a paper drawing become a timelapse with notes and a voice note |
| `public/paper-replay.html` + `js/paper-replay.js` | Watching a paper piece |
| `public/timeline.html` + `js/timeline.js` | The timeline: every piece in date order, studio and paper together |
| `public/js/share.js` | Share this replay and Share this image, for drawings on show only (switch `share`); the page WhatsApp reads is `?a=share` in `api/aj.php` |
| `public/move.html`, `public/js/move.js` | "Move my things": one file of everything kept on a device, and opening it again (switch `move`; the run `newhome`) |
| `tools/site.json`, `tools/address.js` | The site's address, as one setting, and the tool that writes it into every place, checks it, and stamps a copy for another address |
| `.github/workflows/publish.yml`, `.github/scripts/which-space.sh` | The upload. While a move is on it serves two spaces from the one setting, and first asks each login which address its space serves (a read) |
| `public/img/share.jpg` | The picture a message app shows for the site's own pages |
| `js/slim.js` | Near the 10 MB limit: the pop-up with a slider that makes a smaller copy of a drawing (switch `slim`) |
| `public/js/paper.js` | What a paper piece is, its player, and saving paper pieces on the device |
| `public/paper/` | AJ's published paper pieces |
| `public/doodles.html` + `js/doodle-desk.js` | The doodle desk: draw tiny doodles and keep them on the device |
| `public/js/doodles.js` | What a doodle is, the starter doodles, and reading AJ's published ones |
| `public/doodles/` | AJ's published doodles: her brush stamps and her drawings of the egg |
| `public/lesson.html` + `js/lesson.js` | A drawing shown as step cards, with the way in to drawing along |
| `public/steps.html` + `js/steps-desk.js` | The step card maker: move the cuts in a drawing and add words to each step |
| `public/js/steps.js` | What step cards are, the site's own cuts, the pictures on the cards and the ghost lines |
| `public/pads.html` + `js/pads.js` | The pad stage: four pads that each play a drawing, a paper piece, words, a beat or the live camera, mixed on one stage, with a mirror, a kaleidoscope and Shatter |
| `public/signin.html` + `js/signin.js` | AJ's sign-in page: choosing her password the first time, signing in and out, her hidden pieces, what is public, and her invite words |
| `public/js/aj.js` | AJ's sign-in button in the header, the list of hidden pieces every page reads, and the only script that talks to the server |
| `public/api/aj.php` | The only code that runs on the server: AJ's password, her sign-in and her hidden pieces, and the sketchbook login. It says at the top what it keeps and how to reset a forgotten password |
| `public/locker.html` + `js/locker.js` | The sketchbook login page: making a login with an invite word, signing in and out. Not linked from any page a visitor sees |
| `tools/locker-test.sh` | Tries every door and every refusal of both sign-ins and of AJ putting a drawing on show, on this computer only, with test passwords it makes up and never keeps |
| `tools/build-index.js` | Makes the lists of published pieces. GitHub runs it before every upload. |
| `tools/tests/` | The browser tests a session runs before a save that touches the engine or the studio: old drawings draw the same to the dot, shapes, areas, the save protection, saving a step at a time (device and server), earlier moments, a pretend class of 30. Its `README.md` says how. GitHub does not run them |
| `tools/stamp.sh` | Puts the save's number on the pages and on every script and style address, on GitHub's copy only, so the server never hands out an old script. |
| `CLAUDE.md`, `STATUS.md`, `DECISIONS.md`, `IDEAS.md`, `docs/PLAN.md` | The rules, where things stand, what was decided, parked ideas, the plan |
| `docs/SCRIPT-NOTES.md` | Long notes moved out of the tops of `js/aj.js`, `js/timeline.js` and `js/slim.js`, word for word, to keep the site under the 500 KB weight it had then (800 KB from 16 Dec 2026, 1000 KB since 21 Dec 2026) |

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

## How AJ puts a drawing on show from her tablet (live since 8 Dec 2026)

This is the quick way, with no GitHub. It is for studio drawings only.

1. On AJ's tablet, open https://qriousart.com/signin.html and sign in.
2. Open the timeline and press **My timeline**. Each studio drawing has two switches: **On AJ's timeline** and **On the main feed** (the main feed is the front page).
3. Switch one on. A copy of that drawing goes onto the site and EVERYONE can see it. It gets a **Public** tag. Switch the other on too if she wants it in both places.
4. To take it down, switch both off, or press **Take down** in the list **What is public** on the sign-in page. The drawing on the tablet is not touched.
5. If she changes the drawing afterwards, the site still shows the copy that went up. The tag says **Public: an older copy**, and **Show the newer one** puts the new one up.

The most is 200 public drawings, each 10 MB at most (sent packed small, so 20i's guard lets them through). A drawing taken down is kept on the server in a folder nobody can open from a browser (`shelf/retired`); Clive can delete it for good in 20i's File Manager. To turn the whole thing off, set `post` to `false` in `public/js/core.js`: the switches and the list go, and what is already public stays on show until it is taken down (set `shelf` to `false` as well to stop showing it).

## How AJ makes a lesson

A lesson is a studio drawing with step cards inside it. Nothing else is needed.

1. Draw the picture in the studio, the way she wants it taught. Pause between the parts: the site cuts a new step wherever the pencil rests for five seconds or the tool changes.
2. On the front page, in **My sketchbook**, press **Step cards** on that drawing.
3. Tidy the steps: **Join with the step before**, **Cut in two**, **End a stroke sooner** or **later**. Write a few words for each step. Or press **Choose the steps myself**: slide through the drawing and press **Make a step here** wherever a step should end.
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

## One login (built on the side line `side/one-login`, not live until Clive says so)

Since 16 Dec 2026 on the side line: one sign-in page for everybody (the **Sign in** button), a name and a password. AJ types the name **AJ**. Signed in, studio drawings are saved to that person's own sketchbook on the server and show on **My timeline** on any device. **Move to my scrapbook** and **Delete** take a drawing off My timeline (and off a public timeline, with a warning first). Only AJ makes a drawing public, under it: **Who can see it**. Her public timelines are **Main** (the front page shows it), **Community** (her friends' drawings she said yes to) and any she makes on **AJ's page**, where she also sees the sketchbook logins by name and can set a new password for a friend. Not signed in, drawings stay in the browser: My timeline then offers **Download all my drawings** and **Open a backup file**. The plan is `docs/ideas/one-login.md`; each part has its own switch in `QA.SWITCHES` (`onelogin`, `lines`, `names`, `backup`).

## The front page in one frame, and the menu (built on the side line `side/front-frame`, not live until Clive says so)

The front page opens on one panel that fits the screen: the drawing that draws itself, with AJ's public pictures down its side (tap one to watch that one). Under it: the daily challenge and the egg, then **Draw along** as a row to swipe through. The **Settings** button is a **Menu**: My timeline, My scrapbook, Recycle bin, the settings, and Sign out when signed in. Not signed in, it also offers **Download all my drawings** and **Open a drawing file**. Switches: `frame`, `along`, `menu`.

## The sketchbook login (by invite only)

A login is a sketchbook name and a password. It is there so that, later, a sketchbook can follow its owner from one device to another. Leg 1 (live) signs up, in and out. Leg 2 (live since 8 Dec 2026) lets a signed-in sketchbook keep a copy of a studio drawing on the server: on **My timeline**, press **Keep a copy in my locker**. Since 15 Dec 2026 a copy also goes by itself a little after each studio save, on a device signed in to a sketchbook (the switch `lockerauto`). One drawing can be 10 MB, a locker 5,000 drawings and 10 GB. **Take out of my locker** deletes the server's copy for good; the drawing on the device is not touched. Getting a copy back on another device is leg 3 (live since 8 Dec 2026: on the login page, signed in, press **Bring to this device** beside a drawing; the copy stays in the locker, and a drawing already on the device is never silently replaced). Nobody can make a login without an invite word, and visitors are not offered it.

AJ's friends (since 15 Dec 2026, the switch `friends`): every page has a **Sign in** button. A friend signs up there with an invite word AJ made for them (they need to be 13 or over), and their drawings are theirs: on their device and in their own locker. Under a studio drawing on **My timeline** they can press **Ask AJ to show this**. AJ, signed in, sees **Your friends asked you** at the top of **My timeline**: **Look at it**, then **Show it on the main gallery** or **No thanks**. A shown drawing goes on the front page only, "by" the friend's sketchbook name, and either of them can take it down. To turn it off, set `friends` to `false` in `public/js/core.js` (the button and the asking go; what is already shown stays until taken down).

To give somebody a login (AJ, or one of her friends), since 15 Dec 2026 (the switch `invites`):

1. Open https://qriousart.com/signin.html and sign in as AJ.
2. Under **Invite a friend**, write who it is for in **Who is it for?** (for example "for Sam"; a first name or a nickname is plenty) and press **Make an invite word**.
3. The site makes the word (three easy words and a number) and shows it ONCE, with a **Copy** button. Copy it or write it down, give it to the friend yourself, then press **Done, hide it**. After that only the note is shown: the server keeps the word scrambled, like a password. A lost word: cancel it and make a new one.
4. On the friend's device, open https://qriousart.com/locker.html (or the **Sign in** button on any page), press **Make a new login**, and type the invite word, a made-up sketchbook name and a password.
5. **Your invite words** on the sign-in page lists every word: its note, the day it was made, and "Not claimed yet", "Claimed by NAME on DATE" or "Cancelled on DATE".

Up to 10 words can be open at once. **Cancel** (press it twice) stops an unclaimed word from ever being used; it stays in the list as cancelled. A claimed word cannot be cancelled. Five wrong invite words rest sign-up for 15 minutes, whichever word was meant; five wrong passwords rest that sketchbook name for 15 minutes. With `invites` set to `false` in `public/js/core.js` the page goes back to the old way: one word you type yourself, and **Shut sign-up**.

A forgotten sketchbook password: there is no email, so there is no reset link. NOW THAT FRIENDS HAVE LOGINS, DO NOT DELETE `lockers.php`: that removes every login. A friend who forgets makes a new login with a new invite word. Before friends had logins, open the folder `qriousart-private` in 20i's File Manager (or `api/private`), delete `lockers.php` and `locker-signins.php`, then make a new invite word and make the login again. The new login starts with an empty locker: the old one's copies stay in a folder whose name starts `locker-book-`, which can be deleted there too. The drawings on the device are not affected.

Where the copies are: in the same private folder, one folder for each login (`locker-book-` then the sketchbook name), one file for each drawing. No browser can open them. Whoever holds the 20i account can.

## Edit on the timeline

On **My timeline** each piece has **Edit**. It first keeps a copy of the piece as it is, then opens it in the studio or the paper desk. The copy shows straight under the piece, marked **Older version**, and can be watched or deleted. Pressing Edit again with nothing changed keeps no second copy. AJ's published pieces have no Edit: they are files in the project.

## Zooming into a drawing (infinite zoom)

In the studio, press **Zoom into**. A box appears on the picture: drag it onto the part to zoom into and pull its round corner to size it. Press **Draw a new page** and a new page opens, with that part lying over it as a faint guide. Or press **Use a drawing** to put a copy of another drawing inside the box instead, from the same device or from AJ's gallery (the same shape only). Draw on it, and zoom in again if you like (8 levels at most). The small pictures above the paper go between the levels. **Finish and replay** plays the whole journey: it glides into each box and, at the end, comes back out. A zoom drawing is still one drawing and one file. To turn it off, set `zoom` to `false` in `public/js/core.js`: the button goes and a zoom drawing shows its first level only (the deeper levels stay inside it).

The **Blender** and **Smudge** tools in the studio work on what is already drawn: the Blender rubs it smooth, Smudge pushes it along. Neither lays colour of its own. To turn them off, set `blend` to `false`: the buttons go, and drawings that used them still replay.

## Turning a part off

Every new part has a switch at the top of `public/js/core.js` (`QA.SWITCHES`). Set `paper` to `false` and the paper desk, the paper pieces and the timeline go away: their links are hidden and their pages send the visitor home. Set `signin` to `false` and AJ's button and the sign-in page go away; pieces she has hidden stay hidden. Set `edit` to `false` and the Edit buttons go (older versions already kept stay). Set `lockerkeep` to `false` and the locker buttons go from My timeline and the login page (the server would still answer: to shut that too, take the save off the site). Set `locker` to `false` and the sketchbook login page and the invite word box go away; logins already made are kept on the server. Set `doodles` to `false` and the doodle desk and the doodle trail brush go away, and the egg goes back to its picture. Drawings already made with the doodle trail still replay.

## The egg

The egg cracks as drawings are finished on the visitor's own device. The numbers are in `public/js/home.js` (`EGG_STEPS`).
A count shared by every visitor needs a small online service, which is not built yet.

## How a drawing is saved

A drawing is a list of steps, not a picture. Every stroke keeps its tool, colour, size and each point's
position, pressure, tilt and timing. The same code draws a stroke in the studio and in a replay, which is
why a replay is exact. The format is described at the top of `public/js/engine.js`.
