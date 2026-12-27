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
7. "Move my things" is linked from My timeline's backup box and the header's menu. It is not on the front page.
8. A device with things kept at the old address always lands on "Move my things" there, even after its file is made: one more tap, "Go to the new address". That is on purpose: it never sends someone past their own drawings.

## Open, for Clive
- THE SITE'S OWN FILES ARE NEAR THEIR LIMIT (974 KB of 1000 KB before this run). If "Move my things" does not fit, the limit is Clive's number to raise.
- A HOME-SCREEN ICON ON AN IPAD keeps its own things, apart from Safari's. If AJ draws from an icon on her home screen, her file must be made from that icon. Leg 3's checklist asks.
- NOT BUILT, an idea only: carrying things across with no file, one tap, straight from the old address to the new one in the same browser. It can work because the two addresses share a name, but the file is also a safe copy, so the file comes first.
- AFTER THE THREE MONTHS: what the old address should do is not part of this run.

## As built
(Each leg writes here what it built and what it tried.)
