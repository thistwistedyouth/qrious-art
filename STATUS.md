# Status

## Now (8 Dec 2026)
LIVE at https://qriousart.com/ since 7 Dec 2026: the front page, the studio, the replay, the paper desk, watching a paper piece, the timeline, the tiny-doodle tool (the doodle desk, the doodle trail brush in the studio, and the egg drawn from AJ's own doodles, behind the switch `doodles`), step cards and drawing along (behind the switch `lessons`), the pad stage, first and second parts (behind the switch `pads`, live since 8 Dec 2026: pads that hold a drawing, a paper piece, words or a beat, with the mirror, the kaleidoscope and Shatter), and the camera pad (behind its own switch `camera`, live since 8 Dec 2026). `docs/PLAN.md` says what each does. Clive said "Yes, go live" to each. A save to `main` goes straight onto the live site.

## AJ's sign-in: LIVE since 8 Dec 2026 (switch `signin`)
Clive said "Yes, go live". A sign-in for AJ only (`signin.html`), her button in the header, and Hide and Show again on her timeline; Delete on "My timeline" for anyone. It is the first code that runs on the server (`public/api/aj.php`). Straight after the upload Clive opens https://qriousart.com/signin.html on AJ's tablet and chooses her password with her. If that page asks to SIGN IN instead of to choose a password, somebody got there first: stop and ask a session (the README says how to reset).

## Waiting for Clive's yes: Make a wish (branch `wishes`, 8 Dec 2026)
Built and tried in a test browser and against a test server, NOT live. A "Make a wish" button on every page; a wish needs AJ's friend word, which she sets on her sign-in page; every hour GitHub turns waiting wishes into to-do cards in Clive's private project `qrious-art-wishes`. Before it is useful Clive does the four steps in the README ("How a wish reaches Clive"): the private project, the key, the key in the locked settings. Until the key is in, wishes wait safely on the server. Until AJ sets a friend word, no wish can be sent.

## Next
1. The podcast player (`docs/PLAN.md`, step 5). It needs the sound files of the episodes, which are not in the project yet.

PLANNED, NOT BUILT: the artist's door (`docs/DOOR.md`, 8 Dec 2026). Clive asked for a plan for a door just for AJ, to post her work and look after the site. Nothing of the door is built. AJ's password sign-in (below) went live first and the door's lock will replace it.

## Waiting for Clive or AJ
- THE ARTIST'S DOOR: Clive has answered his four questions (posts go straight up, one login, AJ holds the switches, a door on the site with a passcode). Still waiting: his yes to leg 0, a harmless look at what the server can do, and AJ's five answers (`docs/DOOR.md`).
- Somebody to try the camera pad with a real camera, on a phone or tablet and on a computer.
- The sound files for the podcast player, when that is next.
- Somebody to listen to the three beats on the pad stage and say if they are right.
- AJ's first lesson, on shading and light. Until then the example egg stands in, with captions a session wrote.
- GO FAST or SAFE? A session chose GO FAST for plain pages (`CLAUDE.md`, "The mode"), but has asked before each go-live so far. If GO FAST is right, say so and sessions will save straight to `main`.
- The list "Decided by a session" at the foot of `DECISIONS.md`: overrule anything there.
- AJ on a real tablet with a pencil: pressure, tilt, palm rejection and two-finger zoom have only met a mouse. The doodle desk too.
- AJ with a real phone video on the paper desk, and a real voice note. Both were only tried with stand-ins.
- AJ's first three to five drawings, her prompts, her doodles and her egg at each stage (the README says how each gets onto the site).

## Tried on 7 Dec 2026, in a test browser
- The front page, the studio and the replay, with a mouse.
- The paper desk, watching a paper piece, and both timelines (the details are in the save "The paper desk and the timeline").
- The live site after the first upload: every page and list answered.
- The doodle desk: drawing with a mouse, the faint lines of the egg stage before, saving, the list.
- The doodle trail: a line of doodles, one tap for one doodle, choosing doodles, the mirror, undo and redo. The picture after undo and redo, and the picture drawn afresh from the saved file, were the same as the one on screen, dot for dot.
- The egg on the front page drawn from a test set of published doodles, at the right stage (the test set was removed again).

## What went wrong on 7 Dec 2026, and the fix
The tiny-doodle save uploaded cleanly, but for a few minutes the live Doodles page was broken: the new pages were running the old scripts. The server (20i) keeps a speed copy of scripts, styles and pictures, and went on handing out the old ones. Pages and lists (`.html`, `.json`) are not kept that way. The fix: the upload now puts the save's number on the end of every script and style address (`tools/stamp.sh`), so each save is a new file to the server. The quick round checks every page can be stamped, and the upload's last step now holds the live scripts and styles against the ones it just sent, and warns if they differ.

## Tried on 7 Dec 2026, in a test browser (step cards and drawing along)
- The example lesson: seven cards, each with its picture and words.
- Drawing along: the blue ghost for each step, its own colours, hidden; Back and Next; "Show me" playing one step and handing the paper back; drawing over the ghost; leaving and coming back to the same step.
- The step card maker, on a made-up drawing with pauses and tool changes: the site's own cuts, join, cut in two (it found the pause), a stroke sooner and later, words, and all of it saved inside the drawing.
- A drawing with step cards dropped into `public/art/`: listed under "Draw along", opened, drawn along with (the test drawing was removed again). A drawing with no step cards still shows the site's own cuts.
- The switch `lessons` set to off: the links went and the pages sent the visitor home.

## Tried on 7 Dec 2026, in a test browser (the pad stage)
- Three drawings on three pads, drawing at once and mixing on the stage; strength down to nothing and back; speed; From the start; Empty the pad; the keys 1 to 4; Stop all.
- The mirror, and the kaleidoscope with 8 and 12 pieces, turning and still.
- "Start again at the end" on and off. The set-up coming back after leaving the page.
- A drawing with an undo in it replayed on a pad: its picture at the end was the same, dot for dot, as the ordinary replay. The ordinary replay was checked again too, after the engine change.
- NOT tried: four long real drawings at once on a tablet. That is the test that matters for speed and memory.

## Tried on 8 Dec 2026, in a test browser (the pad stage, second part)
- One pad of each kind playing at once: the example egg, a made-up paper piece of five pictures, two lines of words, and the Walking beat.
- The beat: the right number of thumps and taps were asked for in a bar, none after Stop all, and with "Drawing sounds" off the page said the beat was silent. Nobody has HEARD it yet: a test browser has no ears.
- Shatter, by the button and by the S key, on the plain stage and on the kaleidoscope with black card (the words turn white there).
- The set-up coming back after leaving the page, a set-up saved by the first part still opening, and a pad whose paper piece has gone staying empty without a fuss.
- The made-up paper piece was removed again.
- After the go-live: the live pad stage was opened in a browser, with the new scripts, the new chooser, a beat on a pad and Shatter all working.

## Tried on 8 Dec 2026, in a test browser (the camera pad)
- With a STAND-IN camera (a moving picture made by code, handed to the page in place of a real camera): the camera was not asked for when it was put on a pad, only when the pad was tapped; the picture filled the stage with a drawing over it; a second tap, Stop all and Empty the pad each switched it off; switching it on again asked again.
- A camera that says no: the pad stayed off and the page said why.
- NOT tried: a real camera. A session does not answer the browser's "allow the camera?" question for anyone.
- After the go-live: the same checks passed on the live page, again with the stand-in camera.

## Tried on 8 Dec 2026, in a test browser (AJ's sign-in, on PHP's own server on this computer)
- A visitor: both test drawings on the front page and the timeline, no sign-in button, no Hide buttons, no cookie.
- The first visit to the sign-in page: choosing the password, the two not matching, then signed in, with the egg hopping and "Hi AJ" in the header straight away.
- The cookie: only for `/api/`, unreadable by scripts (HttpOnly), SameSite Strict.
- Hide on the timeline: the piece faded with "Hidden: only you can see it", the count said "1 piece, 1 hidden", and `api/hidden.json` listed it. A visitor then saw one piece on the timeline and the front page.
- Show again from the sign-in page; the header button on another page; signing out.
- Five wrong passwords: the count down, then the 15 minute pause, which held even for the right password. Signing in once the pause was over.
- The server refusing: Hide when signed out (401), a question without the site's header (403), choosing a password a second time (409).
- Delete on "My timeline" with "Really delete?". A phone-sized screen in the magic look.
- The test drawings and test files were removed again.
- After the go-live on 8 Dec 2026: the upload's own check said "AJ's sign-in answers" (20i runs PHP), the live `api/aj.php?a=state` answered with no password chosen yet, and the server refused to hand out `api/.htaccess`. The upload's last step reads `api/aj.php?a=ping` every time and warns if the server ever shows the code instead of running it.

## Tried on 8 Dec 2026 (Make a wish)
- In a test browser on PHP's own server: AJ set a friend word and wishes opened; a visitor saw "Make a wish" but no sign-in button; a wrong word, a web address and an @name were each refused with a plain message; the right word in other capitals and spacing worked; a three-line wish with backticks went through; a robot filling the hidden box was thanked and nothing was kept; the visitor had no cookie; an empty word closed wishes, and a wish was then refused.
- The collector (`tools/collect-wishes.sh`) against a test FTP server, making no real cards: both wishes became cards with the right words, were deleted from the server, a second run found nothing, and a missing wish folder was "No wishes waiting".
- NOT tried: the real 20i FTP and a real card in GitHub. The first hourly run after the key goes in is that test: its log says how many cards it made.

## Known issues
- GitHub pauses an hourly job in a public project after 60 days with no saves. If wishes stop arriving, open the Actions tab, choose "Collect wishes" and press "Enable workflow".
- AJ'S PASSWORD IS NOT CHOSEN until Clive opens https://qriousart.com/signin.html. Until then, whoever opens that page first chooses it. Do it straight away.
- Until AJ hides something, `api/hidden.json` does not exist, so every page's quiet check for it gets a "not found" in the browser's own log. Harmless.
- A hidden piece can still be opened by a direct link to it, and its file is still in the public project. Hiding is "off the shelves", not secret.
- THE PAD STAGE ON A TABLET IS UNTESTED. Four big drawings replay at once. It was built to use about half the memory of four ordinary replays, but only a real tablet will say if it is smooth.
- A drawing on a pad plays with the pauses skipped and makes no sound. The only sound on the stage is a beat pad.
- THE CAMERA PAD HAS NOT MET A REAL CAMERA, on a computer, a phone or a tablet. An iPad or iPhone is the one most likely to be fussy.
- The camera pad has no way to choose between the front and the back camera. It asks for the back one.
- THE BEATS HAVE NOT BEEN HEARD BY A PERSON. They are a first guess at three patterns; AJ may want them changed, or others added.
- A paper piece on a pad covers the whole stage like a photo, so turn its strength down to see the drawings through it. Its voice note is not played on the stage.
- Shatter is not kept in the downloaded picture unless the button is pressed while the pieces are apart.
- On the pad stage a drawing with several layers shows its lower layers through its upper ones when its strength is turned down.
- On a phone the lesson bar in the studio takes about a third of the screen. It is made for a tablet or a computer.
- The step cards of a very long drawing (thousands of strokes) take a few seconds to draw their pictures.
- The site's own cuts are a first guess (a five second pause, or a change of tool). Nobody has tried them on a real drawing by AJ yet.
- A PICTURE THAT CHANGES NEEDS A NEW NAME. The server's speed copy still covers pictures (`public/img/`, and the small pictures of paper pieces). Putting a different picture up under an old name can show the old one for a while. Scripts, styles, pages, lists and pieces are not affected.
- The front page shows an example egg made by code, labelled as such, until AJ's first piece is in `public/art/`.
- The egg counts finished drawings on each device, not across all visitors.
- A phone video in a format the browser cannot play (some iPhone videos on a Windows computer) cannot be read. The desk says so and offers photos.
- A timelapse runs slowly in a browser tab that is not in front.
- AJ's timeline opens every published studio drawing to draw its small picture. Fine for tens of pieces.
- In the studio on a narrow screen the bottom strip wraps onto two rows when the doodle trail is chosen.
- GitHub warns that the upload tool runs on an older engine. It works today.

## For the next session (handover)
- Before every save: `node tools/build-index.js`, then `bash tools/check.sh`.
- To see the site on this computer: `python -m http.server 8791 --bind 127.0.0.1 --directory public`.
- The formats are at the top of `public/js/engine.js` (a drawing, and since 7 Dec the doodle trail, step cards and "along"), `public/js/paper.js` (a paper piece) and `public/js/doodles.js` (a doodle). Add to them, never change what is there.
- On a device: drawings are in the browser store `qriousart`, paper pieces in `qriousart-paper`, doodles in `qa-doodles` and the chosen trail in `qa-trail` (both small, in the browser's simple storage).
- A changed doodle gets a new id, so a drawing that used the old one never changes.
- The pads use a replay that keeps time but draws nothing itself (`new QA.Player(doc, null, ...)`, `public/js/engine.js`); the stage reads `player.P` and lays it down with `drawInk`. The set-up is kept in `qa-pads` in the browser's simple storage. Since 8 Dec each pad holds an "item" (a drawing, a paper piece, words or a beat) and every kind answers the same questions (the list is at "what a pad can hold" in `public/js/pads.js`), so a new kind, such as a camera, is one more item. A line in `qa-pads` with no `what` is a drawing, as the first part saved it.
- Step cards never touch the strokes: they are a list of places in the recording, with words. The ghost choice is kept in `qa-ghost` in the browser's simple storage.
- The lists (`art/index.json` and the others) are now asked for afresh on every visit, so a browser cannot show an old list after AJ adds a piece.
- `public/.htaccess` tells browsers to check pages and lists with the server on every visit (7 Dec 2026, Clive said yes). Before that, a visitor's own browser could go on showing an old page after a save; a browser that visited before that day may still do so for a short while. If the site ever shows an error 500 straight after a change to that file, take the new lines out again.
- The branches `first-upload`, `tiny-doodle`, `step-cards` and `pad-stage` on GitHub are all already on `main` and are no longer needed. So is `pads-two`. So is `camera-pad`.
- After a save, look at the live site in a browser, not only at the green tick: the tick on 7 Dec was green while the Doodles page was broken.
- How the site was built is written up on qriouscoding.com (its journals 074, 075 and 076). That site does not name the artist; keep it so until Clive says.
- AJ's sign-in: the rules are in `CLAUDE.md` ("AJ's sign-in") and the top of `public/api/aj.php`. `tools/check.sh` allows server code, a cookie and a sending script only in those two files. Try it on this computer with `php -S 127.0.0.1:8791 -t public`. The device remembers it has signed in with `qa-aj-key` in the browser's simple storage (that is only what shows the button; the cookie is the sign-in).
- No `docs/MAP.md` yet. The README's table is the map for now.
