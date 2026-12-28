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
- Leg 1, the front door and a test studio, no accounts, no money: BUILT ON A SIDE LINE 28 Dec 2026, NOT LIVE. Going live is one word in `tools/site.json` ("moved" to "front") and a merge to `main`, on Clive's word. Holds: quick round rule 3b, `node tools/tests/front.js`.
- Leg 2, the main site's own rules, terms and privacy page: not started. Leg 3, free accounts with an email address (SAFE): not started. Leg 4, membership through Stripe (SAFE): not started. Leg 5, sharing by private link with a report line and written safety checks: not started. Beside them: AJ's studio for AJ and her friends only.
