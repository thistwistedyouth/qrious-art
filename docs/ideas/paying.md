# The relay `paying`: memberships at the main site. THE PLAN, 28 Dec 2026. AGREED BY CLIVE THE SAME DAY ("Yes to all seven"), NOT BUILT

Purpose: the plan in plain words, the contract and the open questions for memberships at the first address (leg 4 of the run `mainsite`, the first of two relays; the second, `together`, is outlined at the end) | Read when: before any leg of the relay `paying` (`docs/RELAY.md`) | Written: 28 Dec 2026, from what Clive settled in the chat that day (`docs/ideas/mainsite.md`, "Settled and proposed in chat, 28 Dec 2026"; `DECISIONS.md`)

This is a session's plan and advice, for Clive to accept or overrule. HE AGREED IT ON 28 Dec 2026 ("Asked of Clive", below). It obeys THE MAIN SITE'S OWN RULES (`CLAUDE.md`) but for the two it asks to change (rules 1 and 2, below), and AJ's address is not touched by any of it. NO PRICE IS WRITTEN IN THIS PLAN OR IN ANY NOTE: the prices are on the site's own pages, they are Clive's, and the sums themselves are set by him in Stripe.

## What is settled (Clive, 28 Dec 2026)
- TWO RELAYS, each ending in something live: `paying` (this plan), then `together` (drawing buddies and the rest).
- STRIPE: a separate account in test mode; Stripe's prebuilt checkout on Stripe's own page, never embedded; the statement name; the key reaches the server BY CLIVE'S OWN HAND, in a small file in the main site's private folder; the webhook secret later, the same way. A key is never in the chat or the project.
- MONEY HOUSEKEEPING IS ON STRIPE'S SIDE: stopping a renewal and changing a card on Stripe's own page, receipts sent by Stripe, refunds done by Clive in Stripe, and the products made there by him.
- THE HOST allows the private folder and its backups cover it. How long a backup is kept is not known, so nothing promises one.
- A FAMILY ACCOUNT: each sketchbook has a password of its own, so that one child cannot spoil another's drawings, and the adult oversees all. THE SHAPE IS A LOCK ON A FAMILY DEVICE (Clive: "Lock on family device"): the adult signs in once on a device and sets it up for the family; that device then shows the family's sketchbook names, and each opens only with its own password. A child's password works nowhere else.

## What a person gets
1. ON THE ACCOUNT PAGE, signed in: "Become a member", with two kinds: one sketchbook, or a family of four. A button sends the person to Stripe's own page to pay. They come back to a page of ours that says "Thank you" and waits a few seconds for Stripe to tell our server.
2. A MEMBER'S SKETCHBOOK KEEPS 500 DRAWINGS (rule 6), where a free one keeps three. Everything else about a drawing is as today: it saves by itself, a step at a time, and follows the account to any device.
3. A FAMILY: four sketchbooks in all, the adult's own counted. Each has a made-up name the page suggests (two plain words), and a password of its own.
4. THE FAMILY DEVICE. Signed in, the adult taps "Set this device up for our family". From then, on that device, anyone sees the family's sketchbook names and opens one by its password. The adult can take a device out of the family again, on any device they are signed in on.
5. THE ADULT OVERSEES, always by the adult's own password: sees every sketchbook and can save files from it; sets a new password for a child and never sees the old one; can move a drawing to the bin, which keeps it. The adult drawing on a child's drawing makes a copy in the adult's own sketchbook, so the child's stays as it was.
6. "MANAGE MY MEMBERSHIP" opens Stripe's own page: stop renewing, change the card, see receipts. A membership that stops renewing runs to the end of the year paid for.
7. REMINDERS by letter about 30 days and about 7 days before a membership renews (rule 5).
8. CHANGING THEIR MIND within 14 days: the person writes to the info address; Clive gives the payment back in Stripe; Stripe tells our server and the membership ends.
9. WHEN A MEMBERSHIP ENDS nothing is removed. Every sketchbook can still be opened, looked at and saved as files, for at least a year, with letters before anything is removed (rule 7). Only adding more needs a membership.
10. FOUNDING MEMBERS: the server counts paid memberships, and the first 100 carry the mark "Founding member" on their account page.
11. "MEMBERSHIPS ARE OPEN": one letter, once, to those who ticked the box at sign-up. Sent only on Clive's word, on the day the buttons go on.
12. THE YEARLY TIDY of free accounts nobody signs in to (rule 7): two letters, then set aside three months, when one sign-in brings it back, then removed. No account can be a year old before 28 Dec 2027, so it is built and tried with made-up dates and does nothing in real life until then.

NOT IN THIS RELAY, all in `together`: drawing buddies, places as gifts, a group's timeline, names from the site's lists, the members' gallery by Submit and approval. Sharing by a private link is left until after launch (Clive agreed).

## How it is kept safe
- OUR PAGES LOAD NOTHING FROM STRIPE. The browser is sent to Stripe's page, a page of its own, and comes back. Our server talks to Stripe's server directly.
- ONLY STRIPE'S OWN MESSAGE TURNS A MEMBERSHIP ON. The browser coming back to "Thank you" proves nothing and changes nothing. (The message is Stripe's "webhook": Stripe's server tells ours that a payment happened.)
- THAT MESSAGE IS CHECKED by its secret before the server looks at anything in it; one that fails is refused with one same answer. The account is found from a reference our own server made when it started the payment, never from an address or a name in the message. The same message twice changes nothing, and an older message never undoes a newer one.
- THE SITE LEARNS ONLY: paid until which day, which kind, whether it renews, and Stripe's own reference codes for the member and the membership (needed to open "Manage my membership" and to match Stripe's messages). No card, no name, no home address.
- OUR SERVER DOES NOT HAND THE EMAIL ADDRESS TO STRIPE. The person types an address on Stripe's page themselves, for Stripe's receipt. So rule 3 ("never passed on") stays true as written, at the cost of typing it once more.
- WITH NO KEY FILE ON THE SERVER, PAYING IS SHUT: the page says memberships are not open yet. A test key makes every paying page say plainly "TEST: no money moves", so a test can never be taken for the real thing.
- THE KEY FILE holds the key, the webhook secret and Stripe's two product references, all by Clive's hand. The program reads them from that one file and never puts any of them in an answer, a log or a letter. The quick round fails on anything shaped like a Stripe key anywhere in the project.
- A CHILD'S PASSWORD is kept scrambled, works only on a device the adult set up, and rests after five wrong tries, as every password here does. Signed in to one sketchbook, the server finds that sketchbook from the sign-in and never from the question, and tells or changes nothing of another.
- THE DAILY WORK (reminders, the tidy) is started by the host's own timer, once a day, and cannot be started by a visitor. Doing it twice in a day sends nothing twice.
- THE LETTERS are words only, the same words for everyone, as the five that exist: nothing a person typed is in a letter but the address it goes to.
- THE SMALL PRINT CHANGES FIRST (rule 10): the boxes "When memberships open" become plain fact, in the same save that makes them true, with a new date.
- TRIED WITH MADE-UP PEOPLE AND A PRETEND STRIPE on a session's computer. A session never holds a key, a real card, a real address or a real password.
- GOING LIVE IN THREE STEPS, each on Clive's word: (1) live but not pointed at, with the TEST key: Clive pays with Stripe's made-up card and sees the membership turn on, stop renewing and end on a refund; (2) Clive swaps in the live key by hand, pays once for real and gives it back; (3) the buttons go on, and the one letter goes out.

## What it asks to change in the agreed rules (each needs Clive's yes; the small print changes first)
- RULE 1 ("nothing about a child is asked or kept"): a password a child chooses for their sketchbook is kept, scrambled. Still no real name, age, school, photo or contact.
- RULE 2 (kept, and no more) gains: for each sketchbook a scrambled password; which devices are set up for the family, scrambled; the kind of membership, paid until which day, whether it renews; Stripe's two reference codes; the founding mark and its number; the days the reminder and tidy letters were sent; and for an account set aside by the tidy, the day.
- RULE 6 (the numbers) is unchanged: 500, four, 100. The four counts the adult's own sketchbook.

## Asked of Clive (a session's pick in brackets)
1. Four sketchbooks in all in a family, the adult's own counted. (Yes.)
2. A child's password: at least four letters or numbers, where the adult's stays at eight. A young child cannot manage eight, and the lock only works on a family device with five tries. (Yes.)
3. The email address is not handed to Stripe; the person types one on Stripe's page. (Yes: rule 3 stays as written.)
4. The more things kept, as listed above. (Yes.)
5. When a family membership ends, every sketchbook stays and opens with its password, to look and save; none can add a drawing while it holds three or more. (Yes.)
6. The founding mark goes to the first 100 memberships paid for, counted by the server; a number freed by a refund is not given out again. (Yes.)
7. Going live in the three steps above. (Yes.)
SETTLED BY CLIVE (28 Dec 2026): "Yes to all seven". TAKEN AS yes to each as a session picked it, to the new wording of rules 1 and 2 that they need, and to the small print changing first for them; the new words are still his to read before anything is live. The baton in `docs/RELAY.md` may be pasted.

## Only Clive's hands can do (exact clicks are given to him at the end of the build)
- THE KEY FILE: the test key, later the live key, the webhook secret, and the two product references, pasted into one small file in the main site's private folder with the host's file manager.
- IN STRIPE: the two products; the address our server listens on for Stripe's messages; the page people manage a membership on; the receipts switched on.
- AT THE HOST: one daily timer.
- THE WRITTEN RISK CHECK he keeps off this project gains a part for paying and for children's passwords; a session drafts it as a file in the chat. A session is not a lawyer.

## The contract (what the builder may not change without Clive; small things are the builder's, each listed for him)
- THE SWITCHES: `paying` (the server's paying questions, the family and the account page's new parts) and `payopen` (the buttons on the front door and the account page that lead to paying). BOTH OFF until going live. With `paying` off every answer the server gives today is unchanged.
- ONE PROGRAM FOR THE SERVER STILL (`public/api/aj.php`) and one script that asks it anything (`public/js/aj.js`). The new questions all start `pay` or `fam`. They answer only in the state "front", only in the main site's private folder. WHERE THE SITE LIVES (AJ's address) EVERY ONE IS REFUSED and no answer changes: `bash tools/locker-test.sh` keeps its 552. `bash tools/accounts-test.sh` keeps every answer it has but where this contract names a change (the number of drawings for a member; more than one sketchbook).
- STRIPE'S MESSAGE is the only question that may come from outside a browser. It is refused unless its secret checks, before anything in it is read; it never signs anyone in, never sets a cookie, and can change only one thing: an account's membership.
- KEPT, AND NO MORE: what free accounts keep today, and the list under rule 2 above. ANYTHING MORE IS A STOP.
- THE NUMBERS: 500 drawings in a member's sketchbook; four sketchbooks in a family; 100 founding marks; a child's password four letters or numbers at least; five wrong tries rest it 15 minutes; a free account's numbers and the locker's own numbers do not change. The quick round fails if 500, four or 100 changes.
- NOTHING IS REMOVED WHEN A MEMBERSHIP ENDS. The tidy sets an account aside before it removes anything, and removes only after its letters and its three months.
- THE KEY FILE is read in one place. Without it paying is shut. No key, secret or product reference is in the project, an answer, a log or a letter.
- THE POST: the server's own, as today. On PHP's own server a letter is written into a folder and never sent.
- THE PAGES load nothing from another site. A password is put in the question that needs it and kept nowhere. A new store or note on a device is named in `public/js/move.js`. On a family device one sketchbook's drawings are never shown to or saved into another.
- THE TESTS, kept: a new round of the server's questions with made-up people and a pretend Stripe (`tools/paying-test.sh`, written first); a walk in a test browser (`tools/tests/paying.js`); and every test that passes today still passing with the switches off AND on.

## Watch out, for the builder
1. A SESSION'S COMPUTER MAY NOT BE ABLE TO OPEN STRIPE'S PAGES, and a session never holds a key. So everything about Stripe that the build leans on (the names of its messages, how a message is signed, how a payment is started) is written down in "As built", marked "to be proved in test mode", and step one of going live proves each. If something cannot be settled without Stripe's own pages, that is a STOP: Clive can allow a session to read them.
2. The quick round counts things in `public/api/aj.php`; a count changes only where the new code is the reason, in the same save, listed for Clive.
3. Stripe's message arrives with no cookie and from Stripe's computers: the checks that refuse a question from another site must let exactly that one through, and nothing else.
4. A membership paid for an account that is then closed: closing must say plainly that the membership should be stopped on Stripe's page first, and the server must not leave a renewal running for an account that no longer exists.
5. The host passes pages through computers of its own (found in `accounts`), so a limit for one internet address may be a limit for the whole site.
6. Read `docs/ideas/newhome.md` "Leg 3" and `docs/ideas/mainsite.md` "As built" before touching the upload or `main`.

## Its size
BIG, about the size of `accounts`: seven short legs, several sessions, one save a leg on a side line (`docs/RELAY.md`, "Run: `paying`"). Kept smaller by: Stripe's own pages for paying, managing and receipts; the lock on a family device in place of a sign-in of the child's own; gifts and groups left to `together`.

## The second relay, `together`: an outline only, planned once `paying` is live
Drawing buddies (six counting the buyer, each an adult with an account of their own, by gift codes the buyer passes on); a place given again (once in 30 days; the person goes back to a free account and their drawings stay); the group's private timeline (a drawing goes on it only by its owner's tap; pictures, replays and picked names, no titles, comments or messages; the buyer can take a piece off; a report line to Clive); names picked from the site's lists wherever a name is shown to someone else; the members' gallery by Submit and approval (Clive approves through one-use links; paying members only; Clive or the member can take a piece down); groups for adults only. IT CHANGES RULE 4, so the small print changes first, and it brings the written safety checks the law asks for where people see each other's work: a session drafts them, Clive keeps them off this project, and they are a STOP before it goes live.

## As built (the run `paying`, on the side line `claude/practical-feynman-aiv0g8`; NOT LIVE, both switches off)

### Leg P1, 28 Dec 2026: the contract's words and the tests, before the server answers
- THE TWO SWITCHES, both off: `paying` and `payopen` in `QA.SWITCHES` (`public/js/core.js`). `payopen` only counts with `paying`, and `paying` only with `accounts`.
- THE SERVER IS TOLD BY TWO LINES in `public/api/aj.php`, `const PAYING = false;` and `const PAYOPEN = false;`. In the project they say false, always. `tools/address.js` is to write true only into the copy it makes for the first address, and only when that copy's own switches say so (leg P2). So where the site lives nothing of this can be switched on by a slip.
- THE NUMBERS, as lines the quick round holds: `PAY_KEEP = 500`, `FAM_BOOKS = 4`, `PAY_FOUND = 100`.
- WHERE THE SITE LIVES every question that starts `pay` or `fam` is refused by one line, before anything is looked at, the line after the one that refuses `acct`. At the main site with `paying` off they are refused as moved, by the line that already refused everything but the account and drawing questions.
- THE SMALL PRINT HOLDS BOTH WORDINGS (`main/smallprint.html`): what is true today, and what is true with `paying` on, marked `data-pay="off"` and `data-pay="on" hidden`. `main/js/front.js` shows the true one (only with `accounts` and `paying` both on). With `paying` on, the two boxes "When memberships open" and "From the day memberships open" stop being a plan and read as plain fact; a gift membership and sharing stay marked "Planned, not here yet". THE DATE IS NOT SET: a line in the page, `PAY-DAY-TO-SET`, says what to change on the day, and the quick round will not let `paying` be on while that line is there or while the date is still 28 Dec 2026.
- RULES 1 AND 2: their new wording is in `CLAUDE.md` (the rule MEMBERSHIPS AND THE FAMILY ACCOUNT) and `docs/ideas/main-rules.md`, both marked NOT LIVE.
- THE TESTS, written first: `bash tools/paying-test.sh` asks the server every new question, with made-up people and A PRETEND STRIPE on this computer (`tools/tests/pretend-stripe.js`, a small program of Node's that answers as Stripe's API answers, shows two stand-in pages, and sends signed messages as Stripe sends them). The "key", the "signing secret" and the two "price references" it uses are made up by chance on each run and never written in the project. At the end of leg P1 most of its lines fail, as they should: the server does not answer them yet.
- THE QUICK ROUND'S NEW RULE, 3e (`tools/check.sh`), broken on purpose 22 ways and caught each time: the three numbers; `PAYING` and `PAYOPEN` false in the project; the refusal where the site lives, and its place; one door and no other ahead of the site's own header (Stripe's message); the switches' order; `paying` on with the date not set; both wordings in the small print; a sum of money in the program; anything shaped like a Stripe key, signing secret or product reference anywhere in the project; a key file in the project.

### Leg P2, 28 Dec 2026: the server's paying questions
- WHO IS TOLD PAYING IS ON. `tools/address.js` writes `PAYING = true` into the server's program only in a copy stamped "front" whose own `js/core.js` has `accounts` and `paying` both on, and `PAYOPEN = true` only with `payopen` on as well. Every other copy, and the project, says false. The quick round rehearses eight copies to hold it.
- THE KEY FILE: `pay-key.php` in the main site's private folder (`qriousart-main-private`), made by Clive's hand, never by the program. Its first line must be the line that shows nothing (`<?php http_response_code(404); exit; ?>`), then four lines: `key = ...`, `hook = ...`, `one = ...`, `family = ...`. It is read in ONE function (`payKeys`). Without the file, without its first line, or with any of the four missing or misshapen, PAYING IS SHUT: the account is told "not open", and every paying question answers `shut`. A key that starts as one of Stripe's test keys makes the answer say `test: true`, for the pages to show "TEST: no money moves".
- ONE PLACE TALKS TO STRIPE (`payStripe`), and it can ask only four things: start a payment, read a membership, stop a membership, open the page to manage one. It uses the server's curl where there is one and PHP's own reader otherwise. The site's lock is let go while Stripe is asked, so nobody's save waits on Stripe.
- `pay` (read): what the signed-in account is told: `open`, `test`, `member`, `kind`, `until`, `renews`, `founding`, `keep`, `manage`. Never a key, a price or one of Stripe's codes. A visitor is told nothing.
- `pay-start` {kind: "one" or "family"}: asks Stripe for its page and answers `{url}`. Stripe is sent the price reference, a quantity of 1, the two addresses to come back to (`account.html#thanks` and `account.html#member`) and OUR OWN REFERENCE, twice. The reference is `q` and 32 letters and numbers made from the account's id with the secret already kept in the private folder; it is not kept, it is made again when needed. NOT SENT: the email address, any name, the account's id. NOTHING IS KEPT for a payment that is only started. Refusals: `shut`, `kind`, `have` (already a member), `stripe` (Stripe did not answer).
- `pay-hook`: STRIPE'S MESSAGE. One line lets it past the site's own header, and only where PAYING is true. The signature is checked against the message exactly as it arrived, with the secret from the key file, and it must be no more than five minutes old; ONLY THEN is the message read. Every refusal is `400 {"error":"hook"}`. It sets no cookie. A message that checks is still not believed for what it says: it only names a membership, and the server then ASKS STRIPE for that membership as it is now. The account is found from our reference on the membership. Then: "active" sets the kind, paid until (the day the year ends), whether it renews, and Stripe's two codes; "canceled" ends it from today and removes nothing; a late payment changes nothing (the membership simply runs out on its day). If Stripe does not answer, the message is answered 502 so that Stripe sends it again.
- A PAYMENT GIVEN BACK: all of it (`charge.refunded`, `refunded: true`) ends the membership today, takes off the founding number, and stops the membership at Stripe if it is still running. Part of a payment given back changes nothing.
- THE FOUNDING COUNT is one number in the private folder (`pay-count`). A new membership for an account with no number takes the next one, up to 100. It only goes up. A member whose membership ends keeps the number and has it again on paying again.
- `pay-manage`: answers `{url}` of Stripe's own page, asked for by the member's code as kept, never by anything in the question. `none` if the account never paid.
- THE NUMBERS: one function (`acctKeep`) says how many drawings the sketchbook that is asking keeps: 500 and 50 in the bin for a member, three and three otherwise. When a membership ends nothing is removed; a sketchbook holding three or more just takes no new drawing.
- CLOSING AN ACCOUNT: a membership still running is stopped at Stripe first (`payStop`). If Stripe does not answer, the answer is `stripe` and THE ACCOUNT IS NOT CLOSED.
- KEPT for a membership, in the account's own record under `pay`: `kind`, `until`, `renews`, `cus`, `sub`, `found`, and later `r30` and `r7` (the days the reminders went). No more.
- THE OLDER HOLDS OF THE QUICK ROUND THAT MOVED, each because the new code is the reason (FOR CLIVE TO KNOW):
  1. "NOTHING IS SOLD" looked for payment words in every file of `public/`. The contract keeps ONE program for the server, so that program now has to name Stripe. The rule is now: no page, script or style may hold a payment word, as before, and the server's program may hold one only inside its one marked part for memberships, which answers only where PAYING is true. Every other line of the program is still looked through.
  2. The count of places the program reads a file went from 8 to 11: the key file, Stripe's answer where there is no curl, and Stripe's message. None reads a drawing.
  3. In the accounts rule (3d): the line that refuses everything at the main site now also lets the pay and fam questions on, only where PAYING is true; "PHP's own server" is named twice (the letters' folder, and the pretend Stripe's line in the key file); the words that would mean another post company or another server are now looked for everywhere but inside `payStripe`; the count of places that find the account from its sign-in went from 10 to 14; the count of places an account's record is written went from 9 to 10 (the one new one writes `pay`); and the three lines that hold three drawings and three in the bin now ask `acctKeep`.
- ONE MORE TEST: `QA_PAYING=1 bash tools/accounts-test.sh` runs the whole accounts round with the switch `paying` on in the main site's copy and no key file. It must give the same 264 as with the switch off: a free account is answered the same either way.
- TRIED: `bash tools/paying-test.sh` 179 passing, 132 failing: every line of the paying part passes but ten that ask the family's questions (leg P3); the rest that fails is the family, the letters and the daily work (legs P3 and P4). CLOSING AN ACCOUNT THAT HAS A MEMBERSHIP is written and held by the quick round, but its lines in the round use a family, so they come good in leg P3. Accounts 264 of 264 both ways, locker 552 of 552. The quick round's rule 3e broken on purpose 35 more ways and caught each time.

### What the build leans on about Stripe. EACH IS "TO BE PROVED IN TEST MODE" (step one of going live), because a session never held a key
1. A payment is started by our server asking Stripe for a "Checkout Session" (`POST /v1/checkout/sessions`) with: `mode=subscription`, one line with the product's price reference and a quantity of 1, the two addresses to come back to, and our own reference twice (`client_reference_id`, and `subscription_data[metadata][ref]` so that the membership itself carries it). Stripe answers with the address of its page, which starts `https://checkout.stripe.com/`.
2. Our server is asked nothing by Stripe's page; the person is sent back to our account page.
3. STRIPE'S MESSAGES arrive as a POST with the header `Stripe-Signature: t=<time>,v1=<signature>`, where the signature is HMAC-SHA256 of `<time>.<the message exactly as sent>` with the signing secret. Ours refuses one more than five minutes old.
4. THE MESSAGES LISTENED TO are four: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted` and `charge.refunded`. Clive ticks exactly these four in Stripe.
5. On each, our server ASKS STRIPE FOR THE MEMBERSHIP AS IT IS NOW (`GET /v1/subscriptions/<its code>`) and believes only that answer: its `status`, `cancel_at_period_end`, the day the paid year ends (`current_period_end`, on the membership or, in Stripe's newer shape, on its one item), the price reference of its one item, the customer's code, and our reference in its `metadata`. So the same message twice, or an old one after a new one, changes nothing.
6. A payment given back arrives as `charge.refunded` with `refunded: true` when all of it was given back (and false for a part), and the `customer` code.
7. A membership is stopped by our server with `DELETE /v1/subscriptions/<its code>` (when an account is closed, and after a whole payment is given back).
8. "Manage my membership" is Stripe's "customer portal": our server asks for a session (`POST /v1/billing_portal/sessions` with the customer's code and the address to come back to) and is given an address that starts `https://billing.stripe.com/`. Clive switches the portal on in Stripe first.
9. A test key starts `sk_test_` or `rk_test_`; a live one `sk_live_` or `rk_live_`.
10. THE HOST MUST LET STRIPE'S MESSAGES IN. The host's own guard has turned away requests from cloud computers before (found in `accounts`), and Stripe's messages come from cloud computers. If step one shows Stripe's message being refused before it reaches our program, that is a matter for the host's settings, by Clive's hand.
11. THE HOST'S SERVER MUST BE ABLE TO REACH STRIPE (an outgoing HTTPS request from PHP). Not known until step one.

## Decided by the builder (small things, each for Clive to overrule)

### Leg P1
1. THE SMALL PRINT'S DATE: one date, not two. On the day `paying` goes on, the date at the top of the page and `ACCT_PRINT` in the server's program are both set to that day, and the line `PAY-DAY-TO-SET` is taken out. The quick round refuses `paying` on until then.
2. NO SECOND TICK AT PAYING. The account page says, beside the button, that paying means agreeing to the terms, with a link. Nothing new is kept for it.
3. A MEMBER'S RECYCLE BIN keeps 50 (a free one keeps three). The contract gives no number; 50 keeps a slip of the finger from costing a drawing without the bin growing for ever. It is in the small print's new words.
4. A FAMILY DEVICE stays set up for a year, or until the adult takes it out; five devices at most, as for sign-ins. A sketchbook opened on a family device closes by itself after 12 hours.
5. "Gift membership" and "Sharing" stay in the small print's terms marked "Planned, not here yet" once `paying` is on: this relay builds neither.
6. THE ACCOUNTS TEST had one line that read a file of this computer's `curl` in an older shape (the cookie's path written `/api/`; a newer `curl` writes `/api`). The line now reads the path column whole and takes either. The server's answer was right all along and did not change.
7. THE QUICK ROUND looks for the shapes of Stripe's keys, signing secrets and product references in every file of the project, not only the program.
8. ON CLIVE'S OWN COMPUTER (Windows) the locker test is run with PHP's warnings kept off the page (`-d display_errors=0 -d display_startup_errors=0` added to the line that starts PHP's server), as a real server has them: this computer's PHP prints a warning into the answer when a drawing over its own 8 MB limit arrives, which is not the program's doing. With that, 552 of 552. Nothing in the test or the program changed for it.

### Leg P2
9. THE KEY FILE'S NAME AND SHAPE: `pay-key.php`, the first line that shows nothing, then `key =`, `hook =`, `one =`, `family =`, one to a line. Clive will be given the exact clicks.
10. EACH PAYMENT MAKES A NEW "customer" AT STRIPE (the server never tells Stripe "this is the same person as before"). So Stripe's code for the member always belongs to one membership, and a payment given back can never end the wrong one. The cost: someone who pays again after a gap has two entries in Stripe.
11. ALL OF A PAYMENT GIVEN BACK ENDS THE MEMBERSHIP, whichever payment of that membership it was. Part given back changes nothing.
12. A SECOND MEMBERSHIP paid for an account whose own is still running (two tabs, both paid) is not taken up. Stripe has the money: Clive gives it back there. It should be rare, because the page will not offer paying to a member.
13. A MEMBER WHOSE MEMBERSHIP ENDS KEEPS THE FOUNDING NUMBER and has it back on paying again. A number is lost only when all of a payment is given back, and is never given out again.
14. A PAYMENT THAT IS LATE (Stripe is still trying the card) changes nothing here: the membership simply runs out on the day it was paid until, and comes back when Stripe says it is paid.
15. NO LIMIT on how often a signed-in account may start a payment: counting them would mean keeping something new, and an unpaid start costs nothing.
16. A FORMER MEMBER WITH MORE THAN THREE IN THE BIN cannot bin another until some are emptied or put back. Nothing is removed for them.
17. THE ANSWER'S WORD for "Stripe did not answer" is `stripe`.
