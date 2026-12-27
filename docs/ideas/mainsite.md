# The main site: what qriousart.com becomes

Purpose: the plan, in plain words, for what the first address shows now that AJ's site lives at aj.qriousart.com | Read when: before any leg of the `mainsite` run | Written: 27 Dec 2026, from the baton Clive pasted. NOTHING IS BUILT. Clive chose C in a new shape on 27 Dec 2026 (the section just below); questions are with him.

## What Clive asked (27 Dec 2026)
"QRIOUSART: the main site. Read CLAUDE.md and STATUS.md first. I want qriousart.com to be [a front door / an open studio / a home for many artists]. Plan it in plain words before building anything, and keep the forwarding and 'Move my things' working."
The words in the square brackets are three choices and none was picked. So this plan sets out all three, says which a session would pick and why, and stops.

## Clive's choice (27 Dec 2026): C, in a new shape. STILL NOTHING BUILT: questions are with Clive
Clive: "Ideally, I want to go with C." In his words, the main site is for "anyone who wants to sign up to have an account but they should be able to draw a test picture without signing in and then if they want to create an account they can make a free account to save that one picture, but if they want to draw more than three pictures, they need to subscribe", with founding members first. On ages: "initially ... accounts are for people over the age of 16? ... if a child wants an account it would have to be under the adult sign up for it. I guess I'm not quite sure how we do this please advise." On the move: "The move has been successful ... shared links haven't really been given out so it's fine if they don't go to the right place but redirect would be good", and "Don't worry about redirecting to save or move things because that isn't needed now." Clive says AJ "is fine with all of this", is fine with the Apple and the Dog being used as demo sketches, and is "happy for her work to appear on the main timeline". "AJ" in the code can stay. (The yearly price is Clive's to set and is not written in this public project until it is on the site.)

THIS IS NOT THE "C" WRITTEN BELOW. That one gave each artist a room at an address of their own. This one is ONE site at qriousart.com with accounts anyone can make. It is simpler in one way (one site, and an account is the sketchbook login that already exists) and harder in another (strangers, money, and the law about both).

IT CHANGES RULES OF THE PROJECT that say "no exceptions": no sign-up, no accounts for visitors, nothing sold, no email addresses. A session's advice: those rules stay word for word at aj.qriousart.com, and the main site gets rules of its own, written down and agreed by Clive before leg 2.

A SESSION'S ADVICE, for Clive to accept or overrule (given to him in the chat; a session is not a solicitor):
1. THE ACCOUNT HOLDER IS AN ADULT, 18 OR OVER, by a tick, with no proof asked. 16 does not make it easier: the law counts under 18 as a child, a paid agreement with someone under 18 is weak, and a card belongs to an adult. A CHILD DRAWS IN A SKETCHBOOK INSIDE THE ADULT'S ACCOUNT, under a made-up name; nothing about the child is asked or kept.
2. EVERYTHING A MEMBER MAKES IS PRIVATE AT FIRST. The main timeline shows AJ's work only. While no member can see another member's work, the site stays outside most of the Online Safety Act. "Ask to be shown", with approval first, is a later leg with its own written checks.
3. A YEAR, PAID ONCE, THAT DOES NOT RENEW BY ITSELF, with a reminder near its end. No renewal by itself means none of the rules about renewals, and no failed payments to chase.
4. THE CARD IS TYPED ON THE PAYMENT COMPANY'S OWN PAGE, never on the site. The site only learns "paid until this day".
5. NOTHING IS DELETED WHEN A MEMBERSHIP ENDS: the drawings stay, can be seen and downloaded, and no new one is saved past the free number.
6. THE OLD ADDRESS'S PRIVATE FOLDER (AJ's and her friends' logins as they were at the pause) IS SET ASIDE BEFORE THE MAIN SITE HAS ANY SIGN-IN, never deleted and never used: otherwise an old login would open at the main site.
7. "MOVE MY THINGS" stays at qriousart.com as a quiet link and nothing is forced. Old share links and pages still go on to AJ's address where that is cheap.

THE LEGS, a BIG job, each stopping for Clive:
1. THE FRONT DOOR AND ONE TEST DRAWING, no accounts, no money: the sales page, the Apple and the Dog drawing themselves, the main timeline, and a studio at qriousart.com where a visitor draws and watches their own drawing replay, kept on their device. Middling. Not a SAFE part but for the upload.
2. FREE ACCOUNTS, a SAFE part: sign-up open to adults, a small number of drawings kept, getting back in after a lost password, deleting an account, a privacy page and terms.
3. MEMBERSHIP, a SAFE part: paying, and the account opened for a year.
4. LATER: sketchbooks for children inside an account; members' work shown by approval; a membership as a gift.

OPEN, with Clive (asked in the chat, 27 Dec 2026): adult accounts, yes or no; private at first; an email address or a get-back-in word; paid once or renewing; which payment company and UK only or not; how many drawings a member keeps; how many founding places; who answers members; whether every tool is free to try.

## What is at qriousart.com today, from the code
- On every save to `main` the upload sends that address's space a stamped copy of the whole of AJ's site that says "moved" (`tools/site.json`, `.github/workflows/publish.yml`).
- EVERY PAGE THERE, the front page among them, runs `js/core.js` first, which sends the browser on to the same page at aj.qriousart.com. A device that still keeps things at the old address is sent to "Move my things" there instead, every time.
- THE SERVER'S PROGRAM THERE forwards a share link and answers everything else "moved". It changes nothing.
- NOTHING WAS DELETED THERE: the private folder, `shelf/` and every file stay as they were at the pause, so a picture an old message points at still loads, and the old site can be put back.
- THE UPLOAD FINDS OUT WHICH SPACE IS WHICH by reading the front page in each space and looking for the address it says it lives at (`.github/scripts/which-space.sh`). A new front page there must still say it.

## What must stay true whichever is chosen
1. AN OLD LINK STILL ARRIVES. A share link, a replay, a timeline, an invitation, by the page names they have today, go to the same place at aj.qriousart.com. So those page names stay taken at qriousart.com. Only the front page changes its job.
2. A DEVICE THAT STILL KEEPS THINGS THERE IS NEVER SENT PAST THEM. Today that is "sent to Move my things first". The new front page keeps the same look at the device before it shows anything.
3. "MOVE MY THINGS" STAYS at qriousart.com until at least 27 March 2027, and the old site stays ready to put back.
4. THE MAIN SITE NEVER TOUCHES what a device keeps at that address: it does not write into, rename or empty any store or note that `public/js/move.js` names.
5. NOTHING IS DELETED at either address. A sign-in at one address still never works at the other.
6. THE HOUSE RULES HOLD at the main site too: young people use it; no sign-up, analytics, cookies or adverts; nothing loads from another site; no AI; no em dashes; AJ is only ever "AJ".
7. THE MAIN SITE'S PAGES LIVE IN A FOLDER OF THEIR OWN in the project and are laid over the forwarding copy by the upload, never typed into `public/`. The quick round fails if anything but the named pages differs from the forwarding copy.

## The three choices

### A. A front door (small to middling; no new power for anyone; the care is all in the upload and the forwarding)
qriousart.com becomes one light page: what QriousArt is, one drawing that draws itself (a drawing file Clive puts in the project, as every public piece first got there), and a big door, "AJ's studio and gallery", to aj.qriousart.com. A second button, "Draw something now", opens the studio at AJ's address, where anyone can already draw with no sign-up and everything stays on their device.
- IT KEEPS NOTHING ON A DEVICE AND ASKS THE SERVER NOTHING. So nothing about "Move my things", the lockers or the sign-ins can be upset by it.
- WHAT CHANGES FOR PEOPLE: someone who types qriousart.com lands on the front door and taps through, where today they are carried straight to AJ's front page. Every other old link behaves as now.
- THE WORK: the page; the upload laying it over the forwarding copy; the look at the device first (rule 2); new lines in the quick round and in `tools/tests/move.js`; the live reads at the end of the upload. Two legs: build and try on a side line, then live on Clive's word.

### B. An open studio (middling to big; not advised before 27 March 2027)
qriousart.com becomes a studio for anyone, with AJ's gallery as one part of it.
- THE SNAG. A browser keeps drawings by address. A studio at qriousart.com would keep new drawings in the very place where drawings left behind from AJ's old site still wait to be moved. The site could no longer tell "left behind, move me" from "drawn here yesterday", so "Move my things" and the forwarding could not both stay honest. It is, in effect, half undoing the move.
- THE HONEST SMALL VERSION is choice A's second button: the door opens the studio that already exists at AJ's address.
- THE REAL VERSION (a studio of its own at the first address, or at an address of its own such as a third name) is a second copy of the studio to keep in step, and is best planned after the three months, when nothing is left behind at qriousart.com.

### C. A home for many artists (BIG; a SAFE part from its first leg; needs AJ's word as well as Clive's)
qriousart.com becomes the house, and each artist has a room at an address of their own, as AJ has.
- IT CHANGES A RULE OF THE PROJECT: "only AJ's work is public". The rule would become "in each room, only that room's artist decides what is public", and everything that guards AJ's sign-in would have to guard each artist's.
- IT IS ABOUT YOUNG PEOPLE: who may have a room, who asks them and their parents, what name they go by, who can take a room down. Those are Clive's and the families' answers, not a session's.
- THE CODE SAYS "AJ" IN MANY PLACES (the words on the pages, "Ask AJ to show this", the names of the server's program and its script). The artist's name would have to become one setting, as the address did, and the upload would have to serve a space for each room.
- AT LEAST FIVE LEGS, each stopping for Clive. The host's "too many at once" guard would matter more.
- A FIRST STONE THAT COSTS NOTHING: choice A laid out as a row of doors with one lit, AJ's. A second room is then one more door, when and if it comes.

## What a session would pick, for Clive to overrule
A, laid out as a row of doors (so C can grow from it), with "Draw something now" (the cheap part of B). It is the only one of the three that cannot upset the move, and it closes neither of the others.

## Open, for Clive (and AJ where it says)
1. WHICH OF THE THREE, or the blend above.
2. WHO THE FRONT DOOR IS FOR FIRST: people who want to draw, people who want to watch AJ draw, or parents and teachers.
3. A DEVICE THAT STILL KEEPS THINGS AT QRIOUSART.COM: sent to "Move my things" first, as now (a session's pick, until 27 March 2027), or shown the front door with a plain notice on top.
4. THE DRAWING THAT DRAWS ITSELF on the front door: which one, and is AJ happy for it to stand there (AJ's call). Or the example egg until she chooses.
5. AJ: "QriousArt by AJ" becomes one room of a bigger QriousArt. Is that what she wants it called?
6. BEFORE IT GOES LIVE: AJ's friends told the new address, and "Move my things" made on each device AJ draws on (both still on the list from the move). Not needed for building on a side line.

## The legs, if A is chosen
1. BUILD AND TRY, on a side line, nothing live: the page in its own folder; the upload's copy for the first address made as "the forwarding copy with the front door laid over it"; the front page still says which address it lives at; the quick round and the tests hold rules 1 to 7. STOP and show Clive.
2. LIVE, only on Clive's word: one save to `main`; then both addresses read signed out, an old share link, an old replay link, an old invitation, a device with things kept and a device with none.

## As built
(Nothing yet.)
