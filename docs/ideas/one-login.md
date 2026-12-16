# One login, private timelines, public timelines (the run `one-login`)

Asked by Clive on 15 and 16 Dec 2026 (his words are in `DECISIONS.md`). A SAFE part: built on the side line
`side/one-login`, tried on this computer with made-up logins, live only on his yes. Switch: `onelogin`.

## The shape
- ONE SIGN-IN PAGE (`locker.html`): a name and a password. The name "AJ" is AJ's own sign-in. Anyone else is a
  sketchbook login, made with one of her invite words, as before.
- AJ'S SIGN-IN IS HER SKETCHBOOK TOO: on the server her sign-in owns the sketchbook named "aj" (an old
  sketchbook login called AJ, if there is one, is the same sketchbook, so its drawings are hers at once).
  Nobody else can take that name.
- PRIVATE, one set for each person signed in, kept on the server (the locker, renamed in words only):
  - MY TIMELINE: every studio drawing starts here.
  - MY SCRAPBOOK: a drawing moved off the timeline but kept (`where: scrap` on its card in the locker).
  - THE BIN: a deleted drawing (`where: bin`), until the bin is emptied.
- PUBLIC TIMELINES ("lines"), in `shelf/index.json` as `lines: [{id, name}]`, each public drawing with `line`:
  - `main`, the Main timeline: AJ's own work. The front page shows the newest from it.
  - `community`, the Community timeline: other people's work AJ chose, marked "by" their sketchbook name.
  - More, made and named by AJ only, 10 at most in all.
  - A public drawing with no `line` yet reads as `community` if it has `by`, otherwise `main`.
- GOING PUBLIC: AJ promotes her own drawing to a line. A friend presses "Ask AJ to show this"; AJ says yes and
  picks the line, or no.
- COMING OFF: moving a drawing to the scrapbook or the bin takes it off any public timeline too. The page
  warns first; the server does it (`locker-mark`), so it cannot be missed.
- NOT SIGNED IN: everything stays on the device, as before. New: a notice, one backup file of every drawing,
  opening it again, a reminder, and asking the browser to protect what is saved.
- STUDIO DRAWINGS ONLY go to the server. Paper pieces, photos and voice notes stay on the device.
- A SMALL PICTURE of each drawing in a locker is kept with it (a real JPEG, 480 across and 128 KB at most,
  checked by the server), so a timeline on another device can show cards without bringing every drawing down.
  Only that sketchbook's sign-in can ask for it.
- AJ SEES THE SKETCHBOOK LOGIN NAMES and can set a new password for one. That sketchbook is signed out
  everywhere and told at its next sign-in that AJ did it.

## The server's new questions (`public/api/aj.php`)
`locker-mark` (id, where), `locker-pic` (a small JPEG), `locker-thumb` (GET), `locker-names` (GET, AJ),
`locker-reset` (AJ), `locker-seen`, `post-line` (AJ), `line-make`, `line-name`, `line-drop` (AJ),
and `line` on `post-put` and `friend-yes`.

## Legs
1. The server, with tests in `tools/locker-test.sh`.
2. `js/aj.js`: the new questions, the small pictures, one Sign in button.
3. The sign-in page: one page for everybody.
4. The timeline page: the public lines, My timeline from the server, My scrapbook, the buttons and warnings,
   promote, Edit from a public timeline.
5. AJ's page: the lines, the login names and reset. The front page shows Main.
6. Backups for a visitor who is not signed in.
7. Checks, the notes, and the report for Clive.

## Not lost
Every public drawing on the live site on 16 Dec 2026 was copied to Clive's computer before the run began.
The run changes no stored file's meaning: old lockers, the shelf and AJ's password are read as they are.

BUILT on the side line `side/one-login` on 16 Dec 2026, legs 1 to 7. NOT LIVE: it waits for Clive to read the report and say "go live". What was built, tried and decided is in `STATUS.md` (near the top) and `DECISIONS.md` (the last entry).
