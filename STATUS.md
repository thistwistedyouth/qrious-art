# Status

## Now (7 Dec 2026)
BUILT AND ON GITHUB, NOT YET LIVE. Two saves are on the branch `first-upload`:
1. The first version: the front page, the studio and the replay (`public/`), with the notes, the quick round and the upload from GitHub.
2. The paper desk and the timeline, behind the switch `paper` (`docs/PLAN.md` says what they do).

Nothing is on qriousart.com until `first-upload` is saved to `main`, which waits for Clive's yes. That will be the first upload to that server, so watch the Actions tab on GitHub.

## Next
1. Clive says yes, and `first-upload` becomes `main`.
2. The tiny-doodle tool (`docs/PLAN.md`, step 2).

## Waiting for Clive or AJ
- The yes to go live.
- GO FAST or SAFE? A session chose GO FAST for plain pages (`CLAUDE.md`, "The mode").
- The list "Decided by a session" at the foot of `DECISIONS.md`: overrule anything there.
- AJ on a real tablet with a pencil: pressure, tilt, palm rejection and two-finger zoom have only met a mouse.
- AJ with a real phone video on the paper desk, and a real voice note. Both were only tried with stand-ins.
- AJ's first three to five drawings, her prompts, and her egg (`docs/PLAN.md`, the foot).

## Tried on 7 Dec 2026, in a test browser
- The front page, the studio and the replay, with a mouse.
- The paper desk: a 9 second test video became 12 pictures; three photos became a timelapse and one unreadable photo was left out with a message; turning the picture; saving, opening again, deleting; the microphone being refused (a plain message); a voice note from a pretend microphone.
- Watching a paper piece, "My timeline", and "AJ's timeline" with one test drawing and one test paper piece dropped into the folders (both removed again).
- A phone-width screen: nothing runs off the side.

## Known issues
- The front page shows an example egg made by code, labelled as such, until AJ's first piece is in `public/art/`.
- The egg counts finished drawings on each device, not across all visitors.
- A phone video in a format the browser cannot play (some iPhone videos on a Windows computer) cannot be read. The desk says so and offers photos. On the phone or tablet that filmed it, it should be fine.
- A timelapse runs slowly in a browser tab that is not in front. It is right when the tab is looked at.
- AJ's timeline opens every published studio drawing to draw its small picture. Fine for tens of pieces; at hundreds it will want small pictures made ahead of time, the way paper pieces have.

## For the next session (handover)
- Before every save: `node tools/build-index.js`, then `bash tools/check.sh`.
- To see the site on this computer: `python -m http.server 8791 --bind 127.0.0.1 --directory public`.
- A paper piece's format is at the top of `public/js/paper.js`; a drawing's at the top of `public/js/engine.js`. Add to them, never change what is there.
- Paper pieces on a device live in their own browser store (`qriousart-paper`), apart from drawings (`qriousart`).
- No `docs/MAP.md` yet. The README's table is the map for now.
