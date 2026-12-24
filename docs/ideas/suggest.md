# The invitation, layers moved by dragging, and a friend suggests a timeline

ALL THREE LEGS ARE LIVE since 24 Dec 2026 (Clive: "Build all three", then "Go live"). Built on the side line `claude/happy-gauss-afu0wc`, three saves, one for each leg, each behind a switch of its own, then joined into `main`.

Purpose: what Clive asked for on 24 Dec 2026, what was built for each of the three legs, and what was decided for him | Read when: before changing the invitation, the order of layers, or what a friend can ask AJ | Written: 24 Dec 2026

## What Clive asked
"Could we have it so layers can be ordered by dragging them up and down? Also could we have the invite link copy the sign up address secret words and an invitation of what they are joining and that they get their own timeline and can submit finished pieces to the community or other timelines [AJ] sets up, they can also suggest a new timeline when they submit their pic and if [AJ] approves she can agree that it gets made or assign it to an existing timeline. If they suggest one they get a note at the top eg portrait Gallery suggested by.."

## Leg 1, the invitation (switch `invitecard`). No change to the server.
- On AJ's page, beside a new invite word: "Copy the invitation", and the invitation in a box she can read. It says what QriousArt is, that a friend gets their own sketchbook and private timeline, that they can ask AJ to show a finished drawing on the Community timeline or another of hers and suggest a new one, the sign-up address, the word, 13 or over, a made-up name, no email.
- The address ends `#join=` and the word with dashes for its spaces. A browser never sends the part after `#` to a server. `locker.html` reads it once, types the word into the sign-up form, and takes it out of the address bar.
- The word is still shown once and kept nowhere. "Done, hide it" clears the invitation too.
- A used or cancelled invitation says so. A device already signed in is told to sign out first.

## Leg 2, layers moved by dragging (switch `layerdrag`). No change to the server.
- THE FORMAT: one new kind of step, `{k:"order", ids:[layer ids, the bottom one first]}`, written at the top of `public/js/engine.js`. An addition: a drawing without it draws as before. A copy of the site from before it passes the step over (the layers then stay in the order they were made).
- No layer is drawn again by the step or by its Undo: only which lies over which changes. Undo puts the stack back. The quick opening (`adopt`) knows the step.
- IN THE STUDIO: each row of the layers list has a small picture of its layer, and that picture is the handle. Drag it up or down with a finger, the Pencil or a mouse; or press the arrow keys on it; or press Move up or Move down for the layer chosen. A tap without a drag chooses the layer. The small pictures are made a moment after a layer changes, only for that layer, and only while the list can be seen.
- Merge down lays a layer onto the one NOW below it. A new layer still goes on top, a copy just above its layer. Six layers is still the most.

## Leg 3, a friend suggests a timeline (switch `suggest`). A SAFE part: it changes `public/api/aj.php`.
- THE FRIEND: "Ask AJ to show this" now opens "Where would you like it?": AJ chooses, one of AJ's public timelines (never Main, which is her own work), or "On a new timeline (suggest one)" with a name, 2 to 30 letters. Nothing is sent until "Send to AJ".
- ON THE SERVER: one new question, `friend-wish`. It is only ever about one of the friend's own WAITING drawings, found from their sign-in and never from the question. The wish is kept on the waiting card, told to AJ's sign-in and back to its own sketchbook, and to nobody else. It makes nothing and shows nothing.
- AJ: on My timeline the waiting card says what the friend asked for. A suggested timeline is offered first, with its name in a box she can correct; she can also choose one of hers, or say no thanks. Her yes makes the timeline and puts the drawing on it in one go (`friend-yes` with `make`), only where that friend did suggest one. Ten timelines is still the most: at ten she is told, and chooses one of hers.
- THE NOTE: a timeline made this way carries `by`, the friend's sketchbook name, in the public list (`shelf/index.json`), and its top says, for example, "Portrait Gallery, suggested by Sam Sketch". Renaming keeps it. AJ can take it off on her page; nothing but her yes to a suggestion can put one on.
- THE FRIEND IS TOLD: a waiting drawing says what they asked for; a shown one says which timeline it is on, and "the timeline you suggested" where it is.

## Decided in the session, for Clive to overrule
- The invitation's link carries the word. The word is in the message anyway and dies after one use.
- One Undo puts the layers back after a move.
- AJ can correct the suggested name before she makes the timeline. The "suggested by" stays with the friend.
- A friend cannot ask for the Main timeline. AJ can still place a drawing anywhere, as before.
- The most timelines stays 10. No number changed anywhere.
- The wish travels as a second, small question after the drawing, so the question that carries a drawing was not changed. If the wish is lost on the way, the drawing is still with AJ and she chooses.
- A friend cannot take their own name off a timeline they suggested: AJ can, on her page. (Their drawings they can still take down themselves.)

## Tried on this computer, 24 Dec 2026 (Chromium, PHP's own server, made-up logins)
- `node tools/tests/invite.js`: 15 of 15.
- `node tools/tests/order.js`: eight made-up drawings, about 1,100 steps, the stack right after every step, the picture the same drawn fresh, opened quickly, replayed, and after Undo and Redo. `node tools/tests/same.js`: old drawings the same to the dot.
- `node tools/tests/layerdrag.js`: 30 of 30, by pretend mouse and pretend finger.
- `bash tools/locker-test.sh`: 524 passed, 0 failed (42 of them new, for the wish and the suggested timeline).
- `node tools/tests/suggest.js`: 27 of 27, as a made-up AJ, friend and visitor.
- NOT tried: a real iPad, the Apple Pencil, Safari, the live server, a real message app with the invitation's link.
