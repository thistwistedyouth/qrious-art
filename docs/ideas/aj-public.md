# AJ chooses what is public: a plan

Purpose: the plan for one relay that lets AJ, signed in, put her own studio drawings on her public timeline and on the front page by a tap | Read when: before any leg of the `aj-public` run | Written: 8 Dec 2026, from the chat where Clive asked for it

NOTHING IN THIS PLAN IS BUILT YET. It is a SAFE run from start to finish: it is the first time a drawing goes from a device to where everyone can see it.

## What Clive said (8 Dec 2026)
"AJ's timeline is empty. Can we have control on my timeline of what can be shown publicly on AJ's timeline, and can we have a main feed option also." Then: "can we do this as a one stop relay?" Then, to the sheet of nine questions and the standing yes: "Yes to all".

## What exists today (read from the code, 8 Dec 2026)
- AJ's timeline (`public/js/timeline.js`, "AJ's timeline") and the front page's gallery (`public/js/home.js`) show only the pieces listed in `public/art/index.json` and `public/paper/index.json`. A piece gets there when Clive puts a file in the project. Both lists are empty, so both are empty.
- AJ's sign-in is live (`signin.html`, `public/api/aj.php`, `public/js/aj.js`): one account, her password, one cookie. Signed in, she can hide and show a published piece and set the invite word. Nothing else.
- The sketchbook login (the locker) is live in the same two files. It already takes a studio drawing from a device, checks it is a studio drawing and nothing else (`lockerDrawing` in `aj.php`), and keeps it in a private folder. That check is the one this run reuses.
- "My timeline" has the tools on each picture (Edit, Replay, Save picture, Save file, Delete) and, under the title, the locker's buttons (`actsFor`, `picFor`, `lockerBtns` in `timeline.js`).
- THE SHELF, READ ONLY, is built and not live, on the side line `door-leg1` (one save, `12e5715`): the site reads a second list, `shelf/index.json`, beside the project's own, through `QA.published(folder)` and `QA.pieceUrl(folder, name)` in `public/js/core.js`. A piece on the shelf has a name that starts `shelf_`. `public/shelf/.htaccess` hands out the list, pieces and small pictures only. Nothing writes to the shelf. That side line is 14 saves behind the main line and touches `aj.js`, `core.js`, `home.js`, `timeline.js` and `tools/check.sh`, which have all changed since.
- The bigger plan this is a slice of is `docs/DOOR.md` (the artist's door). This run is its legs 1, 3 and part of 4, for studio drawings only, with the password sign-in as the lock and no passcode.

## The design, in plain words

### On "My timeline", signed in as AJ
1. Each studio drawing (not an older version, not a paper piece) has two switches under its title: ON AJ'S TIMELINE and ON THE MAIN FEED. Both start off.
2. Switching one on sends a copy of that drawing to the shelf on the server and marks it for that place. Switching the other on only changes the mark: the drawing is not sent twice.
3. Switching both off takes the public copy down. The drawing on the device is not touched.
4. A drawing that is up carries a tag, PUBLIC, on its picture's row. If it has been changed on the device since it went up, the tag says "Public: an older copy" and a button says "Show the newer one". Nothing public changes by itself.
5. Deleting a drawing from the device leaves its public copy alone, and the page says so, as it does for the locker.
6. A device not signed in as AJ sees none of this and asks the server nothing more than it does today.

### What everyone sees
1. AJ'S TIMELINE shows the project's pieces and the shelf's pieces marked for the timeline, together, in date order.
2. THE MAIN FEED is the front page's gallery, and what the sketchbook at the top draws by itself. It shows the project's pieces and the shelf's pieces marked for the feed. The newest is drawn first.
3. Hide and Show again (live today) work on a shelf piece the same way as on a project piece.
4. Draw along, step cards and the pads read a shelf piece like any other published piece.

### On AJ's sign-in page
One list, "What is public": every drawing on the shelf, where it shows (timeline, feed or both), the day it went up, and a "Take down" button with "Really take it down?".

## What is stored (the standing yes, 8 Dec 2026)
On the server, in `shelf/`, written by `public/api/aj.php` and never in the project:
- `shelf/art/shelf_ID.json`: a public copy of each drawing AJ has switched on, exactly as her device sent it.
- `shelf/index.json`: the list. For each drawing: its file name, title, date, and where it shows (`on: {timeline, feed}`).
- `shelf/retired/`: a drawing taken down is moved here, not wiped. Nobody can open it from a browser.
Nothing about any visitor. No new cookie. Nothing beyond this list: if a leg finds it needs more, the run stops and says so.

## The rules kept, and the one that changes
- CHANGES, in the same save as the first code that needs it, in `CLAUDE.md` and `DECISIONS.md`: "ONLY AJ'S WORK IS PUBLIC, and it gets there by a file being put in the project by Clive" becomes "by Clive, or by AJ signed in, by a tap on My timeline". And "Signed in, AJ can hide and show her own published pieces and set the invite word, nothing else" gains "and put her own studio drawings on show, and take them down".
- KEPT: no passwords, keys or tokens in any file, save or chat. AJ is only "AJ". No em dashes. Nothing loads from another site. No AI. No analytics. No new cookie. Visitors get no account and nothing of theirs is public.
- KEPT: the only server code is `public/api/aj.php` and the only script that talks to it is `public/js/aj.js`. `tools/check.sh` gains checks; none is loosened without being written here first: the one that says nobody but AJ and Clive puts anything in front of other people is reworded to allow exactly this.
- STUDIO DRAWINGS ONLY. Never a paper piece, a photo or sound in this run. So nothing can show a face.
- LIMITS: 3 MB a drawing, 200 public drawings. `tools/check.sh` fails if the numbers change.
- NOTHING POSTED CAN EVER RUN: the server chooses every file name itself (`shelf_` then the drawing's id), and the shelf's folder hands out lists, pieces and small pictures only.
- RETIRE, DO NOT DELETE: a take-down moves the copy to `shelf/retired/`.
- A new switch, `post`, in `QA.SWITCHES`, OFF until walked (SAFE). The shelf's own switch, `shelf`, comes with `door-leg1`.
- `node tools/build-index.js`, `bash tools/check.sh` and `bash tools/locker-test.sh` pass before every save.

## The legs
Built on a new side line, `aj-public`, made from the newest `main`. NOTHING GOES LIVE IN THIS RUN: the last leg stops for Clive's "Yes, go live". If any check fails twice, or a leg would store more than the list above, the run stops there and says why.

0. CATCH UP. Fetch `main` fresh. Read `CLAUDE.md`, `STATUS.md`, `DECISIONS.md`, `docs/DOOR.md` and this plan. If `STATUS.md` shows another session part way through `aj.php`, `aj.js`, `timeline.js`, `home.js` or `core.js`, stop and say so. Make the branch `aj-public`.
1. THE CONTRACT. Nothing a visitor sees changes. Join the shelf from `door-leg1` onto the branch by hand (its one save, `12e5715`): `QA.published`, `QA.pieceUrl`, `public/shelf/.htaccess`, its checks. Keep everything the main line has gained since (the locker, Edit, the tools, the ribbon). Find out and write down: does the upload leave `shelf/` alone on the server (it leaves `api/hidden.json` alone today, so it should; read `.github/workflows/publish.yml` to be sure). Add the switch `post`, off. Write the server tests FIRST, as new sections of `tools/locker-test.sh`, every one failing until leg 2: every refusal below, and the three good paths. Run the 116 questions that exist: all still pass.
2. THE SERVER. In `public/api/aj.php`, every name starting `post`: `post-put` (the body is the drawing; `?on=timeline`, `feed` or both), `post-mark` (change where it shows: `{id, timeline, feed}`), `post-take` (take down: `{id}`), and `post-list` (what is public and where; AJ's sign-in only). All need AJ's sign-in (`signedIn()`), the site's own header, and reuse `lockerDrawing` for the check. A drawing is written to `shelf/art/shelf_ID.json` and the list to `shelf/index.json`, both swapped in whole (`putFile`). REFUSED, each with a test: a visitor; a sketchbook login; no header; another website; a paper piece; not a drawing; an empty drawing; an id shaped like a path; long text inside; over 3 MB; a 201st drawing; `on` naming anything but timeline or feed; both marks off by `post-mark` (that is a take-down, so it takes down). GOOD PATHS: put then read `shelf/index.json` and the piece from a browser's address; mark changes the list only; take moves the file to `shelf/retired/` and that folder answers 403.
3. MY TIMELINE. In `public/js/aj.js`: `QA.aj.post.put`, `mark`, `take`, `list`. In `public/js/timeline.js`: the two switches under the title, the PUBLIC tag, "Show the newer one", for a device signed in as AJ and only then. `tools/check.sh`: a drawing is posted from one place only (one call in `timeline.js`), and the limits are as agreed.
4. WHAT EVERYONE SEES. `timeline.js` shows shelf pieces marked for the timeline; `home.js` shows those marked for the feed in the gallery and the sketchbook that draws itself. Hide and Show again on a shelf piece. Draw along, step cards and pads read a shelf piece. AJ's sign-in page (`signin.html`, `public/js/signin.js`) gets the list "What is public" with Take down.
5. THE WALK, AND STOP. On PHP's own server on this computer, with made-up test drawings and passwords made up by chance and never written down: walk every screen, on a computer-sized and a phone-sized screen, as a visitor, as a sketchbook login and as AJ. The switch `post` off and on. Every server test passing. Remove the test files. Bring `STATUS.md`, `docs/PLAN.md`, `README.md`, `docs/DOOR.md` (which legs this run has done) and the foot of `DECISIONS.md` up to date. Write ONE checklist for Clive, every "decided for you" in one list, every card in one list. Save on the branch. STOP: ask Clive for "Yes, go live". Do not join onto `main`.

GOING LIVE, after Clive's yes, is its own short step: set the switch `post` to on, join `aj-public` onto `main`, watch the upload, read the live pages and the live refusals without signing in, write it into `STATUS.md`.

## Found out and decided by the legs (8 Dec 2026)
Leg 1:
- THE UPLOAD LEAVES `shelf/` ALONE. Read in `.github/workflows/publish.yml`: the upload tool keeps its own list of what it put up (`.qrious-art-uploaded.json`) and only ever changes or removes what is on that list. It is not asked to clear the server first. The shelf's drawings and list are never in the project (`.gitignore`, and the quick round fails on one), so they are never on that list. It is the same reason `api/hidden.json` has been left alone since the sign-in went live. The one file the project does put in `shelf/` is its rule, `.htaccess`.
- The shelf's save (`12e5715`) joined on with three clashes, settled by hand: the list of switches, and the notes in `STATUS.md` and `DECISIONS.md` (this line's notes were kept). Everything the main line gained since is still there: the 116 questions all pass.
- The new server tests are 61 lines in `tools/locker-test.sh`. 48 fail until leg 2, as they should. 13 pass already, because the refusal is one the server makes for every question (no header, another website) or because "nothing was kept" is true while nothing can be.
- A RETIRED COPY IS A FILE THE SERVER WILL NOT READ OUT. The shelf's rule hands out any file named `shelf_....json`, in any folder under it, so a copy moved to `shelf/retired/` under its old name would still open. A retired copy is therefore named `gone_ID_TIME_xxxx.php` and starts with the same first line as a locker drawing: the real server refuses it (403, the rule), this computer's test server answers "not found" (404), and it can never run.
- THE DATE COMES WITH THE POST. The page sends the day as "My timeline" shows it (`&day=2026-12-08`), because the server does not know what the time is where the artist is. The server only accepts the shape of a date.
- THE LIST KEEPS FOUR THINGS AND NO MORE: file name, title, date, where it shows. To say "an older copy", AJ's own list (`post-list`) reads each public drawing's "last changed" out of the drawing itself, and the day it went up from the file's own date. Nothing extra is stored.
Leg 2:
- ONE CHECK IN THE QUICK ROUND WAS RE-COUNTED, AND IS WRITTEN HERE FIRST AS THE PLAN ASKS. The check that guards the locker counts the places in `public/api/aj.php` that read a file: it was 4 and is now 5. The fifth is `postRead`, which reads the shelf's own public files (the list, and a public drawing when it is retired or when AJ's list asks which copy is up). The check now also holds `postRead` to the shelf's folder, so it cannot reach a locker. The locker's own reading did not change: the same code reads a sent drawing for both (`sentDrawing`).
- The shelf's spare file (a file is written beside the real one, then swapped in) ends `.tmp`, not `.tmp.php` as in the private folder: a public drawing has no first line that stops the server, so its spare must never have a name the server would run.
- A drawing taken down is also taken off the hidden list, so one put up again later is not hidden without anyone remembering why.
- A new public drawing goes to the front of the list, so it is the one the front page draws first. Changing where a drawing shows does not move it.
- The four questions are `post-list` (a plain read, like the locker's list), `post-put`, `post-mark` and `post-take`. The server's answer to each is AJ's list (`post`), never a drawing.
- All 177 questions pass (`tools/locker-test.sh`): the 116 from before and 61 new.
Leg 3:
- The switches are real switches (a sliding knob, read out as "switch, on" or "switch, off" by a screen reader), in a row of their own under the drawing's title and facts. The PUBLIC tag sits on the top row beside the date, filled in the look's bright colour so it cannot be missed.
- Switching the last switch off takes the copy down straight away, with no "Really?": it is undone by switching one back on, and the copy is retired on the server, not wiped. ("Take down" on the sign-in page does ask.)
- A line above the list tells AJ, in capitals, that EVERYONE can see a drawing that is switched on, and how many of the 200 are public.
- The quick round gained five checks: a drawing is put on show from one place only; that place is one call inside a tap; the limits are 3 MB and 200; every post question asks for AJ's sign-in first and uses the locker's own check of the drawing; the server chooses every file name on the shelf. The comment above "nobody but AJ and Clive puts anything in front of other people" was reworded to allow exactly this.
- TRIED in a test browser on this computer, with the switch `post` on in this computer's copy only: one switch on (a copy went up, the PUBLIC tag came), the second on (the list changed, nothing was sent again), the drawing changed ("Public: an older copy", then "Show the newer one" put the new one up), one off, both off (taken down, the public address answered "not found").
Leg 4:
- ONE HELPER DECIDES WHO SEES WHAT: `QA.published(folder, where)` in `public/js/core.js`. AJ's timeline asks for "timeline", the front page for "feed". The pad stage, the hidden list and "What is public" ask for everything public. A piece in the project shows everywhere, as before.
- On the front page a public drawing shows its month and year ("December 2026"), like a project piece.
- A PUBLIC DRAWING WITH STEP CARDS IS LISTED UNDER "DRAW ALONG" on the front page, if it is on the feed. The shelf's list does not say which drawings carry step cards (it keeps four things only), so the front page finds out when it opens the drawing for its small picture.
- "What is public" on the sign-in page names each drawing (a link to its replay), where it shows, and the day that copy went up, with Take down and "Really take it down?". Nothing can be put on show from that page.
- TRIED in a test browser on this computer (the switch `post` on in this computer's copy only): one drawing on the timeline only and one on the feed only, each showing in its own place and not the other; the front page drawing the feed one by itself and listing it under "Draw along" with its two step cards; the lesson page, the replay and the pad stage reading a public drawing; Hide and Show again on a public drawing; the list on the sign-in page and Take down.
- A SLIP, CAUGHT: leg 3 was saved a moment after the quick round printed FAILED. The round was right: test drawings from the browser try were still on this computer's test shelf, and the round refuses any shelf file in the project folder. They were cleared before the save, the saved leg passes, and from leg 4 on the rounds are run so that a FAIL stops the save.

## Decided for Clive and AJ by this plan (either can overrule any)
1. "Main feed" means the front page's gallery and the sketchbook that draws itself.
2. Only the password sign-in guards posting. The six-number passcode of `docs/DOOR.md` is not in this run.
3. Studio drawings only. Paper pieces wait for their own run.
4. 3 MB a drawing, 200 public drawings.
5. Both switches off takes the copy down and moves it to a retired folder on the server.
6. After an edit the public copy stays as it was until "Show the newer one" is pressed.
7. A PUBLIC tag, and one list of everything public on the sign-in page. Her words on a piece, a star and renaming are not in this run.
8. The shelf from `door-leg1` is joined in as leg 1, not built again.
9. No mock was made.
10. The date shown on a public drawing is the day it was first drawn, as "My timeline" shows it.
11. The newest public drawing on the feed is the one the front page draws first.

## Cards (parked, not in this run)
- Paper pieces on the public timeline (photos: nobody checks one before it is public).
- The passcode and the rest of the artist's door (`docs/DOOR.md`, legs 2 and 4 to 7).
- AJ's words on a public piece: what I used, what I learned, what I would change.
- A star to choose what the front page draws first, and the order of the gallery.
- A copy home every night, from the shelf back into the project.
- A tablet left signed in as AJ can post until it is signed out. The passcode is the mend.
- How big a post 20i accepts in one go is still not known from a real drawing.
