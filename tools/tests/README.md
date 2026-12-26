# The browser tests

Purpose: the walks that try the studio and the engine in a real browser, kept in the project since 21 Dec 2026 so that a later session can run them again | Read when: before changing `public/js/engine.js`, `public/js/studio.js` or `public/js/area.js`

They are not part of the quick round (`tools/check.sh`) and GitHub does not run them: they need a browser. A session runs them on its own computer.

1. Start the site: `php -S 127.0.0.1:8791 -t public` (from the project folder).
2. Run one: `node tools/tests/same.js` (Playwright must be there; a session's computer has it).
To keep pictures of the screen as a test goes, give a folder: `SHOTS=/some/folder node tools/tests/areas.js`. Without it no picture is made.
3. Afterwards remove the test leftovers: the folders `public/api/private` and `qriousart-private` beside the project, if they appeared.

| File | What it proves |
|---|---|
| `same.js` | OLD DRAWINGS DRAW THE SAME. Six made-up drawings (copies, warps, merges, wipes, runs of Undo and Redo) are drawn by the engine as it was live on 21 Dec 2026 (`engine-was.js`, kept here for this) and by the engine as it is now, and compared dot for dot. Run it after ANY change to the engine. |
| `areas-same.js` | Drawings with fills, fades and strokes kept to an area come out the same drawn step by step, drawn fresh, drawn bit by bit as a replay does, and after Undo and Redo. |
| `areas.js` | The Area bar in the real studio: Tap inside lines, Fill, Fade, Paint inside, Outside instead, Draw round it, Whole page, filled shapes, the extra shapes, a line by hand staying as drawn (let go at once, held still, ended very slowly: `holdline` is off since 24 Dec 2026, and is put on for one test only to show the old straightening still works), shades and used colours, each switch off. |
| `areas-more.js` | Lines on one layer and colour on the layer below, Mirror, a pretend finger, a pretend slow device, and what the engine from before areas makes of such a drawing. |
| `areas-speed.js` | Measures only: how long finding an area takes, how big one is in the file, whether Gaps closes a break, what fills cost. |
| `savesafe.js` | A SAVE CANNOT FAIL WITHOUT A WORD (21 Dec 2026). The device's store is broken on purpose: a connection that never answers, a store that cannot be opened, a small picture that cannot be made. Every stroke must end up saved or brought back from the rescue copy, and the warning must show and stay. Run it after any change to how the studio saves. |
| `stepsave.js` | A STEP AT A TIME, ON THE DEVICE (21 Dec 2026, the switch `stepsave`). Steps written singly and joined exactly, a reload, two tabs on one drawing, the page closed between a step and the next whole copy, the small store out of use, a step that never answers, the switch off. |
| `stepsend.js` | A STEP AT A TIME, TO THE SERVER (the switch `stepsend`). Needs PHP's own server (`php -d memory_limit=1024M -S 127.0.0.1:8791 -t public`) and EMPTIES this computer's test folder `qriousart-private/`. Signed in: only steps go after the first whole copy, the server hands back the page's drawing exactly, the device's store dead, two devices, the switch off. |
| `moments.js` | Earlier moments (the switch `moments`): the notes, the window on My timeline, a copy that is exactly the first steps, the drawing itself untouched. |
| `class30.js` | A PRETEND CLASS OF 30. No browser. Needs PHP's own server with several workers (`PHP_CLI_SERVER_WORKERS=4 php -d memory_limit=1024M -d post_max_size=64M -S 127.0.0.1:8791 -t public`) and EMPTIES `qriousart-private/`. Thirty made-up sketchbooks send steps 900 times while one more sends a whole 5 MB drawing again and again. Prints how long each sending took. |
| `order.js` | THE ORDER OF THE LAYERS (24 Dec 2026, the step "order"). Eight made-up drawings where layers are added, copied, merged, deleted, wiped and restacked, with runs of Undo and Redo: after every step the stack must be the one a plain reckoning gives, the picture the same as drawn fresh, as opened quickly from kept pictures, and as a replay draws it. The engine as it was on 21 Dec 2026 must not stop on such a drawing. Run it after ANY change to the engine, with `same.js`. |
| `layerdrag.js` | Layers moved by dragging, in the real studio (the switch `layerdrag`): the small picture as a handle, a drag by pretend mouse and pretend finger, Undo and Redo, the arrow keys, Move up and Move down, Merge down after a move, a reload, a replay, the switch off. |
| `invite.js` | THE INVITATION (the switch `invitecard`). Needs PHP's own server and an EMPTY test folder (remove `qriousart-private/` first: it chooses a made-up AJ's password). The invitation holds the address and the word, the link opens the sign-up form with the word typed in and out of the address bar, a made-up friend joins, a used link says so. |
| `choose.js` | CHOOSING THE STEPS HERSELF (24 Dec 2026, the switch `choosesteps`), on the real Step cards page: a made-up drawing of 36 strokes and a fill; the site's own cuts first; Choose the steps myself clears them; A stroke on and the slider; Make a step here, on a whole stroke and before a fill; saved in the drawing; Take the last step back; Clear asks twice where there are words; Put my old steps back; Play; steps she made are never cleared unasked; the lesson shows them; the switch off. |
| `fade2.js` | A FADE BETWEEN TWO COLOURS (24 Dec 2026, the switch `fade2`), in the real studio by pretend mouse: From is the brush's colour, a tap on To and then a colour sets the other and the brush keeps its own; one `fill` with `g` and `c2`; the picture red at one end and blue at the other; To nothing, Swap, round, the rubber, the switch off. |
| `suggest.js` | A FRIEND SUGGESTS A TIMELINE (24 Dec 2026, the switch `suggest`). Needs PHP's own server (`php -d memory_limit=1024M -S 127.0.0.1:8791 -t public`) and EMPTIES `qriousart-private/` and this computer's test shelf by itself. A made-up AJ, friend and visitor: the friend joins by the invitation's link, asks AJ and suggests a new timeline, AJ corrects the name and makes it, everyone sees "suggested by" at its top, the friend is told, AJ takes the note off, the switch off. The server's doors and refusals for it are in `tools/locker-test.sh`. |
| `share.js` | SHARING (26 Dec 2026, the switch `share`). Needs PHP's own server and EMPTIES `qriousart-private/` and this computer's test shelf. A pretend phone, a computer with no share menu, a slow share menu, the link followed, the switch off. |
| `shapes.js` | Neat lines and shapes and Perspective (21 Dec 2026). |
| `mk.js` | Makes the made-up drawings. Not a test. |

When the engine changes on purpose (a new kind of step), `engine-was.js` stays as it is: it is the proof that what was drawn before still draws the same.
