# Status

## Now (7 Dec 2026)
THE FIRST VERSION IS BUILT AND IN THE PROJECT, NOT YET LIVE. The site (`public/`) has the front page, the studio and the replay. It was built and tried with a mouse in a test browser on 7 Dec 2026. It is on GitHub on the branch `first-upload`. Nothing is on qriousart.com until that branch is saved to `main`, which waits for Clive's yes.

## Next
1. Clive says yes, and `first-upload` becomes `main`. GitHub then uploads the site by itself (`.github/workflows/publish.yml`). This is the first upload to that server, so watch the Actions tab.
2. The paper desk and the timeline (`docs/PLAN.md`, step 1).

## Waiting for Clive or AJ
- The yes to go live.
- GO FAST or SAFE? A session chose GO FAST for plain pages (`CLAUDE.md`, "The mode").
- AJ on a real tablet with a pencil: pressure, tilt, palm rejection and two-finger zoom have only met a mouse.
- AJ's first three to five drawings, her prompts, and her egg (`docs/PLAN.md`, the foot).

## Known issues
- The front page shows an example egg made by code, labelled as such, until AJ's first piece is in `public/art/`.
- The egg counts finished drawings on each device, not across all visitors.

## For the next session (handover)
- The quick round: `bash tools/check.sh`. Run it before every save.
- To see the site on this computer: `python -m http.server 8791 --bind 127.0.0.1 --directory public`.
- No `docs/MAP.md` yet. The README's table is the map for now.
