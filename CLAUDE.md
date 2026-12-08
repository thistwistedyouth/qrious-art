WHO DOES THIS HELP?
A young artist, AJ, who wants to show how a picture is drawn, and anyone who wants to draw something because of her. The replay is the heart: every stroke is kept, so a drawing can draw itself again.

# QriousArt: the rules every session reads first

## What this is
qriousart.com, "QriousArt by AJ": a drawing studio (pencil, ink, watercolour), a replay of every drawing, a front page where a sketchbook draws by itself, a daily prompt and an egg that cracks as drawings are finished. The plan and the order of what comes next are in `docs/PLAN.md`. Where things stand is `STATUS.md`. How Clive plans and builds is `RELAY-KIT.md` in the clive-hub repo.

## Who we are
AJ is the artist and the client: what she chose is in `DECISIONS.md` and is not overruled by a session. Clive looks after the site. Neither is a coder. Explain every step in plain words, explain any jargon the first time, and give exact things to paste or click. Correct typos in anything that goes on the site.

## The mode
GO FAST for the pages (TO CONFIRM with Clive; a session chose it on 7 Dec 2026 from "one shot relay"): a save to `main` goes straight onto the live site. One part is held to SAFE rules from the start: anything that would let a visitor send words, pictures or sound to the server, or be seen by another visitor. None of that exists yet, and none is built without Clive's yes. The first SAFE part that exists is AJ's own sign-in (8 Dec 2026, Clive's yes): see "AJ's sign-in" below.

## Rules, no exceptions
- No passwords, keys or tokens in any file, any saved change or the chat. The server's login is in GitHub's locked settings and nowhere else. The server's address and login name are not written in any file either.
- THIS PROJECT IS PUBLIC: anyone can read every file and every note. Nothing private goes in it. AJ is only ever "AJ": no full name, age, school, town, photo of her face or contact details, here or on the site.
- No em dashes anywhere. Commas, full stops, hyphens.
- A SITE YOUNG PEOPLE USE. No sign-up, no accounts for visitors, no email addresses, no analytics, no cookies, no adverts, nothing sold. The two exceptions are AJ's own sign-in and the sketchbook login, which is by invite word only (both below). Nothing loads from another site (no fonts, scripts or players from elsewhere).
- WHAT A VISITOR MAKES STAYS ON THEIR DEVICE. Drawings, paper pieces and voice notes are kept in the browser and leave it only when the visitor downloads a file. Nothing is sent to the server.
- ONLY AJ'S WORK IS PUBLIC, and it gets there by a file being put in the project by Clive (`public/art/`, `public/paper/`, `public/doodles/`). No visitor's work, words or name is shown to anyone else until the class wall is built, with approval first, under SAFE rules.
- No AI is called by the site.
- The camera and the microphone are only ever switched on by a tap, for the one thing asked, and what they record stays on the device. (The camera pad records nothing at all.)
- In lessons and paper pieces: hands and paper only, never AJ's face.
- A drawing file made on day one must still replay in every later version. The format carries a version number (`public/js/engine.js`, the top); add to it, never change the meaning of what is there. The same goes for a paper piece (`public/js/paper.js`) and a doodle (`public/js/doodles.js`).
- Retire, do not delete: what is replaced moves to `retired/`.
- AJ'S SIGN-IN (8 Dec 2026, Clive: "ok go for it"). One account, AJ's; nobody can sign up. The only server code is `public/api/aj.php`, and the only script that talks to it is `public/js/aj.js`; `tools/check.sh` fails on any other. Its one cookie is HttpOnly, SameSite Strict and sent back to `api/` only, and only a sign-in sets it: a visitor never gets one. Signed in, AJ can hide and show her own published pieces and set the invite word for the sketchbook login (below), nothing else. Hide, never delete: the files stay in the project. The password is chosen on the site the first time and kept on the server scrambled (never in the project, never in the chat). Anything more for a signed-in AJ (uploading, writing, a class wall) needs Clive's yes first.
- THE SKETCHBOOK LOGIN, "the locker" (8 Dec 2026, Clive: "Build a login so a sketchbook can follow its owner between devices"). A SAFE part: built on a side line, tried, and live only with Clive's yes. A login is a sketchbook name and a password: no email, nothing else about the person. BY INVITE WORD ONLY, and just AJ at first: with no invite word set nobody can sign up, and one word makes one login and is then used up. Clive sets the word himself, on `signin.html`, signed in as AJ; it is kept on the server scrambled and is never in the project or the chat. The login is not offered to visitors: no page but `signin.html` links to `locker.html`, and `tools/check.sh` fails on any other. It lives in the same two files as AJ's sign-in (`public/api/aj.php`, `public/js/aj.js`), with its own cookie under the same rules, and it has no power over the site. Nothing about a login is shown to anyone else. LEG 1 (live since 8 Dec 2026, Clive: "Yes, go live, this one first") is sign up, sign in and sign out only: no drawing is sent or kept. Sending a sketchbook to the server (legs 2 and 3) is the first time what a visitor makes would leave their device, and each leg needs Clive's yes first.

## How a save reaches the site
`.github/workflows/publish.yml`: a save to `main` lists the published pieces (`node tools/build-index.js`), runs `bash tools/check.sh` (the quick round), stamps the pages with the save's number (`tools/stamp.sh`: the server keeps a speed copy of scripts and styles, so each save must ask for them by a new address; a page asks for a script only as `<script src="js/name.js"></script>`), then uploads `public/` by FTP, then reads the live page and its scripts. One FAIL stops the upload. Run both before every save. Every new part gets a switch in `QA.SWITCHES` (`public/js/core.js`). To look at the site on this computer: `python -m http.server 8791 --bind 127.0.0.1 --directory public`, then open http://127.0.0.1:8791/. To try the sign-in too, use PHP's own server instead: `php -S 127.0.0.1:8791 -t public` (its private files land in `qriousart-private/` beside the project, which is never saved).

## Every session ends with
What changed; is it live; try this (a link, then up to five steps); I decided for you; watch out; the next prompt; whether the job stayed its size. And `STATUS.md` brought up to date.
