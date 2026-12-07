# Status

## Now (7 Dec 2026)
LIVE at https://qriousart.com/ since 7 Dec 2026: the front page, the studio, the replay, the paper desk, watching a paper piece, and the timeline. Clive said "Yes, go live". A save to `main` goes straight onto the live site.

BUILT, NOT YET LIVE: the tiny-doodle tool, on the branch `tiny-doodle` (`docs/PLAN.md` says what it does): the doodle desk, the doodle trail brush in the studio, and the egg drawn from AJ's own doodles. Behind the switch `doodles`. It goes live when that branch is saved to `main`, which waits for Clive's yes.

## Next
1. Clive says yes, and `tiny-doodle` goes onto `main`.
2. Step cards and the first lesson (`docs/PLAN.md`, step 3).

## Waiting for Clive or AJ
- The yes for the tiny-doodle tool to go live.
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

## Known issues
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
- The formats are at the top of `public/js/engine.js` (a drawing, and since 7 Dec the doodle trail), `public/js/paper.js` (a paper piece) and `public/js/doodles.js` (a doodle). Add to them, never change what is there.
- On a device: drawings are in the browser store `qriousart`, paper pieces in `qriousart-paper`, doodles in `qa-doodles` and the chosen trail in `qa-trail` (both small, in the browser's simple storage).
- A changed doodle gets a new id, so a drawing that used the old one never changes.
- The branch `first-upload` on GitHub is the same as the first two saves on `main` and is no longer needed.
- No `docs/MAP.md` yet. The README's table is the map for now.
