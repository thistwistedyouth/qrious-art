# A new home: AJ's site moves from qriousart.com to aj.qriousart.com

Purpose: the plan for one relay that moves the whole site to a new address without losing a drawing: a copy and a change of address, no new features | Read when: before any leg of the `newhome` run | Written: 27 Dec 2026, from the baton Clive pasted

## What Clive asked (27 Dec 2026)
"Move AJ's site from qriousart.com to aj.qriousart.com. A copy and a change of address, no new features." Three legs, each on his word: build and test on a side line, then the copy ("Yes, copy it"), then the switch ("Yes, move it"). "It is a SAFE run. Delete nothing. If something could lose a drawing, stop and ask." "Never ask me for a password in the chat."

## What exists today, from the code
- THE ADDRESS IS WRITTEN IN 23 PLACES: two lines in each of eight pages (the picture and address a message app shows), one hint on AJ's sign-in page, one message on the login page, one line in the server's program (`SITE`, for share pages), six lines in the upload's live check, and the tests. Nothing else knows the address: every page asks for its files by short names.
- WHAT A DEVICE KEEPS BELONGS TO THE ADDRESS. A browser keeps drawings, paper pieces, doodles, the pad stage, the scrapbook, the bin and the settings under the address they were made at. At a new address the same browser starts empty. Nothing is lost, it is just out of reach: it stays in the browser under the old address until someone carries it across.
- WHAT THE SERVER KEEPS: the sketchbooks (every signed-in person's studio drawings), the logins, the invite words and the waiting list, in the private folder beside the site; and the drawings on show with their pictures, in `shelf/` inside the site. Neither is in the project. Both must be copied by hand, once, in leg 2.
- THE BACKUP FILE that My timeline makes today holds drawings and paper pieces of the sketchbook that is open. It leaves out doodles, pads, the bin, settings and the second sketchbook. So it is not enough for a move.
- A SIGN-IN is a cookie the browser sends back only to the address that set it, and only to `api/`. The server keeps a scrambled note of each sign-in in the private folder, which leg 2 copies.

## The design
### (a) "Move my things" (switch `move`; the page `move.html`, the script `public/js/move.js`)
One file that holds EVERYTHING kept only on a device, for every sketchbook on it, signed in or not:
- every drawing (whole, with the steps written since its last whole copy joined on, its card, its earlier moments and its older versions), every paper piece, every piece in the recycle bin;
- the doodles, the pad stage, the scrapbook, which drawings count for the egg, the rescue copy if there is one, and the settings;
- both sketchbooks on the device (AJ's and Dad's), and the note of which signed-in sketchbook each drawing belongs to, so one person's drawings are still never shown to another after the move.
It leaves out only what is not a person's work: the sign-in itself, and the pictures a device keeps for speed (they are made again).

THE FILE is plain text, one thing on each line, so a very big one is read a line at a time and never all at once. Its last line says how many things it holds: a file cut short in the download is noticed and said. Nothing is sent anywhere: the file is made in the browser and goes to the device's downloads.

OPENING IT NEVER REPLACES ANYTHING SILENTLY, and never changes what is already there:
- a thing that is not there is added;
- a thing that is there and the same is left;
- a thing that is there and different stays as it is, and the one from the file comes in beside it as "Name (moved)";
- a setting already chosen at the new address is kept, and the page says how many were kept;
- at the end the page says, in numbers, what was added, what was already there, what came in as "(moved)" and what could not be read.
The file can be opened twice without making doubles.

### (b) One setting for the address (`tools/site.json`, `tools/address.js`)
`tools/site.json` holds the address the site lives at. `node tools/address.js --write` writes it into every place that names it; `node tools/address.js` (run by `tools/check.sh`) fails if any place disagrees or if the address is written anywhere new. The upload reads the same setting for its live check. So legs 2 and 3 change one line.

The same tool makes the copy for a second address (leg 2: the copy being tried; leg 3: the old address after the move): `node tools/address.js --stamp <folder> --as <address> [--mode paused|moved --to <address>]`. It only ever writes inside the folder it is given.

### (c) Forwarding from the old address
After the move the old address is told, by the same setting, that it has moved (`mode: moved`). Then, at the old address:
- A SHARE LINK (`api/aj.php?a=share&d=...`) is forwarded by the server itself to the same link at the new address, so a message app's preview still works.
- EVERY PAGE (a replay, a timeline, an invitation, the front page) goes to the same page at the new address, with everything after the page's name carried along unchanged. An invitation's word rides in the part of the address that never reaches a server, and it still does not: the page hands the whole address on and keeps nothing.
- BUT A DEVICE THAT KEEPS THINGS AT THE OLD ADDRESS IS STOPPED FIRST. If the browser holds a drawing, a paper piece, a doodle or anything in the bin, the page goes to "Move my things" at the old address instead, which says the site has moved and offers the file. A device with nothing kept goes straight through.
- The forward is the kind a browser does not remember for ever, so the old site can be put back.
- Nothing is deleted at the old address: every file stays where it is, so a picture an old preview points at still loads.

### (d) A sign-in at one address never works at the other
Three locks, each tested:
1. The cookie is only ever sent back to the address that set it (no shared-address setting on it, and `tools/check.sh` fails if one is added).
2. The server notes the address each sign-in was made at, and accepts it only at that address. So even the copied private folder cannot make an old sign-in work at the new address, or a new one at the old. A sign-in made before this change counts as made at qriousart.com.
3. The "Move my things" file never carries a sign-in.
A password is not a sign-in: the same name and password open the same sketchbook at the new address, because the sketchbooks are copied. Everybody signs in once more after the move.

### Pausing (leg 3)
The same setting has `mode: paused` for the old address: the server refuses every change with one plain answer, the pages say the site is moving and that drawings are still kept on the device, and nothing on the server changes while the last copy is made.

## What is newly stored
- ON A DEVICE: one note of when a "Move my things" file was last made (`qa-moved-at`). The file itself, in the device's downloads.
- ON THE SERVER: one word added to each sign-in note (the address it was made at). No new file, no new question, no new power.
- IN THE PROJECT: `tools/site.json` (the address, which is already public).
Nothing about a person is newly stored, and nothing new is sent to the server.

## The rules kept
No new question for the server. No visitor's work is sent anywhere. No account, cookie or tracking added. Nothing loads from another site. A drawing file keeps its format. Retire, do not delete. No password in any file or in the chat: leg 2 uses made-up ones on this computer and Clive types real ones only into the host's own pages and GitHub's locked settings. This project is public: nothing about prices, companies or plans.

## The legs
1. BUILD AND TEST, on the side line. (a) to (d) above, with made-up drawings and passwords, and the full tests. Nothing is live. STOP and show Clive.
2. THE COPY, only on "Yes, copy it". One step at a time with Clive: a backup of the server's files, the private folder among them, and a test that the backup opens; the copy to the new hosting; where its upload login goes in GitHub's locked settings; then the copy is checked at the new address while qriousart.com carries on as now. STOP and show Clive.
3. THE SWITCH, only on "Yes, move it". Pause saving at the old address; copy the last changes; turn on the forwarding; a short list for Clive to check with AJ. "Move my things" stays at the old address for three months, and the old site stays ready to put back.

## Where it stops, and why it would stop early
After leg 1, after leg 2, and at each step of leg 3 that cannot be taken back in a minute. And at once, at any point, if a test shows a drawing could be lost, or if anything on the server would have to be removed.

## Decided for Clive in the session (27 Dec 2026), for him to overrule
1. A thing that is there and different is never replaced: the moved one comes in beside it as "Name (moved)". (My timeline's backup file replaces an older one with a newer one and keeps the older as an older version; a move is stricter.)
2. The file is plain text, not packed small. It is bigger, but it opens on an old iPad and can be read by eye.
3. The file holds every sketchbook on the device, so on a device two people use it holds both people's drawings. The page says so before the file is made.
4. Forwarding is done by the pages and by the server's program, not by the host's own forwarding rules. So nothing on the old site has to be removed or risked, a device that still keeps drawings is caught before it is sent on, and it can all be tried on this computer.
5. The forward is a temporary one (302), so the old site can be put back. It can be made permanent after the three months.
6. A sign-in made before this change counts as made at qriousart.com.
7. "Move my things" is linked from the header's menu only (the three lines, top right), under Recycle bin. It is not on the front page. (The plan first said My timeline's backup box too; that link was left out, because the site's own files are at their limit, see Open.)
8. A device with things kept at the old address always lands on "Move my things" there, even after its file is made: one more tap, "Go to the new address". That is on purpose: it never sends someone past their own drawings.

## Open, for Clive
- THE SITE'S OWN FILES ARE AT THEIR LIMIT (974 KB of 1000 KB before this run; after leg 1, under 1 KB is left). "Move my things" fits only because its long notes were moved to `docs/SCRIPT-NOTES.md`. SETTLED the same day: Clive raised the limit to 1500 KB.
- A HOME-SCREEN ICON ON AN IPAD keeps its own things, apart from Safari's. If AJ draws from an icon on her home screen, her file must be made from that icon. Leg 3's checklist asks.
- NOT BUILT, an idea only: carrying things across with no file, one tap, straight from the old address to the new one in the same browser. It can work because the two addresses share a name, but the file is also a safe copy, so the file comes first.
- AFTER THE THREE MONTHS: what the old address should do is not part of this run.

## As built
(Each leg writes here what it built and what it tried.)

### Leg 1 (27 Dec 2026, on the side line `claude/festive-lovelace-4j2oss`, NOT live)
WHAT WAS BUILT
- (a) `public/move.html` and `public/js/move.js`, behind the switch `move`, and one row in the header's menu ("Move my things", under Recycle bin). The file is called `qriousart-my-things-` and the day, `.json`: plain text, one thing a line, a first line that says what it is and a last line that says how many lines there should be, so a file cut short is known. It holds every drawing with its steps joined on, its older versions and its earlier moments; every paper piece; everything in the bin; and every note the site keeps (settings, the scrapbook, the egg's count, doodles, pads, brushes), for every sketchbook on the device. It never holds the two notes that say "signed in here". The stores that are only speed copies (layer pictures, small pictures, bin cards) are left out: the site makes them again by itself.
- OPENING IT: a thing that is not there is added; the same thing is left alone; a different one comes in beside it under a name that is always the same for that thing, titled "Name (moved)", so opening a file twice adds nothing twice. A setting already chosen at the new address is kept. A drawing waiting to go to a locker is marked to wait for a sign-in, not sent.
- (b) `tools/site.json` holds the address. `node tools/address.js` checks every place; `--write` writes the setting into every place; `--print` says it (the upload and the tests ask it); `--stamp <a copy> --as <address>` makes a COPY of the site say another address, and `--mode paused --to <address>` or `--mode moved --to <address>` makes that copy paused or moved. It refuses to stamp the project's own `public/`. The places: `og:url` and `og:image` on 9 pages, `QA.ADDRESS` and `QA.MOVED` in `public/js/core.js`, `SITE`, `MOVED_MODE` and `MOVED_TO` in `public/api/aj.php`, and the sign-in page's hint (`QA.host()` fills it in).
- (c) A copy stamped "moved": the server forwards a share link to the same drawing at the new address (a temporary forward, 302), answers every other question "moved" and changes nothing; `public/js/core.js`, the first script on every page, hides the page, stops it loading, and sends the browser to the same page at the new address with everything after the address kept (so a replay, a timeline and an invitation's `#join` word all arrive; the word is passed along unread and never reaches a server). A device that still keeps things at the old address is sent to `move.html` there instead, every time, until its things are gone from it.
- (d) Each sign-in note on the server now says which address it was made at (`at`), and the server counts only those made at its own address (`madeHere()`); a note with no `at` counts as made at qriousart.com (`FIRST_SITE`). The cookies were already kept to the address that set them.
- PAUSED: a copy stamped "paused" answers every question that would change something with "moving" (503) before it looks at anything, so nothing on the server changes; reading still works; every page shows a line saying drawings made now stay on this device.
- THE CHECKS: five new ones in `tools/check.sh` (the address from the one setting; sign-ins kept to their address; the paused and moved stops come before anything else; every page runs `core.js` first; "Move my things" sends nothing and names every store and every `qa-` note the site keeps, so a new one cannot be forgotten). `tools/tests/move.js`, 95 checks.

WHAT WAS TRIED (this computer, Chromium, PHP's own server, made-up drawings and passwords; "old" was `localhost`, "new" was `aj.localhost`)
- `node tools/tests/move.js`: 95 of 95.
- `bash tools/locker-test.sh`: 552 of 552. The quick round: passed.
- The other browser tests: see `STATUS.md` for the list and what each read.

NOT TRIED: a real iPad or Safari; a home-screen icon; the live server; the real upload; a real WhatsApp preview following the forward; a real file as big as AJ's device would make (the test's file is small; the page reads a file a megabyte at a time, so size should not matter, but it was not measured).

FOR LEG 2 TO KNOW
- The code of leg 1 has to be on `main` before the copy, so both addresses run the same program. That puts one new row, "Move my things", in the menu of the live site. It is safe there (it sends nothing and changes nothing until a file is opened), but it is a change AJ will see: ask Clive first.
- The upload for the new address is the same `public/`, stamped with `node tools/address.js --stamp <copy> --as https://aj.qriousart.com`. The upload job does not do this yet: leg 2 adds it.
- The private folder sits beside the site's folder, not in it, so a backup of "the website's files" alone misses it. It holds the sign-in, every locker and what is on show.
- After the private folder is copied, every sign-in note in it belongs to the old address: nobody is signed in at the new one until they sign in there. Passwords and invite words carry over, because they are kept scrambled in the same folder.

### Leg 2 (27 Dec 2026, Clive: "Yes, copy it"; one step at a time; DONE, waiting for Clive)
- STEP 1, THE LOOK (done, Clive's eyes, nothing changed): on the server the private folder is `qriousart-private`, beside the web folder `public_html`, not inside it. `shelf/` and `api/hidden.json` are inside the web folder. There is no `api/private/`. Two files in the web folder are the host's own and not from the project: `.user.ini` (most likely the PHP settings) and `index.php`. The new space will want the same `.user.ini`.
- STEP 2, THE BACKUP (done 27 Dec 2026, Clive: "backup fine"): both folders packed into one file at the top level, never inside the web folder; downloaded to Clive's computer; unpacked there as the test. The packed file also stays on the server, outside the web folder.
- STEP 3, THE SERVER'S OWN THINGS IN THE NEW SPACE (done 27 Dec 2026, Clive: "all done"): the new space is its own space with its own web folder. From the backup: `qriousart-private` beside the web folder, `shelf/` inside it, `api/hidden.json` (without it AJ's hidden pieces would show at the new address: the server does not make it again by itself). The same PHP settings as the old space were asked for. Done BEFORE the first upload, so the new address never ran without them.
- STEP 4, THE LOGIN (done 27 Dec 2026, Clive: "four in"): `AJ_FTP_SERVER`, `AJ_FTP_USERNAME`, `AJ_FTP_PASSWORD`, `AJ_FTP_FOLDER` in GitHub's locked settings. The folder is `./`, as the first address's is (its upload log shows the uploader's list with no folder before it): the login opens straight in the web folder.
- THE UPLOAD FOR THE SECOND ADDRESS (built on the side line): `tools/site.json` now also holds `"second"`, the address the copy is tried at; `node tools/address.js --print second` says it. `.github/workflows/publish-second.yml` runs on a save to the side line: the quick round, the save's number, then a COPY of `public/` with the second address written into it (`--stamp`), uploaded with a login of its own from GitHub's locked settings: `AJ_FTP_SERVER`, `AJ_FTP_USERNAME`, `AJ_FTP_PASSWORD`, `AJ_FTP_FOLDER`. Until they are entered it uploads nothing and says so. If they are the same login and folder as the first address's, it stops: a copy that says another address must never land on the site itself. It then reads the copy at the second address. `.github/workflows/publish.yml`, the live site's own upload, is untouched.
- STEP 5, THE COPY CHECKED AT THE NEW ADDRESS (27 Dec 2026, save `31f0b39`, the first upload of the copy). The upload read "aj.qriousart.com has this save, and its scripts and styles match" and "The copy's sign-in answers". Then, read from a session's computer, NOT SIGNED IN, nothing sent that could change anything:
  - the front page at the new address carries the side line's save and says the new address; the front page at qriousart.com still carries `main`'s save `d710080` and its own address: THE LIVE SITE IS AS IT WAS;
  - the new address's scripts say `QA.ADDRESS` is the new address, not paused, not moved;
  - "is there a password, is anyone signed in, what is hidden" and "is a sketchbook login open" are answered THE SAME, to the letter, at both addresses: the copy reads the copied private folder;
  - `api/hidden.json` and `shelf/index.json` are the same at both; all 36 files of the 9 drawings on show (drawing, picture, small picture, sharp picture) are the same byte for byte, 23 MB;
  - a real drawing's share page at the new address is the old one's with only the address changed; a made-up one says "This drawing is no longer on show";
  - nothing private opens: the private folder, the two packed files, `shelf/retired/`, `shelf/` as a list, `.user.ini` all answer "not there" or "not allowed"; every signed-in question answers "signed-out"; no cookie is given to a visitor.
- NOT TRIED: signing in at the new address (a real password is Clive's and AJ's to type, on the site, never a session's); a real iPad or Safari; a big drawing saved there (which would show whether the new space's PHP settings match the old one's); a real message app's preview of the new address.
- FOUND: the new space's guard answers "too many at once" (429) when about fifteen files are asked for within a few seconds from one computer. Asked again slowly, every file came. The live site did not do this in the same test. Worth a look before leg 3, since a timeline asks for many pictures at once.
- WATCH OUT, UNTIL LEG 3: THE NEW ADDRESS IS A COPY FOR LOOKING AT. Leg 3 copies the last changes from the old address over it, so anything drawn, signed up or put on show at the new address before then may not be kept. Nobody should be given the new address yet.
- DECIDED FOR CLIVE, for him to overrule: the copy is tried FROM THE SIDE LINE first, so leg 1's code runs at the new address, on copied things, before it is on the live site. So leg 1's code does not have to be on `main` for leg 2 (the note above said it did): it has to be there before leg 3.
- TRIED on this computer: the quick round; the copy's stamping rehearsed in a scratch folder (the copy says the second address, not paused, not moved; `FIRST_SITE` stays the first address; the project's own files unchanged); `node tools/tests/move.js` 95 of 95. 


FOR LEG 3 TO KNOW
- The side line's code (legs 1 and 2) is NOT on `main`. It must be before the switch, because the old address needs "Move my things" and the paused and moved stops. That puts one new row in the live site's menu: Clive's yes first.
- NOT BUILT YET: the upload at the switch. `tools/site.json`'s `address` becomes the new one and `main`'s upload must then go to the new space's login (`AJ_FTP_...`), while the old space (`FTP_...`) gets a stamped copy, first "paused", then "moved". `.github/workflows/publish-second.yml` shows the way: a copy, stamped, a login of its own, and a stop if the two logins are the same.
- THE LAST CHANGES are copied the way leg 2 did it, by Clive's hands: the private folder and `shelf/` packed at the old space's top level (never in the web folder), unpacked in the new space, and `api/hidden.json`. Do it only once the old address is paused, so nothing changes half way. What is in the new space is the copy of 27 Dec 2026: it is replaced by the newer one.
- The new space's guard and many quick reads (FOUND, above): look at it before the switch.
- A session's computer can open both addresses now, to read them signed out.

### Leg 3 (27 Dec 2026, Clive: "Yes, move it"; one step at a time, waiting for Clive after each)
THE STEPS, in order. Each line says where it stands.
- STEP 0, GETTING READY (DONE 27 Dec 2026, on the side line `claude/zealous-pasteur-vg3zan`, NOTHING LIVE). The upload for the switch was not built in leg 2; it is now. Built, tried on this computer, and rehearsed by GitHub with the real logins WITHOUT uploading (a run for any line but `main` stops before the uploads). What was built is under "The upload for the switch" below.
- STEP 1, THE PAUSE (DONE 27 Dec 2026, 21:51 UTC, save `c7b60ed`; Clive: "Yes, she is saved and I'm ready, start the pause"; what the upload and a session read is in `STATUS.md`). One save to `main`. It carries legs 1 and 2 and step 0, with the setting saying: the site lives at the new address, the old address is "paused". The upload then sends the old address's space a stamped copy that says "paused" (every change refused, every page says the site is moving, drawings stay on the device, "Move my things" is in the menu), and sends the new address's space the site itself. It started when AJ was not drawing and her last drawing said "Saved".
- STEP 2, THE LAST CHANGES (DONE 27 Dec 2026 by Clive's hands; he then signed in at the new address and AJ's newest drawing "is there with strokes"; a session read both addresses signed out: the same answers, nothing private opens). FOUND AFTER THE PAUSE: the public list, the hidden list and all 36 files of the drawings on show are the same at both addresses byte for byte, so nothing public changed since 27 Dec and ONLY `qriousart-private` NEEDS COPYING; `shelf/` and `api/hidden.json` are left as they are at the new space. The private folder there now is set aside as `qriousart-private-27dec`, never deleted. Before step 3 someone signs in at the new address and looks that AJ's newest drawing is there. As first written: by Clive's hands at the host, as leg 2 did it. In the old space: pack `qriousart-private`, `shelf/` and `api/hidden.json` into one file at the top level, never inside the web folder. In the new space: SET ASIDE, never delete, what is there from 27 Dec (give each a new name outside the web folder), then unpack the new ones into place. A session then reads both addresses, signed out, and compares the lists and every public file byte for byte.
- STEP 3, THE FORWARDING (DONE 27 Dec 2026; what was read is in `STATUS.md`). One word in `tools/site.json`: `"old_mode": "paused"` becomes `"moved"`. One save to `main`. The old address then forwards share links and pages, and sends a device that still keeps things to "Move my things" first.
- STEP 4, THE LIST for Clive to check with AJ (given 27 Dec 2026): on each device she draws on, and from a home-screen icon if she uses one, open the old address, make the "Move my things" file if the page offers it, open it at the new address; sign in at the new address; look that My timeline, the newest drawing and the public timelines are right; draw a line, see "Saved", reload; send one share link by a message app, an old one and a new one.

THE UPLOAD FOR THE SWITCH (built in step 0)
- THE SETTING, `tools/site.json`, while a move is on: `"address"` (where the site lives, which the project's own files say), `"old"` (the address it moved from) and `"old_mode"` (`paused` or `moved`). `node tools/address.js --plan` prints the three. A setting that is half there stops the quick round. With `"old"` there, the quick round also fails on the OLD address typed by hand anywhere.
- THE RECIPE, `.github/workflows/publish.yml`, now serves both spaces. With a move on: `public/` (the site) goes to the space of `"address"`; a COPY stamped `--as <old> --mode <old_mode> --to <address>` goes to the space of `"old"`. The copy goes first, so a pause takes hold before anything else. Both are looked at before any upload (the copy must say the old address, the mode and where the site lives; `public/` must say neither paused nor moved).
- WHICH LOGIN OPENS WHICH SPACE IS ASKED, NOT ASSUMED. `.github/scripts/which-space.sh` reads the front page from the space each login opens and prints the address that page says it lives at. It only reads. The site goes to the login whose space serves `"address"`, the copy to the one whose space serves `"old"`. Logins entered the wrong way round still send each thing to the right address; the same login twice, two spaces saying one address, a space that cannot be read or a page that names no address all stop the run with nothing uploaded. Tried against eleven made-up cases with a pretend server.
- ONLY A SAVE TO `main` UPLOADS. A run for any other line does everything up to the uploads and stops: a rehearsal. The quick round fails if any upload step loses that gate, if an upload is not tied to the login its space was asked for, or if a second recipe appears.
- `publish-second.yml`, leg 2's recipe, is retired to `retired/`. The side line `claude/festive-lovelace-4j2oss` still holds its own copy of it: DO NOT SAVE TO THAT SIDE LINE AGAIN, or its older code is uploaded to the new address.
- The live reads at the end of the recipe now also read the old address: it must carry the save, say the mode on its pages, and refuse a change (one empty question, refused before the server looks at anything).

WHAT WAS TRIED IN STEP 0 (this computer, Chromium, PHP's own server, made-up drawings and passwords)
- `node tools/tests/pause.js` (NEW), 22 of 22: DRAWING STRAIGHT THROUGH THE PAUSE. The site as it was live on 26 Dec (save `d710080`, whose sign-in notes do not say an address) with a made-up AJ signed in and a drawing in her sketchbook; then the very copy the upload makes for the old address, paused, put over the same folder. The studio page left open from before keeps every stroke on the device and never says NOT SAVED; after a reload the page says the site is moving, she is still signed in to read, every stroke is there; more strokes are kept; the server's folder is the same byte for byte through the whole pause. Then the copy stamped "moved": the studio and the front page both lead to "Move my things", and the file holds the drawing with all seven strokes, the four drawn during the pause among them.
- `node tools/tests/move.js`, 95 of 95, with the project's own files now saying the new address (the test no longer leans on the project saying the first address: a copy stamped with `FIRST_SITE` stands for it).
- `bash tools/locker-test.sh`, 552 of 552. The quick round, with one new check.
- The recipe's copy-making and its looks, in a scratch folder: passed. The which-space guard: eleven cases.
- THE GUARD THAT ANSWERS "TOO MANY AT ONCE" (found in leg 2 at the new address). Tried in a test browser, signed out: one visit to the timeline or the front page at the new address is fine (every file and picture comes). Six pages opened inside about fifteen seconds, each with an empty browser memory, got one refusal (429). THE OLD ADDRESS DOES THE SAME, and sooner, under the same test. So it is the host's own guard at both addresses, not a fault of the new space or of the copy, and the move neither causes nor cures it. One person browsing with a normal browser memory asks for far less. It may be one cause of pages that "come up empty and need refreshing" (21 Dec 2026), and it would matter for a class of 30 behind one school connection. Clive's to raise with the host; not part of this run.
- NOT TRIED in step 0: a real iPad or Safari; a home-screen icon; signing in at the new address; the real upload to both spaces at once (the rehearsal stops before it). SINCE THEN the real upload ran twice (the pause, the forwarding) and Clive signed in at the new address; a real iPad, Safari, a home-screen icon and a real message app are still not tried.

PUTTING THE OLD SITE BACK ("the old site ready to put back")
- WHILE ONLY PAUSED (after step 1, before step 3), nothing at the old address has changed on its server and nobody has been given the new one. Change `tools/site.json` to `{"address": "<the first address>", "old": "<the new address>", "old_mode": "paused"}`, run `node tools/address.js --write`, run the quick round, save to `main`. The same recipe then sends the site back to the first address's space and a paused copy to the new one. A few minutes.
- AFTER STEP 3 the same change puts it back, with `"old_mode": "moved"` so the new address forwards to the old. BUT anything drawn, signed up or put on show at the new address since the switch lives only in the new space: STOP AND ASK CLIVE, then copy the private folder, `shelf/` and `api/hidden.json` back the way step 2 did it, the other way round, setting aside what is at the old space first, with the new address paused while it is done. People sign in once more, and what devices keep at the new address is carried back by "Move my things".
- Nothing is deleted at either address in any of this. The old space keeps its private folder, its `shelf/` and every file, as they were at the pause.

DECIDED FOR CLIVE in step 0, for him to overrule
1. The project's own files say the NEW address from the pause on, so step 3 is one word. During the pause the new address is already the site itself, but nobody is given it until step 2 is checked.
2. Which login opens which space is asked of the spaces, so the two logins in GitHub's locked settings can never send a thing to the wrong address, and putting back is the same recipe.
3. "Yes, move it" was taken as the yes for "Move my things" to appear in the old address's menu: the pause cannot be done without leg 1's code there.
4. The pause itself waits for one more word from Clive, because of AJ's drawing: strokes drawn at the old address after the pause stay on that device only, and reach the new address only by "Move my things".
5. A rehearsal run reads one page from each space with the real logins. It changes nothing.

FOR THE NEXT STEP TO KNOW
- The save for step 1 is the side line `claude/zealous-pasteur-vg3zan` joined onto `main` as it is (`main` has not moved since `d710080`; if it has, join `main` in first and run everything again).
- After step 1, read both addresses signed out: the old one says moving and refuses a change; the new one answers as before.
- SINCE STEP 3 ordinary saves to `main` go on as before the move: each sends the site to the new address's space and the forwarding copy to the old one's. THE SETTING STAYS AS IT IS (`old`, `old_mode: moved`) UNTIL CLIVE SAYS what the old address should do after the three months (27 March 2027 at the earliest). CLIVE SAID, 28 Dec 2026: `old_mode` is now "front", the main site (`docs/ideas/mainsite.md`, "As built"); `old` stays, the server's program there still says "moved", "Move my things" still opens there, and the word back to "moved" puts the forwarding back. Taking `old` out of the setting would stop the old address being sent anything, and it would go on forwarding with the last copy it was sent.
