# The main site: what qriousart.com becomes

Purpose: the plan, in plain words, for what the first address shows now that AJ's site lives at aj.qriousart.com | Read when: before any leg of the `mainsite` run | Written: 27 Dec 2026, from the baton Clive pasted. Clive chose C in a new shape on 27 Dec 2026 (the section just below). LEG 1 IS LIVE since 28 Dec 2026 and LEG 2 the same day (see "As built"); LEG 3 IS PLANNED, NOT BUILT (the last section); legs 4 and 5 are not started.

## What Clive asked (27 Dec 2026)
"QRIOUSART: the main site. Read CLAUDE.md and STATUS.md first. I want qriousart.com to be [a front door / an open studio / a home for many artists]. Plan it in plain words before building anything, and keep the forwarding and 'Move my things' working."
The words in the square brackets are three choices and none was picked. So this plan sets out all three, says which a session would pick and why, and stops.

## Clive's choice (27 Dec 2026): C, in a new shape. LEG 1 IS LIVE since 28 Dec 2026 (see "As built"), nothing else is built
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

## Leg 2, the small print: LIVE since 28 Dec 2026 (see "Leg 2 as drafted" at the end)
WORDS, NOT MACHINERY: no accounts, no money, nothing stored. It makes three things.
1. THE MAIN SITE'S OWN RULES, written into the project (`CLAUDE.md`, a rule of its own), which legs 3 to 5 must obey. AJ's address keeps its rules word for word. From what Clive has settled: the account holder is an adult, 18 or over, by a tick, and a child draws in a sketchbook inside the account under a made-up name; the adult's email address only, for signing in, getting back in, receipts and reminders, never shown and never passed on; everything a member makes is private, and sharing is by a private link, for paying members, switched on by the adult for each sketchbook, with a report line Clive looks at within two working days; the card is typed only on the payment company's page; three drawings free, 500 for a member, four sketchbooks in a family; nothing is deleted when a membership ends; no adverts, no tracking, nothing loaded from another site, no AI.
2. THE SMALL PRINT ON THE MAIN SITE, in `main/`, linked from the front door's footer: who runs the site, the privacy words, the terms. A session advises ONE PAGE with three headings and a short part a child can read at its top. It says what is true TODAY (nothing a visitor draws is sent to us) and, marked "from the day memberships open", what a member is agreeing to. CLIVE: "Both but don't over promise ... describe ethos and intentions rather than promise." So: plain fact only where the law needs a fact; "we aim to" for the rest.
3. THE SELLER'S NAME, NUMBER AND REGISTERED OFFICE on that page: the first time they are in this public project. The seller is Clive's own company (28 Dec 2026), its office a work address.
ALSO IN LEG 2: a written risk check for a site children are likely to use (the Children's Code asks for one). A session advises that Clive keeps it, off this public project, and the page carries a short summary.
WHAT THE CODE NEEDS: the page's name added to `QA.FRONT_PAGES` (`public/js/core.js`) and to the quick round's rule 3b; a name no file of AJ's site has; `node tools/tests/front.js` taught the page; the front door's answer about stopping paying pointed at the terms. Nothing for the server.
HOW IT RUNS: (1) the answers agreed in the chat; (2) the drafts on a side line, nothing live, every word read by Clive (he does not want a solicitor: "No."); (3) live on his yes, as a one shot relay.
WATCH OUT: (1) a company's website must show its registered name, number and registered office, so the office's town will be on the same site as AJ's work (Clive said on 28 Dec 2026 the town "is fine"; the office is not a home). (2) With his company as the seller, the tax of selling in other countries is the company's from the first sale abroad: to settle before leg 4, and the terms say only "where memberships can be bought is shown when you pay". (3) Neither address tells search or AI robots anything today: a drawing on show can be copied by anyone and anything that can see it. A file asking them to keep out is a request, not a lock.
SETTLED BY CLIVE (28 Dec 2026, second round): one page; the reminders and the 14 day refund, "Yes"; the robots file, "Yes". STILL OPEN: the company's number and its registered office as Companies House has them; its ICO number; where the hosting company keeps its computers and how long it keeps the record of visits.

## As built
### Leg 1 (28 Dec 2026): the front door and a test studio. LIVE since 28 Dec 2026
WENT LIVE 28 Dec 2026, 04:04 UTC, save `6384999` on `main` (Clive: "Yes, go live with leg 1, as a one shot relay ... The info@ mailbox exists."). The one word in `tools/site.json` is "front", and AJ's studio is "AJ and her friends only" from the same save. What the upload and a session read at both addresses is in `STATUS.md`: every line as the relay wrote it, AJ's public list 9 pieces before and after, nothing put right afterwards. Not tried: a real phone, Safari, a letter to info@.
Clive's go: "Ok" to starting on a side line; the look "Looking its own. Maybe switchable Themes."; "Go live and say coming soon."

WHAT A VISITOR GETS at the first address:
- THE FRONT DOOR (`main/index.html`, `main/css/front.css`, `main/js/front.js`): what the site is, AJ's Dog drawing itself in about half a minute (on a phone only after a tap, so a phone that did not ask fetches nothing heavy), "Draw something now", "Draw along with the Apple", what makes it different, the prices marked "Opening soon", a list for parents and carers, a door to AJ's gallery, five honest answers, and an address for questions. Three looks: Paper, Ink, Pop.
- A TEST STUDIO: the studio, the replay, step cards and My timeline, the very same files AJ's site uses. Three drawings are kept on the device (`QA.FRONT_KEEP`); a fourth is not started, and the notice shows the way to the three.
- THE TWO DEMO PIECES, AJ's, put in the project as files: `main/art/dawg.qriousart.json` and `main/art/apple.qriousart.json`, with their pictures in `main/img/`. They are also the Main timeline there.

HOW IT IS MADE, so the move is not disturbed:
- A THIRD KIND OF COPY for the first address: `old_mode` "front" in `tools/site.json`, beside "paused" and "moved". `node tools/address.js --stamp <copy> --as <first address> --mode front --to <AJ's address>` stamps the copy as "moved" is stamped, with two differences: the pages are told "front" (one line of `js/core.js`), and the main site's files (`main/`) are laid over the copy. THE SERVER'S PROGRAM IN THE COPY STILL SAYS "moved": it forwards a share link and refuses everything else, so nothing at that address can be signed in to, sent or changed.
- `main/` may hold pages, styles, scripts, pictures and drawings only; never a program for the server, and never a file with the name of one of the site's own files, except the front page and the list of pieces (`tools/address.js`, `layFront`).
- IN THAT COPY only the pages in `QA.FRONT_PAGES` work (`public/js/core.js`): the front page, the studio, the replay, step cards, the lesson page, the timeline and "Move my things". Every other page goes on to the same page at AJ's address, at once, with the rest of its address whole. A device that keeps things is NOT sent to "Move my things" first any more (Clive: "that isn't needed now"); the page is still there.
- THE SIGN-IN SCRIPT IS SILENT THERE (`public/js/aj.js`, `FRONT`): no question is asked of the server, no Sign in button is made, and the public list (`shelf/index.json`) is not fetched. My timeline's words there speak of the device and a backup file, not of signing in; the header drops "by AJ" and the links to the paper desk, doodles and pads.
- THE UPLOAD (`.github/workflows/publish.yml`): when the setting says "front", the copy is stamped with the save's number a second time (`bash tools/stamp.sh <number> <copy>`), because the front door is laid in after the first stamping. The upload still tells the two spaces apart by the address each front page says it lives at: the front door carries that line, and the stamping writes the address into it.
- THE SWITCH `front` (`QA.SWITCHES`): off, a "front" copy behaves as a "moved" one again.

WHAT HOLDS IT: the quick round's rule 3b (`tools/check.sh`): the front door sends nothing, asks the server nothing, fetches only its one drawing, writes only the look chosen, names no other site; `main/` clashes with nothing; the pages of the main site, the three drawings and the silence of the sign-in script are as written here; and a copy stamped "front" differs from a copy stamped "moved" ONLY by the main site's own files and one line. And the kept test `node tools/tests/front.js` (49 checks): the front door in three looks on a computer and a pretend phone, a test drawing, three at a time, the pages of the main site, every other page going on to AJ's address, the server's refusals, the switch off.

AJ'S STUDIO FOR AJ AND HER FRIENDS ONLY (the switch `friendsonly`; Clive: "Yes", and "Just studio"), built the same day, live by the same word:
- `tools/address.js` writes a third line into `public/js/core.js`, `QA.MAIN`: the main site's address when the setting says "front", empty otherwise, and empty in every copy made for the first address. `QA.FRIENDS_ONLY` is true only where the site lives, at its own address, with `QA.MAIN` set and the switch on.
- THE STUDIO'S TWO DOORS TO A NEW DRAWING (`showNew` and `fresh` in `public/js/studio.js`) then ask who is signed in (`QA.aj.me`, which asks the server only on a device that has signed in before). Signed in: the drawing starts. Not signed in: the notice "This studio is for AJ and her friends", with "Draw at" the main site, "AJ's front page" and "My timeline". The server not answering: the drawing starts.
- NOT HELD: a drawing the device already keeps (it opens and is drawn on), Duplicate, "Edit as a new copy", opening a file, the paper desk, doodles, pads. It is a nudge, like the three drawings at the main site.
- The notice has no direct link to the sign-in page (the quick round's rule on where that page is linked; changing it is Clive's call).
- Holds: quick round rule 3c, `node tools/tests/friendsonly.js` (21 checks; `--main` on `tools/address.js --stamp` makes its test copy).

TO GO LIVE (Clive's word only; DONE 28 Dec 2026): the one shot relay in `docs/RELAY.md`, "Going live with leg 1" (legs G0 to G4, and the baton). In short: the one word in `tools/site.json`, `node tools/address.js --write`, both rounds and the tests, one save to `main`, then both addresses read. TO TAKE IT BACK: the word back to "moved", `--write`, and a save to `main`.

NOT IN LEG 1, each on Clive's word: the seller's name, the terms, the privacy page and the main site's own rules (leg 2); accounts (leg 3); money (leg 4); sharing (leg 5).

### Leg 2 as drafted (28 Dec 2026): the small print. LIVE since 28 Dec 2026
WENT LIVE 28 Dec 2026, save `c478c8d` on `main` (Clive: the registered office "Not a home, use it"; "Yes, go live"; the rules, "Yes, I agree them"). The blanks below were filled in the page that day, the switch is on, and the rules are in `CLAUDE.md`. What both addresses answered is in `STATUS.md`. The company's details are written in the page and nowhere else in the project.
Clive's go: his second answers (`DECISIONS.md`). He reads every word before it goes live; no solicitor ("No.").

WHAT IS THERE:
- THE PAGE, `main/smallprint.html`, "The small print": the short version (for someone under 18), who we are, your privacy (what is true today; your rights; and, in a box marked as a plan, when accounts open), the terms (today; and, in a box marked as a plan, from the day memberships open). Words only: no form, no picture, nothing to type into. It runs `js/core.js` and `js/front.js` (the three looks, the address to write to) and nothing else.
- THE BLANKS, each marked "TO FILL IN" in the page while it was a draft: the date; the company's registered name, where it is registered, its number and registered office; its ICO number; where the hosting company keeps its computers and how long it keeps the record of visits. Not in the project until the day it went live; the sentence about the hosting company gives no number of days.
- THE SWITCH `smallprint` (`QA.SWITCHES`), off while a draft, ON since it went live. On, `smallprint.html` joins `QA.FRONT_PAGES` and the front door shows two things that point at it (a link in its foot, and a sentence in the answer about stopping paying; both `data-small hidden` in `main/index.html`, shown by `main/js/front.js`). Off, the page goes on to AJ's address like any page that is not the main site's.
- THE ROBOTS FILE, `public/robots.txt`, the same at both addresses: the robots that gather pages to train AI are asked to keep out of the whole site. Search engines and message apps' previews are not. A request, not a lock.
- THE MAIN SITE'S OWN RULES, a draft of eleven: `docs/ideas/main-rules.md`. Into `CLAUDE.md` on Clive's yes.
- THE RISK CHECK (the Children's Code asks for one): written 28 Dec 2026 and given to Clive as a file in the chat. He keeps it. It is not in the project.

WHAT HOLDS IT: the quick round's rule 3b now reads every page in `main/` (nothing of the server, a cookie or the device's stores; no other site's address), and for the small print: `js/core.js` first; no form, picture or anything to type into; the switch decides whether it is a page of the main site and whether the front door points at it; AND THE SWITCH CANNOT BE ON WHILE "TO FILL IN" IS ANYWHERE IN `main/` (tried: it fails). `node tools/tests/front.js`, part 8, ten more checks (59 in all): off, nothing points at it and it goes on to AJ's address; on, it opens from the foot of the front door, has its four parts, the address to write to, no form, the look chosen, asks the server nothing, and fits a phone.

CHECKED on 28 Dec 2026, on a session's computer: the quick round; `front.js` 59; `friendsonly.js` 21; `pause.js` 22; `move.js` 95. The server's two files did not change. NOT CHECKED: a real phone, Safari.

TO GO LIVE (DONE 28 Dec 2026), only on Clive's word, after he has read the page and given the blanks: (1) fill every "TO FILL IN" in `main/smallprint.html`, the date among them; (2) the switch `smallprint` to on; (3) if he has agreed the rules, move `docs/ideas/main-rules.md` into `CLAUDE.md`; (4) `node tools/build-index.js`, `bash tools/check.sh`, `node tools/tests/front.js`; (5) one save to `main`, having read `docs/ideas/newhome.md` "Leg 3"; (6) read both addresses slowly: the small print opens at the first address from the foot of the front door and says the company's details; `robots.txt` answers at both; AJ's public list holds as many pieces as before. TO TAKE IT BACK: the switch off, and a save to `main`.

WATCH OUT: (1) A SAVE TO `main` FROM THIS SIDE LINE BEFORE THAT would put the robots file live at both addresses (Clive said yes to it) and upload the draft page to the first address, where it would not be linked and would go on to AJ's address; nothing else. (2) AJ'S OWN ADDRESS HAS NO PRIVACY WORDS OF ITS OWN, though it keeps logins and drawings for AJ and the friends she invites: not part of this leg, raised with Clive. (3) The page says the 14 days count after any payment and names the payment company; both are Clive's to change.

## Leg 3, free accounts with an email address: THE PLAN (28 Dec 2026). NOT BUILT, waiting for Clive's answers
Clive, 28 Dec 2026: "plan leg 3 in plain words before building anything: free accounts with an email address at the main site, a SAFE part ... Discuss with me first and ask what you need. Nothing live." This is a session's plan and advice, for him to accept or overrule. NOTHING HERE IS AGREED UNTIL HE SAYS SO. It obeys THE MAIN SITE'S OWN RULES (`CLAUDE.md`), and AJ's address is not touched by any of it.

WHAT A PERSON GETS:
1. ON THE FRONT DOOR: "Make a free account" and "Sign in". The prices stay "Opening soon".
2. SIGNING UP: an email address, a password (eight letters or more), a tick for "I am 18 or over" and a tick for the small print. Then A CODE OF SIX NUMBERS is sent to that address and typed into the same page. A code, not a link: a link in an email often opens in a different browser from the one that keeps the test drawing, and the person would arrive signed in where their drawing is not. The code lasts 30 minutes and takes five tries.
3. NO ACCOUNT EXISTS UNTIL THE CODE IS RIGHT. A sign-up that is waiting (the address, the password scrambled, the code scrambled) is kept for 30 minutes and then dropped.
4. ONE SKETCHBOOK, under a made-up name. The page suggests one (two plain words, such as "Blue Fox") so that nobody is led to type a child's real name; it can be changed.
5. THREE DRAWINGS KEPT, that follow the account to any device it signs in on. The same machinery AJ and her friends have: a studio drawing saves by itself, a step at a time, and comes down on another device. Studio drawings only.
6. THE DRAWINGS A DEVICE ALREADY KEEPS: on signing up the person chooses up to three to put in the account. The rest stay on the device as they are. Nothing is removed, and nothing is sent that was not chosen.
7. GETTING BACK IN: "I forgot my password" asks for the address, sends a code, and takes a new password. Every other device is then signed out. The page answers the same whether or not the address has an account, so nobody can use it to find out who has one.
8. CHANGING THE PASSWORD, AND THE EMAIL ADDRESS (a code goes to the new address, a note to the old one).
9. CLOSING THE ACCOUNT: the password, asked twice, with "Save my drawings as files first". Everything in it is then removed.
10. THE LETTERS, five, words only, no pictures, nothing that follows the reader: the sign-up code; the get-back-in code; "your password was changed"; "your email address was changed" (to the old address); "your account is closed". Replies go to the info address.

NOT IN LEG 3: money; more than one sketchbook (the family account is leg 4); sharing (leg 5); the yearly tidy of unused free accounts and its reminders. The days the tidy needs are noted from the start (the day made, the day of the last sign-in), but the post that goes out on a timetable is built with leg 4, when renewal reminders need the same thing; no account can be a year old before 28 Dec 2027.

HOW IT IS KEPT SAFE:
- THE OLD PRIVATE FOLDER IS SET ASIDE BY NEVER BEING OPENED. The main site keeps what it keeps in a NEW folder with a name of its own, beside the old one. The old folder (AJ's and her friends' logins as at the pause) is not renamed, moved or deleted, because the old site must stay ready to put back until at least 27 March 2027 (`docs/ideas/newhome.md`, "Leg 3"). The quick round fails if the main site's state can open the old folder. So an old login can never open at the main site.
- ONE PROGRAM FOR THE SERVER, AS NOW, WITH A THIRD STATE. Today the copy for the first address has the program saying "moved". For accounts it says "front": the account questions answer there; EVERY QUESTION OF AJ'S (her sign-in, invite words, friends, what is on show) is refused there as it is today; a share link is still forwarded; and at AJ's address every account question is refused. This reuses the checks a drawing already goes through instead of writing them a second time. IT CHANGES ONE LINE OF `CLAUDE.md` ("the server's program in that copy still says moved"), on Clive's yes. `main/` still never holds a program for the server.
- ONE COOKIE, set only by a sign-in, under the rules of the two that exist.
- AGAINST ROBOTS AND MISUSE, with nothing loaded from another site (so no puzzle from a puzzle company): a hidden box only a robot fills in; a limit on codes sent to one address and across the whole site; five wrong codes or passwords rest that address for 15 minutes; and A CEILING ON FREE ACCOUNTS at opening (a session suggests 300), at which sign-up shuts itself with a kind notice until Clive raises it.
- THE SMALL PRINT CHANGES FIRST (rule 10): what is in its box "When accounts open" becomes plain fact, with a new date, and it names the few more things kept (the questions below).
- TRIED WITH MADE-UP PEOPLE on a session's computer. In the tests a letter is written into a folder, never sent.
- GOING LIVE IN TWO STEPS: first live but not pointed at from the front door, so that Clive makes the first real account with his own address and sees the code arrive (in Gmail, and one other kind of mailbox). Then one small save shows the two buttons. Whether the post arrives cannot be known before the real server sends one.

ITS SIZE: BIG, bigger than leg 1, several sessions. Six short legs, each one save on a side line: (a) the small print's new words drafted, the rule's new line, and the server's tests written first; (b) the server: sign up, the code, in and out, forgot, change, close, the new folder, the limits; (c) the post and the five letters; (d) the pages: the account page in `main/`, the front door's buttons, My timeline signed in, choosing up to three; (e) the walk with made-up people, the notes, STOP for Clive; (f) live, in the two steps above, only on his yes. KEPT SMALLER BY: reusing the locker's machinery; one sketchbook only; the timetable post left to leg 4.

ASKED OF CLIVE (28 Dec 2026), a session's pick in brackets:
1. A code typed into the page, or a link in the email. (A code.)
2. A FEW MORE THINGS KEPT than rule 2 lists, each needing his yes and the small print changed first: the day the account was made and the day the two ticks were given; the day of the last sign-in; the sign-ins in use on devices, scrambled; a sign-up that is waiting, for 30 minutes; the times of wrong tries; and, against robots, a scrambled fingerprint of the internet address a sign-up came from, kept for a day. (Yes to all six. The site keeps no internet addresses of its own today.)
3. A ceiling on free accounts at opening, and the number. (Yes, 300.)
4. Closing an account: removed at once, or set aside 14 days first. (At once, after the password and asking twice: it is what the small print says.)
5. "Tell me when memberships open": a box at sign-up, NOT ticked, for one letter, once. Without it the rules do not let the site write to free members when memberships open. (Yes.)
6. Going live in two steps. (Yes.)
ONLY CLIVE CAN FIND OUT: (a) where the info mailbox is kept (with the hosting company, or somewhere else), and which address the letters should come from; the domain needs two records that tell Gmail and the others our server's post is really ours, or the code lands in spam; (b) whether the hosting keeps daily backups of the whole space, the private folders among them: once members' drawings live on the server, a backup is what stands behind "we keep your drawings"; (c) the risk check he keeps needs a new part for accounts (a session can draft it, as before, as a file in the chat).

A SESSION WOULD DECIDE, for him to overrule: the three drawings are counted as My timeline and the scrapbook together, and the bin holds up to three more; a drawing is 10 MB at most, as everywhere; a sign-in lasts 30 days on a device, as at AJ's; the account page is `main/account.html`; a new switch, `accounts`, and a second for the front door's buttons.

WATCH OUT: (1) from this leg the first address keeps personal details (email addresses). If they ever leak, the law gives 72 hours to tell the ICO. (2) A device that still keeps drawings from AJ's old site at the first address will be offered them at sign-up like any others; nothing is sent unless chosen. (3) AJ's own login does not work at the main site, by design; if she wants to draw there she has a sketchbook inside an adult's account like anyone. (4) Someone can type another person's address into the sign-up box; that person gets one short letter with a code and "if this was not you, do nothing", and the limits stop it being done many times.

