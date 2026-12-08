# The artist's door: a plan

Purpose: how AJ gets her own way in to post her work, edit her gallery and timeline, and look after the site, without GitHub in the middle | Read when: before anything in this plan is built | Written: 8 Dec 2026, at Clive's word ("plan an artist's door just for AJ please so she can edit timelines etc and post pics and do admin")

NOTHING IN THIS PLAN IS BUILT. It is a SAFE part from start to finish: it is the first time the site would accept anything from anyone. Every leg waits for Clive's yes.

## What it is, in one paragraph
A locked page at `/door/`. AJ opens it on her tablet, types a name and a password once, and finds her own desk: her drawings, paper pieces and doodles from that device with a "Post to my gallery" button on each, her gallery and timeline to put in order, her daily prompts, and a few switches. Nobody else has a door. Visitors still have no sign-up, no accounts and nothing kept about them.

## How it works today, and why that is not enough
AJ downloads a file, gets it to Clive, and Clive drops it into a folder on GitHub. That is safe and it works, but AJ cannot do any of it herself, cannot change a title or the order without him, and GitHub is not made for a tablet or for a young artist.

## Two ways to build it

### A. A door on the site itself (recommended)
- THE LOCK IS THE HOST'S, NOT OURS. 20i can put a name and a password on one folder. Clive sets them in the 20i control panel. No password is ever in a file, in the project, or in a chat, and the site's own code never sees one. If it is forgotten, Clive sets a new one at 20i.
- ONE SMALL PROGRAM ON THE SERVER, inside that locked folder. It does one job: take what AJ posts, check it, and put it on a shelf. (A program that runs on the server is new for this site. Until now it has been plain pages only.)
- A SHELF: a folder on the server, `/shelf/`, that holds what AJ has posted and her lists (order, titles, dates, what is hidden). The upload from GitHub never touches it. The site reads the project's own lists and the shelf's lists and shows both.
- A COPY HOME EVERY NIGHT. A job at GitHub copies the public shelf back into the project, so AJ's work has a second home with its history. It needs no login, because it copies only what is already public.

### B. GitHub as the door
- No program on the server at all: AJ would sign in to GitHub and the site would give her friendlier buttons that open GitHub's own pages.
- AGAINST IT: she needs a GitHub account (GitHub's own rules say 13 and over), it is clumsy on a tablet, every post is public the moment it is saved with no shelf to wait on, and the project's whole history sits one tap away from a mistake.

A is more work and is the one that fits a young artist. The rest of this plan is A.

## What AJ can do inside
1. POST FROM THIS DEVICE. Her sketchbook, her paper pieces and her doodles, as the device already keeps them, each with "Post to my gallery". No file to download, no GitHub.
2. MY GALLERY. Change a title, the date shown and the order; choose the piece the front page draws first; hide a piece; take one down.
3. MY TIMELINE. The words on each piece (what I used, what I learned, what I would change) and its date.
4. LESSONS. Post a drawing with its step cards, and change the words on a step.
5. PROMPTS. Her own list of daily prompts, in place of the starter ones.
6. THE EGG. Post her drawing of the egg at each stage.
7. LOOKING AFTER IT (admin). See everything that is public in one list; a log of every change with its date; a button that downloads all her posted work as one backup file. Switching a whole part of the site on or off is in the plan as Clive's only, unless he says otherwise.

"Post pics": a photo goes up as a paper piece, made at the paper desk. That matters for safety: the desk redraws every photo before it is kept, which strips out anything hidden in the file, such as where it was taken.

## What keeps it safe
- THE LOCK. The host's, with a long password. The door's address is not linked from any page and is kept out of search.
- ONLY THE RIGHT KIND OF FILE. The program accepts a QriousArt drawing, paper piece or doodle and nothing else. It reads the file and checks its shape, its version, its size (12 MB at most, the limit the site already has) and every picture inside it. Words are cut to their length and kept as plain words.
- NOTHING POSTED CAN EVER RUN. The shelf holds lists and pieces only. The server is told to treat everything on it as a file to hand out, never as a program. The program chooses every file name itself.
- ONLY FROM THE DOOR. The program answers only to a page that came from the door, so another website cannot post through AJ's open door behind her back.
- NOT TOO FAST. A limit on how many posts in a minute.
- RETIRE, DO NOT DELETE. Taking a piece down moves it to a retired folder on the shelf. Nothing is wiped.
- A LOG. Every post, change and take-down is written down with its date.
- HANDS AND PAPER ONLY. The door says so beside every photo, every time. It cannot check a photo for a face; a person has to (see the first question below).
- IF THE PROGRAM EVER BREAKS, the site still works: it is still plain pages, reading lists.
- A SECOND PAIR OF EYES. The program gets a security review of its own before it goes live, and a test for every way it should say no.

## What changes in the rules, if Clive says yes
These lines in `CLAUDE.md` and the checks in `tools/check.sh` would be rewritten, in the same save as the first leg that needs them, and written into `DECISIONS.md`:
- "No server code: the site is plain pages" becomes: one small program, in `/door/` only, and the check allows exactly that one file.
- "Only AJ's work is public, and it gets there by a file being put in the project by Clive" becomes: by Clive, or by AJ through the artist's door.
- "What a visitor makes stays on their device" does not change. A visitor has no door.
- GO FAST does not apply. Every leg of this is SAFE: built on a side line, tested, Clive's yes, a look at the live site afterwards.

## Questions only Clive can answer
1. DO AJ'S POSTS WAIT FOR YOUR TICK? Recommended: yes, to begin with. A post lands on a waiting shelf inside the lock, you see it and tick it, then it is public. It is the one check that catches a face in a photo. It can be switched to "straight to the gallery" later.
2. ONE LOGIN OR TWO? Recommended: two, if 20i allows two names on one folder (leg 0 finds out). AJ posts; you tick and hold the switches.
3. WHO HOLDS THE SWITCHES that turn a part of the site off? Recommended: you.
4. WHICH DOOR, A or B? Recommended: A.

## Questions for AJ
She is the artist and the client, so the door should be shaped by her answers, as the site was (forty questions, 7 Dec). Five to start:
1. What do you want to do first when you open your door?
2. Should a new piece go at the front of the gallery by itself, or where you put it?
3. Do you want to write a few words with every piece, or only when you feel like it?
4. What should your door look like: the same as the studio, or a place of its own?
5. Is there anything you never want to have to do yourself?

## The legs, small and in order
Each leg is built on a side line, tried in a test browser, and waits for Clive's yes before it reaches the site.

- LEG 0, LOOK BEFORE BUILDING. Three things nobody knows yet: whether this hosting package runs a small program (PHP), whether 20i lets a folder have a lock with two names, and whether the server's speed copy leaves the shelf's lists alone. One harmless test page goes up and comes down again, with Clive's yes. Clive sets the lock on `/door/` at 20i. If the answer to the first is no, this plan stops and is rewritten.
- LEG 1, THE SHELF, READ ONLY. No program yet. The site learns to read the shelf's lists as well as the project's. The upload learns to leave `/shelf/` alone. Tried with one test piece put on the shelf by hand and taken off again.
- LEG 2, THE DOOR AND ONE KIND OF POST. The locked page, and the program, posting a studio drawing to the waiting shelf. Every refusal tested: too big, wrong kind, a broken file, no lock, a post from another site. The security review happens here.
- LEG 3, MY GALLERY AND THE TICK. Titles, dates, order, hide, take down, and Clive's tick that makes a waiting piece public.
- LEG 4, PAPER PIECES, DOODLES, THE EGG AND THE TIMELINE'S WORDS.
- LEG 5, PROMPTS, THE LOG, THE BACKUP BUTTON AND THE NIGHTLY COPY HOME.
- LEG 6, AJ TRIES IT ON HER TABLET, and what she finds is mended.

## Not in this plan
- A sign-up, an account or a door for any visitor. That is step 7 of `docs/PLAN.md` and a much bigger thing.
- Comments, messages, likes, or anything one visitor says to another.
- Email, or a "forgot my password" link. Clive sets a new password at 20i.
- Any AI.
- Editing a drawing after it is posted. She posts it again from the studio.

## Watch for
- THE PASSWORD IS THE WHOLE LOCK. A short or shared one undoes everything else here. A long one, kept in the tablet's own password keeper, typed by Clive or AJ and nobody else.
- A LOGGED-IN TABLET IS AN OPEN DOOR. Whoever holds it can post. The tick in question 1 is the answer to that too.
- TWO HOMES FOR HER WORK (the project and the shelf) means two places to look when something is missing. The nightly copy home is what keeps that honest.
