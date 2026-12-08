# The artist's door: a plan

Purpose: how AJ gets her own way in to post her work, edit her gallery and timeline, and look after the site, without GitHub in the middle | Read when: before anything in this plan is built | Written: 8 Dec 2026, at Clive's word ("plan an artist's door just for AJ please so she can edit timelines etc and post pics and do admin"); rewritten the same night from his four answers

NOTHING IN THIS PLAN IS BUILT. ONE THING CAME FIRST: AJ's password sign-in (`signin.html`, `public/api/aj.php`, live 8 Dec 2026) lets her hide and show her published pieces. It is the site's first server program and its one cookie. Once it has run on the live site, it answers most of leg 0 (does the server run PHP, can it keep a private folder, does the speed copy leave a list the server writes alone). Leg 2 replaces its password and cookie with the passcode and the tablet's key, and leg 4's "hide a piece" starts from its hidden list. It is a SAFE part from start to finish: it is the first time the site would accept anything from anyone. Every leg waits for Clive's yes.

## What it is, in one paragraph
A page at `/door/` with a keypad on it. AJ opens it on her tablet, taps her passcode, and finds her own desk: her drawings, paper pieces and doodles from that device with a "Post to my gallery" button on each, her gallery and timeline to put in order, her daily prompts, and the switches for each part of the site. What she posts is public straight away. Nobody else has a door. Visitors still have no sign-up, no accounts and nothing kept about them.

## What Clive decided (8 Dec 2026)
1. POSTS GO STRAIGHT UP, with no tick from him first: "no is fine can trust". (He first pressed "Yes, my tick first", then wrote this, and the later answer stands.)
2. ONE LOGIN, shared: "One login".
3. AJ HOLDS THE SWITCHES that turn a part of the site off and on: "aj".
4. A DOOR ON THE SITE, not GitHub: "ok site please but make as elegant as possible eg a passcode ?"

## The passcode, and why it can be short
A short passcode by itself is a weak lock: a stranger could sit and guess. So the door has two parts, the way a bank's app does, and AJ only ever sees the second.

- A KEY THAT LIVES ON THE TABLET. The first time a device is used, it is given a long secret key, made by chance, far too long to guess. It is kept in that tablet's browser, where her drawings are kept. A device without a key cannot even try a passcode.
- A PASSCODE AJ TAPS. Six numbers, on a keypad made for the site. It is chosen on the tablet, by AJ or Clive, and never said in a chat or written in a file. The server keeps only a scrambled fingerprint of it, which cannot be turned back into the numbers.
- WRONG GUESSES RUN OUT. Five wrong tries and the door rests for fifteen minutes. Twenty and it stays shut until Clive opens it again.
- THE DOOR SHUTS BEHIND HER. Closing the page, or half an hour of nothing, and the passcode is asked for again. So a tablet left on the sofa is not an open door.
- NO COOKIE. The key is sent only by the door's own pages, never by itself. Another website cannot reach through her door, because it has no way to send the key.

GIVING A DEVICE ITS KEY is the one job with a strong lock, and it is Clive's. One small page, `/door/setup/`, sits behind 20i's own lock (a name and a long password he sets in the 20i control panel, never in a file or a chat). He opens it on AJ's tablet once, and on any other device that should have a door. The same page chooses a new passcode, takes a key away from a lost tablet, and opens the door again after twenty wrong guesses.

ONE LOGIN means one passcode. Each device still has its own key and a name ("tablet", "computer"), so the log can say which device a change came from, and a lost one can be shut out without changing anything else.

## What is on the server
- ONE SMALL PROGRAM, in `/door/`. It checks the key and the passcode, takes what AJ posts, checks it, and puts it on a shelf. (A program that runs on the server is new for this site. Until now it has been plain pages only.)
- A SHELF: a folder, `/shelf/`, that holds what AJ has posted and her lists (order, titles, dates, what is hidden, her prompts, her switches). The upload from GitHub never touches it. The site reads the project's own lists and the shelf's lists and shows both.
- A PRIVATE DRAWER, which the server never hands out to anyone: the fingerprints of the keys and the passcode, the count of wrong guesses, and the log.
- A COPY HOME EVERY NIGHT. A job at GitHub copies the public shelf back into the project, so AJ's work has a second home with its history. It needs no login, because it copies only what is already public.

## What AJ can do inside
1. POST FROM THIS DEVICE. Her sketchbook, her paper pieces and her doodles, as the device already keeps them, each with "Post to my gallery". No file to download, no GitHub.
2. MY GALLERY. Change a title, the date shown and the order; choose the piece the front page draws first; hide a piece; take one down.
3. MY TIMELINE. The words on each piece (what I used, what I learned, what I would change) and its date.
4. LESSONS. Post a drawing with its step cards, and change the words on a step.
5. PROMPTS. Her own list of daily prompts, in place of the starter ones.
6. THE EGG. Post her drawing of the egg at each stage.
7. THE SWITCHES. Turn a part of the site off or on (the paper desk, the doodles, the lessons, the pads, the camera). A part Clive has switched off in the project stays off whatever the door says: his is the master switch.
8. LOOKING AFTER IT. Everything that is public in one list; a log of every change with its date and device; a button that downloads all her posted work as one backup file.

"Post pics": a photo goes up as a paper piece, made at the paper desk. That matters for safety: the desk redraws every photo before it is kept, which strips out anything hidden in the file, such as where it was taken.

## What keeps it safe
- THE KEY AND THE PASSCODE, above.
- ONLY THE RIGHT KIND OF FILE. The program accepts a QriousArt drawing, paper piece or doodle and nothing else. It reads the file and checks its shape, its version, its size (12 MB at most, the limit the site already has) and every picture inside it. Words are cut to their length and kept as plain words.
- NOTHING POSTED CAN EVER RUN. The shelf holds lists and pieces only. The server is told to treat everything on it as a file to hand out, never as a program. The program chooses every file name itself.
- NOT TOO FAST. A limit on how many posts in a minute.
- RETIRE, DO NOT DELETE. Taking a piece down moves it to a retired folder on the shelf. Nothing is wiped.
- A LOG. Every post, change, take-down and wrong passcode is written down with its date and device.
- HANDS AND PAPER ONLY. With no tick from Clive, nobody sees a photo before the world does. So the door says it beside every photo, every time, and asks AJ to look once more before she posts. Hiding or taking down is one tap.
- IF THE PROGRAM EVER BREAKS, the site still works: it is still plain pages, reading lists.
- A SECOND PAIR OF EYES. The program gets a security review of its own before it goes live, and a test for every way it should say no.

## What changes in the rules, when the first leg that needs them is built
These lines in `CLAUDE.md` and the checks in `tools/check.sh` are rewritten in that same save, and written into `DECISIONS.md`:
- "No server code: the site is plain pages" becomes: one small program, in `/door/` only, and the check allows exactly that.
- "Only AJ's work is public, and it gets there by a file being put in the project by Clive" becomes: by Clive, or by AJ through the artist's door.
- "No passwords, keys or tokens in any file" does not change. The passcode and the keys are never in the project. Only their scrambled fingerprints exist, in the private drawer on the server, written by the program.
- "No cookies" does not change.
- "What a visitor makes stays on their device" does not change. A visitor has no door.
- GO FAST does not apply. Every leg of this is SAFE: built on a side line, tested, Clive's yes, a look at the live site afterwards.

## Questions for AJ
She is the artist and the client, so the door should be shaped by her answers, as the site was. Five to start:
1. What do you want to do first when you open your door?
2. Should a new piece go at the front of the gallery by itself, or where you put it?
3. Do you want to write a few words with every piece, or only when you feel like it?
4. What should your door look like: the same as the studio, or a place of its own?
5. Is there anything you never want to have to do yourself?

## The legs, small and in order
Each leg is built on a side line, tried in a test browser, and waits for Clive's yes before it reaches the site.

- LEG 0, LOOK BEFORE BUILDING. Four things nobody knows yet: whether this hosting package runs a small program (PHP), whether the program can keep a private drawer the server never hands out, whether 20i can put its own lock on one folder, and whether the server's speed copy leaves the shelf's lists alone. One harmless test page goes up and comes down again, with Clive's yes. If the first answer is no, this plan stops and is rewritten.
- LEG 1, THE SHELF, READ ONLY. No program yet. The site learns to read the shelf's lists as well as the project's. The upload learns to leave `/shelf/` alone. Tried with one test piece put on the shelf by hand and taken off again.
- LEG 2, THE LOCK. The set-up page behind 20i's lock, the key, the keypad and the passcode, the wrong-guess count, and the door shutting by itself. Nothing can be posted yet: the door opens onto an empty desk. Every refusal is tested, and the security review happens here.
- LEG 3, ONE KIND OF POST. A studio drawing, from the device to the gallery. Tested: too big, the wrong kind, a broken file, no key, a wrong passcode.
- LEG 4, MY GALLERY. Titles, dates, order, hide, take down.
- LEG 5, PAPER PIECES, DOODLES, THE EGG AND THE TIMELINE'S WORDS.
- LEG 6, PROMPTS, THE SWITCHES, THE LOG, THE BACKUP BUTTON AND THE NIGHTLY COPY HOME.
- LEG 7, AJ TRIES IT ON HER TABLET, and what she finds is mended.

## Not in this plan
- A sign-up, an account or a door for any visitor. That is step 7 of `docs/PLAN.md` and a much bigger thing.
- Comments, messages, likes, or anything one visitor says to another.
- Email, or a "forgot my passcode" link. Clive chooses a new one at the set-up page.
- A tick from Clive before a post is public. He chose to trust. A waiting shelf can be added later if he ever wants it.
- Any AI.
- Editing a drawing after it is posted. She posts it again from the studio.

## Watch for
- CLEARING THE TABLET'S BROWSER LOSES THE KEY, the same way it loses drawings that were not posted. Clive gives the tablet a new key at the set-up page. Nothing already posted is lost.
- PRIVATE OR INCOGNITO BROWSING forgets the key when the window shuts.
- THE SET-UP PAGE'S PASSWORD IS THE REAL LOCK. A long one, kept in Clive's own password keeper, and used rarely.
- TWO HOMES FOR HER WORK (the project and the shelf) means two places to look when something is missing. The nightly copy home is what keeps that honest.
- NOBODY CHECKS A PHOTO BEFORE IT IS PUBLIC. That was chosen. If it ever worries anyone, the waiting shelf is the mend.
