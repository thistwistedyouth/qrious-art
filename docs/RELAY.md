# The relays

Purpose: how a leg runs here, each run's legs, and the baton for each run | Read when: starting or carrying on a relay | Written: 8 Dec 2026

The method is `RELAY-KIT.md` in the clive-hub repo. This file holds only what is this project's own. A baton is the prompt Clive pastes into a fresh session to start a run.

## How a leg runs here
1. Read `CLAUDE.md`, `STATUS.md`, `DECISIONS.md`, the run's plan in `docs/ideas/`, and this file.
2. Do one leg. Before saving: `node tools/build-index.js`, `bash tools/check.sh`, and, if `public/api/aj.php` or `public/js/aj.js` changed, start `php -S 127.0.0.1:8791 -t public` and run `bash tools/locker-test.sh`.
3. Save once on the run's side line. Mark the leg DONE below, with the save's number.
4. Carry straight on to the next leg in the same session while there is room. If the session is running long, stop after a finished leg and give Clive the same baton to paste into a fresh one: it picks up at the first leg not marked DONE.
5. A leg stops the run only for: storing more than the plan's list; a check that fails twice; another session's half-done work in the same files; anything the plan marks STOP.
6. Every session ends with the report in `CLAUDE.md` ("Every session ends with").

## Run: `aj-public` (AJ chooses what is public)
The plan: `docs/ideas/aj-public.md`. Mode: SAFE. The side line: `aj-public`. Clive's standing yes: "Yes to all", 8 Dec 2026. It stops once, after leg 5, before anything goes live.

ALL FIVE LEGS ARE DONE AND IT IS LIVE (8 Dec 2026, Clive: "Yes, go live", save `1018277`). Both batons below are spent. What the live site answered is in `STATUS.md`.

| Leg | What | State |
|---|---|---|
| 0 | Catch up, make the branch | DONE 8 Dec 2026: `aj-public` made from `main` at `55d96a5`. No other session was part way through the same files |
| 1 | The contract: join the shelf, the switch `post` off, the server tests written first | DONE 8 Dec 2026, save `5fc2906` |
| 2 | The server: post, mark, take down, list | DONE 8 Dec 2026, save `17ad0a7`. 177 questions pass |
| 3 | My timeline: the two switches, the PUBLIC tag | DONE 8 Dec 2026, save `926f395` |
| 4 | What everyone sees: AJ's timeline, the front page, the list on the sign-in page | DONE 8 Dec 2026, save `44471b2` |
| 5 | The walk, the notes, one checklist, STOP for Clive's yes | DONE 8 Dec 2026, save `4caf48e`. Then live, save `1018277` |

### The baton
Paste this into a fresh session:

> QRIOUSART, the relay `aj-public`: AJ chooses what is public. Read `CLAUDE.md`, `STATUS.md`, `DECISIONS.md`, `docs/RELAY.md` and `docs/ideas/aj-public.md` first. Run the legs in order from the first one not marked DONE in `docs/RELAY.md`, on the side line `aj-public`, one save a leg, marking each DONE. It is a SAFE run and I have given the standing yes ("Yes to all", 8 Dec 2026) for what the plan lists as stored and for the rule it changes. Decide small things yourself and list them. Do not ask me anything until leg 5 is done, unless the plan says STOP. Nothing goes live: after leg 5, stop and ask me for "Yes, go live". Never handle a real password: use made-up test ones on this computer only.

### The baton for going live
Paste this into a fresh session, only when the answer is yes:

> QRIOUSART, `aj-public`: Yes, go live. Read `CLAUDE.md`, `STATUS.md`, `docs/RELAY.md` and `docs/ideas/aj-public.md` first. Do the step "GOING LIVE" in the plan and nothing more: set the switch `post` to on, join the side line `aj-public` onto `main`, watch the upload, read the live pages and the live refusals without signing in, and write it into `STATUS.md`. Never handle a real password.

## Run: `zoom` (infinite zoom)
The plan: `docs/ideas/infinite-zoom.md`. Its legs and how it runs are written in the plan itself. Mode: GO FAST (a plain page part). The side line: `zoom`. Clive's one-shot yes is in the plan.

ALL THE LEGS ARE DONE AND IT IS LIVE (8 Dec 2026, Clive: "Yes, go live", save `233c69b`). The baton below is spent. What the live site showed is in `STATUS.md`.

| Leg | What | State |
|---|---|---|
| 0 | Catch up, make the branch | DONE 8 Dec 2026: `zoom` made from `main` at `92f7149`. No other session was part way through the same files |
| (extra) | The blend tools, asked for in the same message | DONE 8 Dec 2026, save `7d2b1ba`. Live since 8 Dec 2026 (Clive: "Yes, blend live", save `f739efa`) |
| 1 | The contract: `deeper`, the rules, the switch, the tests | DONE 8 Dec 2026, save `5262694` |
| 2 | The studio | DONE 8 Dec 2026, save `7bedadc` |
| 3 and 4 | The replay, and the rest of the site | DONE 8 Dec 2026, save `9569e14` |
| 5 | The walk, the notes, go-live | DONE 8 Dec 2026, save `de93af6`. Then live, save `233c69b` |

### The baton for going live
Paste this into a fresh session, only when the answer is yes:

> QRIOUSART, `zoom`: Yes, go live. Read `CLAUDE.md`, `STATUS.md` and `docs/ideas/infinite-zoom.md` first. Join the side line `zoom` onto `main` and nothing more, watch the upload, look at the live studio and replay in a browser with a made-up drawing kept in that browser only, and write it into `STATUS.md`. (Add "and the blend tools too" to have the switch `blend` set to on first.)


## Run: `brushes` (eight more brushes, and blending with settings)
The plan: `docs/ideas/brushes.md`. Mode: GO FAST (a plain page part; nothing is sent anywhere, no server change). The side line: `claude/wizardly-goldberg-ukwq7i`. Clive, 20 Dec 2026: "Can you plan this and run it in one go."

ALL THE LEGS ARE DONE AND IT IS LIVE (20 Dec 2026, Clive: "Yes go live", save `a08b370`). The baton below is spent.

| Leg | What | State |
|---|---|---|
| 0 | Catch up | DONE 20 Dec 2026: the side line was level with `main` at `dab7c4b` |
| 1 | The contract: eight tool names, `bs`, `bh`, `bk`, the switches `brushes` and `blendset` | DONE 20 Dec 2026 |
| 2 | The engine: the eight brushes | DONE 20 Dec 2026 |
| 3 | The engine: the blend settings, and the rub that keeps colours true | DONE 20 Dec 2026 |
| 4 | The studio: the Brushes tile and tray, Strength, Hardness, Keep edges, sounds | DONE 20 Dec 2026 |
| 5 | The walk, the notes, STOP for Clive's yes | DONE 20 Dec 2026. What was tried is in `STATUS.md`. Then live, save `a08b370` |

### The baton for going live
Paste this into a fresh session, only when the answer is yes:

> QRIOUSART, `brushes`: Yes, go live. Read `CLAUDE.md`, `STATUS.md` and `docs/ideas/brushes.md` first. Join the side line `claude/wizardly-goldberg-ukwq7i` onto `main` and nothing more, watch the upload, and write it into `STATUS.md`.


## Run: `handy` (six handy tools for the studio)
The plan: `docs/ideas/handy.md`. Mode: GO FAST (plain page parts; nothing is sent anywhere, no server change). The side line: `claude/wizardly-goldberg-ukwq7i`. Clive, 20 Dec 2026: "Run the handy tools relay please."

ALL THE LEGS ARE DONE AND IT IS LIVE (20 Dec 2026, Clive: "Go live please", save `d5966ee`). The baton below is spent.

| Leg | What | State |
|---|---|---|
| 0 | Catch up | DONE 20 Dec 2026: the side line was level with `main` at `fa5b902` |
| 1 | The contract: `a`, `in`, the tool `drip`, the step `fade`, `from` on `layer+`, `locks`, and the switches `strength`, `drip`, `layerplus`, `inside`, `pick`, `taps` | DONE 20 Dec 2026 |
| 2 | The engine: brush strength, the drip brush | DONE 20 Dec 2026 |
| 3 | The engine: a layer's strength, copying a layer, colour inside only | DONE 20 Dec 2026 |
| 4 | The studio: the sliders, the layer controls, Pick up and its ring, the finger taps | DONE 20 Dec 2026 |
| 5 | The walk, the notes, STOP for Clive's yes | DONE 20 Dec 2026. What was tried is in `STATUS.md`. Then live, save `d5966ee` |

### The baton for going live
Paste this into a fresh session, only when the answer is yes:

> QRIOUSART, `handy`: Yes, go live. Read `CLAUDE.md`, `STATUS.md` and `docs/ideas/handy.md` first. Join the side line `claude/wizardly-goldberg-ukwq7i` onto `main` and nothing more, watch the upload, and write it into `STATUS.md`.

## Run: `eyes` (a circle tool and a round mirror, for drawing eyes)
The plan: `docs/ideas/eyes.md`. Mode: GO FAST (plain page parts; nothing is sent anywhere, no server change). The side line: `side/eyes`. Clive, 20 Dec 2026: "Can you make a one stop relay for the air brush job and 1 and 2".

NOT STARTED. The extras built are only the ones Clive names in his baton.

| Leg | What | State |
|---|---|---|
| 0 | The smaller airbrush (2 to 300) | DONE 20 Dec 2026, saved straight to `main` |
| 1 | Catch up: make `side/eyes` from `main` | |
| 2 | The contract: `sh` and `rm` on a stroke, any format the chosen extras need, and their switches | |
| 3 | The engine: the circle stroke, the round mirror, the chosen extras that draw | |
| 4 | The studio: the Circle tile, the Round button and its middle, the chosen extras' controls | |
| 5 | The walk (old drawings the same to the dot, new ones replay exact, each switch off), the notes, STOP for Clive's yes | |

### The baton
Paste this into a fresh session. Change the numbers after "Extras" to the ones wanted from the list of ten in the plan, or write "none":

> QRIOUSART, `eyes`: Run the eyes relay in one go. Extras: 2, 4, 6, 8. Read `CLAUDE.md`, `STATUS.md`, `DECISIONS.md`, `docs/ideas/eyes.md` and `docs/RELAY.md` first, then run the legs in `docs/RELAY.md` on the side line `side/eyes`, and stop at leg 5 for my yes.

### The baton for going live
Paste this into a fresh session, only when the answer is yes:

> QRIOUSART, `eyes`: Yes, go live. Read `CLAUDE.md`, `STATUS.md` and `docs/ideas/eyes.md` first. Join the side line `side/eyes` onto `main` and nothing more, watch the upload, and write it into `STATUS.md`.

## Run: `shape` (merge down, then move, resize, turn and flip, then warp)
The plan: `docs/ideas/shape.md`. Mode: GO FAST (plain page parts; nothing is sent anywhere, no server change). The side line: `claude/wizardly-goldberg-ukwq7i`. Clive, 20 Dec 2026: "the merge down and move resize turn and flip a then warp as a one stop relay".

ALL THE LEGS ARE DONE AND IT IS LIVE (20 Dec 2026, Clive: "Go live."). The baton below is spent.

| Leg | What | State |
|---|---|---|
| 1 | The contract (the top of `public/js/engine.js`) and the switches `merge`, `shape`, `warp` | DONE |
| 2 | The engine: the steps, undo of each, quick open, the warp sums, the preview | DONE |
| 3 | The studio: three buttons in Layers, the bar, the frame and its handles, the pointer rules | DONE |
| 4 | The walk (old drawings the same to the dot, new ones the same every way, each switch off, fingers, speed) | DONE |
| 5 | The notes, STOP for Clive's yes | DONE, and live |

### The baton for going live
Paste this into a fresh session, only when the answer is yes:

> QRIOUSART, `shape`: Yes, go live. Read `CLAUDE.md`, `STATUS.md` and `docs/ideas/shape.md` first. Join the side line `claude/wizardly-goldberg-ukwq7i` onto `main` and nothing more (if `main` has moved, join `main` into the side line first and run `node tools/build-index.js` and `bash tools/check.sh`), watch the upload, and write it into `STATUS.md`.

## Run: `newhome` (AJ's site moves from qriousart.com to aj.qriousart.com)
The plan: `docs/ideas/newhome.md`. Mode: SAFE (it touches the sign-in's two files, and a mistake could put drawings out of reach). The side line: `claude/festive-lovelace-4j2oss`. Clive, 27 Dec 2026: "move AJ's site from qriousart.com to aj.qriousart.com. A copy and a change of address, no new features." It stops after every leg, and each of legs 2 and 3 starts only on his words.

SINCE 27 Dec 2026 (leg 3) THE SITE LIVES AT AJ.QRIOUSART.COM, qriousart.com forwards to it, and all three legs are on `main`: `STATUS.md` says what was read. A COPY of the site, from the side line, is at aj.qriousart.com for looking at only: leg 3 copies over it. Delete nothing. If something could lose a drawing, stop and ask. What each leg built and tried is in the plan, under "As built".

| Leg | What | State |
|---|---|---|
| 1 | Build and test on the side line: (a) the "Move my things" file and page (switch `move`), (b) the address through one setting (`tools/site.json`, `tools/address.js`), (c) forwarding of old shared links, replays and invitations, (d) a sign-in at one address never works at the other. Made-up drawings and passwords, the full tests. STOP and show Clive | DONE, 27 Dec 2026, on the side line, NOT live. Waiting for Clive |
| 2 | THE COPY, only on Clive's "Yes, copy it". One step at a time: a backup of the server's files, the private folder among them, tested; the copy to the new hosting; where its upload login goes in GitHub's locked settings; the copy checked at the new address while qriousart.com carries on. STOP and show Clive | DONE, 27 Dec 2026 (Clive: "Yes, copy it"), save `31f0b39` on the side line. The backup is tested and on Clive's computer; the server's own things are in the new space; the copy is up at aj.qriousart.com from the side line (`.github/workflows/publish-second.yml`) and was read there, signed out, beside the live site, which is as it was. NOT live: `main` is untouched. Waiting for Clive |
| 3 | THE SWITCH, only on Clive's "Yes, move it". Pause saving at the old address, copy the last changes, turn on the forwarding, a short list to check with AJ. "Move my things" stays at the old address for three months and the old site stays ready to put back | STARTED 27 Dec 2026 (Clive: "Yes, move it"), on the side line `claude/zealous-pasteur-vg3zan`, one step at a time. STEP 0, getting ready: DONE (the upload for the switch built, tried and rehearsed without uploading). STEP 1, the pause: DONE 27 Dec 2026, save `c7b60ed` on `main` (Clive: "start the pause"); the old address says moving and refuses every change, the new address is the site. STEP 2, the last changes (the private folder only: what was on show was already the same at both): DONE 27 Dec 2026 by Clive's hands; AJ's newest drawing "is there with strokes" at the new address. STEP 3, the forwarding: DONE 27 Dec 2026, one word in `tools/site.json`, joined onto `main`. STEP 4, the list to check with AJ: given to Clive. THE SITE LIVES AT THE NEW ADDRESS. "Move my things" stays at the old address until at least 27 March 2027. The steps, and how to put the old site back, are in the plan under "Leg 3" |

### The baton for leg 2
Paste this into a fresh session, only when the answer is yes:

> QRIOUSART, `newhome`: Yes, copy it. Read `CLAUDE.md`, `STATUS.md`, `DECISIONS.md`, `docs/RELAY.md` and `docs/ideas/newhome.md` first. Do leg 2 and nothing more, on the side line `claude/festive-lovelace-4j2oss`: walk me through it one step at a time, and wait for me after each step. A backup of the server's files, the private folder among them, and a test that it opens; the copy to the new hosting; where its upload login goes in GitHub's locked settings; then check the copy at the new address while qriousart.com carries on. Never ask me for a password in the chat. Delete nothing. This repo is public: write nothing in it about prices, companies or plans to sell. STOP and show me.

### The baton for leg 3
Paste this into a fresh session, only when the answer is yes:

> QRIOUSART, `newhome`: Yes, move it. Read `CLAUDE.md`, `STATUS.md`, `DECISIONS.md`, `docs/RELAY.md` and `docs/ideas/newhome.md` first. Do leg 3 and nothing more, one step at a time, waiting for me after each: pause saving at the old address, copy the last changes, turn on the forwarding, and give me a short list to check with AJ. Keep the "Move my things" page at the old address for three months and the old site ready to put back. Never ask me for a password in the chat. Delete nothing. If something could lose a drawing, stop and ask.

### The baton for carrying on leg 3
Paste this into a fresh session if the one doing leg 3 has ended part way:

> QRIOUSART, `newhome`: carry on leg 3 from the first step not marked DONE. Read `CLAUDE.md`, `STATUS.md`, `DECISIONS.md`, `docs/RELAY.md` and `docs/ideas/newhome.md` ("Leg 3") first. One step at a time, waiting for me after each. The side line is `claude/zealous-pasteur-vg3zan`. Never ask me for a password in the chat. Delete nothing. If something could lose a drawing, stop and ask.

## Run: `mainsite` (what qriousart.com becomes now that AJ's site lives at aj.qriousart.com)
The plan: `docs/ideas/mainsite.md`. Clive chose one site with accounts (27 Dec 2026). Whatever the leg: read `docs/ideas/newhome.md`, "Leg 3", before touching `tools/site.json`, the upload or `main`.
- Leg 1, the front door and a test studio, no accounts, no money, with AJ's studio made "AJ and her friends only" from the same moment: BUILT ON THE SIDE LINE `claude/youthful-ride-i7aft2` 28 Dec 2026, and LIVE SINCE 28 Dec 2026 (Clive: "Yes, go live with leg 1, as a one shot relay", save `6384999`), by the one shot relay below, whose baton is spent. Holds: quick round rules 3b and 3c, `node tools/tests/front.js`, `node tools/tests/friendsonly.js`.
- Leg 2, the small print (the main site's own rules, who runs it, the privacy words and the terms): LIVE SINCE 28 Dec 2026 (Clive: "Yes, go live", save `c478c8d`), the switch `smallprint` on, and the main site's own rules agreed and in `CLAUDE.md`. What is there: `docs/ideas/mainsite.md`, "Leg 2 as drafted". The baton below ("Going live with leg 2") is spent: it was done in the session that drafted it. Leg 3, free accounts with an email address (SAFE): PLANNED AND AGREED 28 Dec 2026, a one shot relay of its own, `accounts`, at the foot of this file; not built. Leg 4, membership through Stripe (SAFE): not started. Leg 5, sharing by private link with a report line and written safety checks: not started. Beside them: AJ's studio for AJ and her friends only.

### Going live with leg 1: a one shot relay (Clive, 28 Dec 2026: "Can we make it as a one stop relay and activate it in the next prompt?")
ALL FIVE LEGS ARE DONE AND IT IS LIVE (28 Dec 2026, save `6384999`). The baton below is spent. What both addresses answered is in `STATUS.md`.

ONE WORD SWITCHES BOTH THINGS ON: `"old_mode": "front"` in `tools/site.json` makes the first address the main site, and `node tools/address.js --write` then writes the main site's address into AJ's site (`QA.MAIN`), which is what makes her studio "AJ and her friends only". The baton is Clive's yes to all of it: the legs run without stopping, but for the STOPs named here. Mode: SAFE in what it checks (a save to `main` and the old address's space), nothing new that stores anything. The whole of it was rehearsed on 28 Dec 2026 in a scratch copy with the word changed: the quick round, the upload's recipe for both copies, `front.js` 49, `friendsonly.js` 21, `move.js` 95, `pause.js` 22, `stepsave.js` 22, all passing.

| Leg | What | State |
|---|---|---|
| G0 | Catch up. Fetch `main` and the side line `claude/youthful-ride-i7aft2`. If `main` has saves the side line lacks, join them into the side line. Read `docs/ideas/newhome.md` "Leg 3" and `docs/ideas/mainsite.md` "As built". STOP if another session's half-done work is in the same files, or if `main` no longer says "moved" | DONE 28 Dec 2026: `main` was at `ca55ff9` and held no save the side line lacked; its setting said "moved"; no other line had moved |
| G1 | The word. In `tools/site.json`: `"old_mode": "moved"` to `"old_mode": "front"`. Then `node tools/address.js --write`, `node tools/build-index.js`, `bash tools/check.sh`, `node tools/tests/front.js`, `node tools/tests/friendsonly.js`, `node tools/tests/pause.js`, and with PHP's own server `bash tools/locker-test.sh` and `node tools/tests/move.js`. Before G2, read and note down what is live now: how many pieces AJ's public list holds (`shelf/index.json` at her address). One save on the side line. STOP if a check fails twice | DONE 28 Dec 2026: the word is "front"; the quick round passes; `front.js` 49, `friendsonly.js` 21, `pause.js` 22, `locker-test.sh` 552, `move.js` 95, all passing; the upload's recipe for both copies rehearsed in a scratch folder. LIVE BEFORE THE SAVE: AJ's public list held 9 pieces, both front pages carried save `ca55ff9` |
| G2 | Live. Join the side line onto `main` and send it (the baton is the permission for this one save to `main`). Watch the upload to its end. If it stops BEFORE uploading, nothing changed at either address: say why and STOP. | DONE 28 Dec 2026, 04:04 UTC: save `6384999` joined onto `main`, a plain join. The upload ran to its end, every step passing: the front copy to the first login's space, the site to the new login's space |
| G3 | Read both addresses, slowly (the host's guard turns quick reads away with 429). AT THE FIRST ADDRESS: the front page carries this save's number and asks for `js/front.js`; its first script says "front" and where AJ's site lives; the Dog's drawing file, its picture and the styles are there; a change sent to the server's program is refused with "moved"; a share link is forwarded to AJ's address. AT AJ'S ADDRESS: the front page carries this save's number; its first script says the main site's address in `QA.MAIN` and is not paused or moved; the server's program answers; her public list holds as many pieces as before. | DONE 28 Dec 2026: every line read as written here, by plain reads and in a test browser (a pretend phone at the first address, a computer at AJ's). Her public list holds 9 pieces, the same file byte for byte as before. Nothing needed putting right |
| G4 | The notes: this table, `STATUS.md`, `DECISIONS.md`, `docs/ideas/mainsite.md`, and "LIVE since" in `CLAUDE.md`'s rule THE MAIN SITE. One save to the side line and `main` (notes only). Then the report in `CLAUDE.md`, with what Clive should look at on a real phone. | DONE 28 Dec 2026 |

PUTTING IT BACK, if G3 finds either address wrong and it cannot be put right in one small save: the word back to `"moved"`, `node tools/address.js --write`, both rounds, a save to `main`, read both addresses again, and tell Clive plainly. Nothing is deleted by going live or by putting it back: the first address's private folder and its `shelf/` are never touched by an upload.

### The baton for going live with leg 1
Before pasting: make sure the mailbox `info@` at the main address receives post (the front door's footer gives it). Paste this into a fresh session, only when the answer is yes:

> QRIOUSART, `mainsite`: Yes, go live with leg 1, as a one shot relay. Read `CLAUDE.md`, `STATUS.md`, `DECISIONS.md`, `docs/RELAY.md` and `docs/ideas/mainsite.md` first, and `docs/ideas/newhome.md` "Leg 3". The work is on the side line `claude/youthful-ride-i7aft2`. Run legs G0 to G4 of "Going live with leg 1" in `docs/RELAY.md` in order, without stopping to ask, but for the STOPs written there. This is my yes to: changing the one word in `tools/site.json` to "front", AJ's studio becoming "AJ and her friends only" from the same save, and one save to `main` (and a second for the notes). The info@ mailbox exists. If either address is wrong afterwards and one small save cannot put it right, put it back as the relay says and tell me. End with the report, and say what I should look at on my phone.

To go live WITHOUT making AJ's studio friends only, add to the baton: "Set the switch `friendsonly` to off first."

### Going live with leg 2, the small print (DONE 28 Dec 2026, the baton is spent)
Only when Clive has read the page and has the blanks to hand. Paste this into a fresh session, with the blanks filled in after "The details":

> QRIOUSART, `mainsite`: Yes, go live with leg 2, the small print. Read `CLAUDE.md`, `STATUS.md`, `DECISIONS.md`, `docs/RELAY.md`, `docs/ideas/mainsite.md` ("Leg 2 as drafted") and `docs/ideas/newhome.md` "Leg 3" first. The work is on the side line `claude/youthful-ride-i7aft2`. Do the steps under "TO GO LIVE" there, in order, and nothing more. The details for the page: the company's registered name, where it is registered, its number and its registered office are [ ]; its ICO number is [ ]; the hosting company keeps its computers in [ ] and keeps the record of visits for [ ]. I agree the main site's rules in `docs/ideas/main-rules.md` [or: not yet]. End with the report, and say what I should look at on my phone.

## Run: `accounts` (the main site, leg 3: free accounts with an email address)
The plan and THE CONTRACT: `docs/ideas/mainsite.md`, its last section. Mode: SAFE. The side line: `claude/determined-thompson-thhupj`. Clive, 28 Dec 2026: "yes to the rest. Can we make a one stop relay for these legs." The baton is his yes to what the contract lists as kept and to the one line of `CLAUDE.md` it changes. IT STOPS ONCE, after leg A5, before anything goes live. A BIG run: it will most likely take more than one session; the same baton picks up at the first leg not marked DONE.

STARTED 28 Dec 2026 (the baton pasted by Clive). Both switches, `accounts` and `joinopen`, stay OFF through every leg, and the side line is never joined onto `main` by this baton.

| Leg | What | State |
|---|---|---|
| A0 | Catch up. Fetch `main` and the side line. If `main` has saves the side line lacks, join them into the side line, then `node tools/build-index.js` and `bash tools/check.sh`. Read `docs/ideas/newhome.md` "Leg 3" and `docs/ideas/mainsite.md` "As built" and its last section. STOP if another session's half-done work is in the same files, or if `tools/site.json` no longer says "front" | DONE 28 Dec 2026: `main` was at `4e4b9f8` and held no save the side line lacked (the side line was at `cb7ad4e`, two saves of notes ahead); the setting says "front"; no other line had moved since; the list of pieces had nothing to change and the quick round passed (96 lines) |
| A1 | The contract, words and tests first. The two switches, off. The small print's new words in `main/smallprint.html` (the date is set on the day it goes live). The rule's new wording in `CLAUDE.md`, marked not live. The server's new round of questions written before the server answers them: `tools/accounts-test.sh`, made-up people only. The quick round's new lines: the two numbers, the old folder never opened in the state "front", every `acct` question refused where the site lives, a letter written to a folder only on PHP's own server | DONE 28 Dec 2026 (leg A0 was save `7c6bc54`). The switches are in and off; the small print holds both wordings and the switch shows the true one; the rule's new wording is in `CLAUDE.md`, marked not live; `tools/accounts-test.sh` is written and fails where it should (56 pass, 192 fail: the server is leg A2); the quick round's rule 3d was broken on purpose eight ways and caught each. `locker-test.sh` 552, unchanged; `front.js` 57, `friendsonly.js` 21, `pause.js` 22, `move.js` 95. What is there: `docs/ideas/mainsite.md`, "Leg 3 as built" |
| A2 | The server: the state "front" and the new private folder; sign up, the code, sign in and out, forgot, a new password, a new address, the sketchbook's name, close; the limits and the ceiling; the locker's drawing questions answering for an account, three kept and three in the bin. `bash tools/locker-test.sh` still 552, unchanged; `tools/accounts-test.sh` passing. `tools/address.js` and the upload's recipe give the state "front" only with `accounts` on, rehearsed in a scratch folder | DONE 28 Dec 2026 (leg A1 was save `71704da`). The server answers the twelve `acct` questions and the locker's eight drawing questions for an account, in the state "front" only, in the new private folder only. `bash tools/accounts-test.sh` 258 of 258 (ten tests more than A1 wrote: a hole found while building, a sign-up taken over by a stranger's later sign-up, is closed: a code works only with the password of its own sign-up). `bash tools/locker-test.sh` 552, unchanged. The quick round's rule 3d grew and was broken on purpose nine more ways, each caught; two held counts changed with the new code (listed in the plan). The recipe was rehearsed with the switch off ("moved") and on ("front"). `front.js` 57, `friendsonly.js` 21, `pause.js` 22, `move.js` 95. What is there: `docs/ideas/mainsite.md`, "A2, the server" |
| A3 | The post: the five letters' words, the sender made from the site's address, the guards on an address, the folder that stands in for sending on a session's computer. The upload's last read of the first address taught the state "front" | DONE 28 Dec 2026 (leg A2 was save `d5a703d`). The five letters are final, words only, lines kept short, from the info address made from the site's address; the guards hold; on PHP's own server a letter is written into a folder and never sent. The upload's last read knows the state. `bash tools/accounts-test.sh` 264 of 264; the quick round's new holds were broken on purpose five ways, each caught; `bash tools/locker-test.sh` 552, unchanged. NOT TRIED, and it cannot be from a session: whether the real server's post delivers. What is there: `docs/ideas/mainsite.md`, "A3, the post" |
| A4 | The pages: `main/account.html`; the front door's two buttons behind `joinopen`; the Sign in button at the main site; My timeline signed in; choosing up to three of the device's drawings; the notice at three; "Tell me when memberships open". `node tools/tests/accounts.js`, new and kept; `front.js`, `friendsonly.js`, `pause.js`, `move.js`, `stepsave.js`, `stepsend.js`, `class30.js` passing with the switches off and on | DONE 28 Dec 2026 (leg A3 was save `bc6475d`). `main/account.html` and its script; the sign-in script asks only the account's own questions at the main site, and nothing with the switch off; My timeline, the studio and the menu signed in; choosing; the notice at three; the front door's two buttons. `node tools/tests/accounts.js` 108 of 108; every kept test the same with the switches off and on (front 57, friendsonly 21, pause 22, move 95, stepsave 22, stepsend 27, class30 8, locker-test 552, accounts-test 264); the new holds broken 18 ways, each caught. Running with the switches on found three holds that would have stopped the go-live save, now mended. What was decided: `docs/ideas/mainsite.md`, "Decided by the builder", 15 to 25 |
| A5 | The walk, with made-up people, on PHP's own server, as a phone and as a computer: sign up with a drawing kept on the device, the code, a second device, forgot, change, close, the ceiling, the limits, a robot's sign-up, each switch off. The notes (`STATUS.md`, `DECISIONS.md`, the plan's "As built", this table). For Clive, in the chat: the small print's new words, the five letters word for word, the risk check's new part as a file (never in the project), and a short list to try. STOP for his "Yes, go live" | DONE 28 Dec 2026 (leg A4 was save `1aefc21`). The walk is the kept test, grown: `node tools/tests/accounts.js` 125 of 125, as a computer and as a pretend phone (a whole sign-up by touch with a drawing kept on the phone, the code, choosing, a second device, getting back in, the changes, closing, the limits as the page says them, the ceiling of 300, a robot's sign-up, each switch off), with pictures of the screen looked at. Found on the walk and mended: four sentences on the front door that would not be true once its buttons are on now have both wordings, and the sentence for one drawing on the account page. Every kept test again with the switches off and on. The notes. Given to Clive in the chat: the small print's new words and the five letters word for word, the risk check's new part as a file (not in the project), and a short list to try. STOPPED for his "Yes, go live" |

A LEG STOPS THE RUN ONLY FOR: keeping more than the contract's list; an answer of AJ's address that would have to change (one of the 552); a check that fails twice; another session's half-done work in the same files; needing a password, a key or a real mailbox. Small things are decided by the session and listed for Clive.

### The baton
Paste this into a fresh session. If a session ends part way, paste the same words into the next one:

> QRIOUSART, the relay `accounts`: the main site, leg 3, free accounts with an email address. Read `CLAUDE.md`, `STATUS.md`, `DECISIONS.md`, `docs/RELAY.md` and `docs/ideas/mainsite.md` first, and `docs/ideas/newhome.md` "Leg 3". The plan, the contract and the legs are on the side line `claude/determined-thompson-thhupj`: fetch it, work on it and save to it; that is my permission to send saves to that line. Run legs A0 to A5 of the run `accounts` in `docs/RELAY.md` in order, from the first not marked DONE, one save a leg, marking each DONE, without stopping to ask, but for the STOPs written there. It is a SAFE run. This is my yes to what the contract lists as kept, to the main site's new private folder, and to the new wording of the rule in `CLAUDE.md`. Decide small things yourself and list them. Both switches stay off and nothing goes to `main`: after leg A5, stop and ask me for "Yes, go live". Never handle a real password or a real email address: made-up ones on this computer only.

### Going live with `accounts`, in two steps (only after A5, only on Clive's words)
BEFORE THE FIRST STEP, Clive: does the hosting keep daily backups of the whole space, the private folders among them? And has he read the small print's new words and the five letters?

| Leg | What | State |
|---|---|---|
| L0 | Catch up, as A0. Note what is live: how many pieces AJ's public list holds, and the save both front pages carry | DONE 28 Dec 2026 (Clive: "Yes, go live and advise what I need to test in order", taken as step one only). `main` had nothing the side line lacked. Both front pages carried save `4e4b9f8`. AJ's public list: 9 pieces, 2 timelines; it and the hidden list were kept as read, to compare byte for byte afterwards. The first address refused an account question as "moved" and had no account page; AJ's address answered it "unknown" |
| L1 | LIVE, BUT NOT POINTED AT. The date, in its two places (`main/smallprint.html`: the `datetime` and the words beside it; `ACCT_PRINT` in `public/api/aj.php`; the quick round refuses the switch until both are set); the switch `accounts` on, `joinopen` still off; "LIVE since" in `CLAUDE.md`; every round and test; the upload's recipe for both copies rehearsed; join the side line onto `main`; watch the upload to its end. Then read both addresses slowly, signed out. THE FIRST ADDRESS: this save; the program says "front"; a question of AJ's is refused; a share link is forwarded; the account page opens; the front door has no button to it. AJ'S ADDRESS: this save; an `acct` question is refused; her public list as before, byte for byte. What internet address the program sees (watch out 3 in the contract). STOP: Clive makes the first real account himself, on his own device with his own address, and says where the code landed (inbox or spam) in Gmail and in one other kind of mailbox. A session never types a real address or password | DONE 28 Dec 2026, 13:26 UTC, save `a962db3` joined onto `main` (Clive: "Yes, go live and advise what I need to test in order"). The date is 28 December 2026 in both places. Every round and test with the project exactly as saved: the quick round; `accounts-test.sh` 264; `accounts.js` 125; `front.js` 57; `friendsonly.js` 21; `pause.js` 22; `locker-test.sh` 552; `move.js` 95; `stepsave.js` 22; `stepsend.js` 27; `class30.js` 8. The recipe rehearsed in a scratch copy. The upload ran to its end with no fault; what it read and what a session then read at both addresses is in `STATUS.md`: all as this row asks, AJ's public list the same byte for byte. NOT FOUND OUT: what internet address the program sees. STOPPED: Clive makes the first real account himself |
| L2 | THE BUTTONS, only on his "the code arrived": the switch `joinopen` on, a save to `main`, both addresses read again, the notes | DONE 28 Dec 2026 (Clive, after making the first account himself and trying it: "Yes turn the buttons on, code landed in inbox, Gmail"). The switch `joinopen` on. With the project exactly as saved: the quick round; `front.js` 57; `accounts.js` 136; `accounts-test.sh` 264; `friendsonly.js` 21; `pause.js` 22; `toolside.js` 12; `locker-test.sh` 552; `move.js` 95. What both addresses answered afterwards is in `STATUS.md` |

PUTTING IT BACK: `joinopen` off hides the buttons; `accounts` off makes the first address's program say "moved" again. Then `node tools/address.js --write`, both rounds, a save to `main`, both addresses read. Nothing is deleted either way: the accounts made stay in the main site's private folder, unopened, until the switch is on again.

### The baton for going live with `accounts`
Paste this into a fresh session, only when the answer is yes:

> QRIOUSART, `accounts`: Yes, go live, step one. Read `CLAUDE.md`, `STATUS.md`, `DECISIONS.md`, `docs/RELAY.md` and `docs/ideas/mainsite.md` first, and `docs/ideas/newhome.md` "Leg 3". The work is on the side line `claude/determined-thompson-thhupj`. Run legs L0 and L1 of "Going live with `accounts`" and nothing more: the switch `accounts` on, `joinopen` off, one save to `main`. The hosting's backups: [ ]. I have read the small print's new words and the five letters. Then stop and tell me how to make the first account myself. If either address is wrong afterwards and one small save cannot put it right, put it back as the relay says and tell me.

And for the second step, in the same session or a fresh one: "QRIOUSART, `accounts`: the code arrived [in the inbox / in spam]. Run leg L2." (If it landed in spam, the session stops and talks through the mend first.)

## Run: `paying` (the main site, leg 4: memberships through Stripe, and the family account). AGREED BY CLIVE 28 Dec 2026, STARTED THE SAME DAY (the baton pasted by Clive)
The plan and THE CONTRACT: `docs/ideas/paying.md`. Mode: SAFE. The side line: `claude/practical-feynman-aiv0g8`. Clive, 28 Dec 2026: "can we just combine the remaining legs into a one stop relay what are the stop points that we could sort now to go fast and let me check at the end?", then two relays agreed, this one first. IT STOPS ONCE, after leg P6, before anything goes live. A BIG run: most likely more than one session; the same baton picks up at the first leg not marked DONE. CLIVE ANSWERED THE PLAN'S SEVEN QUESTIONS ON 28 Dec 2026 ("Yes to all seven"), so the baton may be pasted. The run `accounts`, above, is not touched by any of this.

Both switches, `paying` and `payopen`, stay OFF through every leg, and the side line is never joined onto `main` by this baton.

| Leg | What | State |
|---|---|---|
| P0 | Catch up. Fetch `main` and the side line. If `main` has saves the side line lacks, join them into the side line, then `node tools/build-index.js` and `bash tools/check.sh`. Read `docs/ideas/newhome.md` "Leg 3", `docs/ideas/mainsite.md` "As built" and "Leg 3 as built", and `docs/ideas/paying.md`. STOP if another session's half-done work is in the same files, if `tools/site.json` no longer says "front", or if the plan's seven questions are not answered | DONE 28 Dec 2026: `main` was at `82aa7ff` and held no save the side line lacked (the side line was at `f003ed7`, six saves of notes ahead); the setting says "front"; the seven questions are answered ("Yes to all seven"); no other line had moved since 8 Dec; the list of pieces had nothing to change and the quick round passed (99 lines). Run on Clive's own computer (Windows): this working folder was given plain line endings first, as the tests were written for |
| P1 | The contract, words and tests first. The two switches, off. The small print's new words in `main/smallprint.html`, both wordings, the date set on the day it goes live. The new wording of rules 1 and 2 in `CLAUDE.md` and `docs/ideas/main-rules.md`, marked not live. The server's new round written before the server answers it: `tools/paying-test.sh`, made-up people and a pretend Stripe. The quick round's new lines: the three numbers; every `pay` and `fam` question refused where the site lives; nothing shaped like a Stripe key in the project; Stripe's message the only question from outside a browser | DONE 28 Dec 2026 (it builds on `63ff1dc`, leg P0): both switches in and off; the small print holds both wordings, its date for paying not set and the quick round holding `paying` off until it is; rules 1 and 2 reworded, marked not live; `bash tools/paying-test.sh` written with a pretend Stripe (`tools/tests/pretend-stripe.js`), 320 lines, 83 passing and 237 failing as they should before the server answers; the quick round's rule 3e, broken on purpose 22 ways and caught each time. `bash tools/accounts-test.sh` 264 of 264, `bash tools/locker-test.sh` 552 of 552, the quick round passes. What was decided: `docs/ideas/paying.md`, "Decided by the builder" |
| P2 | The server, paying: the key file read in one place and paying shut without it; a payment started; Stripe's message checked, matched by our own reference, safe to get twice and out of order; a membership on, renewing, stopped, ended, given back; "Manage my membership"; 500 drawings for a member; the founding count. `bash tools/locker-test.sh` still 552; `bash tools/accounts-test.sh` the same but for the changes the contract names | DONE 28 Dec 2026 (it builds on `cdae7c9`, leg P1): the server answers `pay`, `pay-start`, `pay-manage` and Stripe's message `pay-hook`, all in one marked part of the one program, and only in a copy for the main site with the switches `accounts` and `paying` both on (`tools/address.js` tells it so; the project says false). The key file is read in one function and paying is shut without it. Tried: `bash tools/paying-test.sh` 179 passing and 132 failing, every line of the paying part passing (126) but for ten that ask the family's questions; all that fails is the family (leg P3) and the letters and daily work (leg P4), and closing an account that has a membership is written and held but its lines in the round wait for the family in leg P3. `bash tools/accounts-test.sh` 264 of 264 with memberships off AND with the switch on (`QA_PAYING=1`, new); `bash tools/locker-test.sh` 552 of 552; the quick round passing, its rule 3e broken on purpose 35 more ways and caught each time. Older holds of the quick round that moved because the new code is the reason are listed in `docs/ideas/paying.md` "As built", Leg P2: the widest is "Nothing is sold", which now lets the server's program name Stripe inside its one marked part and nowhere else |
| P3 | The server, the family: up to four sketchbooks; a password for each; a device set up for the family and taken out again; a sketchbook opened by its password on such a device only; the adult overseeing by the adult's own password; what happens when the membership ends | DONE 28 Dec 2026 (it builds on `0acef7a`, leg P2): up to four sketchbooks in the adult's account, each of the others kept as a made-up name and a scrambled password and no more; a device set up for the family by the adult's own password (five at most, a year, the same one cookie); a child's password opens a sketchbook only on such a device, five wrong tries rest it; only the adult is the account, so an open child's sketchbook has no power over it; the adult oversees by four questions (list, small picture, fetch, bin) and has no way to change a child's drawing; when the membership ends everything stays and opens, and nothing is added. Tried: `bash tools/paying-test.sh` 273 passing and 24 failing, every line but the daily work and the letters (leg P4) passing; accounts 264 of 264 with memberships off and on; locker 552 of 552; the quick round passing, rule 3e broken on purpose 30 more ways and caught each time. No locker line changed. Older holds that moved, and the two changes to the test round, are listed in `docs/ideas/paying.md` "As built", Leg P3. NOT BUILT because the contract does not list it: a way to remove one sketchbook from a family |
| P4 | The post and the daily work: the new letters' words; the reminders about 30 and 7 days before; "Memberships are open", once, only on a word given at going live; the yearly tidy, tried with made-up dates; the daily work started only by the server's own timer and safe to run twice | DONE 28 Dec 2026 (it builds on `2ad6ea6`, leg P3): six new letters in one function, the same words for everyone, no day, no sum, no name; the daily work started in one place, only from the command line with the one word `daily`, doing nothing where there are no memberships and never asking Stripe; reminders about 30 and 7 days before a renewal, once each; "Memberships are open" once, only with the buttons on, using the tick up; the yearly tidy (365 days, then 30, then 14 to set aside, then 90 to remove), one sign-in bringing an account back, never a member or a membership that still renews or one within a year of its end; each thing's day kept before its letter goes, so a second run sends nothing twice. Tried: `bash tools/paying-test.sh` 298 passing, 0 failing, the whole round; accounts 264 of 264 with memberships off and on; locker 552 of 552; the quick round passing, rule 3e broken on purpose 23 more ways and caught each time. Three lines of the round that leg P1 wrote wrongly were put right, and older holds that moved are listed, in `docs/ideas/paying.md` "As built", Leg P4 |
| P5 | The pages: the account page's membership part; "Thank you"; the family's chooser and its passwords; the adult's overseeing page; the front door's prices from "Opening soon" to buttons behind `payopen`; "TEST: no money moves" with a test key. `node tools/tests/paying.js`, new and kept; every kept test passing with the switches off and on | DONE 28 Dec 2026 (it builds on `2ce3b0b`, leg P4): everything on the account page, behind `paying`; the two buttons only with the key file there and either `payopen` on or the way in `account.html#member`; paying only on the payment company's own page, reached in one line; "TEST: no money moves." with a test key; "Thank you" proving nothing; the family's sketchbooks, passwords and devices; the names on a family's device and a child's sketchbook told nothing of the account; overseeing by two buttons; the front door's buttons and words behind `payopen`; the small print's box put right. Tried: the quick round passes, and rule 3e was broken on purpose 36 more ways, each caught; `node tools/tests/paying.js` 76 of 76; `bash tools/paying-test.sh` 300 of 300; `bash tools/accounts-test.sh` 264 of 264 with memberships off and on; `node tools/tests/accounts.js` 136 of 136 with memberships off and on; `node tools/tests/front.js` 56 of 57 (the one line named above, the same before this leg); `bash tools/locker-test.sh` 552 of 552. The account page was looked at as a computer and as a phone. Held counts that moved, two kept tests that changed and the weight (161 bytes to spare) are in `docs/ideas/paying.md`, "Leg P5" |
| P6 | The walk, with made-up people and the pretend Stripe, as a phone and as a computer. The notes (`STATUS.md`, `DECISIONS.md`, the plan's "As built", this table). For Clive, in the chat: the small print's new words; the new letters word for word; the risk check's new part as a file (never in the project); the exact clicks for the key file, for Stripe and for the host's timer; and what the build leaned on about Stripe "to be proved in test mode". STOP for his "Yes, go live" | not started |

A LEG STOPS THE RUN ONLY FOR: keeping more than the contract's list; an answer of AJ's address that would have to change (one of the 552); a check that fails twice; another session's half-done work in the same files; needing a key, a password, a real card or a real mailbox; something about Stripe that cannot be settled without Stripe's own pages. Small things are decided by the session and listed for Clive.

### The baton (good to paste since 28 Dec 2026)
Paste this into a fresh session. If a session ends part way, paste the same words into the next one:

> QRIOUSART, the relay `paying`: the main site, leg 4, memberships through Stripe and the family account. Read `CLAUDE.md`, `STATUS.md`, `DECISIONS.md`, `docs/RELAY.md`, `docs/ideas/mainsite.md` and `docs/ideas/paying.md` first, and `docs/ideas/newhome.md` "Leg 3". The plan, the contract and the legs are on the side line `claude/practical-feynman-aiv0g8`: fetch it, work on it and save to it; that is my permission to send saves to that line. Run legs P0 to P6 of the run `paying` in `docs/RELAY.md` in order, from the first not marked DONE, one save a leg, marking each DONE, without stopping to ask, but for the STOPs written there. It is a SAFE run. This is my yes to what the contract lists as kept, to the new wording of rules 1 and 2, and to the small print changing for them. Decide small things yourself and list them. Both switches stay off and nothing goes to `main`: after leg P6, stop and ask me for "Yes, go live". Never handle a key, a real card, a real password or a real email address: made-up ones and a pretend Stripe on this computer only.

### Going live with `paying`, in three steps (only after P6, only on Clive's words; the legs are written out when P6 is done)
1. LIVE, NOT POINTED AT, WITH THE TEST KEY: `paying` on, `payopen` off, the small print's date. Clive places the key file, sets Stripe and the timer by the clicks given, pays with Stripe's made-up card, and sees a membership turn on, stop renewing and end on a refund. 2. THE REAL KEY, by Clive's hand: he pays once for real and gives it back. 3. THE BUTTONS: `payopen` on, and "Memberships are open" sent once, on his word. PUTTING IT BACK: `payopen` off hides the buttons; `paying` off shuts paying; nothing is deleted either way, and a membership already paid is looked after by Clive in Stripe.

