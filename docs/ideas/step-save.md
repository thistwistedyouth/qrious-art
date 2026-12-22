# Saving a step at a time, on the device and on the server: a plan

LEGS 1 TO 3 ARE LIVE since 22 Dec 2026 (Clive, 21 Dec: "Yes build legs 1 to 3"; 22 Dec: "Go live and say what next."; save e9dd002). What was built, and where it differs from the plan below, is in "As built" at the end. What comes next is in `STATUS.md`.

Purpose: the plan for a lighter, safer way to save a drawing: each stroke saved by itself, a whole copy only now and then, the new strokes sent straight to the signed-in sketchbook on the server, and earlier moments of a drawing kept | Read when: before any leg of the `step-save` run | Written: 21 Dec 2026, from the chat where Clive asked for it | NOT BUILT. Nothing here is on the site. It waits for Clive's yes, leg by leg.

## Why (21 Dec 2026)
AJ lost an hour of drawing on her iPad. For an hour no save reached the iPad's store, nothing was said, and the server's copy stopped at the same place because it is read back from that store. The same day the save protection went live (switch `savesafe`, `STATUS.md`): a save can no longer fail without a word. That mends the silence. It does not change the shape of saving, and Clive asked whether the shape could be better:
- "Is there any other way of handling this for example a save snapshot auto to make auto save less frequent but more likely to work please discuss"
- "If you were planning the one stop relay to improve this situation, would you be able to combine these together? I like the idea of it saving straight to server, but would this get too much if there were a lot of people logged in and doing this? Are we able to plan for that kind of scaling"
- Asked "Shall I write this up as a full plan in the project, sized for a class of 30 at once?": "Yes."

## How saving works today
- THE DEVICE. 0.9 seconds after every stroke the studio writes the WHOLE drawing into the browser's store (`QA.store.save`, `public/js/core.js`). A drawing of 655 strokes can be a few MB; a big one tens of MB. All of it, every stroke.
- THE SERVER (signed in). About 20 seconds after she pauses, and never more than 3 minutes after the first save waiting, the page reads the drawing BACK FROM THE DEVICE'S STORE and sends the WHOLE of it (`autoKeep`, `public/js/aj.js`; `locker-put`, `public/api/aj.php`). The server unpacks it (up to 40 MB), reads every step, checks it and rewrites the file. Every change on the server, for everyone, waits behind ONE lock.
- So: one heavy save done very often, and a second place that depends on the first.

## The one idea underneath: a drawing is already a list of steps
Nothing in a drawing is ever changed once it is written: a stroke, an Undo, a merge, a fill are all steps added to the end of a list. So saving does not need to rewrite the list. It only needs to ADD WHAT IS NEW. That one idea gives all three things Clive asked about:
1. A lighter save on the device: each stroke writes only itself.
2. A server copy that scales: only the new steps travel, a few KB, and the server only adds them to the end of a file.
3. Earlier moments for free: "the drawing as it was at 3 o'clock" is simply "the first so many steps". No extra copies are needed.

## Leg 1: a step at a time on the device (switch `stepsave`)
- Each step is written by itself into a small store of its own in the browser, a new one beside the others (as was done for the bin's cards), so the stores that hold today's drawings are not altered.
- A WHOLE COPY (a snapshot, exactly today's save) is still written: every few minutes, when she leaves the studio, when the page goes out of sight, and after anything that rewrites the list (Make a smaller copy).
- Opening a drawing = the last whole copy, plus the steps written since. THIS IS DONE INSIDE `QA.store.get`, so every other part of the site (My timeline, the replay, the locker, putting a drawing on show) is handed a whole drawing exactly as today and does not know anything changed.
- The few things about a drawing that are not steps (its name, layer names, locks, the areas, the zoom levels' boxes) are small and are written as a short note of their own when they change.
- TWO TABS. A page that finds the drawing has moved on since it opened it (another tab, another device) no longer writes its old copy over the newer one. It says so and offers to open the newer one. Today a stale tab can overwrite good work when it is hidden.
- AT FIRST THE WHOLE COPY IS STILL WRITTEN OFTEN (every 30 seconds), so a fault in the new part cannot lose more than that. Only when the new part has proved itself in real use is the gap lengthened to a few minutes. That is Clive's "less frequent", reached safely.
- Not signed in: this leg is all a visitor gets, with the rescue copy and the warning that are live already.

## Leg 2: the new steps go straight to the server (switch `stepsend`; a SAFE part)
- Signed in, the open page sends the steps the server does not have yet, about every 20 seconds while she draws, STRAIGHT FROM THE PAGE and no longer read back from the device's store. The two places stop depending on each other: if the device's store fails, the server is at most half a minute behind.
- The whole drawing goes up only the first time, and at a checkpoint now and then.
- ON THE SERVER, one new question (working name `locker-add`): "here are steps number 656 to 660 of my drawing X".
  - It is found from the sign-in, never from the question, like every other locker question.
  - The server checks: signed in; the drawing is in that sketchbook's own locker; THE STEPS JOIN ON exactly where the server's copy ends (if not, it says "send the whole drawing" and takes nothing); each step is a step; the piece is small (a cap, say 2 MB); the whole drawing stays inside today's limits (10 MB packed, 40 MB unpacked, 5,000 drawings, 10 GB: THE NUMBERS DO NOT CHANGE).
  - It then ADDS the steps to the end of a file. It does not unpack or read the rest of the drawing.
  - A LOCK FOR EACH SKETCHBOOK, not one for the whole site, so one person's save never makes another wait.
- Handing a drawing back (`locker-get`) joins the whole copy and the added steps, so every other part sees a whole drawing as today.
- TWO DEVICES. Because steps must join on, a device with an old copy cannot overwrite a newer one: it is told, and offered the newer one. If both drew while apart, nothing is merged and nothing is lost: the second becomes "Name (copy)".
- OFFLINE. The steps already saved on the device wait and go up when the site can be reached again, as copies do today.
- WHAT DOES NOT CHANGE: studio drawings only; only to the owner's own sketchbook; only when signed in; the first sketchbook only; never an older version; nothing about anyone is shown to anyone else. The same drawing travels by a safer road.
- WHAT THE RULES NEED: `CLAUDE.md` says "`tools/check.sh` fails if anything but the studio's save starts it" and counts the server's questions. A new question and a new way of starting are a change to a SAFE part: built on a side line, tried with `tools/locker-test.sh`, live only with Clive's "Yes, go live", and `CLAUDE.md` gains the lines that hold it.

## Leg 3: earlier moments of a drawing (switch `moments`)
- A small marker is kept each time a drawing is opened and every ten minutes of drawing: a time and a step number. It costs a few bytes.
- My timeline gains "Earlier moments" on a drawing: pick one, see its picture, and "Make a copy from here". The drawing itself is never cut back. This replaces nothing: "Older version" (kept before a drawing is replaced from the server) stays.
- It works on the server too at no cost, because the server holds the same list.
- This would not have saved the lost hour (those steps were never written anywhere). It is for "I spoiled it an hour ago and want to go back", which Undo cannot do once the page has been reloaded.

## Leg 4: proof, and many people at once
- OLD DRAWINGS: every drawing saved the old way opens the same to the dot, and a drawing saved the new way equals the same drawing saved the old way, step for step (`tools/tests/`).
- THE STORE BROKEN ON PURPOSE, as in `tools/tests/savesafe.js`: a step that cannot be written, a store that never answers, the page closed between a step and the next whole copy. In every case what was drawn is there on opening again, from the device, the rescue copy or the server.
- A PRETEND CLASS OF 30: thirty pretend people, each drawing and sending steps every 20 seconds for ten minutes, against PHP's own server on this computer. Pass: no step lost, none out of order, no save waits more than a second or two, memory stays low.
- THE SWITCHES OFF: the site saves exactly as it does today.
- NOT POSSIBLE FROM A SESSION: a real iPad, and the real host. See below.

## Many people at once: what the numbers look like
Rough, to be measured in leg 4, and marked as estimates until then.
| | Today | With this plan |
|---|---|---|
| What one person sends while drawing | the whole drawing, often 1 to 5 MB, every 20 s to 3 min | the new steps, a few KB to a few tens of KB, every 20 s |
| The server's work each time | unpack, read every step, rewrite the file | check a few steps, add them to the end of a file |
| Who waits | everyone, behind one lock | nobody but the same sketchbook |
| 30 people drawing at once | tens of MB a minute and thirty heavy jobs in a queue | well under 1 MB a minute in all |
- Today's way is fine for AJ and a few friends. A guess, not a measurement: it would begin to struggle at around ten people drawing at once on shared hosting.
- With this plan a class of 30 is light work, and the same host should carry several times that.
- TO KEEP IT SMOOTH: each page picks its own moment to send, so thirty do not arrive in the same second; a page that is told the server is busy waits and tries again (1, 5, 15, 60 minutes, as today); pictures of drawings are already kept by the browser for a year.
- WHAT A SESSION CANNOT SEE, and Clive can, in the host's panel: how many requests the host runs at once for this site (often called "entry processes" or "concurrent PHP workers"), and "Resource usage", which shows whether the host has been turning requests away. Worth one look before leg 2 goes live.
- DISK. A sketchbook may hold 10 GB. With a few people that is no worry (AJ's is at 18 MB). With a class it is Clive's call whether a friend's sketchbook should have a smaller limit.
- HUNDREDS AT ONCE would outgrow shared hosting whatever the design. This plan keeps everything as plain files, so moving to a bigger server later is copying a folder, not rebuilding.
- A LIVE REHEARSAL (made-up sketchbooks drawing at once on the real site) is the only real proof of the host. It needs invite words and Clive's say-so, and is optional.

## The order, and how it stays safe
1. Leg 1, behind its switch, with the whole copy still written every 30 seconds. Live on Clive's word. A few days of AJ's real use.
2. Leg 2 on a side line. `tools/locker-test.sh` gains the new question's every door and refusal. Live on Clive's "Yes, go live". The old whole-drawing copy stays as the fallback and is what a page uses whenever the server says "send the whole drawing".
3. Leg 3, small, any time after leg 1.
4. Leg 4's proofs are written with each leg, not left to the end; the pretend class comes with leg 2.
5. Only then is the gap between whole copies lengthened.
Each leg adds lines to `tools/check.sh`. The drawing file itself (what "Download drawing file" gives, what a replay reads) DOES NOT CHANGE: this is about how a drawing is kept, not what a drawing is.

## The size of the job
BIG: about the size of the areas run, and it touches the three most sensitive places on the site (the studio's save, the device's store, and the sign-in's two files). Leg 1 big, leg 2 big and SAFE, leg 3 small, leg 4 middling. One relay is the efficient way because legs 1 and 2 are the same idea used twice. It would be sensible to watch the iPad for a few days first: if "NOT SAVED" ever shows, what was happening just before is worth knowing before building.

## Questions for Clive before building
1. Built for a class of 30 at once: taken as yes (21 Dec 2026). Say if it should be more.
2. Earlier moments: on the device only, or shown from the server's copy too? (The plan assumes both, since it costs nothing.)
3. The server gains one new question under the SAFE rules. Yes?
4. Should a friend's sketchbook have a smaller disk limit than 10 GB if there are to be many?
5. Wait a few days for the iPad's answer first, or start leg 1 now?

## As built (21 Dec 2026 on the side line; live since 22 Dec 2026)
Clive: "One new server question what does that mean and what do you recommend and can we do legs 1 to 3 in a ine stop relay and test after. ?", then "Yes build legs 1 to 3". Three saves on the side line, one for each leg.

### Leg 1, on the device (switch `stepsave`)
- A small store of its own, `qriousart-steps` (`public/js/core.js`), beside the drawings' store, which is not changed. `QA.store.step` writes the new steps; `QA.store.save` (the whole copy, exactly as before) lets go of the steps it now holds; `QA.store.get` joins the two. `QA.parts` is the one set of rules for cutting a drawing's change into parts and joining them back: a part is taken only where it joins on EXACTLY (the right place in the list, after the very step it was made after).
- What is not a step (the name, layer names, locks, areas, the zoom box) travels as a "head", whole, only when it changes.
- The whole copy is written the first time, every 30 seconds (`QA.WHOLE_EVERY`), when a button leaves the studio, when the page goes out of sight with something unsaved, and whenever the change cannot be said in parts (a zoom level added).
- THE SMALL STORE NEVER HOLDS A SAVE UP. A step that is slow (5 seconds) or fails is not waited for: the whole copy is written at once, and whole copies only for the next two minutes. One save that never answers is given up on after 45 seconds so the next can go. The save protection (`savesafe`) works as before on top of this.
- ONE SAVE AT A TIME, in order, so a whole copy and the steps after it can never cross.
- TWO TABS. Each write says which version of the drawing the page last saw. If the store holds a newer one (another tab, or one brought down from the server), the page does not write over it: what was drawn there is saved as "Name (copy)" and the studio carries on in that. A tab that has drawn nothing writes nothing.

### Leg 2, to the server (switch `stepsend`, a SAFE part)
- ONE NEW QUESTION, `locker-add` (`public/api/aj.php`). "Here are steps 656 to 660 of my drawing X." Found from the sign-in. The drawing must already be in that sketchbook's own locker. The steps must join on exactly where the server's copy ends (the server keeps, for each level, how many steps it has and the time of the last one); if not, it takes nothing and answers "send the whole drawing". Each step must be a step; no long text; 2 MB a piece; the drawing stays inside 40 MB and the locker inside 10 GB. Asked with no steps, it only says where its copy ends.
- The steps are added to the end of a file beside the drawing (`<id>.steps.php`, one piece to a line, exactly as sent). The whole copy is not read or rewritten. A whole copy (`locker-put`) lets go of that file; taking a drawing out takes it too.
- `locker-get` joins the copy and the steps, by the same rule as the page, and hands back one whole drawing, so a page from before this was built is handed the same thing.
- A LOCK FOR EACH SKETCHBOOK. `locker-add` takes only its own sketchbook's lock; every other question that changes a sketchbook's list takes the site's lock and then that one.
- THE PAGE (`public/js/aj.js`). For the drawing open in the studio the copy is taken from the page itself, not read back from the device's store, about every 20 seconds while she draws. First it asks where the server's copy ends; if that is inside the drawing on the page, only the rest goes. The whole drawing goes the first time, when the steps do not join on, when a piece would be too big, and once the added steps pass 4 MB. Its small picture follows every three minutes. If the device could not save, the steps still go.
- TWO DEVICES. If the server's copy does not end inside this drawing AND was changed after this device opened its copy, it is another device's newer work: it is brought down first and kept as a drawing of its own, "Name (other device)", and only then does this device's drawing go up. Nothing is merged, nothing is lost. (DIFFERENT FROM THE PLAN, which said the second device's drawing becomes "Name (copy)": this way round needs no change to the page she is drawing on.)
- NOT CHANGED: drawings that are not open in the studio go up whole, as before (My timeline's "Save them to my sketchbook", a copy left waiting when the page was closed).

### Leg 3, earlier moments (switch `moments`)
- `moments:[{at, n}]` on a drawing: a time and how many steps each level had. Noted when a drawing is opened again (and written with the next thing drawn, so only looking changes nothing) and every ten minutes of drawing. 60 at most. A note only: `public/js/engine.js` says so at the top.
- My timeline: "Earlier moments" on a drawing that has some. Pick one, it is drawn as it was, and "Make a copy from here" makes "Name (earlier)". The drawing itself is never cut. A smaller copy (Make a smaller copy) drops the notes, because its list of steps is a different one.
- On the server it costs nothing: the notes travel with the drawing.

### Proof (on this computer, Chromium and PHP's own server; no real iPad, no Safari, not the live site)
- `tools/tests/stepsave.js`: steps written singly and joined exactly; Undo, layers, a new name, a zoom level; closed between a step and the next whole copy; two tabs; the small store out of use; a step that never answers; the switch off.
- `tools/tests/savesafe.js`: the save protection, with the stores broken on purpose, still passes on top of the new save.
- `tools/tests/stepsend.js`: signed in, only steps go after the first whole copy; the server hands back the page's drawing exactly; a reload sends no whole copy; THE DEVICE'S STORE DEAD and the strokes still reach the server; two devices; the switch off.
- `tools/tests/moments.js`: notes, the window, a copy that is exactly the first steps, the drawing untouched, the switch off.
- `tools/tests/class30.js`: THE PRETEND CLASS OF 30. Thirty made-up sketchbooks, 900 sendings of steps squeezed into half a minute, while one more sketchbook sent a whole 5 MB drawing again and again. The numbers are in `STATUS.md`.
- `tools/locker-test.sh`: every door and refusal of `locker-add`.

### Not done, on purpose
- The whole copy is still written every 30 seconds. Lengthening it (the real saving on a big drawing) waits for real use and Clive's word.
- Leg 4's last part, a real iPad: only Clive and AJ can try that.
- Nothing is yet said on the page when "Name (other device)" or "Name (copy)" is made beyond one message at the bottom of the screen.

