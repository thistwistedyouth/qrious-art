<?php
/* QriousArt: AJ's sign-in. The only code that runs on the server (Clive said yes on 8 Dec 2026).
 *
 * It does these things and nothing else:
 *   GET  ?a=ping     says the server runs this code (the upload's live check reads it)
 *   GET  ?a=state    is a password chosen yet, is this device signed in, which pieces are hidden
 *   POST ?a=setup    the very first time only: choose AJ's password, and sign in
 *   POST ?a=signin   sign in with the password
 *   POST ?a=signout  sign out on this device
 *   POST ?a=hide     hide one of AJ's published pieces (signed in only)
 *   POST ?a=show     show it again (signed in only)
 *
 * AJ's sign-in is one account, AJ's, and nobody can sign up to it. (The sketchbook login, further down, is a
 * separate thing, by invite word only.) A visitor never gets a cookie: only signing in sets one,
 * and the browser only ever sends it back to this folder (api/), never to the pages.
 * Five wrong passwords in a row pause the sign-in for 15 minutes.
 *
 * What it keeps, in a private folder beside the site's own folder where the server allows it
 * (qriousart-private), otherwise in api/private/, which nobody can open from a browser:
 *   password.php  the password, scrambled one way (password_hash): the password itself is never kept
 *   signins.php   the sign-ins in use, scrambled, each with the day it runs out (30 days)
 *   tries.php     the times of recent wrong passwords, for the pause
 *   hidden.php    the hidden pieces
 * Each file starts with a line that makes the server show nothing if someone asks for it by its address.
 * It also writes one public file beside this one, hidden.json: the list every visitor's page reads, so a
 * hidden piece is left out for everyone. That file is the server's own and is never in the project.
 *
 * A forgotten password: in 20i's File Manager, delete password.php and signins.php from the private folder.
 * The next visit to the sign-in page asks for a new password. Hidden pieces stay hidden.
 *
 *
 * THE SKETCHBOOK LOGIN, "the locker" (8 Dec 2026, Clive's yes, leg 1 of 3: sign up, sign in, sign out).
 * A second, separate sign-in, so that later a sketchbook can follow its owner from one device to another.
 * A login is a sketchbook name and a password. No email, nothing else about the person.
 *   GET  ?a=locker         is sign-up open, is this device signed in to a sketchbook, and under which name
 *   POST ?a=invite         set the invite word, or shut sign-up with an empty one (AJ's sign-in only)
 *   POST ?a=locker-join    sign up: the invite word, a sketchbook name and a password
 *   POST ?a=locker-in      sign in with the name and the password
 *   POST ?a=locker-out     sign out on this device
 * NOBODY CAN SIGN UP WITHOUT THE INVITE WORD. It is set on the sign-in page by whoever is signed in as AJ,
 * kept scrambled, and never in the project. With no word set, sign-up is shut. One word makes one sketchbook
 * login and is then used up. Five wrong invite words rest sign-up for 15 minutes.
 * Five wrong passwords for one sketchbook name rest that name for 15 minutes, and forty across all names rest
 * every sketchbook sign-in. A name that does not exist is answered exactly like a wrong password.
 * A sketchbook login has no power over the site: it cannot hide or show a piece or set the invite word.
 * Its cookie (qa_locker) is a second one, with the same rules as the first, and only signing in sets it.
 * Nothing about a login is ever shown to another visitor. In this leg nothing a person draws is sent or kept.
 * What it keeps, in the same private folder:
 *   invites.php         AJ's invite words (since 15 Dec 2026): each one's note and state, an open one scrambled one way
 *                       (invite.php held the one word before that, and is moved in by the next change)
 *   invite-tries.php    the times of recent wrong invite words
 *   lockers.php         each sketchbook login: its name, its password scrambled one way, the day it was made
 *   locker-signins.php  the sketchbook sign-ins in use, scrambled, each with the day it runs out (30 days)
 *   locker-tries.php    the times of recent wrong passwords, with a fingerprint of the name tried
 * A forgotten sketchbook password: there is no email, so no reset link. While AJ's is the only login, delete
 * lockers.php and locker-signins.php from the private folder, set a new invite word and sign up again.
 *
 *
 * THE LOCKER, LEG 2 OF 3 (8 Dec 2026, Clive: "build leg 2"): a copy of a studio drawing can be kept on the server.
 * This is the first time something a person makes leaves their device, and it only goes when they tap
 * "Keep a copy in my locker" on a device signed in to their sketchbook.
 *   GET  ?a=locker-list    the cards of what is in this sketchbook's locker (signed in only)
 *   POST ?a=locker-put     keep one studio drawing: the body is the drawing file itself (signed in only)
 *   POST ?a=locker-take    take one out for good: {id} (signed in only)
 * WHAT GOES: a studio drawing only (the list of strokes: numbers, a title, step captions). Never a paper
 * piece, a photo or sound: anything with kind "paper", or with a very long piece of text in it, is refused.
 * HOW BIG: one drawing 10 MB at most, 5,000 drawings and 10 GB in one locker (15 Dec 2026, Clive: storage is no worry;
 *   the counts only stop a runaway device).
 * WHO CAN READ IT: in this leg, nobody through the site. There is no question that hands a drawing back
 * (that is leg 3 and needs Clive's yes). The list is given only to a device signed in to that sketchbook.
 * Another sketchbook, a visitor and AJ's own sign-in get nothing, and cannot put or take.
 * Whoever keeps the server (Clive, in 20i's File Manager) can open the files: they are kept as sent.
 * Where: the private folder, in locker-book-NAME-NUMBER/ (the number is the day the login was made, so a
 * login made again under an old name starts with an empty locker). Each drawing is one file, ID.php, and
 * index.php holds the cards. Each starts with a line that makes the server show nothing if asked for it.
 *
 *
 * THE LOCKER, LEG 3 OF 3 (8 Dec 2026, Clive: "if possible start next leg", after the plan): a drawing comes back down.
 *   POST ?a=locker-get     hand back one drawing from this sketchbook's own locker: {id} (signed in only)
 * This is the only question that hands a drawing back, and it only ever looks in the folder of the sketchbook
 * the device is signed in to: the question names a drawing, never a sketchbook or a folder. A visitor, AJ's own
 * sign-in and another sketchbook get nothing. The drawing goes back exactly as it was sent, and it is looked
 * over once more on the way out, so nothing but a studio drawing can leave. The copy stays in the locker.
 * The page asks only when "Bring to this device" is tapped on the login page: never by itself.
 *
 *
 * AJ CHOOSES WHAT IS PUBLIC (8 Dec 2026, Clive: "Yes to all", the run aj-public; docs/ideas/aj-public.md).
 * Signed in with her password, AJ can put her own studio drawings on show, and take them down. This is the
 * first time a drawing goes from a device to where everyone can see it. Every name here starts with post.
 *   GET  ?a=post-list    what is public and where it shows (AJ's sign-in only)
 *   POST ?a=post-put     put one studio drawing on show: the body is the drawing; &on=timeline, feed or both
 *   POST ?a=post-mark    change where it shows: {id, timeline, feed}. Both off takes it down
 *   POST ?a=post-take    take it down: {id}
 * WHO: AJ's sign-in only (signedIn()). A visitor and a sketchbook login are refused, each one.
 * WHAT GOES: a studio drawing only, looked over by the very check the locker uses (lockerDrawing). Never a
 * paper piece, a photo or sound. HOW BIG: one drawing 10 MB at most (15 Dec 2026, Clive: "10mb max please"), 200 public drawings.
 * WHERE: the shelf, the folder shelf/ beside api/, written by this code and never in the project:
 *   shelf/art/shelf_ID.json  the public copy, exactly as her device sent it. The server chooses the name.
 *   shelf/index.json         the list every visitor's page reads: for each drawing its file name, title, date
 *                            and where it shows (on: {timeline, feed}). Nothing else is kept.
 *   shelf/retired/           a drawing taken down is moved here, not wiped. Its name ends .php and its first
 *                            line shows nothing, so nobody can open it from a browser and it can never run.
 * ADDED 15 Dec 2026 (Clive: "Both", and the quick pictures):
 *   POST ?a=post-pic&id=ID&size=big|small   a public drawing's finished picture (about 800 across, 512 KB at
 *                        most) or small picture (360 across, 128 KB): a real JPEG, checked here. Kept as
 *                        shelf/art/shelf_ID_STAMP.jpg (the small one ends _s.jpg), a name made here; the list
 *                        names them as pic and thumb, with a few facts (strokes, size, time taken, levels,
 *                        step cards, when begun), so pages show the picture and open the drawing only to replay it.
 * ADDED 20 Dec 2026 (Clive: "Now do the timeline lightbox and sharper pictures"):
 *   POST ?a=post-pic&id=ID&size=full   a third picture of a public drawing, sharp enough to look at full screen
 *                        (1600 across at most, 1.5 MB at most), for the lightbox only: a real JPEG, checked
 *                        here, kept as shelf/art/shelf_ID_STAMP_f.jpg, named in the list as full. The pages and
 *                        lists keep showing the lighter pic and thumb.
 *   A drawing (locker-put, post-put) may come packed with gzip (X-QA-Pack: gzip): unpacked here, stopping at the
 *   same limit as an unpacked one, then looked over the same way. What is kept is always the unpacked drawing.
 * NOTHING POSTED CAN EVER RUN: every file name is made here from the drawing's id (letters, numbers, dash,
 * underscore), and the shelf's own rule (shelf/.htaccess) hands out lists, pieces and small pictures only.
 * No new cookie, and nothing about any visitor.
 *
 *
 * ADDED 15 Dec 2026 (Clive: 20i set PHP's memory to 1024 MB, "just build live is fine"):
 * THE LIMIT COUNTS WHAT IS SENT. A packed drawing may be 10 MB packed (POST_ONE, LOCKER_ONE), and it may unpack to
 * 40 MB at most (UNPACKED_MAX), stopped as it unpacks. Checking a drawing takes about 7 to 8 times its size in
 * memory, so on a server with under 512 MB the unpacked stop stays at 10 MB (unpackMax). An unpacked drawing is
 * still 10 MB at most. The answers name both (max.one and max.unpacked), so the page measures the same way.
 *
 * HER FRIENDS (15 Dec 2026, Clive: "aj would be the one that decides if an image they make can be shown on the
 * main gallery otherwise they are just saving it for themselves to see"). A friend has a sketchbook login, made
 * with an invite word AJ gives them (above). What they draw is theirs: on their device and in their own locker.
 * They can ask AJ to show one drawing on the main gallery; nothing of theirs is shown until AJ says yes.
 * Every name here starts with friend.
 *   GET  ?a=friend-list   AJ's sign-in: the drawings waiting (cards only). A sketchbook: which of its own are
 *                         waiting, on show, or were not chosen.
 *   POST ?a=friend-ask    a sketchbook asks AJ to show one studio drawing: the body is the drawing (as locker-put)
 *   POST ?a=friend-get    AJ's sign-in only: one waiting drawing, to look at it: {key}
 *   POST ?a=friend-yes    AJ's sign-in only: show it on the main gallery (the front page only, never AJ's own
 *                         timeline), with the friend's sketchbook name as "by": {key}. Its pictures follow by
 *                         post-pic, sent from AJ's page as for her own.
 *   POST ?a=friend-no     AJ's sign-in only: not this one: {key}. The drawing is moved to friend-retired/.
 *   POST ?a=friend-take   a sketchbook: stop asking about one of its own, or take its own down from the gallery: {id}
 * A friend can only ever touch their own: the folder comes from their sign-in, never from the question. AJ can
 * take any drawing down with post-take, as before. 20 drawings waiting per friend, 200 from all friends.
 * Waiting drawings are kept in the private folder, friend-wait/, each in KEY.php with the first line that shows
 * nothing; the key is made here from the sketchbook and the drawing's id.
 * ADDED 24 Dec 2026, A FRIEND SUGGESTS A TIMELINE (the switch `suggest`; Clive: "they can also suggest a new
 * timeline when they submit their pic and if [AJ] approves she can agree that it gets made or assign it to an
 * existing timeline. If they suggest one they get a note at the top eg portrait Gallery suggested by.."):
 *   POST ?a=friend-wish   a sketchbook: where it would like one of its own WAITING drawings shown: {id, line} for
 *                         one of AJ's public timelines (never Main), or {id, name} for a NEW timeline by a name it
 *                         suggests (2 to 30 characters, as for any timeline), or {id} to take the wish off.
 *                         A wish and nothing more: it is kept on the waiting card, told to AJ's sign-in only
 *                         (friend-list) and back to its own sketchbook, and shows nothing to anyone else.
 *   POST ?a=friend-yes    may now carry make: NAME in place of line. Then a NEW public timeline is made in the
 *                         same yes, by that name (the friend's suggestion as AJ corrected it), the drawing goes on
 *                         it, and the timeline carries by: the friend's sketchbook name ("suggested by"). Only
 *                         where that friend did suggest a timeline for this drawing; the 10 timelines stay 10.
 *   POST ?a=line-name     may carry by: '' : AJ takes the "suggested by" off a timeline. Nothing puts one on but
 *                         her yes above.
 * The public list (shelf/index.json) names by on such a timeline, beside its id and name: a sketchbook's made-up
 * name, the same one that already goes with that friend's public drawings.
 *
 *
 * AJ'S INVITE WORDS (15 Dec 2026, Clive: "Can aj have a screen so she can see which words have been given with a
 * note and if they have been claimed and have it so she can cancel them if logged in"). Every name here starts
 * with invite. AJ's sign-in only, every one of them.
 *   GET  ?a=invite-list    every invite word AJ has made: its note, the day it was made, and whether it is open,
 *                          used (by which sketchbook name, and when) or cancelled (and when). Never the word.
 *   POST ?a=invite-make    make a new invite word: {note}. The server makes the word, and this answer is the only
 *                          time it is ever told: after this it is kept scrambled one way, like a password.
 *   POST ?a=invite-cancel  cancel one open word: {id}. It can no longer be used, and stays in the list as cancelled.
 * Up to 10 words open at once (INVITE_OPEN), 200 in the list (INVITE_LIST). A used or cancelled word loses its
 * scrambled copy, so it can never match again; its line stays. The wrong-word limit is as it was: five wrong
 * invite words rest sign-up for 15 minutes, whichever word was meant.
 * Kept in invites.php in the private folder. The one word made before the list (invite.php) is read as an open word
 * with the note "Made before this list", and moves into invites.php at the next change.
 * The old question, invite (one word typed by AJ, replacing any other), still works for the page with the switch
 * `invites` off: it cancels every open word and makes the one typed; an empty one cancels them all.
 *
 *
 * SHARE THIS REPLAY (26 Dec 2026, Clive: "can we run code to allow a share this replay or share this image. So it
 * shares on WhatsApp with nice preview image and explanation"; the switch `share`).
 *   GET  ?a=share&d=ID     a small page about ONE drawing that is on show: its picture, title, maker's site name and
 *                          a line of explanation, for the preview WhatsApp makes (it does not run a page's scripts),
 *                          then on to the replay. Anyone may ask. It reads only the public list and the hidden list,
 *                          never a cookie, a locker or a waiting drawing, and it changes nothing. A drawing that is
 *                          private, waiting, hidden, taken down or was never there gets the same one answer.
 */
declare(strict_types=1);

const COOKIE = 'qa_aj';
const LOCKER_COOKIE = 'qa_locker';
const NAME_MAX = 24;         // the longest sketchbook name (the shortest is 2)
const INVITE_MIN = 6;        // the shortest invite word
const INVITE_MAX = 60;
const INVITE_OPEN = 10;      // invite words open at once
const INVITE_LIST = 200;     // invite words kept in AJ's list, open, used and cancelled together
const NOTE_MAX = 40;         // the longest note on an invite word ("for Sam")
const MAX_LOCKERS = 50;      // sketchbook logins at most
const ALL_TRIES = 40;        // wrong passwords across all sketchbook names before every sketchbook sign-in rests
const LOCKER_ONE = 10485760;    // the biggest drawing a locker takes: 10 MB
const LOCKER_COUNT = 5000;     // drawings in one locker at most
const LOCKER_TOTAL = 10737418240; // one locker in all: 10 GB
const LOCKER_TEXT = 2000;      // the longest piece of text inside a drawing (a title or a caption is far shorter)
const POST_ONE = 10485760;     // the biggest drawing AJ can put on show: 10 MB
const POST_COUNT = 200;        // public drawings on the shelf at most
const UNPACKED_MAX = 41943040; // a packed drawing unpacks to 40 MB at most (15 Dec 2026, 20i's memory raised to 1024 MB)
const FRIEND_WAIT = 20;        // drawings one friend may have waiting for AJ
const FRIEND_ALL = 200;        // waiting from all friends together
const AJ_KEY = 'aj';           // AJ's own sign-in is this sketchbook (16 Dec 2026): nobody else can take the name
const WHERES = ['', 'scrap', 'bin'];   // where a drawing in a locker sits: on its owner's timeline, in the scrapbook, in the bin
// A STEP AT A TIME (21 Dec 2026, Clive: "Yes build legs 1 to 3"; the switch `stepsend`; docs/ideas/step-save.md).
// The open studio page sends the NEW STEPS of a drawing that is already in its owner's locker, a few KB, and
// they are added to the end of a file beside it. Only where they join on exactly; never a whole drawing.
const STEPS_ONE = 2097152;     // one piece of new steps: 2 MB at most
const LEVELS_MAX = 8;          // a drawing has 8 zoom levels at most (public/js/engine.js)
const LOCKER_SMALL = 131072;   // the small picture kept with a drawing in a locker: 128 KB at most
const LINE_MAX = 10;           // public timelines at most, Main and Community among them
const LINE_NAME = 30;          // the longest name of a public timeline
const POST_PLACES = ['timeline', 'feed'];   // where a public drawing can show: AJ's timeline, the front page
const POST_PIC = 524288;       // a public drawing's finished picture (a JPEG about 800 across): 512 KB at most
const POST_SMALL = 131072;     // and its small picture (360 across): 128 KB at most
const POST_FULL = 1572864;     // and its sharp picture for the lightbox (1600 across at most): 1.5 MB at most (20 Dec 2026)
const POST_FACTS = ['took' => 1e9, 'levels' => 8, 'steps' => 24, 'created' => 9e15, 'strokes' => 1e7, 'w' => 4000, 'h' => 4000];
const DAYS = 30;        // a sign-in lasts this long on a device
const MAX_TRIES = 5;    // wrong passwords before the pause
const PAUSE = 900;      // the pause, in seconds (15 minutes)
const MIN_LEN = 8;      // the shortest password
const MAX_LEN = 200;
// THE SITE'S ADDRESS, AND A MOVE TO A NEW ONE (the run newhome, 27 Dec 2026; docs/ideas/newhome.md).
// tools/address.js writes the next three lines from the one setting, tools/site.json: never by hand.
// SITE is this copy's own address: never taken from the question. MOVED_MODE is '' where the site lives.
// At the OLD address it is 'paused' (nothing here is changed for a while) or 'moved' (the site lives at MOVED_TO).
const SITE = 'https://aj.qriousart.com';
const MOVED_MODE = '';
const MOVED_TO = '';
// A SIGN-IN AT ONE ADDRESS NEVER WORKS AT THE OTHER. Each sign-in's note says the address it was made at (at),
// and it counts only there. So when the private folder is copied to the new address, no sign-in comes with it:
// everybody signs in once more, with the same name and password. A note from before notes said so was made here:
const FIRST_SITE = 'https://qriousart.com';
function madeHere(array $s): bool { return ($s['at'] ?? FIRST_SITE) === SITE; }
const KINDS = ['art', 'paper'];
const MAX_HIDDEN = 1000;
// THE MAIN SITE'S FREE ACCOUNTS (the run accounts, 28 Dec 2026; docs/ideas/mainsite.md, THE CONTRACT). They exist
// only in the state 'front' (MOVED_MODE, above), which only the copy made for the first address ever says, and only
// with the switch `accounts` on. Where the site lives none of this answers. Every name here starts with acct.
const ACCT_COOKIE = 'qa_acct';
const ACCT_MAX = 300;          // free accounts at opening: at this many, sign-up shuts itself until Clive raises it
const ACCT_KEEP = 3;           // drawings an account keeps: My timeline and the scrapbook together
const ACCT_BIN = 3;            // and up to three more in its recycle bin
const ACCT_CODE = 1800;        // a code of six numbers lasts 30 minutes (and takes MAX_TRIES tries)
const ACCT_NAME = 30;          // the longest made-up name of a sketchbook (the shortest is 2)
const ACCT_MAIL = 190;         // the longest email address taken
const ACCT_SENT_ONE = 3;       // codes sent to one address in an hour
const ACCT_SENT_ALL = 60;      // codes sent across the whole site in an hour
const ACCT_FROM_ONE = 20;      // sign-ups from one internet address in a day (kept as a scrambled fingerprint)
const ACCT_ALL_TRIES = 300;    // wrong passwords and codes across all addresses in 15 minutes before every sign-in rests
const ACCT_DEVICES = 5;        // devices signed in to one account at once
// The date of the small print an account agrees to (main/smallprint.html). It is the page's own date, and it changes
// with the page: tools/check.sh fails if the two differ, or if the switch `accounts` is on while either has no date.
const ACCT_PRINT = '2026-12-29';
// MEMBERSHIPS AND THE FAMILY ACCOUNT AT THE MAIN SITE (the run paying, the main site's leg 4; docs/ideas/paying.md,
// THE CONTRACT). Every question of theirs starts pay or fam. They answer only in the state 'front', and only where
// tools/address.js wrote true on the next line: it does so only in the copy made for the first address, and only
// when that copy's own js/core.js has the switches `accounts` and `paying` on. In this file, as the project keeps
// it, both lines say false, always. With PAYING false every answer is as it was before any of this was written.
const PAYING = false;
const PAYOPEN = false;         // the switch `payopen`, told the same way: the one letter "Memberships are open" goes only then
// THE NUMBERS CLIVE SET (rule 6 of the main site's own rules). tools/check.sh fails if one of the three changes.
const PAY_KEEP = 500;          // drawings a member's sketchbook keeps (a free one keeps ACCT_KEEP)
const FAM_BOOKS = 4;           // sketchbooks in a family, the adult's own counted
const PAY_FOUND = 100;         // founding marks: the first 100 memberships paid for
const PAY_BIN = 50;            // a member's recycle bin (a free one keeps ACCT_BIN)
const PAY_HOOK_AGE = 300;      // the payment company's message is refused when it was signed more than five minutes ago
const FAM_MIN = 4;             // a family sketchbook's own password: at least four letters or numbers
const FAM_DEVICES = 5;         // devices set up for one family, counted apart from the adult's own five sign-ins
const FAM_DAYS = 365;          // how long a device stays set up for a family
const FAM_OPEN = 43200;        // a sketchbook opened on a family's device closes by itself after 12 hours
// THE DAILY WORK'S DAYS (rule 7 of the main site's own rules, and the reminders). tools/check.sh holds each.
const PAY_REMIND = 30;         // a reminder about this many days before a membership renews
const PAY_REMIND_2 = 7;        // and another about this many
const TIDY_AFTER = 365;        // a free account nobody has signed in to for this many days gets the first letter
const TIDY_SECOND = 30;        // days after it, the second letter
const TIDY_ASIDE = 14;         // days after that, the account is set aside
const TIDY_GONE = 90;          // days set aside before it is removed

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');

function out(int $code, array $body): void
{
    http_response_code($code);
    echo json_encode($body, JSON_UNESCAPED_SLASHES);
    exit;
}

// ---------------------------------------------------------------- the private folder
function privateDir(): string
{
    static $dir = null;
    if ($dir !== null) return $dir;
    // THE MAIN SITE (the state 'front', the run accounts) keeps what it keeps in A FOLDER OF ITS OWN. The old folder
    // there (AJ's and her friends' logins as at the pause) is set aside by never being opened: in that state this
    // program never reads it, writes it, renames it, moves it or deletes it. So an old login can never open there.
    $main = MOVED_MODE === 'front';
    $outside = dirname(__DIR__, 2) . ($main ? '/qriousart-main-private' : '/qriousart-private');
    if ((is_dir($outside) || @mkdir($outside, 0700, true)) && is_writable($outside)) return $dir = $outside;
    $inside = __DIR__ . ($main ? '/main-private' : '/private');
    if (!is_dir($inside)) @mkdir($inside, 0700, true);
    if (!is_file($inside . '/.htaccess')) @file_put_contents($inside . '/.htaccess', "Require all denied\n");
    if (!is_dir($inside) || !is_writable($inside)) out(500, ['error' => 'store']);
    return $dir = $inside;
}

function readData(string $name, $fallback)
{
    $file = privateDir() . '/' . $name . '.php';
    if (!is_file($file)) return $fallback;
    $raw = (string) @file_get_contents($file);
    $at = strpos($raw, "\n");
    $value = $at === false ? null : json_decode(substr($raw, $at + 1), true);
    return $value === null ? $fallback : $value;
}

function putFile(string $file, string $body, string $spareEnd = '.tmp.php'): bool
{
    // Written beside the real file first, then swapped in, so a half-written file is never read.
    // The spare's name ends in .php too, so even it shows nothing if asked for.
    // (On the shelf the spare ends in .tmp instead: a public drawing has no first line that stops the server,
    // so its spare must not be a name the server would ever run. The shelf's rule refuses a .tmp.)
    $spare = $file . '.' . bin2hex(random_bytes(4)) . $spareEnd;
    if (@file_put_contents($spare, $body, LOCK_EX) === false || !@rename($spare, $file)) {
        @unlink($spare);
        return false;
    }
    return true;
}

function writeData(string $name, $value): void
{
    $file = privateDir() . '/' . $name . '.php';
    if (!putFile($file, "<?php http_response_code(404); exit; ?>\n" . json_encode($value, JSON_UNESCAPED_SLASHES))) out(500, ['error' => 'store']);
    @chmod($file, 0600);
}

function hasPassword(): bool
{
    $p = readData('password', null);
    return is_array($p) && isset($p['hash']) && is_string($p['hash']) && $p['hash'] !== '';
}

// ---------------------------------------------------------------- signing in
function isHttps(): bool
{
    return (!empty($_SERVER['HTTPS']) && strtolower((string) $_SERVER['HTTPS']) !== 'off')
        || strtolower((string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https'
        || (string) ($_SERVER['SERVER_PORT'] ?? '') === '443';
}

// The one place a cookie is ever set. Both cookies (AJ's and a sketchbook's) get the same rules.
function sendCookie(string $value, int $until, string $name = COOKIE): void
{
    setcookie($name, $value, [
        'expires' => $until,
        'path' => '/api/',
        'secure' => isHttps(),
        'httponly' => true,
        'samesite' => 'Strict',
    ]);
}

function signins(): array
{
    $all = readData('signins', []);
    $now = time();
    return array_values(array_filter(is_array($all) ? $all : [], function ($s) use ($now) {
        return is_array($s) && isset($s['h'], $s['until']) && is_string($s['h']) && (int) $s['until'] > $now && madeHere($s);
    }));
}

function myToken(): string
{
    $t = $_COOKIE[COOKIE] ?? '';
    return is_string($t) && preg_match('/^[a-f0-9]{64}$/', $t) ? $t : '';
}

function signedIn(): bool
{
    if (MOVED_MODE === 'front') return false;   // AJ's sign-in does not exist at the main site: nothing is read to say so
    $t = myToken();
    if ($t === '') return false;
    $h = hash('sha256', $t);
    foreach (signins() as $s) if (hash_equals($s['h'], $h)) return true;
    return false;
}

function startSignin(): void
{
    $t = bin2hex(random_bytes(32));
    $until = time() + DAYS * 86400;
    $all = signins();
    $all[] = ['h' => hash('sha256', $t), 'until' => $until, 'at' => SITE];
    writeData('signins', array_slice($all, -5));   // at most five devices at once
    sendCookie($t, $until);
}

function recentTries(): array
{
    $all = readData('tries', []);
    $since = time() - PAUSE;
    return array_values(array_filter(is_array($all) ? $all : [], function ($t) use ($since) { return is_int($t) && $t > $since; }));
}

function pausedFor(array $tries): int
{
    if (count($tries) < MAX_TRIES) return 0;
    sort($tries);
    return max(1, $tries[count($tries) - MAX_TRIES] + PAUSE - time());
}

function passwordFrom(array $in): string
{
    $p = $in['password'] ?? '';
    return is_string($p) ? $p : '';
}

function length(string $s): int
{
    return function_exists('mb_strlen') ? mb_strlen($s, 'UTF-8') : strlen($s);
}

// ---------------------------------------------------------------- hidden pieces
function okFile($f): bool
{
    return is_string($f) && (bool) preg_match('/^[A-Za-z0-9][A-Za-z0-9._-]{0,150}\.json$/', $f);
}

function hiddenList(): array
{
    $h = readData('hidden', []);
    $out = [];
    foreach (KINDS as $k) {
        $list = is_array($h) && isset($h[$k]) && is_array($h[$k]) ? $h[$k] : [];
        $out[$k] = array_values(array_unique(array_filter($list, 'okFile')));
    }
    return $out;
}

function saveHidden(array $h): void
{
    writeData('hidden', $h);
    if (!putFile(__DIR__ . '/hidden.json', json_encode($h, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n")) out(500, ['error' => 'store']);
}

// ---------------------------------------------------------------- the sketchbook login (the locker)
// Every name here starts with locker or invite, so it cannot clash with another part of this file.

// The invite word as it is compared: spaces tidied, capitals ignored.
function lockerWord($w): string
{
    if (!is_string($w)) return '';
    $w = (string) preg_replace('/\s+/', ' ', trim($w));
    return function_exists('mb_strtolower') ? mb_strtolower($w, 'UTF-8') : strtolower($w);
}

// A sketchbook name, tidied: 2 to 24 letters, numbers, spaces, dashes or underscores. '' if it will not do.
function lockerName($n): string
{
    if (!is_string($n)) return '';
    $n = (string) preg_replace('/\s+/', ' ', trim($n));
    if (strlen($n) > NAME_MAX) return '';
    return preg_match('/^[A-Za-z0-9][A-Za-z0-9 _-]*[A-Za-z0-9]$/', $n) ? $n : '';
}

// "AJ" and "aj" are the same sketchbook.
function lockerKey(string $name): string
{
    return strtolower($name);
}

function lockers(): array
{
    $all = readData('lockers', []);
    $out = [];
    foreach (is_array($all) ? $all : [] as $k => $acct) {
        if (is_string($k) && is_array($acct) && isset($acct['name'], $acct['hash']) && is_string($acct['name']) && is_string($acct['hash'])) $out[$k] = $acct;
    }
    return $out;
}

// AJ's invite words (15 Dec 2026): each {id, note, made, state, hash while open; by and at once used; at once cancelled}.
function inviteList(): array
{
    $all = readData('invites', []);
    $out = [];
    foreach (is_array($all) ? $all : [] as $e) {
        if (!is_array($e) || !is_string($e['id'] ?? null) || !preg_match('/^w[a-f0-9]{12}$/', $e['id'])) continue;
        if (!in_array($e['state'] ?? '', ['open', 'used', 'cancelled'], true) || !is_string($e['note'] ?? null)) continue;
        if ($e['state'] === 'open' && (!is_string($e['hash'] ?? null) || $e['hash'] === '')) continue;
        $out[] = $e;
    }
    // The one word set before the list (invite.php) is an open word too, until the next change moves it in.
    $old = readData('invite', null);
    if (is_array($old) && is_string($old['hash'] ?? null) && $old['hash'] !== '') {
        $id = 'w' . substr(hash('sha256', $old['hash']), 0, 12);
        if (!in_array($id, array_column($out, 'id'), true)) {
            $out[] = ['id' => $id, 'note' => 'Made before this list', 'made' => (int) ($old['set'] ?? 0), 'state' => 'open', 'hash' => $old['hash']];
        }
    }
    return $out;
}

function inviteSave(array $list): void
{
    writeData('invites', array_values($list));
    @unlink(privateDir() . '/invite.php');   // the old single word, if there was one, is in the list now
}

function inviteOpen(): bool
{
    foreach (inviteList() as $e) if ($e['state'] === 'open') return true;
    return false;
}

// A note on an invite word: one line, 1 to 40 letters. '' if it will not do.
function inviteNote($n): string
{
    if (!is_string($n)) return '';
    $n = trim((string) preg_replace('/[\p{C}\s]+/u', ' ', $n));
    return length($n) > NOTE_MAX ? '' : $n;
}

// A word made by the server: three easy words and a number, such as "maple otter brush 47".
function inviteNewWord(): string
{
    $w = ['amber', 'apple', 'acorn', 'berry', 'bloom', 'breeze', 'brush', 'canvas', 'cedar', 'cloud', 'clover', 'comet',
        'coral', 'crayon', 'daisy', 'dawn', 'ember', 'fern', 'finch', 'forest', 'garnet', 'glow', 'hazel', 'heron',
        'honey', 'ivory', 'jade', 'kite', 'lantern', 'lemon', 'lilac', 'lotus', 'maple', 'meadow', 'mint', 'moon',
        'moss', 'ochre', 'olive', 'orchid', 'otter', 'paint', 'pebble', 'pencil', 'pine', 'plum', 'poppy', 'quill',
        'rain', 'river', 'sketch', 'sky', 'snow', 'spark', 'sparrow', 'star', 'stone', 'thistle', 'tulip', 'velvet',
        'willow', 'wren', 'zephyr', 'violet'];
    $pick = function () use ($w) { return $w[random_int(0, count($w) - 1)]; };
    return $pick() . ' ' . $pick() . ' ' . $pick() . ' ' . random_int(10, 99);
}

// What AJ's list shows: never the word, never its scrambled copy. Newest first.
function inviteBox(): array
{
    $items = [];
    $open = 0;
    foreach (inviteList() as $e) {
        $c = ['id' => $e['id'], 'note' => $e['note'], 'made' => (int) ($e['made'] ?? 0), 'state' => $e['state']];
        if ($e['state'] === 'used') $c += ['by' => (string) ($e['by'] ?? ''), 'at' => (int) ($e['at'] ?? 0)];
        if ($e['state'] === 'cancelled') $c['at'] = (int) ($e['at'] ?? 0);
        if ($e['state'] === 'open') $open++;
        $items[] = $c;
    }
    usort($items, function ($a, $b) { return $b['made'] <=> $a['made']; });
    return ['items' => $items, 'open' => $open, 'count' => count(lockers()), 'max' => ['open' => INVITE_OPEN, 'list' => INVITE_LIST, 'note' => NOTE_MAX]];
}

function inviteTries(): array
{
    $all = readData('invite-tries', []);
    $since = time() - PAUSE;
    return array_values(array_filter(is_array($all) ? $all : [], function ($t) use ($since) { return is_int($t) && $t > $since; }));
}

function lockerSignins(): array
{
    $all = readData('locker-signins', []);
    $now = time();
    $known = lockers();
    return array_values(array_filter(is_array($all) ? $all : [], function ($s) use ($now, $known) {
        return is_array($s) && isset($s['h'], $s['until'], $s['k']) && is_string($s['h']) && is_string($s['k'])
            && (int) $s['until'] > $now && isset($known[$s['k']]) && madeHere($s);
    }));
}

function lockerToken(): string
{
    $t = $_COOKIE[LOCKER_COOKIE] ?? '';
    return is_string($t) && preg_match('/^[a-f0-9]{64}$/', $t) ? $t : '';
}

// The name of the sketchbook this device is signed in to, or '' if it is not.
function lockerOwner(): string
{
    // THE MAIN SITE (the state 'front'): the owner is the signed-in ACCOUNT, by its sketchbook's made-up name. AJ's
    // sign-in and the name-and-password sketchbook login do not exist there, and nothing of theirs is read.
    if (MOVED_MODE === 'front') return famName();   // (the run paying) in a family, the sketchbook open on this device
    // One login (16 Dec 2026): AJ's own sign-in is her sketchbook too. An old sketchbook login called AJ is the same one.
    if (signedIn()) {
        $all = lockers();
        return isset($all[AJ_KEY]) ? (string) $all[AJ_KEY]['name'] : 'AJ';
    }
    $t = lockerToken();
    if ($t === '') return '';
    $h = hash('sha256', $t);
    foreach (lockerSignins() as $s) {
        // The sketchbook "aj" opens with AJ's own sign-in only: an old sketchbook sign-in to that name no longer counts.
        if (hash_equals($s['h'], $h)) return $s['k'] === AJ_KEY ? '' : (string) lockers()[$s['k']]['name'];
    }
    return '';
}

function lockerStart(string $k): void
{
    $t = bin2hex(random_bytes(32));
    $until = time() + DAYS * 86400;
    $mine = [];
    $others = [];
    foreach (lockerSignins() as $s) {
        if ($s['k'] === $k) $mine[] = $s; else $others[] = $s;
    }
    $mine[] = ['h' => hash('sha256', $t), 'until' => $until, 'k' => $k, 'at' => SITE];
    writeData('locker-signins', array_merge($others, array_slice($mine, -5)));   // at most five devices for one sketchbook
    sendCookie($t, $until, LOCKER_COOKIE);
}

// Wrong passwords in the last 15 minutes: each is the time and a fingerprint of the name that was tried.
function lockerTries(): array
{
    $all = readData('locker-tries', []);
    $since = time() - PAUSE;
    return array_values(array_filter(is_array($all) ? $all : [], function ($t) use ($since) {
        return is_array($t) && isset($t['t'], $t['k']) && is_int($t['t']) && is_string($t['k']) && $t['t'] > $since;
    }));
}

function lockerTryKey(string $tried): string
{
    return substr(hash('sha256', strtolower(substr($tried, 0, 200))), 0, 16);
}

// How long this name must wait, in seconds: 0 if it may try now.
function lockerPause(array $tries, string $tk, int $most = ALL_TRIES): int
{
    $all = [];
    $mine = [];
    foreach ($tries as $t) {
        $all[] = $t['t'];
        if ($t['k'] === $tk) $mine[] = $t['t'];
    }
    $everyone = 0;
    if (count($all) >= $most) {
        sort($all);
        $everyone = max(1, $all[count($all) - $most] + PAUSE - time());
    }
    return max(pausedFor($mine), $everyone);
}

function lockerState(): array
{
    $name = lockerOwner();
    $s = ['signedIn' => $name !== '', 'name' => $name === '' ? null : $name, 'open' => inviteOpen()];
    if (signedIn()) $s['aj'] = true;   // this sketchbook is AJ's own sign-in (one login), so the page shows AJ's buttons
    // AJ set a new password for this sketchbook: its owner is told, until they say they have seen it (locker-seen).
    $acct = $name === '' || signedIn() ? null : (lockers()[lockerKey($name)] ?? null);
    if (is_array($acct) && isset($acct['reset']) && is_int($acct['reset'])) $s['reset'] = $acct['reset'];
    return $s;
}

// ---------------------------------------------------------------- the locker, leg 2: drawings kept for a sketchbook
// The folder of the sketchbook this device is signed in to, by its short name inside the private folder,
// or '' if the device is not signed in. Nothing here ever takes a folder or a name from the question itself.
function lockerBook(): string
{
    // THE MAIN SITE: the signed-in account's own sketchbook, or in a family the one open on this device (famBook).
    if (MOVED_MODE === 'front') return famBook();
    $name = lockerOwner();
    if ($name === '') return '';
    $k = lockerKey($name);
    $acct = lockers()[$k] ?? [];
    return 'locker-book-' . str_replace(' ', '.', $k) . '-' . (int) ($acct['made'] ?? 0);
}

function lockerId($id): string
{
    return is_string($id) && preg_match('/^[A-Za-z][A-Za-z0-9_-]{0,63}$/', $id) ? $id : '';
}

function lockerIndex(string $book): array
{
    $all = readData($book . '/index', []);
    $out = [];
    foreach (is_array($all) ? $all : [] as $id => $c) {
        if (lockerId((string) $id) !== '' && is_array($c) && isset($c['bytes']) && is_int($c['bytes'])) $out[(string) $id] = $c;
    }
    return $out;
}

function lockerBytes(array $index): int
{
    $n = 0;
    foreach ($index as $c) $n += (int) $c['bytes'];
    return $n;
}

// What a signed-in sketchbook is told about its locker: the cards, newest first. Never a drawing itself.
function lockerBox(string $book): array
{
    $index = lockerIndex($book);
    $items = [];
    foreach ($index as $id => $c) {
        $items[] = ['id' => (string) $id, 'title' => (string) ($c['title'] ?? ''), 'updated' => (int) ($c['updated'] ?? 0),
            'strokes' => (int) ($c['strokes'] ?? 0), 'bytes' => (int) $c['bytes'], 'sent' => (int) ($c['sent'] ?? 0),
            'where' => lockerWhere($c['where'] ?? ''), 'pic' => (int) ($c['pic'] ?? 0), 'created' => (int) ($c['created'] ?? 0),
            'w' => (int) ($c['w'] ?? 0), 'h' => (int) ($c['h'] ?? 0)];
    }
    usort($items, function ($a, $b) { return $b['sent'] <=> $a['sent']; });
    return ['name' => lockerOwner(), 'items' => $items, 'bytes' => lockerBytes($index),
        'max' => ['one' => LOCKER_ONE, 'count' => LOCKER_COUNT, 'total' => LOCKER_TOTAL]
            + (MOVED_MODE === 'front' ? ['keep' => acctKeep(), 'bin' => acctKeep(true)] : []) + ['unpacked' => unpackMax()]];
}

// The first line of a private file: it shows nothing if the file is ever asked for, and stops the server reading on.
const GUARDLINE = "<?php http_response_code(404); exit; __halt_compiler(); ?>\n";

// The sketchbook logins as AJ's sign-in sees them: the name, the day made and how many drawings. Nothing else.
function lockerNames(): array
{
    $out = [];
    foreach (lockers() as $k => $acct) {
        $book = 'locker-book-' . str_replace(' ', '.', (string) $k) . '-' . (int) ($acct['made'] ?? 0);
        $out[] = ['name' => (string) $acct['name'], 'made' => (int) ($acct['made'] ?? 0), 'drawings' => count(lockerIndex($book)),
            'reset' => isset($acct['reset']) && is_int($acct['reset']) ? $acct['reset'] : 0, 'aj' => $k === AJ_KEY];
    }
    usort($out, function ($a, $b) { return strcasecmp($a['name'], $b['name']); });
    return $out;
}

// A public piece's name as the lists show it: one line, 1 to 120 characters. '' if it will not do.
function lineTitle($t): string
{
    if (!is_string($t)) return '';
    $t = trim((string) preg_replace('/[\p{C}\s]+/u', ' ', $t));
    $len = length($t);
    return $len >= 1 && $len <= 120 ? $t : '';
}

// Where a drawing in a locker sits: '' (on its owner's timeline), 'scrap' or 'bin'. Anything else reads as ''.
function lockerWhere($w): string
{
    return is_string($w) && in_array($w, WHERES, true) ? $w : '';
}

// A drawing that goes on show, or that AJ is asked to show, is on its owner's timeline: if it sat in the scrapbook
// or the bin of that sketchbook, it comes back. So nothing public is ever hidden from its owner's own timeline.
function lockerBack(string $book, string $id): void
{
    if ($book === '') return;
    bookLock($book);
    $index = lockerIndex($book);
    if (!isset($index[$id]) || lockerWhere($index[$id]['where'] ?? '') === '') return;
    $index[$id]['where'] = '';
    writeData($book . '/index', $index);
}

// The small picture kept with a drawing in a locker, by a name this code makes itself.
function lockerPicFile(string $book, string $id): string
{
    return privateDir() . '/' . $book . '/' . $id . '.pic.php';
}

// Is this a studio drawing, and nothing else? Its card if so, null if not.
// ends (asked for by the locker only): how many steps each level has and the time of each level's last step,
// which is what new steps must join on to (lockerEnds, below).
function lockerDrawing(string $raw, ?array &$ends = null): ?array
{
    $d = json_decode($raw, true, 24);
    if (!is_array($d) || ($d['app'] ?? null) !== 'qriousart' || isset($d['kind']) || isset($d['frames']) || isset($d['voice'])) return null;
    $id = lockerId($d['id'] ?? null);
    if ($id === '') return null;
    foreach (['w', 'h'] as $side) {
        $n = $d[$side] ?? 0;
        if (!(is_int($n) || is_float($n)) || $n <= 0 || $n > 4000) return null;
    }
    $log = $d['log'] ?? null;
    if (!is_array($log) || !$log || !array_is_list($log)) return null;
    $strokes = 0;
    foreach ($log as $op) {
        if (!is_array($op) || !isset($op['k']) || !is_string($op['k'])) return null;
        if ($op['k'] === 's') $strokes++;
    }
    // No long text anywhere: a photo or a sound tucked into a drawing would be one. Read without copying (15 Dec
    // 2026: array_walk_recursive doubled the memory, too much for a 10 MB drawing), and names are checked too.
    if (!lockerNoLongText($d)) return null;
    $ends = lockerEnds($d);
    $title = isset($d['title']) && is_string($d['title']) ? $d['title'] : '';
    $updated = $d['updated'] ?? 0;
    $updated = (is_int($updated) || is_float($updated)) && $updated > 0 && $updated < 9e15 ? (int) $updated : 0;
    $created = $d['created'] ?? 0;
    $created = (is_int($created) || is_float($created)) && $created > 0 && $created < 9e15 ? (int) $created : 0;
    return ['id' => $id, 'title' => function_exists('mb_substr') ? mb_substr($title, 0, 120, 'UTF-8') : substr($title, 0, 120),
        'updated' => $updated, 'strokes' => $strokes, 'w' => (int) $d['w'], 'h' => (int) $d['h'], 'created' => $created];
}

// ---------------------------------------------------------------- a step at a time (the switch `stepsend`)
// One lock for each sketchbook. The question that adds steps takes this one and NOT the lock for the whole
// site, so thirty people drawing at once never wait for each other. Every other question that changes a
// sketchbook's list takes the site's lock first and then this one, so the two never cross.
function bookLock(string $book): void
{
    static $held = [];
    if ($book === '' || isset($held[$book])) return;
    $h = @fopen(privateDir() . '/' . $book . '.lock', 'c');
    if ($h) { flock($h, LOCK_EX); $held[$book] = $h; }
}

function lockerStepsFile(string $book, string $id): string
{
    return privateDir() . '/' . $book . '/' . $id . '.steps.php';
}

function stepTime($op)
{
    $t = is_array($op) ? ($op['t'] ?? 0) : (is_object($op) ? ($op->t ?? 0) : 0);
    return is_int($t) || is_float($t) ? $t : 0;
}

// Where each level of a drawing ends: n, how many steps it has; last, the time of its last step (0 if none).
// Null if the drawing's levels cannot be read that way: then no steps are added to it, only a whole copy.
function lockerEnds(array $d): ?array
{
    $n = [];
    $last = [];
    $lv = $d;
    while (true) {
        $log = $lv['log'] ?? null;
        if (!is_array($log) || !array_is_list($log) || count($n) >= LEVELS_MAX) return null;
        $n[] = count($log);
        $last[] = $log ? stepTime($log[count($log) - 1]) : 0;
        $deeper = $lv['deeper'] ?? null;
        $next = is_array($deeper) ? ($deeper['doc'] ?? null) : null;
        if (!is_array($next)) break;
        $lv = $next;
    }
    return ['n' => $n, 'last' => $last];
}

// The new steps as they were sent, looked over. card: what the locker's list says of the drawing.
// Answers ['n', 'last', 'strokes', 'title'] (the ends after these steps), 'whole' if they do not join on, or
// null if this is not a piece of new steps at all.
function lockerSteps(array $d, string $id, array $card)
{
    foreach ($d as $k => $v) if (!in_array($k, ['id', 'updated', 'parts'], true)) return null;
    $parts = $d['parts'] ?? null;
    if (!is_array($parts) || !array_is_list($parts) || count($parts) > LEVELS_MAX) return null;
    $n = $card['n'] ?? null;
    $last = $card['last'] ?? null;
    if (!is_array($n) || !is_array($last) || !$n || count($n) !== count($last)) return 'whole';
    if (!lockerNoLongText($d)) return null;
    $strokes = 0;
    $title = null;
    $seen = [];
    foreach ($parts as $p) {
        if (!is_array($p) || !$p || array_is_list($p)) return null;
        foreach ($p as $k => $v) if (!in_array($k, ['lv', 'from', 'prev', 'ops', 'head'], true)) return null;
        $lv = $p['lv'] ?? null;
        $ops = $p['ops'] ?? null;
        $from = $p['from'] ?? null;
        $prev = $p['prev'] ?? null;
        if (!is_int($lv) || $lv < 0 || isset($seen[$lv]) || !is_int($from) || !(is_int($prev) || is_float($prev))) return null;
        if (!is_array($ops) || !array_is_list($ops)) return null;
        $seen[$lv] = true;
        // THEY JOIN ON EXACTLY where this level ends on the server, after the very step it ends with. Or nothing is taken.
        if ($lv >= count($n) || $from !== $n[$lv] || $prev != $last[$lv]) return 'whole';
        foreach ($ops as $op) {
            if (!is_array($op) || !isset($op['k']) || !is_string($op['k'])) return null;
            if ($lv === 0 && $op['k'] === 's') $strokes++;
        }
        $has = array_key_exists('head', $p);
        if (!$ops && !$has) return null;
        if ($has) {
            // Everything about the level that is not a step. Never its steps, never another level, never a photo or sound.
            $h = $p['head'];
            if (!is_array($h) || !$h || array_is_list($h) || isset($h['log']) || isset($h['kind']) || isset($h['frames']) || isset($h['voice'])) return null;
            $deeper = $h['deeper'] ?? null;
            if ($deeper !== null && (!is_array($deeper) || isset($deeper['doc']))) return null;
            if (($deeper !== null) !== ($lv < count($n) - 1)) return 'whole';      // a level was added or taken away
            if ($lv === 0) {
                if (($h['app'] ?? null) !== 'qriousart' || ($h['id'] ?? null) !== $id) return null;
                foreach (['w', 'h'] as $side) if (isset($card[$side]) && (int) $card[$side] > 0 && (int) ($h[$side] ?? 0) !== (int) $card[$side]) return null;
                if (isset($h['title']) && is_string($h['title'])) $title = function_exists('mb_substr') ? mb_substr($h['title'], 0, 120, 'UTF-8') : substr($h['title'], 0, 120);
            }
        }
        if ($ops) { $n[$lv] += count($ops); $last[$lv] = stepTime($ops[count($ops) - 1]); }
    }
    return ['n' => $n, 'last' => $last, 'strokes' => $strokes, 'title' => $title];
}

// The whole drawing: the copy in the locker with the steps added since joined on, in the order they came.
// The same rule as the page's own (QA.parts.apply, public/js/core.js): a piece is taken only where it joins on.
// {} stays {} and [] stays []: the drawing is read as objects, never as PHP arrays.
function lockerJoin(string $raw, string $lines): ?string
{
    $d = json_decode($raw, false, 24);
    if (!is_object($d)) return null;
    foreach (explode("\n", $lines) as $line) {
        if ($line === '' || $line[0] !== '{') continue;
        $rec = json_decode($line, false, 24);
        if (!is_object($rec) || !isset($rec->parts) || !is_array($rec->parts)) continue;
        $u = $rec->updated ?? 0;
        if (!(is_int($u) || is_float($u))) $u = 0;
        $taken = 0;
        foreach ($rec->parts as $p) {
            if (!is_object($p) || !isset($p->lv, $p->from) || !is_int($p->lv) || !isset($p->ops) || !is_array($p->ops)) continue;
            $lv = $d;
            for ($k = 0; $k < $p->lv && is_object($lv); $k++) $lv = isset($lv->deeper) && is_object($lv->deeper) ? ($lv->deeper->doc ?? null) : null;
            if (!is_object($lv) || !isset($lv->log) || !is_array($lv->log) || $p->from !== count($lv->log)) continue;
            if (($lv->log ? stepTime($lv->log[count($lv->log) - 1]) : 0) != ($p->prev ?? 0)) continue;
            foreach ($p->ops as $op) $lv->log[] = $op;
            if (isset($p->head) && is_object($p->head)) {
                $deep = isset($lv->deeper) && is_object($lv->deeper) ? ($lv->deeper->doc ?? null) : null;
                foreach (array_keys(get_object_vars($lv)) as $k) {
                    $k = (string) $k;
                    if ($k !== 'log' && $k !== 'updated' && $k !== 'deeper' && !property_exists($p->head, $k)) unset($lv->{$k});
                }
                foreach (get_object_vars($p->head) as $k => $v) {
                    $k = (string) $k;
                    if ($k !== 'log' && $k !== 'deeper' && $k !== 'updated') $lv->{$k} = $v;
                }
                if (is_object($deep) && isset($p->head->deeper) && is_object($p->head->deeper)) {
                    $nd = new stdClass();
                    foreach (get_object_vars($p->head->deeper) as $k => $v) if ((string) $k !== 'doc') $nd->{(string) $k} = $v;
                    $nd->doc = $deep;
                    $lv->deeper = $nd;
                }
            }
            if ($u > ($lv->updated ?? 0)) $lv->updated = $u;
            $taken++;
        }
        if ($taken && $u > ($d->updated ?? 0)) $d->updated = $u;
    }
    $out = json_encode($d, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    return is_string($out) ? $out : null;
}

// A drawing as it stands in a locker, whole: its copy, and the steps added since if there are any. '' if it cannot be read.
function lockerWhole(string $book, string $id): string
{
    $raw = (string) @file_get_contents(privateDir() . '/' . $book . '/' . $id . '.php');
    $at = strpos($raw, "\n");
    $doc = $at === false ? '' : substr($raw, $at + 1);
    $more = lockerStepsFile($book, $id);
    if ($doc === '' || !is_file($more)) return $doc;
    $lines = (string) @file_get_contents($more);
    $at = strpos($lines, "\n");
    $lines = $at === false ? '' : substr($lines, $at + 1);
    if (trim($lines) === '') return $doc;
    return (string) lockerJoin($doc, $lines);
}

function lockerNoLongText(array $d): bool
{
    $todo = [$d];
    while ($todo) {
        foreach (array_pop($todo) as $k => $v) {
            if (is_string($k) && strlen($k) > LOCKER_TEXT) return false;
            if (is_array($v)) $todo[] = $v;
            elseif (is_string($v) && strlen($v) > LOCKER_TEXT) return false;
        }
    }
    return true;
}

// The body of a question that carries a file (locker-put, post-put, post-pic): read whole, refused if too big.
function sentBody(int $max): string
{
    $said = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
    if ($said > $max) out(413, ['error' => 'big', 'max' => $max]);
    $raw = (string) file_get_contents('php://input', false, null, 0, $max + 1);
    // Bigger than the server's own limit (post_max_size): PHP drops the body. Say "too big", not "not a drawing".
    if ($raw === '' && $said > 0) out(413, ['error' => 'big', 'max' => $max]);
    if (strlen($raw) > $max) out(413, ['error' => 'big', 'max' => $max]);
    return $raw;
}

// How big a packed drawing may unpack: 40 MB where the server has 512 MB of memory or more, otherwise 10 MB.
function unpackMax(): int
{
    $m = trim((string) ini_get('memory_limit'));
    if ($m === '-1') return UNPACKED_MAX;
    $n = (int) $m;
    $u = strtolower(substr($m, -1));
    if ($u === 'g') $n *= 1073741824; elseif ($u === 'm') $n *= 1048576; elseif ($u === 'k') $n *= 1024;
    return $n >= 536870912 ? UNPACKED_MAX : LOCKER_ONE;
}

// A drawing (locker-put, post-put). Since 15 Dec 2026 (Clive chose "Both") the page may send it packed small
// with gzip, marked X-QA-Pack: gzip. It is unpacked here with a hard stop at $max, so a small packed file can
// never unpack into something huge, then looked over exactly as an unpacked one is. It is kept unpacked.
function sentDrawing(int $max): string
{
    if (($_SERVER['HTTP_X_QA_PACK'] ?? '') !== 'gzip') return sentBody($max);
    if (!function_exists('inflate_init')) out(415, ['error' => 'pack']);
    $packed = sentBody($max);   // what is sent counts: 10 MB packed
    $top = unpackMax();         // and what it unpacks to has its own hard stop
    $z = @inflate_init(ZLIB_ENCODING_GZIP);
    $raw = '';
    // A little at a time (4 KB in can come out as 4 MB at most), so the stop comes before the memory runs out.
    for ($at = 0, $n = strlen($packed); $at < $n && $z; $at += 4096) {
        $part = @inflate_add($z, substr($packed, $at, 4096), $at + 4096 >= $n ? ZLIB_FINISH : ZLIB_SYNC_FLUSH);
        if (!is_string($part)) out(400, ['error' => 'pack']);
        $raw .= $part;
        if (strlen($raw) > $top) out(413, ['error' => 'big', 'max' => $max, 'unpacked' => $top]);
    }
    if (!$z || $raw === '' || inflate_get_status($z) !== ZLIB_STREAM_END) out(400, ['error' => 'pack']);
    return $raw;
}

// ---------------------------------------------------------------- AJ chooses what is public (the shelf)
// Every name here starts with post. Only AJ's sign-in reaches any of it (each question asks signedIn() first).
function postDir(): string
{
    return dirname(__DIR__) . '/shelf';
}

// Reads one of the shelf's own files. The name is always one this code made itself, never one from a question.
function postRead(string $name): string
{
    $file = postDir() . '/' . $name;
    return is_file($file) ? (string) @file_get_contents($file) : '';
}

function postDay($d): string
{
    if (!is_string($d) || !preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $d, $m)) return '';
    return checkdate((int) $m[2], (int) $m[3], (int) $m[1]) ? $d : '';
}

// Where a drawing is to show, from "timeline", "feed" or "timeline,feed". null if anything else is named.
function postPlaces($on): ?array
{
    if (!is_string($on) || $on === '') return null;
    $out = ['timeline' => false, 'feed' => false];
    foreach (explode(',', $on) as $w) {
        if (!in_array($w, POST_PLACES, true)) return null;
        $out[$w] = true;
    }
    return $out;
}

// ---- the public timelines, "lines" (16 Dec 2026). Every public drawing is on one: Main (AJ's own work, and what
// the front page shows), Community (other people's work AJ chose), or one AJ made and named. Only AJ's sign-in
// makes, names or drops one, or moves a drawing between them.
function lineId($v): string
{
    return is_string($v) && preg_match('/^[a-z][a-z0-9]{1,15}$/', $v) ? $v : '';
}

// A timeline's name, tidied: 2 to 30 characters on one line. '' if it will not do.
function lineName($n): string
{
    if (!is_string($n)) return '';
    $n = trim((string) preg_replace('/[\p{C}\s]+/u', ' ', $n));
    $len = length($n);
    return $len >= 2 && $len <= LINE_NAME ? $n : '';
}

// The timelines by id, Main and Community always there and first.
function lineList(): array
{
    $j = json_decode(postRead('index.json'), true);
    $out = ['main' => 'Main timeline', 'community' => 'Community timeline'];
    foreach (is_array($j) && isset($j['lines']) && is_array($j['lines']) ? $j['lines'] : [] as $l) {
        if (!is_array($l)) continue;
        $id = lineId($l['id'] ?? null);
        $name = lineName($l['name'] ?? null);
        if ($id !== '' && $name !== '') $out[$id] = $name;
    }
    return array_slice($out, 0, LINE_MAX, true);
}

// The old two places, kept in step for a page with the switch `onelogin` off: Main is the timeline and the front
// page, Community the front page, any other line neither.
function lineOn(string $line): array
{
    return ['timeline' => $line === 'main', 'feed' => $line === 'main' || $line === 'community'];
}

// A public timeline a friend suggested carries that friend's sketchbook name, "suggested by" (24 Dec 2026, the
// switch `suggest`). By timeline id; never Main or Community. Only AJ's yes to a suggestion writes one (friend-yes
// with "make"), and AJ can take it off again (line-name with by: '').
function lineBy(): array
{
    $j = json_decode(postRead('index.json'), true);
    $out = [];
    foreach (is_array($j) && isset($j['lines']) && is_array($j['lines']) ? $j['lines'] : [] as $l) {
        if (!is_array($l)) continue;
        $id = lineId($l['id'] ?? null);
        $by = $l['by'] ?? null;
        if ($id !== '' && $id !== 'main' && $id !== 'community' && is_string($by) && lockerName($by) === $by) $out[$id] = $by;
    }
    return $out;
}

function lineBox(array $lines, ?array $by = null): array
{
    $by = $by ?? lineBy();
    $out = [];
    foreach ($lines as $id => $name) $out[] = ['id' => (string) $id, 'name' => $name] + (isset($by[$id]) ? ['by' => $by[$id]] : []);
    return $out;
}

// The public list, by drawing id, newest put up first: each line is file, title, day and on, and no more.
function postIndex(): array
{
    $j = json_decode(postRead('index.json'), true);
    $out = [];
    $lines = lineList();
    foreach (is_array($j) && isset($j['art']) && is_array($j['art']) ? $j['art'] : [] as $p) {
        if (!is_array($p) || !isset($p['file']) || !is_string($p['file'])
            || !preg_match('/^shelf_([A-Za-z][A-Za-z0-9_-]{0,63})\.json$/', $p['file'], $m)) continue;
        $on = isset($p['on']) && is_array($p['on']) ? $p['on'] : [];
        $line = [
            'file' => $p['file'],
            'title' => isset($p['title']) && is_string($p['title']) ? $p['title'] : '',
            'day' => postDay($p['day'] ?? ''),
            'on' => ['timeline' => ($on['timeline'] ?? false) === true, 'feed' => ($on['feed'] ?? false) === true],
        ];
        // Since 15 Dec 2026: its two pictures, by names this code made, and the few facts a list shows,
        // so a page can show it without opening the drawing (post-pic, below).
        foreach (['pic' => '', 'thumb' => '_s', 'full' => '_f'] as $k => $end) {
            if (isset($p[$k]) && is_string($p[$k]) && preg_match('/^shelf_' . preg_quote($m[1], '/') . '_[a-z0-9]{1,20}' . $end . '\.jpg$/', $p[$k])) $line[$k] = $p[$k];
        }
        $line += postFacts($p);
        // A friend's drawing that AJ chose to show carries its sketchbook name (15 Dec 2026).
        if (isset($p['by']) && is_string($p['by']) && lockerName($p['by']) === $p['by']) $line['by'] = $p['by'];
        // Its public timeline. One put up before there were any reads as Community if it is a friend's, otherwise Main.
        $ln = lineId($p['line'] ?? null);
        $line['line'] = $ln !== '' && isset($lines[$ln]) ? $ln : (isset($line['by']) ? 'community' : 'main');
        $out[$m[1]] = $line;
    }
    return $out;
}

// The few facts a list shows about a public drawing, each a whole number in its range, or left out.
function postFacts($from): array
{
    $out = [];
    foreach (POST_FACTS as $k => $top) {
        $v = is_array($from) ? ($from[$k] ?? null) : null;
        if (is_string($v) && preg_match('/^\d{1,16}$/', $v)) $v = (int) $v;
        if (is_int($v) && $v >= 0 && $v <= $top) $out[$k] = $v;
    }
    return $out;
}

// Takes a public drawing's pictures away (they are made from the drawing, so nothing is lost).
function postPicsGone(array $line, string $keep = ''): void
{
    foreach (['pic', 'thumb', 'full'] as $k) if (isset($line[$k]) && $line[$k] !== $keep) @unlink(postDir() . '/art/' . $line[$k]);
}

// Is this a real JPEG, no bigger than $side on its longest side? Read by GD where the server has it.
function postJpeg(string $raw, int $side): bool
{
    if (substr($raw, 0, 3) !== "\xFF\xD8\xFF" || substr($raw, -2) !== "\xFF\xD9") return false;
    $s = @getimagesizefromstring($raw);
    if (!$s || $s[2] !== IMAGETYPE_JPEG || $s[0] < 16 || $s[1] < 16 || max($s[0], $s[1]) > $side) return false;
    if (!function_exists('imagecreatefromstring')) return true;
    $im = @imagecreatefromstring($raw);
    if (!$im) return false;
    $ok = imagesx($im) === $s[0] && imagesy($im) === $s[1];
    imagedestroy($im);
    return $ok;
}

function postSave(array $index, ?array $lines = null, ?array $by = null): void
{
    $dir = postDir();
    if (!is_dir($dir) && !@mkdir($dir, 0755, true)) out(500, ['error' => 'store']);
    $j = json_decode(postRead('index.json'), true);
    if (!is_array($j)) $j = [];
    $j['lines'] = lineBox($lines ?? lineList(), $by);
    $j['art'] = array_values($index);
    $body = json_encode($j, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . "\n";
    if (!putFile($dir . '/index.json', $body, '.tmp')) out(500, ['error' => 'store']);
}

// What AJ's sign-in is told: the cards of what is public, never a drawing itself. "updated" (which copy is up)
// is read out of each public drawing and "up" (when it went up) from its file, so the list keeps neither.
function postBox(array $index): array
{
    $items = [];
    foreach ($index as $id => $p) {
        $d = json_decode(postRead('art/' . $p['file']), true, 24);
        $u = is_array($d) ? ($d['updated'] ?? 0) : 0;
        $d = null;
        $file = postDir() . '/art/' . $p['file'];
        $items[] = ['id' => (string) $id, 'file' => $p['file'], 'title' => $p['title'], 'day' => $p['day'], 'on' => $p['on'],
            'updated' => (is_int($u) || is_float($u)) && $u > 0 && $u < 9e15 ? (int) $u : 0,
            'up' => is_file($file) ? (int) @filemtime($file) : 0, 'line' => $p['line']] + (isset($p['by']) ? ['by' => $p['by']] : []);
    }
    return ['items' => $items, 'lines' => lineBox(lineList()),
        'max' => ['one' => POST_ONE, 'count' => POST_COUNT, 'unpacked' => unpackMax(), 'lines' => LINE_MAX, 'name' => LINE_NAME]];
}

// Takes one drawing down: a copy goes to shelf/retired/ first (retire, do not delete), then it leaves the
// list, then its public file goes. If it was hidden, that line is tidied away too.
function postTake(array &$index, string $id): void
{
    if (!isset($index[$id])) return;
    $name = $index[$id]['file'];
    $raw = postRead('art/' . $name);
    if ($raw !== '') {
        $dir = postDir() . '/retired';
        if (!is_dir($dir) && !@mkdir($dir, 0700, true)) out(500, ['error' => 'store']);
        $to = $dir . '/gone_' . $id . '_' . time() . '_' . bin2hex(random_bytes(2)) . '.php';
        if (!putFile($to, "<?php http_response_code(404); exit; __halt_compiler(); ?>\n" . $raw)) out(500, ['error' => 'store']);
        @chmod($to, 0600);
    }
    $line = $index[$id];
    unset($index[$id]);
    postSave($index);
    @unlink(postDir() . '/art/' . $name);
    postPicsGone($line);
    $h = hiddenList();
    if (in_array($name, $h['art'], true)) {
        $h['art'] = array_values(array_filter($h['art'], function ($f) use ($name) { return $f !== $name; }));
        saveHidden($h);
    }
}

// ---------------------------------------------------------------- her friends ask AJ (15 Dec 2026)
// Every name here starts with friend. A friend's own folder and key always come from their sign-in (lockerBook),
// never from the question.
function friendKey(string $book, string $id): string
{
    return 'w' . substr(hash('sha256', $book . '/' . $id), 0, 20);
}

function friendKeyFrom($k): string
{
    return is_string($k) && preg_match('/^w[a-f0-9]{20}$/', $k) ? $k : '';
}

function friendIndex(): array
{
    $all = readData('friend-wait/index', []);
    $out = [];
    foreach (is_array($all) ? $all : [] as $key => $c) {
        if (friendKeyFrom((string) $key) !== '' && is_array($c) && isset($c['book'], $c['id'], $c['name']) && is_string($c['book'])
            && is_string($c['id']) && lockerId($c['id']) !== '' && is_string($c['name'])) $out[(string) $key] = $c;
    }
    return $out;
}

function friendSave(array $index): void
{
    $dir = privateDir() . '/friend-wait';
    if (!is_dir($dir) && !@mkdir($dir, 0700, true)) out(500, ['error' => 'store']);
    writeData('friend-wait/index', $index);
}

// A waiting drawing, as it was sent, or '' if it is not there.
function friendRaw(string $key): string
{
    $file = privateDir() . '/friend-wait/' . $key . '.php';
    if (!is_file($file)) return '';
    $raw = (string) @file_get_contents($file);
    $at = strpos($raw, "\n");
    return $at === false ? '' : substr($raw, $at + 1);
}

// Retire, do not delete: a drawing AJ said no to, or one its friend stopped asking about, is moved aside.
function friendRetire(string $key): void
{
    $dir = privateDir() . '/friend-retired';
    if (!is_dir($dir) && !@mkdir($dir, 0700, true)) out(500, ['error' => 'store']);
    $file = privateDir() . '/friend-wait/' . $key . '.php';
    if (is_file($file) && !@rename($file, $dir . '/' . $key . '_' . time() . '.php')) out(500, ['error' => 'store']);
}

// Where a friend would like a waiting drawing shown (24 Dec 2026, the switch `suggest`): ['line' => one of AJ's
// public timelines, never Main], or ['name' => a new timeline they suggest], or null. A wish and nothing more.
function friendWish(array $c, array $lines): ?array
{
    $w = $c['wish'] ?? null;
    if (!is_array($w)) return null;
    if (isset($w['name'])) return is_string($w['name']) && lineName($w['name']) === $w['name'] ? ['name' => $w['name']] : null;
    $ln = lineId($w['line'] ?? null);
    return $ln !== '' && $ln !== 'main' && isset($lines[$ln]) ? ['line' => $ln] : null;
}

// What AJ sees waiting: the cards only, newest first. Never which folder a drawing came from.
function friendWaitCards(array $index): array
{
    $out = [];
    $lines = lineList();
    foreach ($index as $key => $c) {
        $w = friendWish($c, $lines);
        $out[] = ['key' => (string) $key, 'name' => $c['name'], 'title' => (string) ($c['title'] ?? ''), 'strokes' => (int) ($c['strokes'] ?? 0),
            'bytes' => (int) ($c['bytes'] ?? 0), 'sent' => (int) ($c['sent'] ?? 0)] + ($w === null ? [] : ['wish' => $w]);
    }
    usort($out, function ($a, $b) { return $b['sent'] <=> $a['sent']; });
    return $out;
}

// What a friend is told about their own drawings: which are waiting, on the gallery, or were not chosen.
function friendMine(string $book): array
{
    $wait = [];
    $wishes = [];      // what they asked for, by drawing id (24 Dec 2026): only their own, only while it waits
    $lines = lineList();
    foreach (friendIndex() as $c) {
        if ($c['book'] !== $book) continue;
        $wait[] = $c['id'];
        $w = friendWish($c, $lines);
        if ($w !== null) $wishes[$c['id']] = $w;
    }
    $shown = [];
    $where = [];       // which public timeline each shown one is on, by drawing id
    $pidx = postIndex();
    foreach (readData('friend-shown', []) as $id => $b) {
        if ($b !== $book || !isset($pidx[(string) $id])) continue;
        $shown[] = (string) $id;
        $where[(string) $id] = $pidx[(string) $id]['line'];
    }
    $said = readData('friend-said', []);
    $no = is_array($said) && isset($said[$book]) && is_array($said[$book]) ? array_map('strval', array_keys($said[$book])) : [];
    return ['wait' => $wait, 'shown' => $shown, 'no' => array_values(array_diff($no, $wait, $shown)),
        'wishes' => (object) $wishes, 'where' => (object) $where,
        'max' => ['one' => POST_ONE, 'unpacked' => unpackMax(), 'wait' => FRIEND_WAIT, 'name' => LINE_NAME]];
}

// ---------------------------------------------------------------- share this replay (26 Dec 2026, the switch `share`)
// The public drawing a share link may show, or null: on the public list, its file there, and not hidden by AJ.
function sharePiece($d): ?array
{
    if (!is_string($d) || !preg_match('/^[A-Za-z][A-Za-z0-9_-]{0,63}$/D', $d)) return null;
    $p = postIndex()[$d] ?? null;
    if ($p === null || !is_file(postDir() . '/art/' . $p['file']) || in_array($p['file'], hiddenList()['art'], true)) return null;
    return $p;
}

function sharePage($d): void
{
    $h = function (string $s): string { return htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); };
    $p = sharePiece($d);
    $pic = '/img/share.jpg'; $w = 1200; $t = 630; $go = '/'; $url = SITE . '/';
    $title = 'This drawing is no longer on show'; $line = 'There are more drawings to watch on QriousArt.'; $word = 'See the drawings';
    if ($p !== null) {
        $title = ($p['title'] !== '' ? $p['title'] : 'A drawing') . ', by ' . ($p['by'] ?? 'AJ');
        $line = 'Watch this drawing draw itself, stroke by stroke. Made on QriousArt.';
        $word = 'Watch it being drawn';
        $go = '/replay.html?art=' . rawurlencode($p['file']) . '&quick=1';
        $url = SITE . '/api/aj.php?a=share&d=' . rawurlencode($d);
        foreach (['pic', 'full', 'thumb'] as $k) {
            $s = isset($p[$k]) ? @getimagesize(postDir() . '/art/' . $p[$k]) : false;
            if ($s) { $pic = '/shelf/art/' . $p[$k]; $w = $s[0]; $t = $s[1]; break; }
        }
    }
    http_response_code($p === null ? 404 : 200);
    header('Content-Type: text/html; charset=utf-8');
    header("Content-Security-Policy: default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'");
    echo '<!DOCTYPE html><html lang="en-GB" prefix="og: https://ogp.me/ns#"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">',
        '<title>', $h($title), '</title><meta name="description" content="', $h($line), '">',
        '<meta property="og:type" content="website"><meta property="og:site_name" content="QriousArt">',
        '<meta property="og:title" content="', $h($title), '"><meta property="og:description" content="', $h($line), '">',
        '<meta property="og:url" content="', $h($url), '"><meta property="og:image" content="', $h(SITE . $pic), '">',
        '<meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="', $w, '"><meta property="og:image:height" content="', $t, '">',
        '<meta property="og:image:alt" content="', $h($title), '"><meta name="twitter:card" content="summary_large_image">',
        '<style>body{margin:0;padding:24px;background:#16161d;color:#f4f4f8;font:18px/1.5 system-ui,sans-serif;text-align:center}img{max-width:100%;max-height:60vh;border-radius:8px}a{color:#16161d;background:#ffd166;padding:12px 20px;border-radius:10px;display:inline-block;font-weight:700;text-decoration:none}</style>',
        '</head><body><p><img src="', $h($pic), '" alt=""></p><h1>', $h($title), '</h1><p>', $h($line), '</p><p><a href="', $h($go), '">', $word, '</a></p>',
        $p === null ? '' : '<script>location.replace(document.querySelector("a").href)</script>', '</body></html>';
    exit;
}

// ---------------------------------------------------------------- the main site's post (the run accounts)
// An email address, looked over: plain letters and numbers and . _ % + - before the @, a plain name after it, 190
// characters at most. Anything else, a line break or a space among it, is refused here, BEFORE any letter is made:
// '' if it will not do. The name after the @ is put in small letters; what is before it stays as typed.
function acctMail($m): string
{
    if (!is_string($m)) return '';
    $m = trim($m);
    if ($m === '' || strlen($m) > ACCT_MAIL || !preg_match('/^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{4,120}$/D', $m)) return '';
    [$who, $where] = explode('@', $m);
    $where = strtolower($where);
    if ($who[0] === '.' || substr($who, -1) === '.' || strpos($who, '..') !== false) return '';
    if (!preg_match('/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/D', $where)) return '';
    return filter_var($who . '@' . $where, FILTER_VALIDATE_EMAIL) === false ? '' : $who . '@' . $where;
}

// One letter, by the server's own post and no other company's. From the info address at this site, made from the
// site's own address and never typed. Words only. The only thing in it that a person typed is the address it goes to.
// ON PHP'S OWN SERVER (a session's computer, the tests) A LETTER IS WRITTEN INTO A FOLDER AND NEVER SENT;
// on the real server that folder is never written. tools/check.sh holds both.
function acctPost(string $to, string $subject, string $body): bool
{
    if ($to === '' || acctMail($to) !== $to || preg_match('/[\r\n]/', $subject)) return false;
    $body = wordwrap($body, 76, "\n", false);   // short lines, so every post program shows a letter as it was written
    $from = 'info@' . parse_url(SITE, PHP_URL_HOST);
    $head = ['From: QriousArt <' . $from . '>', 'Reply-To: ' . $from, 'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: 8bit', 'Auto-Submitted: auto-generated'];
    if (PHP_SAPI === 'cli-server') {
        $dir = privateDir() . '/acct-post';
        if (!is_dir($dir) && !@mkdir($dir, 0700, true)) return false;
        $name = sprintf('%.4f', microtime(true)) . '-' . bin2hex(random_bytes(3)) . '.txt';
        return @file_put_contents($dir . '/' . $name, 'To: ' . $to . "\n" . implode("\n", $head) . "\nSubject: " . $subject . "\n\n" . $body) !== false;
    }
    return @mail($to, $subject, str_replace("\n", "\r\n", $body), implode("\r\n", $head), '-f' . $from);
}

// ---------------------------------------------------------------- the main site's free accounts (the run accounts)
// EVERYTHING FROM HERE TO "the questions" IS USED ONLY IN THE STATE 'front'. An account is an email address and a
// password, held by an adult, with ONE sketchbook under a made-up name. What is kept for it is listed in the
// contract (docs/ideas/mainsite.md) and in the small print, and no more: the address, the password scrambled, the
// name, three days (made, the two ticks, the last sign-in), the date of the small print agreed to, and one tick.
// The id of an account is made here by chance (a and 16 letters and numbers); nothing a person typed names a file.
function accts(): array
{
    $all = readData('accts', []);
    $out = [];
    foreach (is_array($all) ? $all : [] as $id => $c) {
        if (preg_match('/^a[0-9a-f]{16}$/D', (string) $id) && is_array($c) && isset($c['mail'], $c['hash']) && is_string($c['mail']) && is_string($c['hash'])) $out[(string) $id] = $c;
    }
    return $out;
}

// The account that holds this address, by its id, or '' if none does. Capitals do not matter.
function acctFind(array $all, string $mail): string
{
    if ($mail === '') return '';
    foreach ($all as $id => $c) if (strcasecmp($c['mail'], $mail) === 0) return (string) $id;
    return '';
}

function acctSignins(): array
{
    $all = readData('acct-signins', []);
    $now = time();
    $known = accts();
    return array_values(array_filter(is_array($all) ? $all : [], function ($s) use ($now, $known) {
        return is_array($s) && isset($s['h'], $s['until'], $s['k']) && is_string($s['h']) && is_string($s['k'])
            && (int) $s['until'] > $now && isset($known[$s['k']]) && madeHere($s);
    }));
}

function acctToken(): string
{
    $t = $_COOKIE[ACCT_COOKIE] ?? '';
    return is_string($t) && preg_match('/^[a-f0-9]{64}$/', $t) ? $t : '';
}

// The account this device is signed in to, by its id, or '' if it is not. Found from the sign-in and from nothing
// else: never from a question. Anywhere but the main site there are no accounts, and nothing is read to say so.
// (the run paying) ONLY THE ADULT: a child's sketchbook open on a family's device, and such a device with nobody in,
// is not the account, and every question that asks "which account?" is told none (famIn).
function acctId(): string
{
    if (MOVED_MODE !== 'front') return '';
    $me = famIn();
    return $me['who'] === 'a' ? $me['id'] : '';
}

// The folder of an account's one sketchbook, by a name made here from the account's id.
function acctBook(string $id): string
{
    return preg_match('/^a[0-9a-f]{16}$/D', $id) ? 'acct-book-' . $id : '';
}

// (the run paying) $fam: the device is set up for the account's family. Such a sign-in is marked `fam`, lasts a
// year, says which sketchbook is open on it (`who`) and until when (`wu`), and is counted apart from the five.
// ONE DEVICE, ONE SIGN-IN: the device that is asking gives up the sign-in it had when it becomes a family's device,
// and gives up its family mark when it is signed in afresh.
function acctStart(string $id, bool $fam = false): void
{
    $t = bin2hex(random_bytes(32));
    $until = time() + ($fam ? FAM_DAYS : DAYS) * 86400;
    $old = acctToken();
    $oh = $old === '' ? '' : hash('sha256', $old);
    $mine = [];
    $others = [];
    foreach (acctSignins() as $s) {
        $marked = ($s['fam'] ?? false) === true;
        if ($oh !== '' && ($fam || $marked) && hash_equals($s['h'], $oh)) continue;
        if ($s['k'] === $id && !$marked) $mine[] = $s; else $others[] = $s;
    }
    $new = ['h' => hash('sha256', $t), 'until' => $until, 'k' => $id, 'at' => SITE];
    if ($fam) $others[] = $new + ['fam' => true, 'who' => 'a', 'wu' => time() + FAM_OPEN]; else $mine[] = $new;
    writeData('acct-signins', array_merge($others, array_slice($mine, -ACCT_DEVICES)));   // at most five devices for one account
    sendCookie($t, $until, ACCT_COOKIE);
}

// Signs an account's devices out: all of them, or all but the one that is asking.
function acctSignOut(string $id, bool $keepThis = false): void
{
    $t = acctToken();
    $h = $t === '' ? '' : hash('sha256', $t);
    writeData('acct-signins', array_values(array_filter(acctSignins(), function ($s) use ($id, $keepThis, $h) {
        return $s['k'] !== $id || ($keepThis && $h !== '' && hash_equals($s['h'], $h));
    })));
}

// What a device is told about its sign-in. A visitor is told two things and no more: not signed in, and whether
// sign-up is open. Signed in, the account is told its own sketchbook's name and its own address back, a short
// key that tells this account's drawings from another's on a shared device (made here, it names no file), and its tick.
function acctState(?string $id = null): array
{
    $all = accts();
    if ($id === null) {
        // (the run paying) A CHILD'S SKETCHBOOK, open on a family's device, is told its own made-up name and that it
        // is one: never the address, and nothing else of the account.
        $me = famIn();
        if ($me['who'] !== '' && $me['who'] !== 'a') {
            return ['signedIn' => true, 'open' => count($all) < ACCT_MAX, 'name' => famName(),
                'who' => substr(hash('sha256', 'who:' . $me['id'] . ':' . $me['who']), 0, 16), 'child' => true];
        }
        // A FAMILY'S DEVICE WITH NO SKETCHBOOK OPEN is told that it is one, and nothing else, so that its page can
        // ask for the names to choose from (the question fam) without every visitor's page asking it.
        if ($me['fam'] && $me['who'] === '') return ['signedIn' => false, 'open' => count($all) < ACCT_MAX, 'fam' => true];
        $id = acctId();
    }
    $s = ['signedIn' => $id !== '' && isset($all[$id]), 'open' => count($all) < ACCT_MAX];
    if (!$s['signedIn']) return $s;
    $c = $all[$id];
    return $s + ['name' => (string) ($c['name'] ?? ''), 'email' => (string) $c['mail'],
        'who' => substr(hash('sha256', 'who:' . $id), 0, 16), 'tell' => ($c['tell'] ?? false) === true];
}

// A made-up name for a sketchbook: one line, 2 to 30 characters. '' if it will not do. It is only ever a name:
// shown back to its owner, it names no file and is never in a letter.
function acctName($n): string
{
    if (!is_string($n)) return '';
    $n = trim((string) preg_replace('/[\p{C}\s]+/u', ' ', $n));
    $len = length($n);
    return $len >= 2 && $len <= ACCT_NAME ? $n : '';
}

// When no name is sent, the server suggests one: two plain words.
function acctNameIdea(): string
{
    $a = ['Blue', 'Red', 'Green', 'Amber', 'Silver', 'Golden', 'Purple', 'Orange', 'Quiet', 'Bright', 'Misty', 'Sunny'];
    $b = ['Fox', 'Otter', 'Heron', 'Robin', 'Badger', 'Hare', 'Wren', 'Owl', 'Finch', 'Newt', 'Swift', 'Moth'];
    return $a[random_int(0, count($a) - 1)] . ' ' . $b[random_int(0, count($b) - 1)];
}

function acctDay(?int $t = null): string
{
    return gmdate('Y-m-d', $t ?? time());   // a day, never a time of day
}

// A code of six numbers as typed (spaces between do not matter), or '' if it is not one.
function acctCode($c): string
{
    $c = is_string($c) ? (string) preg_replace('/\s+/', '', $c) : '';
    return preg_match('/^[0-9]{6}$/D', $c) ? $c : '';
}

// Wrong passwords and wrong codes in the last 15 minutes: each is the time and a fingerprint of the address tried.
function acctTries(): array
{
    $all = readData('acct-tries', []);
    $since = time() - PAUSE;
    return array_values(array_filter(is_array($all) ? $all : [], function ($t) use ($since) {
        return is_array($t) && isset($t['t'], $t['k']) && is_int($t['t']) && is_string($t['k']) && $t['t'] > $since;
    }));
}

// Every answer that must not tell a robot anything by how fast it comes takes a second, give or take, counted
// from when the question arrived. The site's lock is let go first, so nobody's save waits while this one rests.
function acctRest(): void
{
    global $lock;
    if ($lock) flock($lock, LOCK_UN);
    $left = 1.0 + random_int(0, 200) / 1000 - (microtime(true) - (float) ($_SERVER['REQUEST_TIME_FLOAT'] ?? microtime(true)));
    if ($left > 0) usleep((int) ($left * 1000000));
}

// A wrong password or a wrong code: noted against that address, a second's rest, and the answer. Five in 15
// minutes rest that address; 300 across all addresses rest every sign-in. This never comes back.
function acctWrong(array $tries, string $tk, string $what): void
{
    $tries[] = ['t' => time(), 'k' => $tk];
    writeData('acct-tries', array_slice($tries, -400));
    acctRest();
    $wait = lockerPause($tries, $tk, ACCT_ALL_TRIES);
    if ($wait > 0) out(429, ['error' => 'paused', 'wait' => $wait]);
    $mine = count(array_filter($tries, function ($t) use ($tk) { return $t['k'] === $tk; }));
    out(401, ['error' => $what, 'left' => MAX_TRIES - $mine]);
}

function acctTriesClear(array $tries, string $tk): void
{
    writeData('acct-tries', array_values(array_filter($tries, function ($t) use ($tk) { return $t['k'] !== $tk; })));
}

// Does this password open this account? An address with no account costs the same time as a wrong password.
function acctPassGood(?array $c, string $pw): bool
{
    if ($pw === '' || length($pw) > MAX_LEN) return false;
    if ($c !== null) return password_verify($pw, (string) $c['hash']);
    password_hash($pw, PASSWORD_DEFAULT);
    return false;
}

// Codes sent: the time and a fingerprint of the address, kept an hour. A sign-up also notes a scrambled
// fingerprint of the internet address it came from, kept a day. Never an address of either kind as it is.
function acctSent(): array
{
    $all = readData('acct-sent', []);
    $now = time();
    return array_values(array_filter(is_array($all) ? $all : [], function ($e) use ($now) {
        return is_array($e) && isset($e['t'], $e['k']) && is_int($e['t']) && is_string($e['k'])
            && ($e['t'] > $now - 3600 || (isset($e['ip']) && $e['t'] > $now - 86400));
    }));
}

// May one more code be sent? Three to one address in an hour, 60 across the site in an hour, and (for a sign-up,
// which gives $from) 20 sign-ups from one internet address in a day.
function acctMaySend(array $sent, string $tk, string $from = ''): bool
{
    $hour = time() - 3600;
    $all = 0;
    $one = 0;
    $there = 0;
    foreach ($sent as $e) {
        if ($e['t'] > $hour) {
            $all++;
            if ($e['k'] === $tk) $one++;
        }
        if ($from !== '' && ($e['ip'] ?? '') === $from) $there++;
    }
    return $all < ACCT_SENT_ALL && $one < ACCT_SENT_ONE && $there < ACCT_FROM_ONE;
}

// A scrambled fingerprint of the internet address a sign-up came from: 16 letters and numbers, made with a secret
// kept in the private folder, so the address itself is never kept and cannot be worked back.
function acctFrom(): string
{
    $salt = readData('acct-salt', null);
    if (!is_string($salt) || strlen($salt) < 32) {
        $salt = bin2hex(random_bytes(16));
        writeData('acct-salt', $salt);
    }
    return substr(hash('sha256', $salt . '|' . (string) ($_SERVER['REMOTE_ADDR'] ?? '')), 0, 16);
}

// What is waiting for a code: a sign-up (the address, the password scrambled, a name if one was typed, the tick),
// getting back in, or a new address for an account. Each with its code SCRAMBLED, for 30 minutes and no longer.
function acctWaiting(): array
{
    $all = readData('acct-waiting', []);
    $since = time() - ACCT_CODE;
    return array_values(array_filter(is_array($all) ? $all : [], function ($w) use ($since) {
        return is_array($w) && isset($w['kind'], $w['key'], $w['code'], $w['made']) && is_string($w['kind']) && is_string($w['key'])
            && is_string($w['code']) && is_int($w['made']) && $w['made'] > $since;
    }));
}

// Where in that list is the one of this kind for this address's fingerprint (or, for a new address, this account)? -1 if none.
function acctWaitAt(array $waiting, string $kind, string $key): int
{
    foreach ($waiting as $i => $w) if ($w['kind'] === $kind && $w['key'] === $key) return $i;
    return -1;
}

// One waits at a time for each kind and address: a new one takes the place of the old, with a new code.
function acctWait(array $waiting, array $one): array
{
    $at = acctWaitAt($waiting, $one['kind'], $one['key']);
    if ($at >= 0) array_splice($waiting, $at, 1);
    $waiting[] = $one;
    return $waiting;
}

// Is this the code that is waiting? A code nobody is waiting on costs the same time as a wrong one.
function acctCodeGood(array $waiting, int $at, string $code): bool
{
    if ($at < 0 || $code === '') {
        password_hash('0' . $code, PASSWORD_DEFAULT);
        return false;
    }
    return password_verify($code, $waiting[$at]['code']);
}

// How many of an account's drawings are kept (My timeline and the scrapbook together), or how many are in its bin.
function acctCount(array $index, bool $bin): int
{
    $n = 0;
    foreach ($index as $c) if ((lockerWhere($c['where'] ?? '') === 'bin') === $bin) $n++;
    return $n;
}

// CLOSING AN ACCOUNT removes its one sketchbook: every drawing, the steps and the small pictures beside them, the
// folder and its lock. Only ever a folder this program named itself, from the account's id.
// (the run paying: $k names one of a family's other sketchbooks, by the key the server made for it.)
function acctBookGone(string $id, string $k = ''): void
{
    $mine = $k === '' ? acctBook($id) : famDir($id, $k);
    if ($mine === '') return;
    bookLock($mine);
    $dir = privateDir() . '/' . $mine;
    foreach (is_dir($dir) ? (array) scandir($dir) : [] as $f) {
        if (is_string($f) && $f !== '.' && $f !== '..' && is_file($dir . '/' . $f)) @unlink($dir . '/' . $f);
    }
    @rmdir($dir);
    @unlink($dir . '.lock');
}

// THE FIVE LETTERS, word for word. The same words for everyone: nothing a person typed is in one but the address
// it goes to. A code stands on a line of its own. The only link is the site's own address.
function acctLetter(string $kind, string $to, string $code = ''): bool
{
    $site = "    " . SITE . "\n";
    $end = "\nQriousArt\n" . $site . "\nThis letter was sent by itself. To ask anything, answer it and a person will read what you write.\n";
    switch ($kind) {
        case 'code':
            return acctPost($to, 'Your QriousArt code', "Hello,\n\nHere is your code for QriousArt:\n\n    " . $code . "\n\n"
                . "Type it on the page that asked for it. It works for 30 minutes, and only once.\n\n"
                . "If you did not ask for a code, there is nothing you need to do. Without the code, nothing happens.\n" . $end);
        case 'back':
            return acctPost($to, 'Getting back in to QriousArt', "Hello,\n\nSomeone asked to get back in to the QriousArt account that uses this email address. If that was you, here is your code:\n\n    " . $code . "\n\n"
                . "Type it on the page that asked for it, and choose a new password. It works for 30 minutes, and only once.\n\n"
                . "If it was not you, there is nothing you need to do. Your password has not changed.\n" . $end);
        case 'pass':
            return acctPost($to, 'Your QriousArt password was changed', "Hello,\n\nThe password for your QriousArt account was changed just now, and your other devices were signed out.\n\n"
                . "If that was you, there is nothing to do.\n\n"
                . "If it was not you, go to QriousArt, choose Sign in, then \"I forgot my password\", and choose a new one.\n" . $end);
        case 'mail':
            return acctPost($to, 'Your QriousArt email address was changed', "Hello,\n\nThe email address for your QriousArt account was changed just now. Letters from QriousArt go to the new address from now on, and this address no longer signs in.\n\n"
                . "If that was you, there is nothing to do.\n\n"
                . "If it was not you, answer this letter and say so.\n" . $end);
        case 'closed':
            return acctPost($to, 'Your QriousArt account is closed', "Hello,\n\nYour QriousArt account was closed just now, as you asked. Its drawings, its sketchbook's name and this email address have been removed from the site.\n\n"
                . "Drawings saved on your own devices are still there.\n\n"
                . "This is the last letter you will get from QriousArt, unless you make a new account.\n" . $end);
    }
    return false;
}

// ---------------------------------------------------------------- memberships at the main site (the run paying)
// EVERYTHING FROM HERE TO "the questions" IS USED ONLY IN THE STATE 'front' WITH PAYING true (docs/ideas/paying.md,
// THE CONTRACT). A card is typed on Stripe's own page and never here. ONLY STRIPE'S OWN MESSAGE TURNS A MEMBERSHIP
// ON: a browser coming back from Stripe's page proves nothing and changes nothing. What is kept for a membership is
// the contract's list and no more: the kind, the day it is paid until, whether it renews, Stripe's two reference
// codes (for the member and for the membership), the founding number, and the days the reminders went.

// THE KEY FILE, read HERE AND NOWHERE ELSE: pay-key.php in the main site's private folder, made BY CLIVE'S OWN HAND
// and never by this program, which only reads it. Its first line is the line that shows nothing if the file is
// ever asked for; without that line the file is not used. Then four lines, each a name, an equals sign and a value:
//     key = (Stripe's secret key)    hook = (the signing secret of Stripe's messages)
//     one = (the price reference of one sketchbook)    family = (the price reference of a family)
// WITHOUT ALL FOUR, PAYING IS SHUT: [] comes back, and every paying question says so. None of the four is ever put
// in an answer, a letter or a log. 'test' says only whether the key is one of Stripe's test keys.
// (On PHP's own server, a session's computer and the tests, a fifth line says where a pretend Stripe listens on
// that same computer. On the real server that line is never read.)
function payKeys(): array
{
    static $k = null;
    if ($k !== null) return $k;
    $k = [];
    if (MOVED_MODE !== 'front' || !PAYING) return $k;
    $file = privateDir() . '/pay-key.php';
    $lines = is_file($file) ? (array) preg_split('/\r\n|\r|\n/', (string) @file_get_contents($file, false, null, 0, 4096)) : [];
    if (trim((string) array_shift($lines)) !== '<?php http_response_code(404); exit; ?>') return $k;
    $got = [];
    foreach ($lines as $l) if (preg_match('/^\s*(key|hook|one|family|pretend)\s*=\s*(\S{1,250})\s*$/D', (string) $l, $m)) $got[$m[1]] = $m[2];
    if (!preg_match('/^[sr]k_(test|live)_[A-Za-z0-9]{8,240}$/D', $got['key'] ?? '') || !preg_match('/^whsec_[A-Za-z0-9+\/=_-]{8,240}$/D', $got['hook'] ?? '')
        || !preg_match('/^price_[A-Za-z0-9]{6,240}$/D', $got['one'] ?? '') || !preg_match('/^price_[A-Za-z0-9]{6,240}$/D', $got['family'] ?? '')
        || $got['one'] === $got['family']) return $k;
    $at = PHP_SAPI === 'cli-server' && preg_match('#^http://127\.0\.0\.1:[0-9]{2,5}$#D', $got['pretend'] ?? '') ? $got['pretend'] : '';
    return $k = ['key' => $got['key'], 'hook' => $got['hook'], 'one' => $got['one'], 'family' => $got['family'],
        'test' => strpos($got['key'], '_test_') === 2, 'at' => $at];
}

// THE ONE PLACE THIS PROGRAM TALKS TO ANOTHER SERVER: Stripe's, and no other, with the key from the key file.
// Only the four things the contract lists are ever asked (a payment started; a membership read; a membership
// stopped; the page to manage one), and what is sent is only what each of those needs: never an email address,
// never a name. Comes back as [the answer's number, the answer], or [0, []] when Stripe did not answer.
// tools/check.sh holds that nothing outside this function names another server.
function payStripe(string $method, string $path, array $fields = []): array
{
    $k = payKeys();
    if (!$k || !in_array($method, ['GET', 'POST', 'DELETE'], true)
        || !preg_match('#^/v1/(checkout/sessions|billing_portal/sessions|subscriptions/sub_[A-Za-z0-9]{6,120})$#D', $path)) return [0, []];
    $url = ($k['at'] !== '' ? $k['at'] : 'https://api.stripe.com') . $path;
    $head = ['Authorization: Bearer ' . $k['key'], 'Content-Type: application/x-www-form-urlencoded'];
    $body = $method === 'POST' ? http_build_query($fields, '', '&') : '';
    $raw = false;
    $code = 0;
    if (function_exists('curl_init')) {
        $c = curl_init($url);
        curl_setopt_array($c, [CURLOPT_CUSTOMREQUEST => $method, CURLOPT_HTTPHEADER => $head, CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 8, CURLOPT_TIMEOUT => 20, CURLOPT_FOLLOWLOCATION => false]);
        if ($method === 'POST') curl_setopt($c, CURLOPT_POSTFIELDS, $body);
        $raw = curl_exec($c);
        $code = (int) curl_getinfo($c, CURLINFO_RESPONSE_CODE);
    } else {
        $raw = @file_get_contents($url, false, stream_context_create(['http' => ['method' => $method, 'header' => implode("\r\n", $head),
            'content' => $body, 'timeout' => 20, 'ignore_errors' => true, 'follow_location' => 0]]));
        $hs = function_exists('http_get_last_response_headers') ? (array) http_get_last_response_headers() : ($http_response_header ?? []);
        if (preg_match('#^HTTP/\S+ ([0-9]{3})#', (string) ($hs[0] ?? ''), $m)) $code = (int) $m[1];
    }
    $j = is_string($raw) ? json_decode($raw, true) : null;
    return [$code, is_array($j) ? $j : []];
}

// Stripe may take some seconds to answer. The site's lock is let go while it is asked, so nobody's save waits on
// it, and taken again before anything more is read or written. WHATEVER WAS READ BEFORE THIS MUST BE READ AGAIN.
function payAsk(string $method, string $path, array $fields = []): array
{
    global $lock;
    if ($lock) flock($lock, LOCK_UN);
    $r = payStripe($method, $path, $fields);
    if ($lock) flock($lock, LOCK_EX);
    return $r;
}

// One of Stripe's own reference codes (cus_ for a member, sub_ for a membership), looked over: '' if it is not one.
function payCode($v, string $kind): string
{
    return is_string($v) && preg_match('/^' . $kind . '_[A-Za-z0-9]{6,120}$/D', $v) ? $v : '';
}

// An address Stripe gave for the browser to go to: only ever a page of Stripe's own (or, on PHP's own server, the
// pretend Stripe on the same computer). '' if it is anything else.
function payUrl($url, string $start): string
{
    if (!is_string($url) || strlen($url) > 2000 || preg_match('/[\s"\'<>\\\\]/', $url)) return '';
    $at = payKeys()['at'] ?? '';
    if (strncmp($url, $start, strlen($start)) === 0 || ($at !== '' && strncmp($url, $at . '/', strlen($at) + 1) === 0)) return $url;
    return '';
}

// OUR OWN REFERENCE FOR AN ACCOUNT'S PAYMENTS, the only thing of ours Stripe is given: q and 32 letters and numbers,
// made from the account's id with the secret kept in the private folder, so it says nothing about anyone and
// cannot be worked back. It is not kept: it is made again each time, and Stripe's message is matched against it.
function payRef(string $id): string
{
    $salt = readData('acct-salt', null);
    if (!is_string($salt) || strlen($salt) < 32) {
        $salt = bin2hex(random_bytes(16));
        writeData('acct-salt', $salt);
    }
    return 'q' . substr(hash_hmac('sha256', 'pay:' . $id, $salt), 0, 32);
}

// Is this account a member today? Only by what Stripe's own message had kept for it: paid until a day not yet past.
function payMember(array $c): bool
{
    $p = $c['pay'] ?? null;
    return PAYING && is_array($p) && is_string($p['until'] ?? null) && $p['until'] >= acctDay();
}

// How many drawings the sketchbook that is asking keeps, or ($bin) how many its recycle bin does: a member's keeps
// 500 and 50, every other three and three. WHEN A MEMBERSHIP ENDS NOTHING IS REMOVED: this only says whether one
// more may be added.
// In a family every sketchbook keeps a member's number while the membership is the family one; with any other
// membership only the adult's own does.
function acctKeep(bool $bin = false): int
{
    $me = famIn();
    $c = accts()[$me['id']] ?? [];
    $member = PAYING && payMember($c) && ($me['who'] === 'a' || famIs($c));
    return $bin ? ($member ? PAY_BIN : ACCT_BIN) : ($member ? PAY_KEEP : ACCT_KEEP);
}

// What an account is told about its membership. Never a key, a price or one of Stripe's codes.
function payState(string $id): array
{
    $k = payKeys();
    $c = accts()[$id] ?? [];
    $p = is_array($c['pay'] ?? null) ? $c['pay'] : [];
    $member = payMember($c);
    return ['open' => (bool) $k, 'test' => $k ? $k['test'] : false, 'member' => $member, 'kind' => (string) ($p['kind'] ?? ''),
        'until' => (string) ($p['until'] ?? ''), 'renews' => $member && ($p['renews'] ?? false) === true, 'founding' => (int) ($p['found'] ?? 0),
        'keep' => $member ? PAY_KEEP : ACCT_KEEP, 'manage' => $k && payCode($p['cus'] ?? null, 'cus') !== ''];
}

// A MEMBERSHIP AS STRIPE HAS IT NOW, laid on the account it belongs to. $s is what Stripe itself just answered when
// asked for the membership, never what a message said. THE ACCOUNT IS FOUND FROM OUR OWN REFERENCE, which our
// server put on the membership when the payment was started: never from an address or a name. Because it is always
// the membership as it is NOW, the same message twice changes nothing and an old message never undoes a newer one.
function payApply(array $s, array $k): void
{
    $ref = $s['metadata']['ref'] ?? '';
    if (!is_string($ref) || !preg_match('/^q[0-9a-f]{32}$/D', $ref)) return;
    $all = accts();
    $id = '';
    foreach ($all as $i => $c) if (hash_equals(payRef((string) $i), $ref)) $id = (string) $i;
    if ($id === '') return;   // no such account (it may have been closed since)
    $item = is_array($s['items']['data'][0] ?? null) ? $s['items']['data'][0] : [];
    $price = $item['price']['id'] ?? '';
    $kind = $price === $k['one'] ? 'one' : ($price === $k['family'] ? 'family' : '');
    $sub = payCode($s['id'] ?? null, 'sub');
    $cus = payCode($s['customer'] ?? null, 'cus');
    if ($kind === '' || $sub === '' || $cus === '') return;   // not a membership of this site's
    $p = is_array($all[$id]['pay'] ?? null) ? $all[$id]['pay'] : [];
    $same = ($p['sub'] ?? '') === $sub;
    $status = (string) ($s['status'] ?? '');
    // The day the paid year ends: on the membership itself, or (in Stripe's newer shape) on its one item.
    $end = (int) ($s['current_period_end'] ?? $item['current_period_end'] ?? 0);
    if ($status === 'active' || $status === 'trialing') {
        if ($end <= 0) return;
        // A second membership for an account whose own is still running is not taken. (Clive gives it back in Stripe.)
        if (!$same && is_string($p['until'] ?? null) && $p['until'] >= acctDay()) return;
        $new = ['kind' => $kind, 'until' => acctDay($end), 'renews' => ($s['cancel_at_period_end'] ?? false) !== true && empty($s['cancel_at']), 'cus' => $cus, 'sub' => $sub];
        if (isset($p['found'])) $new['found'] = (int) $p['found'];
        // The days the reminders went stay only while it is the same paid year: a new year gets its own reminders.
        if ($same && $new['until'] === ($p['until'] ?? '')) $new += array_intersect_key($p, ['r30' => 1, 'r7' => 1]);
        // THE FOUNDING MARK: the first 100 memberships paid for, counted here. The count only ever goes up, so a
        // number freed by a payment given back is never given out again.
        if (!$same && !isset($new['found'])) {
            $n = (int) readData('pay-count', 0);
            if ($n < PAY_FOUND) {
                writeData('pay-count', $n + 1);
                $new['found'] = $n + 1;
            }
        }
    } elseif ($same && in_array($status, ['canceled', 'incomplete_expired', 'unpaid'], true)) {
        // It has ended: not a member from today. NOTHING IS REMOVED. The founding number stays with the account.
        $new = $p;
        $new['until'] = min((string) ($p['until'] ?? ''), acctDay(time() - 86400));
        $new['renews'] = false;
        unset($new['r30'], $new['r7']);
    } else {
        return;   // a payment that is late, or a membership that is not this account's own: nothing changes
    }
    if ($new == $p) return;
    $all[$id]['pay'] = $new;
    writeData('accts', $all);
}

// STRIPE'S MESSAGE: THE ONLY QUESTION THAT MAY COME FROM OUTSIDE A BROWSER (it has no cookie and not the site's own
// header, and it comes from Stripe's computers). IT IS REFUSED UNLESS ITS SECRET CHECKS, BEFORE ANYTHING IN IT IS
// READ: the header Stripe-Signature holds a time and a signature, which must be the message exactly as it came,
// signed with the signing secret from the key file, and not more than five minutes old. Every refusal is the one
// same answer. It never signs anyone in and never sets a cookie, and it can change one thing only: an account's
// membership. Even a message that checks is not believed for what it says: it only names a membership, and Stripe
// itself is then asked for that membership as it is now (payApply). This never comes back.
function payHook(): void
{
    $k = payKeys();
    $raw = (string) file_get_contents('php://input', false, null, 0, 262145);
    $t = 0;
    $sigs = [];
    foreach (explode(',', (string) ($_SERVER['HTTP_STRIPE_SIGNATURE'] ?? '')) as $part) {
        $kv = explode('=', trim($part), 2);
        if (count($kv) !== 2) continue;
        if ($kv[0] === 't' && preg_match('/^[0-9]{9,12}$/D', $kv[1])) $t = (int) $kv[1];
        if ($kv[0] === 'v1' && preg_match('/^[a-f0-9]{64}$/D', $kv[1])) $sigs[] = $kv[1];
    }
    $good = false;
    if ($k && $t > 0 && $raw !== '' && strlen($raw) <= 262144 && abs(time() - $t) <= PAY_HOOK_AGE) {
        $want = hash_hmac('sha256', $t . '.' . $raw, $k['hook']);
        foreach ($sigs as $sig) if (hash_equals($want, $sig)) $good = true;
    }
    $e = $good ? json_decode($raw, true) : null;   // only a message that checked is read at all
    if (!is_array($e) || !is_string($e['type'] ?? null) || !is_array($e['data']['object'] ?? null)) out(400, ['error' => 'hook']);
    $o = $e['data']['object'];
    $sub = '';
    $cus = '';
    if ($e['type'] === 'checkout.session.completed' && ($o['mode'] ?? '') === 'subscription') $sub = payCode($o['subscription'] ?? null, 'sub');
    if ($e['type'] === 'customer.subscription.updated' || $e['type'] === 'customer.subscription.deleted') $sub = payCode($o['id'] ?? null, 'sub');
    if ($e['type'] === 'charge.refunded' && ($o['refunded'] ?? null) === true) $cus = payCode($o['customer'] ?? null, 'cus');
    $mine = '';
    if ($cus !== '') {
        // ALL OF A PAYMENT WAS GIVEN BACK (Clive does that in Stripe). The membership it paid for is this member's.
        foreach (accts() as $i => $c) if (($c['pay']['cus'] ?? '') === $cus) $mine = (string) $i;
        $sub = $mine === '' ? '' : payCode(accts()[$mine]['pay']['sub'] ?? null, 'sub');
    }
    if ($sub === '') out(200, ['ok' => true]);   // a message about something else: nothing to do
    [$code, $s] = payStripe('GET', '/v1/subscriptions/' . $sub);
    if ($code === 404 && $mine === '') out(200, ['ok' => true]);   // Stripe has no such membership
    if ($code !== 404 && ($code !== 200 || ($s['id'] ?? '') !== $sub)) out(502, ['error' => 'stripe']);   // Stripe did not answer: it sends the message again later
    if ($code === 200 && $mine !== '' && !in_array($s['status'] ?? '', ['canceled', 'incomplete_expired'], true)) {
        // Given back, and still running: it is stopped at Stripe, so that no renewal is left behind.
        [$code, $s] = payStripe('DELETE', '/v1/subscriptions/' . $sub);
        if ($code !== 200 || ($s['id'] ?? '') !== $sub) out(502, ['error' => 'stripe']);
    }
    $lock = @fopen(privateDir() . '/lock', 'c');   // one change at a time, as for every other question
    if ($lock) flock($lock, LOCK_EX);
    if ($code === 200) payApply($s, $k);
    if ($mine !== '') {
        // The membership ends today, whatever day it was paid until, and the founding number is taken off.
        $all = accts();
        if (($all[$mine]['pay']['cus'] ?? '') === $cus) {
            $all[$mine]['pay']['until'] = min((string) ($all[$mine]['pay']['until'] ?? ''), acctDay(time() - 86400));
            $all[$mine]['pay']['renews'] = false;
            unset($all[$mine]['pay']['found'], $all[$mine]['pay']['r30'], $all[$mine]['pay']['r7']);
            writeData('accts', $all);
        }
    }
    out(200, ['ok' => true]);
}

// CLOSING AN ACCOUNT THAT HAS A MEMBERSHIP: the membership is stopped at Stripe FIRST, so that no renewal is ever
// left running for an account that is gone. It comes back if there is nothing to stop, or it is stopped (or Stripe
// no longer has it). If Stripe could not be asked or did not answer it never comes back: the account is NOT closed.
function payStop(array $c): void
{
    $p = is_array($c['pay'] ?? null) ? $c['pay'] : [];
    $sub = payCode($p['sub'] ?? null, 'sub');
    if ($sub === '' || (!payMember($c) && ($p['renews'] ?? false) !== true)) return;
    [$code] = payAsk('DELETE', '/v1/subscriptions/' . $sub);
    if ($code !== 200 && $code !== 404) out(502, ['error' => 'stripe']);
}

// A PAYMENT IS STARTED (the question pay-start): Stripe is asked for a page of its own to pay on, and the answer is
// that page's address, for the browser to go to. Stripe is told the kind of membership, where to send the person
// back, and our own reference (payRef): NEVER THE EMAIL ADDRESS, a name or the account's id. Nothing is kept for a
// payment that is only started, and coming back from Stripe's page changes nothing: only Stripe's message does
// (payHook). This never comes back.
function payStart(string $id, array $in): void
{
    $k = payKeys();
    if (!$k) out(503, ['error' => 'shut']);
    $kind = $in['kind'] ?? null;
    if ($kind !== 'one' && $kind !== 'family') out(400, ['error' => 'kind']);
    if (payMember(accts()[$id] ?? [])) out(409, ['error' => 'have']);
    $ref = payRef($id);
    [$code, $s] = payAsk('POST', '/v1/checkout/sessions', ['mode' => 'subscription', 'line_items[0][price]' => $k[$kind], 'line_items[0][quantity]' => 1,
        'success_url' => SITE . '/account.html#thanks', 'cancel_url' => SITE . '/account.html#member',
        'client_reference_id' => $ref, 'subscription_data[metadata][ref]' => $ref]);
    $url = $code === 200 ? payUrl($s['url'] ?? null, 'https://checkout.stripe.com/') : '';
    if ($url === '') out(502, ['error' => 'stripe']);
    out(200, ['ok' => true, 'url' => $url]);
}

// "MANAGE MY MEMBERSHIP" (the question pay-manage): Stripe's own page, where renewing is stopped, the card changed
// and receipts seen. Stripe is asked for it by the member's own reference code as kept here, never by one in the
// question. This never comes back.
function payManage(string $id): void
{
    if (!payKeys()) out(503, ['error' => 'shut']);
    $cus = payCode(accts()[$id]['pay']['cus'] ?? null, 'cus');
    if ($cus === '') out(409, ['error' => 'none']);
    [$code, $s] = payAsk('POST', '/v1/billing_portal/sessions', ['customer' => $cus, 'return_url' => SITE . '/account.html']);
    $url = $code === 200 ? payUrl($s['url'] ?? null, 'https://billing.stripe.com/') : '';
    if ($url === '') out(502, ['error' => 'stripe']);
    out(200, ['ok' => true, 'url' => $url]);
}

// ------------------------------ THE FAMILY (leg P3)
// A family membership gives the account up to FOUR SKETCHBOOKS: the adult's own, and three more. Each of the others
// is kept in the adult's account under a key the server made (b and eight letters and numbers) with two things and
// no more: a made-up name and its own password, scrambled. No address, no age, nothing about a child.
function famBooks(array $c): array
{
    $out = [];
    foreach (is_array($c['books'] ?? null) ? $c['books'] : [] as $k => $b) {
        if (preg_match('/^b[0-9a-f]{8}$/D', (string) $k) && is_array($b) && is_string($b['name'] ?? null) && is_string($b['hash'] ?? null)) $out[(string) $k] = ['name' => $b['name'], 'hash' => $b['hash']];
    }
    return $out;
}

// Is this account's membership a family one, today?
function famIs(array $c): bool
{
    return payMember($c) && (($c['pay']['kind'] ?? '') === 'family');
}

// The folder of one of a family's other sketchbooks, by a name made here from the account's id and the key.
function famDir(string $id, string $k): string
{
    return preg_match('/^a[0-9a-f]{16}$/D', $id) && preg_match('/^b[0-9a-f]{8}$/D', $k) ? 'fam-book-' . $id . '-' . $k : '';
}

// WHO IS IN ON THIS DEVICE, found from its sign-in and from nothing else: never from a question.
//   id   the account, or '' for a visitor
//   who  'a' the adult (the account's own sign-in); a key (b...) one of the family's other sketchbooks, opened on
//        a family's device by its own password; '' nobody
//   fam  is this a device the adult set up for the family
// A family's device with PAYING false is nobody: it is never taken for the adult.
function famIn(): array
{
    $none = ['id' => '', 'who' => '', 'fam' => false];
    if (MOVED_MODE !== 'front') return $none;
    $t = acctToken();
    if ($t === '') return $none;
    $h = hash('sha256', $t);
    foreach (acctSignins() as $s) {
        if (!hash_equals($s['h'], $h)) continue;
        if (($s['fam'] ?? false) !== true) return ['id' => $s['k'], 'who' => 'a', 'fam' => false];
        if (!PAYING) return $none;
        $who = is_string($s['who'] ?? null) && (int) ($s['wu'] ?? 0) > time() ? $s['who'] : '';
        if ($who !== 'a' && !isset(famBooks(accts()[$s['k']] ?? [])[$who])) $who = '';
        return ['id' => $s['k'], 'who' => $who, 'fam' => true];
    }
    return $none;
}

// The folder of the sketchbook this device has open at the main site: the adult's own, or the one a child opened.
// THE ADULT OVERSEEING is the one other case: $famLook is set in two lines only, further down, each time by
// famLook, to one of the signed-in adult's own account's other sketchbooks.
function famBook(): string
{
    global $famLook;
    $me = famIn();
    if ($me['who'] === 'a') return is_string($famLook ?? null) ? famDir($me['id'], $famLook) : acctBook($me['id']);
    return $me['who'] === '' ? '' : famDir($me['id'], $me['who']);
}

// Its made-up name.
function famName(): string
{
    global $famLook;
    $me = famIn();
    $c = accts()[$me['id']] ?? [];
    $k = $me['who'] === 'a' && is_string($famLook ?? null) ? $famLook : $me['who'];
    if ($k === '') return '';
    return (string) ($k === 'a' ? ($c['name'] ?? '') : (famBooks($c)[$k]['name'] ?? ''));
}

// THE ADULT OVERSEES: which of the account's other sketchbooks, for the signed-in adult and nobody else. The key
// is in the question, and counts only if it is one of that adult's own account's. It never comes back otherwise.
function famLook($k): string
{
    $id = acctId();
    if ($id === '') out(401, ['error' => 'signed-out']);
    if (!is_string($k) || !isset(famBooks(accts()[$id])[$k])) out(404, ['error' => 'book']);
    return $k;
}

// The names, for a list to choose from: the adult's own first.
function famList(array $c, bool $mine): array
{
    $books = [['k' => 'a', 'name' => (string) ($c['name'] ?? '')] + ($mine ? ['mine' => true] : [])];
    foreach (famBooks($c) as $k => $b) $books[] = ['k' => (string) $k, 'name' => $b['name']];
    return $books;
}

// What the adult is told about the family: is it one, the sketchbooks by name, how many devices are set up, whether
// this device is one. Never a password.
function famState(string $id, ?bool $device = null): array
{
    $c = accts()[$id] ?? [];
    $n = 0;
    foreach (acctSignins() as $s) if ($s['k'] === $id && ($s['fam'] ?? false) === true) $n++;
    return ['family' => famIs($c), 'max' => FAM_BOOKS, 'books' => famList($c, true), 'devices' => $n,
        'device' => $device ?? famIn()['fam'], 'me' => 'a'];
}

// What a family's device is told with a child's sketchbook open, or nobody in: the names and which one is open.
// No address, no count, no drawing.
function famShown(string $id, string $who): array
{
    return ['device' => true, 'me' => $who, 'books' => famList(accts()[$id] ?? [], false)];
}

// Which sketchbook is open on the device that is asking ('' closes it). Only ever a family's device.
function famSet(string $who): void
{
    $t = acctToken();
    $h = $t === '' ? '' : hash('sha256', $t);
    $all = acctSignins();
    foreach ($all as $i => $s) {
        if ($h !== '' && ($s['fam'] ?? false) === true && hash_equals($s['h'], $h)) {
            $all[$i]['who'] = $who;
            $all[$i]['wu'] = $who === '' ? 0 : time() + FAM_OPEN;
        }
    }
    writeData('acct-signins', $all);
}

// One of a family's sketchbooks is closed wherever it is open (its password has just been changed).
function famShut(string $id, string $k): void
{
    $all = acctSignins();
    foreach ($all as $i => $s) {
        if ($s['k'] === $id && ($s['fam'] ?? false) === true && ($s['who'] ?? '') === $k) {
            $all[$i]['who'] = '';
            $all[$i]['wu'] = 0;
        }
    }
    writeData('acct-signins', $all);
}

// The family's other sketchbooks are written into the adult's account HERE AND NOWHERE ELSE.
function famKeep(string $id, array $books): void
{
    $all = accts();
    if (!isset($all[$id])) return;
    $all[$id]['books'] = $books;
    writeData('accts', $all);
}

// THE ADULT'S OWN PASSWORD, asked for again before a device is set up or a child's password is changed. Wrong ones
// count against the adult's address as at sign-in (five rest it 15 minutes). It never comes back when wrong.
function famAdult(array $c, array $in): void
{
    $tk = lockerTryKey((string) $c['mail']);
    $tries = acctTries();
    $wait = lockerPause($tries, $tk, ACCT_ALL_TRIES);
    if ($wait > 0) out(429, ['error' => 'paused', 'wait' => $wait]);
    if (!acctPassGood($c, passwordFrom($in))) acctWrong($tries, $tk, 'wrong');
    acctTriesClear($tries, $tk);
}

// ------------------------------ THE DAILY WORK AND ITS LETTERS (leg P4)
// THE SIX NEW LETTERS, word for word. As with the five before them: the same words for everyone, nothing a person
// typed in one but the address it goes to, no day and no sum, and the site's own address the only link.
function payLetter(string $kind, string $to): bool
{
    $site = "    " . SITE . "\n";
    $end = "\nQriousArt\n" . $site . "\nThis letter was sent by itself. To ask anything, answer it and a person will read what you write.\n";
    $renew = "On the day it renews, the card you paid with is charged for another year. The day is on your account page, and the price is on the front page of QriousArt.\n\n"
        . "If you want it to go on, there is nothing you need to do.\n\n"
        . "If you do not, go to QriousArt, sign in, open your account page and choose \"Manage my membership\". You can stop it there at any time before it renews. Your membership then runs to the end of the year you have paid for, and your drawings stay.\n";
    switch ($kind) {
        case 'r30':
            return acctPost($to, 'Your QriousArt membership renews in about a month', "Hello,\n\nYour QriousArt membership renews in about a month.\n\n" . $renew . $end);
        case 'r7':
            return acctPost($to, 'Your QriousArt membership renews in about a week', "Hello,\n\nYour QriousArt membership renews in about a week.\n\n" . $renew . $end);
        case 'open':
            return acctPost($to, 'Memberships are open at QriousArt', "Hello,\n\nWhen you made your QriousArt account you ticked the box that asked us to tell you when memberships open. They are open now.\n\n"
                . "A membership gives a sketchbook room for many more drawings, and there is one for a family. What each gives and what it costs is on the front page of QriousArt.\n\n"
                . "Your free account stays as it is, whether you join or not.\n\n"
                . "This is the only letter you will get about it. The tick has been used up.\n" . $end);
        case 't1':
            return acctPost($to, 'Your QriousArt account has not been used for a year', "Hello,\n\nNobody has signed in to your QriousArt account for a year.\n\n"
                . "If you want to keep it, sign in once at QriousArt. That is all it takes.\n\n"
                . "If you do nothing, we will write once more in about a month. After that the account is set aside, and three months later it is removed, with its drawings.\n\n"
                . "Drawings saved on your own devices are not touched.\n" . $end);
        case 't2':
            return acctPost($to, 'Your QriousArt account will be set aside soon', "Hello,\n\nWe wrote about a month ago to say that nobody has signed in to your QriousArt account for a year.\n\n"
                . "In about two weeks the account will be set aside. For three months after that, signing in once still brings it back, with every drawing. Then it is removed, with its drawings, and cannot be brought back.\n\n"
                . "To keep it, sign in once at QriousArt.\n" . $end);
        case 'removed':
            return acctPost($to, 'Your QriousArt account has been removed', "Hello,\n\nYour QriousArt account has been removed. Nobody had signed in to it for well over a year, and we wrote twice to say this would happen. Its drawings, its sketchbook's name and this email address have been removed from the site.\n\n"
                . "Drawings saved on your own devices are still there.\n\n"
                . "This is the last letter you will get from QriousArt, unless you make a new account.\n" . $end);
    }
    return false;
}

// Whole days from one kept day to another (each a day as acctDay writes it). A day that is not one counts as none.
function payDays(string $from, string $to): int
{
    $first = preg_match('/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/D', $from) ? strtotime($from . ' 00:00:00 UTC') : false;
    $last = preg_match('/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/D', $to) ? strtotime($to . ' 00:00:00 UTC') : false;
    return $first === false || $last === false ? 0 : (int) round(($last - $first) / 86400);
}

// WHAT IS DUE FOR ONE ACCOUNT TODAY, one thing at a time, or '' for nothing. Worked out only from what is kept for
// the account: STRIPE IS NEVER ASKED.
//   r30, r7  a reminder, about 30 and about 7 days before a membership that renews does so. Once each a year.
//   open     "Memberships are open": ONCE, only in a copy with the buttons on (PAYOPEN), only to an account that
//            ticked the box. It uses the tick up. (used: a member who ticked gets no letter, and the tick is used up.)
//   t1, t2, aside, removed   THE YEARLY TIDY of a free account nobody signs in to: a letter, a month later a second,
//            two weeks later set aside, three months later removed. NEVER A MEMBER, never a membership that still
//            renews, never within a year of a membership's end. (clear: its marks are let go when it no longer applies.)
function payDue(array $c, string $today): string
{
    $p = is_array($c['pay'] ?? null) ? $c['pay'] : [];
    $until = is_string($p['until'] ?? null) ? $p['until'] : '';
    $member = $until !== '' && $until >= $today;
    $renews = ($p['renews'] ?? false) === true;
    if ($member && $renews) {
        $left = payDays($today, $until);
        if ($left <= PAY_REMIND_2 && !isset($p['r7'])) return 'r7';
        if ($left > PAY_REMIND_2 && $left <= PAY_REMIND && !isset($p['r30'])) return 'r30';
    }
    if (PAYOPEN && ($c['tell'] ?? false) === true) return $member ? 'used' : 'open';
    $t = is_array($c['tidy'] ?? null) ? $c['tidy'] : [];
    $free = !$member && !$renews && ($until === '' || payDays($until, $today) > TIDY_AFTER);
    if (!$free || payDays(is_string($c['last'] ?? null) ? $c['last'] : $today, $today) < TIDY_AFTER) return $t ? 'clear' : '';
    if (!isset($t['t1'])) return 't1';
    if (!isset($t['t2'])) return payDays((string) $t['t1'], $today) >= TIDY_SECOND ? 't2' : '';
    if (!isset($t['aside'])) return payDays((string) $t['t2'], $today) >= TIDY_ASIDE ? 'aside' : '';
    return payDays((string) $t['aside'], $today) >= TIDY_GONE ? 'removed' : '';
}

// THE DAILY WORK. It is started in ONE place (the line under "the questions", below), only from the command line,
// by the host's own timer: no question from the web can start it. Where there are no memberships it does nothing
// at all and opens nothing. SAFE TO RUN TWICE, and safe to miss a day: each thing's day is kept BEFORE its letter
// goes, under the site's lock, so nothing is sent twice; if the post refuses a letter its day is taken back, and
// the next run tries again. The lock is let go while a letter is sent, so nobody's save waits for the post.
// It answers one line saying how many of each it did: counts, never an address.
function payDaily(array $argv): string
{
    if (MOVED_MODE !== 'front' || !PAYING || ($argv[1] ?? '') !== 'daily') return 'QriousArt daily work: nothing to do here.';
    global $lock;
    $lock = @fopen(privateDir() . '/lock', 'c');
    $today = acctDay();
    $did = [];
    foreach (array_keys(accts()) as $id) {
        $id = (string) $id;
        for ($turn = 0; $turn < 4; $turn++) {
            if ($lock) flock($lock, LOCK_EX);
            $all = accts();
            $was = $all[$id] ?? null;
            $job = $was === null ? '' : payDue($was, $today);
            if ($job === '') {
                if ($lock) flock($lock, LOCK_UN);
                break;
            }
            $mail = (string) $was['mail'];
            if ($job === 'removed') {
                // Removed as closing an account removes it: every sketchbook, the record, its sign-ins, its codes.
                acctBookGone($id);
                foreach (famBooks($was) as $k => $b) acctBookGone($id, (string) $k);
                unset($all[$id]);
                writeData('accts', $all);
                writeData('acct-signins', acctSignins());
                $tk = lockerTryKey($mail);
                writeData('acct-waiting', array_values(array_filter(acctWaiting(), function ($w) use ($id, $tk) {
                    return !(($w['kind'] === 'mail' && $w['key'] === $id) || ($w['kind'] !== 'mail' && $w['key'] === $tk));
                })));
            } else {
                if ($job === 'r30' || $job === 'r7') $all[$id]['pay'][$job] = $today;
                elseif ($job === 'open' || $job === 'used') $all[$id]['tell'] = false;
                elseif ($job === 'clear') unset($all[$id]['tidy']);
                else $all[$id]['tidy'] = (is_array($was['tidy'] ?? null) ? $was['tidy'] : []) + [$job => $today];
                if ($job === 'open' || $job === 'used') unset($all[$id]['told']);
                writeData('accts', $all);
            }
            $now = $all[$id] ?? null;
            if ($lock) flock($lock, LOCK_UN);
            $did[$job] = ($did[$job] ?? 0) + 1;
            if (in_array($job, ['used', 'clear', 'aside'], true) || payLetter($job, $mail) || $job === 'removed') continue;
            // The post refused the letter: its day is taken back (if nothing else changed meanwhile), for the next run.
            if ($lock) flock($lock, LOCK_EX);
            $all = accts();
            if ($now !== null && ($all[$id] ?? null) == $now) {
                $all[$id] = $was;
                writeData('accts', $all);
            }
            if ($lock) flock($lock, LOCK_UN);
            $did[$job]--;
            $did['refused'] = ($did['refused'] ?? 0) + 1;
            break;
        }
    }
    $names = ['r30' => 'reminders about a month before', 'r7' => 'reminders about a week before', 'open' => 'letters that memberships are open',
        't1' => 'first letters of the yearly tidy', 't2' => 'second letters of the yearly tidy', 'aside' => 'accounts set aside',
        'removed' => 'accounts removed', 'refused' => 'letters the post refused (tried again next time)'];
    $said = [];
    foreach ($names as $k => $name) if (($did[$k] ?? 0) > 0) $said[] = $name . ' ' . $did[$k];
    return 'QriousArt daily work: ' . ($said ? implode(', ', $said) : 'nothing was due today') . '.';
}

// ---------------------------------------------------------------- the questions
$famLook = null;

// THE DAILY WORK (the run paying, leg P4) IS STARTED HERE AND NOWHERE ELSE: from the command line, by the host's own
// timer, as  php aj.php daily . A question from the web never gets this line's yes, whatever it sends.
if (PHP_SAPI === 'cli') {
    echo payDaily($argv ?? []), "\n";
    exit;
}
$method = (string) ($_SERVER['REQUEST_METHOD'] ?? 'GET');
$a = isset($_GET['a']) && is_string($_GET['a']) ? $_GET['a'] : '';

// THE MOVE (the run newhome). 'moved': the site lives at MOVED_TO. A share link is forwarded to the same link
// there, so a message app's preview still works (a forward a browser does not keep for ever: the old site can be
// put back). Every other question gets one answer and changes nothing: nothing is saved at the old address.
// 'paused': the last copy is being made, so nothing here may change: reading goes on, every change is refused.
if (MOVED_MODE === 'moved') {
    if (($method === 'GET' || $method === 'HEAD') && $a === 'share') {
        $d = $_GET['d'] ?? null;
        $to = MOVED_TO . (is_string($d) && preg_match('/^[A-Za-z][A-Za-z0-9_-]{0,63}$/D', $d) ? '/api/aj.php?a=share&d=' . $d : '/');
        header('Content-Type: text/html; charset=utf-8');
        header('Location: ' . $to, true, 302);
        echo '<!DOCTYPE html><title>QriousArt has moved</title><p><a href="', htmlspecialchars($to, ENT_QUOTES, 'UTF-8'), '">QriousArt has moved. This drawing is here now.</a></p>';
        exit;
    }
    if (($method === 'GET' || $method === 'HEAD') && $a === 'ping') out(200, ['ok' => true, 'app' => 'qriousart', 'moved' => MOVED_TO]);
    out(410, ['error' => 'moved', 'to' => MOVED_TO]);
}
if (MOVED_MODE === 'paused' && $method !== 'GET' && $method !== 'HEAD') out(503, ['error' => 'moving', 'to' => MOVED_TO]);

// THE MAIN SITE'S ACCOUNTS (the run accounts). WHERE THE SITE LIVES, and at a paused address, EVERY acct QUESTION IS
// REFUSED, before anything is looked at: there are no accounts there, and nothing there can make one.
if (MOVED_MODE !== 'front' && strncmp($a, 'acct', 4) === 0) out(404, ['error' => 'unknown']);
// MEMBERSHIPS AND THE FAMILY (the run paying). The same, for every question that starts pay or fam: where the site
// lives each one is refused here, before anything is looked at. (At the main site with paying off, the line that
// refuses everything but the account and drawing questions refuses them, a few lines down, as it always did.)
if (MOVED_MODE !== 'front' && preg_match('/^(pay|fam)(-|$)/D', $a) === 1) out(404, ['error' => 'unknown']);
// THE STATE 'front': the main site, in the copy made for the first address, with the switch `accounts` on. A share
// link is forwarded as a moved address forwards it. The acct questions answer. The locker's drawing questions go on
// to the locker's own code below, where the sketchbook is the signed-in ACCOUNT'S one sketchbook and no other
// (lockerBook). EVERYTHING ELSE IS REFUSED AS A MOVED ADDRESS REFUSES IT: AJ's sign-in, the invite words, the
// name-and-password sketchbook login, friends, what is on show, the timelines. Nothing of AJ's is read or changed.
const FRONT_LOCKER = ['locker-list', 'locker-thumb', 'locker-put', 'locker-add', 'locker-pic', 'locker-mark', 'locker-take', 'locker-get'];
if (MOVED_MODE === 'front') {
    $read = $method === 'GET' || $method === 'HEAD';
    if ($read && $a === 'share') {
        $d = $_GET['d'] ?? null;
        $to = MOVED_TO . (is_string($d) && preg_match('/^[A-Za-z][A-Za-z0-9_-]{0,63}$/D', $d) ? '/api/aj.php?a=share&d=' . $d : '/');
        header('Content-Type: text/html; charset=utf-8');
        header('Location: ' . $to, true, 302);
        echo '<!DOCTYPE html><title>QriousArt has moved</title><p><a href="', htmlspecialchars($to, ENT_QUOTES, 'UTF-8'), '">QriousArt has moved. This drawing is here now.</a></p>';
        exit;
    }
    if ($read && $a === 'ping') out(200, ['ok' => true, 'app' => 'qriousart', 'moved' => MOVED_TO, 'front' => true]);
    // (the run paying) Only where PAYING is true do the questions that start pay or fam go on as well.
    $paying = PAYING && preg_match('/^(pay|fam)(-|$)/D', $a) === 1;
    if (strncmp($a, 'acct', 4) !== 0 && !in_array($a, FRONT_LOCKER, true) && !$paying) out(410, ['error' => 'moved', 'to' => MOVED_TO]);
}

if ($method === 'GET' || $method === 'HEAD') {
    if ($a === 'ping') out(200, ['ok' => true, 'app' => 'qriousart']);
    if ($a === 'share') sharePage($_GET['d'] ?? null);
    // (Only the main site gets this far with a question that starts acct.)
    if ($a === 'acct') out(200, ['ok' => true, 'acct' => acctState()]);
    // (Only the main site with PAYING true gets this far with a question that starts pay or fam.)
    // What the signed-in account is told about its membership. A visitor is told nothing.
    if ($a === 'pay') {
        $id = acctId();
        if ($id === '') out(401, ['error' => 'signed-out']);
        out(200, ['ok' => true, 'pay' => payState($id)]);
    }
    if ($a === 'locker') {
        $state = lockerState();
        if (signedIn()) $state['count'] = count(lockers());   // how many logins exist: only AJ's sign-in is told
        out(200, ['ok' => true, 'locker' => $state]);
    }
    // THE FAMILY. The adult is told the family's state. A family's device is told the names to choose from, and which
    // is open. Anyone else is told nothing.
    if ($a === 'fam') {
        $me = famIn();
        if ($me['who'] === 'a') out(200, ['ok' => true, 'fam' => famState($me['id'])]);
        if (!$me['fam']) out(401, ['error' => 'signed-out']);
        out(200, ['ok' => true, 'fam' => famShown($me['id'], $me['who'])]);
    }
    // THE ADULT OVERSEES, to look: fam-list and fam-thumb are the locker's own two questions just below, asked of one
    // of the account's other sketchbooks in place of the adult's own. famLook says which, or never comes back.
    if ($a === 'fam-list' || $a === 'fam-thumb') {
        $famLook = famLook($_GET['k'] ?? null);
        $a = $a === 'fam-list' ? 'locker-list' : 'locker-thumb';
    }
    if ($a === 'locker-list') {
        $book = lockerBook();
        if ($book === '') out(401, ['error' => 'signed-out']);
        out(200, ['ok' => true, 'box' => lockerBox($book)]);
    }
    // The small picture of one drawing in the signed-in sketchbook's own locker, and no other's.
    if ($a === 'locker-thumb') {
        $book = lockerBook();
        if ($book === '') out(401, ['error' => 'signed-out']);
        $id = lockerId($_GET['id'] ?? null);
        $file = $id === '' ? '' : lockerPicFile($book, $id);
        if ($file === '' || !isset(lockerIndex($book)[$id]) || !is_file($file)) out(404, ['error' => 'gone']);
        $raw = (string) @file_get_contents($file);
        $at = strpos($raw, "\n");
        $pic = $at === false ? '' : substr($raw, $at + 1);
        if (!postJpeg($pic, 480)) out(404, ['error' => 'gone']);
        header('Content-Type: image/jpeg');
        header('Cache-Control: private, max-age=31536000');
        http_response_code(200);
        echo $pic;
        exit;
    }
    // The sketchbook logins by name, for AJ's sign-in only: never a password, never a drawing.
    if ($a === 'locker-names') {
        if (!signedIn()) out(401, ['error' => 'signed-out']);
        out(200, ['ok' => true, 'names' => lockerNames()]);
    }
    if ($a === 'post-list') {
        if (!signedIn()) out(401, ['error' => 'signed-out']);
        out(200, ['ok' => true, 'post' => postBox(postIndex())]);
    }
    if ($a === 'friend-list') {
        $r = ['ok' => true];
        if (signedIn()) $r['wait'] = friendWaitCards(friendIndex());
        $book = lockerBook();
        if ($book !== '') $r['mine'] = friendMine($book);
        if (count($r) === 1) out(401, ['error' => 'signed-out']);
        out(200, $r);
    }
    if ($a === 'invite-list') {
        if (!signedIn()) out(401, ['error' => 'signed-out']);
        out(200, ['ok' => true, 'invites' => inviteBox()]);
    }
    if ($a === 'state') out(200,['ok' => true, 'ready' => hasPassword(), 'signedIn' => signedIn(), 'hidden' => hiddenList()]);
    out(404, ['error' => 'unknown']);
}
if ($method !== 'POST') out(405, ['error' => 'method']);

// THE PAYMENT COMPANY'S MESSAGE (the run paying): THE ONE QUESTION LET PAST THE LINE BELOW, because it comes from
// that company's computers and not from a page of the site. It is checked by its own secret instead (payHook,
// which never comes back). tools/check.sh holds that this is the only line of code between the line above and
// the one below.
if (PAYING && $a === 'pay-hook') payHook();

// Only the site's own pages may ask. Another site cannot send this header without the server's leave,
// which is never given, and the cookie is never sent from another site (SameSite=Strict).
if (($_SERVER['HTTP_X_QRIOUSART'] ?? '') !== '1') out(403, ['error' => 'forbidden']);
$origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
if ($origin !== '') {
    $host = parse_url('//' . (string) ($_SERVER['HTTP_HOST'] ?? ''), PHP_URL_HOST);
    if (!$host || strcasecmp((string) parse_url($origin, PHP_URL_HOST), (string) $host) !== 0) out(403, ['error' => 'forbidden']);
}

// Every question but two is a few words. The two that carry a drawing (locker-put, post-put) read it themselves, further down.
$in = in_array($a, ['locker-put', 'locker-pic', 'locker-add', 'post-put', 'post-pic', 'friend-ask'], true) ? [] : json_decode((string) file_get_contents('php://input', false, null, 0, 8192), true);
if (!is_array($in)) $in = [];

// (the run paying) THE ADULT OVERSEES, to fetch a drawing or to bin one: fam-get is the locker's own locker-get, and
// fam-bin is its locker-mark with "into the bin" and nothing else, each asked of one of the account's other
// sketchbooks in place of the adult's own. famLook says which, or never comes back. THERE IS NO WAY TO DRAW ON,
// REPLACE OR REMOVE A CHILD'S DRAWING: no other locker question is ever asked of another sketchbook.
if ($a === 'fam-get' || $a === 'fam-bin') {
    $famLook = famLook($in['k'] ?? null);
    if ($a === 'fam-bin') $in['where'] = 'bin';
    $a = $a === 'fam-get' ? 'locker-get' : 'locker-mark';
}

// One change at a time. (New steps for a drawing, locker-add, wait only for their own sketchbook: bookLock, above.)
$lock = $a === 'locker-add' ? null : @fopen(privateDir() . '/lock', 'c');
if ($lock) flock($lock, LOCK_EX);

switch ($a) {
    case 'setup':
        if (hasPassword()) out(409, ['error' => 'ready']);
        $pw = passwordFrom($in);
        if (length($pw) < MIN_LEN || length($pw) > MAX_LEN) out(400, ['error' => 'length', 'min' => MIN_LEN]);
        writeData('password', ['hash' => password_hash($pw, PASSWORD_DEFAULT), 'set' => time()]);
        writeData('tries', []);
        startSignin();
        out(200, ['ok' => true, 'signedIn' => true]);

    case 'signin':
        if (!hasPassword()) out(409, ['error' => 'not-ready']);
        $tries = recentTries();
        $wait = pausedFor($tries);
        if ($wait > 0) out(429, ['error' => 'paused', 'wait' => $wait]);
        $saved = readData('password', []);
        $pw = passwordFrom($in);
        if ($pw === '' || length($pw) > MAX_LEN || !password_verify($pw, (string) $saved['hash'])) {
            $tries[] = time();
            writeData('tries', $tries);
            sleep(1);
            $wait = pausedFor($tries);
            if ($wait > 0) out(429, ['error' => 'paused', 'wait' => $wait]);
            out(401, ['error' => 'wrong', 'left' => MAX_TRIES - count($tries)]);
        }
        if (password_needs_rehash((string) $saved['hash'], PASSWORD_DEFAULT)) {
            $saved['hash'] = password_hash($pw, PASSWORD_DEFAULT);
            writeData('password', $saved);
        }
        writeData('tries', []);
        startSignin();
        out(200, ['ok' => true, 'signedIn' => true]);

    case 'signout':
        $t = myToken();
        if ($t !== '') {
            $h = hash('sha256', $t);
            writeData('signins', array_values(array_filter(signins(), function ($s) use ($h) { return !hash_equals($s['h'], $h); })));
        }
        sendCookie('', time() - 3600);
        out(200, ['ok' => true, 'signedIn' => false]);

    case 'hide':
    case 'show':
        if (!signedIn()) out(401, ['error' => 'signed-out']);
        $kind = $in['kind'] ?? '';
        $file = $in['file'] ?? '';
        if (!in_array($kind, KINDS, true) || !okFile($file)) out(400, ['error' => 'piece']);
        $h = hiddenList();
        if ($a === 'hide') {
            if (!in_array($file, $h[$kind], true)) {
                if (count($h[$kind]) >= MAX_HIDDEN) out(400, ['error' => 'full']);
                $h[$kind][] = $file;
            }
        } else {
            $h[$kind] = array_values(array_filter($h[$kind], function ($f) use ($file) { return $f !== $file; }));
        }
        saveHidden($h);
        out(200, ['ok' => true, 'hidden' => $h]);

    // ------------------------------------------------------------ the sketchbook login (the locker)
    // The old question, for the page with the switch `invites` off: one word typed by AJ, in place of every open one.
    case 'invite':
        if (!signedIn()) out(401, ['error' => 'signed-out']);
        $w = lockerWord($in['word'] ?? '');
        if ($w !== '' && (length($w) < INVITE_MIN || length($w) > INVITE_MAX)) out(400, ['error' => 'length', 'min' => INVITE_MIN]);
        $list = inviteList();
        foreach ($list as $i => $e) {
            if ($e['state'] === 'open') { $list[$i]['state'] = 'cancelled'; $list[$i]['at'] = time(); unset($list[$i]['hash']); }
        }
        if ($w !== '') {
            if (count($list) >= INVITE_LIST) out(409, ['error' => 'list-full', 'max' => INVITE_LIST]);
            $list[] = ['id' => 'w' . bin2hex(random_bytes(6)), 'note' => '', 'made' => time(), 'state' => 'open', 'hash' => password_hash($w, PASSWORD_DEFAULT)];
            writeData('invite-tries', []);
        }
        inviteSave($list);
        out(200, ['ok' => true, 'locker' => lockerState() + ['count' => count(lockers())]]);

    // ------------------------------------------------------------ AJ's invite words (15 Dec 2026)
    case 'invite-make':
        if (!signedIn()) out(401, ['error' => 'signed-out']);
        $note = inviteNote($in['note'] ?? null);
        if ($note === '') out(400, ['error' => 'note', 'max' => NOTE_MAX]);
        $list = inviteList();
        if (count(array_filter($list, function ($e) { return $e['state'] === 'open'; })) >= INVITE_OPEN) out(409, ['error' => 'open-full', 'max' => INVITE_OPEN]);
        if (count($list) >= INVITE_LIST) out(409, ['error' => 'list-full', 'max' => INVITE_LIST]);
        $word = inviteNewWord();
        $id = 'w' . bin2hex(random_bytes(6));
        // Only the scrambled copy is kept. The word itself is told once, in this answer, and never again.
        $list[] = ['id' => $id, 'note' => $note, 'made' => time(), 'state' => 'open', 'hash' => password_hash($word, PASSWORD_DEFAULT)];
        inviteSave($list);
        writeData('invite-tries', []);
        out(200, ['ok' => true, 'word' => $word, 'id' => $id, 'invites' => inviteBox()]);

    case 'invite-cancel':
        if (!signedIn()) out(401, ['error' => 'signed-out']);
        $id = $in['id'] ?? null;
        $list = inviteList();
        $at = null;
        foreach ($list as $i => $e) if (is_string($id) && $e['id'] === $id) $at = $i;
        if ($at === null) out(404, ['error' => 'unknown']);
        if ($list[$at]['state'] === 'used') out(409, ['error' => 'used']);
        if ($list[$at]['state'] === 'open') {
            // Kept in the list as cancelled, never taken out of it. Its scrambled copy goes, so it can never match again.
            $list[$at]['state'] = 'cancelled';
            $list[$at]['at'] = time();
            unset($list[$at]['hash']);
            inviteSave($list);
        }
        out(200, ['ok' => true, 'invites' => inviteBox()]);

    case 'locker-join':
        if (!inviteOpen()) out(403, ['error' => 'shut']);
        $tries = inviteTries();
        $wait = pausedFor($tries);
        if ($wait > 0) out(429, ['error' => 'paused', 'wait' => $wait]);
        // The invite word first. Until it is right, nothing is said about names: taken, free or badly shaped.
        $word = lockerWord($in['invite'] ?? '');
        // Only an OPEN word can match: a used or cancelled one has no scrambled copy left to match.
        $list = inviteList();
        $match = null;
        if ($word !== '' && length($word) <= INVITE_MAX) {
            foreach ($list as $i => $e) {
                if ($e['state'] === 'open' && password_verify($word, (string) $e['hash'])) { $match = $i; break; }
            }
        }
        if ($match === null) {
            $tries[] = time();
            writeData('invite-tries', $tries);
            sleep(1);
            $wait = pausedFor($tries);
            if ($wait > 0) out(429, ['error' => 'paused', 'wait' => $wait]);
            out(401, ['error' => 'invite', 'left' => MAX_TRIES - count($tries)]);
        }
        $name = lockerName($in['name'] ?? '');
        if ($name === '') out(400, ['error' => 'name', 'max' => NAME_MAX]);
        $k = lockerKey($name);
        $pw = passwordFrom($in);
        if (length($pw) < MIN_LEN || length($pw) > MAX_LEN) out(400, ['error' => 'length', 'min' => MIN_LEN]);
        if (lockerWord($pw) === $word || lockerWord($pw) === $k) out(400, ['error' => 'same']);
        $all = lockers();
        if (isset($all[$k]) || $k === AJ_KEY) out(409, ['error' => 'taken']);   // "AJ" is kept for AJ's own sign-in
        if (count($all) >= MAX_LOCKERS) out(409, ['error' => 'full']);
        $all[$k] = ['name' => $name, 'hash' => password_hash($pw, PASSWORD_DEFAULT), 'made' => time()];
        writeData('lockers', $all);
        // One word, one sketchbook: the word is used up, and AJ's list says by whom and when.
        $list[$match]['state'] = 'used';
        $list[$match]['by'] = $name;
        $list[$match]['at'] = time();
        unset($list[$match]['hash']);
        inviteSave($list);
        writeData('invite-tries', []);
        lockerStart($k);
        out(200, ['ok' => true, 'locker' => ['signedIn' => true, 'name' => $name, 'open' => false]]);

    case 'locker-in':
        $raw = isset($in['name']) && is_string($in['name']) ? $in['name'] : '';
        $name = lockerName($raw);
        $k = $name === '' ? '' : lockerKey($name);
        $tk = lockerTryKey($k === '' ? trim($raw) : $k);
        $tries = lockerTries();
        $wait = lockerPause($tries, $tk);
        if ($wait > 0) out(429, ['error' => 'paused', 'wait' => $wait]);
        $all = lockers();
        // The name AJ is AJ's own sign-in (the question signin): here it is answered like a name that does not exist.
        $acct = $k !== '' && $k !== AJ_KEY && isset($all[$k]) ? $all[$k] : null;
        $pw = passwordFrom($in);
        $good = false;
        if ($pw !== '' && length($pw) <= MAX_LEN) {
            // A name that does not exist costs the same time as a wrong password, so the two cannot be told apart.
            if ($acct !== null) $good = password_verify($pw, $acct['hash']);
            else password_hash($pw, PASSWORD_DEFAULT);
        }
        if (!$good) {
            $tries[] = ['t' => time(), 'k' => $tk];
            writeData('locker-tries', array_slice($tries, -200));
            sleep(1);
            $wait = lockerPause($tries, $tk);
            if ($wait > 0) out(429, ['error' => 'paused', 'wait' => $wait]);
            $mine = count(array_filter($tries, function ($t) use ($tk) { return $t['k'] === $tk; }));
            out(401, ['error' => 'wrong', 'left' => MAX_TRIES - $mine]);
        }
        if (password_needs_rehash($acct['hash'], PASSWORD_DEFAULT)) {
            $all[$k]['hash'] = password_hash($pw, PASSWORD_DEFAULT);
            writeData('lockers', $all);
        }
        writeData('locker-tries', array_values(array_filter($tries, function ($t) use ($tk) { return $t['k'] !== $tk; })));
        lockerStart($k);
        out(200, ['ok' => true, 'locker' => ['signedIn' => true, 'name' => $acct['name'], 'open' => inviteOpen()]
            + (isset($acct['reset']) && is_int($acct['reset']) ? ['reset' => $acct['reset']] : [])]);

    case 'locker-out':
        $t = lockerToken();
        if ($t !== '') {
            $h = hash('sha256', $t);
            writeData('locker-signins', array_values(array_filter(lockerSignins(), function ($s) use ($h) { return !hash_equals($s['h'], $h); })));
        }
        sendCookie('', time() - 3600, LOCKER_COOKIE);
        out(200, ['ok' => true, 'locker' => ['signedIn' => false, 'name' => null, 'open' => inviteOpen()]]);

    // ------------------------------------------------------------ the locker, leg 2: keeping a drawing
    case 'locker-put':
        $book = lockerBook();
        if ($book === '') out(401, ['error' => 'signed-out']);
        $raw = sentDrawing(LOCKER_ONE);
        $ends = null;
        $card = lockerDrawing($raw, $ends);
        if ($card === null) out(400, ['error' => 'drawing']);
        bookLock($book);
        $index = lockerIndex($book);
        $id = $card['id'];
        $was = isset($index[$id]) ? (int) $index[$id]['bytes'] : 0;
        if (!isset($index[$id]) && count($index) >= LOCKER_COUNT) out(409, ['error' => 'full', 'max' => LOCKER_COUNT]);
        // THE MAIN SITE: a free account keeps three (My timeline and the scrapbook together). A new one would be a fourth.
        if (MOVED_MODE === 'front' && !isset($index[$id]) && acctCount($index, false) >= acctKeep()) out(409, ['error' => 'full', 'max' => acctKeep()]);
        if (lockerBytes($index) - $was + strlen($raw) > LOCKER_TOTAL) out(409, ['error' => 'space', 'max' => LOCKER_TOTAL]);
        $dir = privateDir() . '/' . $book;
        if (!is_dir($dir) && !@mkdir($dir, 0700, true)) out(500, ['error' => 'store']);
        // The first line shows nothing if the file is ever asked for, and stops the server reading any further.
        $file = $dir . '/' . $id . '.php';
        if (!putFile($file, "<?php http_response_code(404); exit; __halt_compiler(); ?>\n" . $raw)) out(500, ['error' => 'store']);
        @chmod($file, 0600);
        // A whole copy holds every step: the steps added since the last one are let go, and new ones join on to this.
        @unlink(lockerStepsFile($book, $id));
        unset($card['id']);
        // A newer copy stays where the drawing was (timeline, scrapbook or bin) and keeps its small picture until a new one comes.
        $index[$id] = $card + ['bytes' => strlen($raw), 'sent' => time()] + (is_array($ends) ? $ends : [])
            + array_intersect_key($index[$id] ?? [], ['where' => 1, 'pic' => 1]);
        writeData($book . '/index', $index);
        out(200, ['ok' => true, 'box' => lockerBox($book)]);

    // ------------------------------------------------------------ the locker: the new steps of a drawing
    // "Here are steps 656 to 660 of my drawing X." Found from the sign-in, never from the question. The drawing
    // must already be in this sketchbook's own locker, and the steps must join on exactly where its copy ends:
    // if not, nothing is taken and the page is told to send the whole drawing (409 whole). The steps are added
    // to the end of a file; the rest of the drawing is not read. With no steps it only says where the copy ends.
    case 'locker-add':
        $book = lockerBook();
        if ($book === '') out(401, ['error' => 'signed-out']);
        $raw = sentBody(STEPS_ONE);
        // One line, as the page writes it: it is kept as it came, one piece to a line.
        if ($raw === '' || $raw[0] !== '{' || strpbrk($raw, "\r\n") !== false) out(400, ['error' => 'steps']);
        $d = json_decode($raw, true, 24);
        $id = is_array($d) ? lockerId($d['id'] ?? null) : '';
        if ($id === '') out(400, ['error' => 'steps']);
        bookLock($book);
        $index = lockerIndex($book);
        $file = privateDir() . '/' . $book . '/' . $id . '.php';
        if (!isset($index[$id]) || !is_file($file)) out(404, ['error' => 'gone']);
        $c = $index[$id];
        $to = lockerSteps($d, $id, $c);
        if ($to === null) out(400, ['error' => 'steps']);
        // (Where the copy ends, and when it was last changed: a page whose drawing lacks newer work can tell.)
        if ($to === 'whole') out(409, ['error' => 'whole'] + array_intersect_key($c, ['n' => 1, 'last' => 1]) + ['updated' => (int) ($c['updated'] ?? 0)]);
        $extra = (int) ($c['extra'] ?? 0);
        if (!$d['parts']) out(200, ['ok' => true, 'n' => $c['n'], 'last' => $c['last'], 'extra' => $extra, 'updated' => (int) ($c['updated'] ?? 0)]);
        // The drawing, steps and all, stays inside the limits it always had.
        $line = $raw . "\n";
        if ((int) $c['bytes'] + strlen($line) > unpackMax()) out(413, ['error' => 'big', 'max' => unpackMax()]);
        if (lockerBytes($index) + strlen($line) > LOCKER_TOTAL) out(409, ['error' => 'space', 'max' => LOCKER_TOTAL]);
        $more = lockerStepsFile($book, $id);
        $fresh = !is_file($more);
        $add = ($fresh ? GUARDLINE : '') . $line;
        if (@file_put_contents($more, $add, FILE_APPEND | LOCK_EX) !== strlen($add)) out(500, ['error' => 'store']);
        if ($fresh) @chmod($more, 0600);
        $u = $d['updated'] ?? 0;
        $c['n'] = $to['n'];
        $c['last'] = $to['last'];
        $c['strokes'] = (int) ($c['strokes'] ?? 0) + $to['strokes'];
        $c['bytes'] = (int) $c['bytes'] + strlen($line);
        $c['extra'] = $extra + strlen($line);
        $c['sent'] = time();
        if ((is_int($u) || is_float($u)) && $u > 0 && $u < 9e15) $c['updated'] = (int) $u;
        if ($to['title'] !== null) $c['title'] = $to['title'];
        $index[$id] = $c;
        writeData($book . '/index', $index);
        out(200, ['ok' => true, 'n' => $c['n'], 'last' => $c['last'], 'extra' => $c['extra'], 'updated' => (int) ($c['updated'] ?? 0)]);

    // The small picture of a drawing already in this sketchbook's locker: a real JPEG, 480 across and 128 KB at most.
    case 'locker-pic':
        $book = lockerBook();
        if ($book === '') out(401, ['error' => 'signed-out']);
        $id = lockerId($_GET['id'] ?? null);
        if ($id === '') out(400, ['error' => 'pic']);
        bookLock($book);
        $index = lockerIndex($book);
        if (!isset($index[$id])) out(404, ['error' => 'gone']);
        $raw = sentBody(LOCKER_SMALL);
        if (!postJpeg($raw, 480)) out(400, ['error' => 'pic']);
        $file = lockerPicFile($book, $id);
        if (!putFile($file, GUARDLINE . $raw)) out(500, ['error' => 'store']);
        @chmod($file, 0600);
        $index[$id]['pic'] = time();
        writeData($book . '/index', $index);
        out(200, ['ok' => true, 'box' => lockerBox($book)]);

    // Moves a drawing in this sketchbook's own locker: onto its owner's timeline (''), into the scrapbook or into the bin.
    // Off the timeline means off every public timeline too: if it is on show, or waiting for AJ, that ends here.
    case 'locker-mark':
        $book = lockerBook();
        if ($book === '') out(401, ['error' => 'signed-out']);
        $id = lockerId($in['id'] ?? null);
        $where = $in['where'] ?? null;
        if ($id === '' || !is_string($where) || !in_array($where, WHERES, true)) out(400, ['error' => 'where']);
        bookLock($book);
        $index = lockerIndex($book);
        if (!isset($index[$id])) out(404, ['error' => 'gone']);
        // THE MAIN SITE: three kept, three more in the bin, and that is all there is to a move: nothing there is on show.
        if (MOVED_MODE === 'front') {
            $binned = lockerWhere($index[$id]['where'] ?? '') === 'bin';
            if ($where === 'bin' && !$binned && acctCount($index, true) >= acctKeep(true)) out(409, ['error' => 'bin-full', 'max' => acctKeep(true)]);
            if ($where !== 'bin' && $binned && acctCount($index, false) >= acctKeep()) out(409, ['error' => 'full', 'max' => acctKeep()]);
            $index[$id]['where'] = $where;
            writeData($book . '/index', $index);
            out(200, ['ok' => true, 'box' => lockerBox($book)]);
        }
        $index[$id]['where'] = $where;
        writeData($book . '/index', $index);
        if ($where !== '') {
            $pidx = postIndex();
            $shown = readData('friend-shown', []);
            if (!is_array($shown)) $shown = [];
            // Only its owner's public copy: AJ's own (no "by"), or the one this friend's sketchbook had shown.
            if (isset($pidx[$id]) && (signedIn() ? !isset($pidx[$id]['by']) : ($shown[$id] ?? '') === $book)) {
                postTake($pidx, $id);
                if (isset($shown[$id])) { unset($shown[$id]); writeData('friend-shown', $shown); }
            }
            $waiting = friendIndex();
            $key = friendKey($book, $id);
            if (isset($waiting[$key])) {
                friendRetire($key);
                unset($waiting[$key]);
                friendSave($waiting);
            }
        }
        out(200, ['ok' => true, 'box' => lockerBox($book), 'mine' => friendMine($book)] + (signedIn() ? ['post' => postBox(postIndex())] : []));

    // "I have seen it": the note that AJ set a new password for this sketchbook goes away.
    case 'locker-seen':
        $name = lockerOwner();
        if ($name === '') out(401, ['error' => 'signed-out']);
        $all = lockers();
        $k = lockerKey($name);
        if (isset($all[$k]['reset'])) { unset($all[$k]['reset']); writeData('lockers', $all); }
        out(200, ['ok' => true, 'locker' => lockerState()]);

    // AJ sets a new password for one sketchbook login (a friend forgot theirs). It is signed out everywhere, and told
    // at its next sign-in that AJ did this. AJ never sees a drawing by doing it.
    case 'locker-reset':
        if (!signedIn()) out(401, ['error' => 'signed-out']);
        $name = lockerName($in['name'] ?? '');
        $k = $name === '' ? '' : lockerKey($name);
        $all = lockers();
        if ($k === '' || $k === AJ_KEY || !isset($all[$k])) out(404, ['error' => 'gone']);   // AJ's own password is not set here
        $pw = passwordFrom($in);
        if (length($pw) < MIN_LEN || length($pw) > MAX_LEN) out(400, ['error' => 'length', 'min' => MIN_LEN]);
        if (lockerWord($pw) === $k) out(400, ['error' => 'same']);
        $all[$k]['hash'] = password_hash($pw, PASSWORD_DEFAULT);
        $all[$k]['reset'] = time();
        writeData('lockers', $all);
        writeData('locker-signins', array_values(array_filter(lockerSignins(), function ($s) use ($k) { return $s['k'] !== $k; })));
        out(200, ['ok' => true, 'names' => lockerNames()]);

    case 'locker-take':
        $book = lockerBook();
        if ($book === '') out(401, ['error' => 'signed-out']);
        $id = lockerId($in['id'] ?? null);
        if ($id === '') out(400, ['error' => 'drawing']);
        bookLock($book);
        $index = lockerIndex($book);
        if (isset($index[$id])) {
            @unlink(privateDir() . '/' . $book . '/' . $id . '.php');
            @unlink(lockerStepsFile($book, $id));
            @unlink(lockerPicFile($book, $id));
            unset($index[$id]);
            writeData($book . '/index', $index);
        }
        out(200, ['ok' => true, 'box' => lockerBox($book)]);

    // ------------------------------------------------------------ the locker, leg 3: a drawing comes back down
    case 'locker-get':
        $book = lockerBook();
        if ($book === '') out(401, ['error' => 'signed-out']);
        $id = lockerId($in['id'] ?? null);
        if ($id === '') out(400, ['error' => 'drawing']);
        bookLock($book);
        $index = lockerIndex($book);
        $file = privateDir() . '/' . $book . '/' . $id . '.php';
        if (!isset($index[$id]) || !is_file($file)) out(404, ['error' => 'gone']);
        // The whole drawing: its copy with the steps added since joined on (the switch `stepsend`).
        $doc = lockerWhole($book, $id);
        // Looked over once more on the way out: nothing but a studio drawing, with this very id, leaves.
        $card = lockerDrawing($doc);
        if ($card === null || $card['id'] !== $id) out(500, ['error' => 'store']);
        http_response_code(200);
        echo '{"ok":true,"doc":' . $doc . '}';
        exit;

    // ------------------------------------------------------------ AJ chooses what is public
    case 'post-put':
        if (!signedIn()) out(401, ['error' => 'signed-out']);
        // Which public timeline (16 Dec 2026), or the old two places from a page with the switch `onelogin` off.
        $ln = isset($_GET['line']) ? lineId($_GET['line']) : null;
        if ($ln !== null && !isset(lineList()[$ln])) out(400, ['error' => 'line']);
        $on = $ln !== null ? lineOn($ln) : postPlaces($_GET['on'] ?? null);
        if ($on === null) out(400, ['error' => 'on']);
        $raw = sentDrawing(POST_ONE);
        $card = lockerDrawing($raw);
        if ($card === null) out(400, ['error' => 'drawing']);
        $index = postIndex();
        $id = $card['id'];
        if (!isset($index[$id]) && count($index) >= POST_COUNT) out(409, ['error' => 'full', 'max' => POST_COUNT]);
        $dir = postDir() . '/art';
        if (!is_dir($dir) && !@mkdir($dir, 0755, true)) out(500, ['error' => 'store']);
        $name = 'shelf_' . $id . '.json';   // the server's own choice of name, never one that was sent
        if (!putFile($dir . '/' . $name, $raw, '.tmp')) out(500, ['error' => 'store']);
        lockerBack(lockerBook(), $id);
        // The date is the day it was drawn, as the page that sent it shows it. A newer copy keeps the date it had.
        $day = postDay($_GET['day'] ?? '');
        if ($day === '') $day = isset($index[$id]) && $index[$id]['day'] !== '' ? $index[$id]['day'] : gmdate('Y-m-d');
        // The facts a list shows: counted here, or sent by the page as whole numbers (how long it took to draw,
        // its levels and step cards, when it was begun). The old pictures go: the page sends new ones next.
        $line = ['file' => $name, 'title' => $card['title'], 'day' => $day, 'on' => $on]
            + postFacts(['strokes' => $card['strokes'], 'w' => $card['w'], 'h' => $card['h']] + $_GET)
            + ['line' => $ln ?? ($index[$id]['line'] ?? 'main')];
        if (isset($index[$id])) postPicsGone($index[$id]);
        if (isset($index[$id])) $index[$id] = $line;
        else $index = [$id => $line] + $index;   // a new one goes to the front: the front page draws it first
        postSave($index);
        out(200, ['ok' => true, 'post' => postBox($index)]);

    // A public drawing's finished picture (&size=big, about 800 across) or small picture (&size=small, 360 across),
    // so pages show it without drawing every stroke (15 Dec 2026). A real JPEG only, of a drawing already public.
    // Since 20 Dec 2026 also &size=full: a sharp one (1600 across at most) for the lightbox only.
    case 'post-pic':
        if (!signedIn()) out(401, ['error' => 'signed-out']);
        $id = lockerId($_GET['id'] ?? null);
        $size = $_GET['size'] ?? '';
        $kinds = ['big' => ['pic', '', POST_PIC, 1200], 'small' => ['thumb', '_s', POST_SMALL, 480], 'full' => ['full', '_f', POST_FULL, 1600]];
        if ($id === '' || !is_string($size) || !isset($kinds[$size])) out(400, ['error' => 'pic']);
        [$k, $end, $cap, $side] = $kinds[$size];
        $index = postIndex();
        if (!isset($index[$id])) out(404, ['error' => 'gone']);
        $raw = sentBody($cap);
        if (!postJpeg($raw, $side)) out(400, ['error' => 'pic']);
        $pic = 'shelf_' . $id . '_' . base_convert((string) time(), 10, 36) . bin2hex(random_bytes(3)) . $end . '.jpg';
        if (!putFile(postDir() . '/art/' . $pic, $raw, '.tmp')) out(500, ['error' => 'store']);
        $was = $index[$id];
        $index[$id][$k] = $pic;
        postSave($index);
        if (isset($was[$k])) @unlink(postDir() . '/art/' . $was[$k]);
        out(200, ['ok' => true, 'post' => postBox($index)]);

    case 'post-mark':
        if (!signedIn()) out(401, ['error' => 'signed-out']);
        $id = lockerId($in['id'] ?? null);
        if ($id === '') out(400, ['error' => 'drawing']);
        $index = postIndex();
        if (!isset($index[$id])) out(404, ['error' => 'gone']);
        $t = $in['timeline'] ?? null;
        $f = $in['feed'] ?? null;
        if (!is_bool($t) || !is_bool($f) || array_diff(array_keys($in), ['id', 'timeline', 'feed'])) out(400, ['error' => 'on']);
        if (!$t && !$f) postTake($index, $id);   // shown nowhere is a take-down
        else {
            $index[$id]['on'] = ['timeline' => $t, 'feed' => $f];
            postSave($index);
        }
        out(200, ['ok' => true, 'post' => postBox($index)]);

    // Moves a public drawing to another public timeline.
    case 'post-line':
        if (!signedIn()) out(401, ['error' => 'signed-out']);
        $id = lockerId($in['id'] ?? null);
        $ln = lineId($in['line'] ?? null);
        if ($id === '' || $ln === '' || !isset(lineList()[$ln])) out(400, ['error' => 'line']);
        $index = postIndex();
        if (!isset($index[$id])) out(404, ['error' => 'gone']);
        $index[$id]['line'] = $ln;
        $index[$id]['on'] = lineOn($ln);
        postSave($index);
        out(200, ['ok' => true, 'post' => postBox($index)]);

    // A public piece's name and day, as the lists show them. The drawing itself is not touched.
    case 'post-facts':
        if (!signedIn()) out(401, ['error' => 'signed-out']);
        $id = lockerId($in['id'] ?? null);
        $index = postIndex();
        if ($id === '' || !isset($index[$id])) out(404, ['error' => 'gone']);
        $title = lineTitle($in['title'] ?? null);
        $day = postDay($in['day'] ?? '');
        if ($title === '' || $day === '') out(400, ['error' => 'facts']);
        $index[$id]['title'] = $title;
        $index[$id]['day'] = $day;
        postSave($index);
        out(200, ['ok' => true, 'post' => postBox($index)]);

    // AJ makes a public timeline, names one again, or drops an empty one. Main and Community always stay.
    case 'line-make':
    case 'line-name':
    case 'line-drop':
        if (!signedIn()) out(401, ['error' => 'signed-out']);
        $lines = lineList();
        $index = postIndex();
        $by = null;
        if ($a === 'line-make') {
            $name = lineName($in['name'] ?? null);
            if ($name === '') out(400, ['error' => 'name', 'max' => LINE_NAME]);
            if (count($lines) >= LINE_MAX) out(409, ['error' => 'full', 'max' => LINE_MAX]);
            $lines['l' . bin2hex(random_bytes(4))] = $name;
        } else {
            $ln = lineId($in['id'] ?? null);
            if ($ln === '' || !isset($lines[$ln])) out(404, ['error' => 'gone']);
            if ($a === 'line-name') {
                $name = lineName($in['name'] ?? null);
                if ($name === '') out(400, ['error' => 'name', 'max' => LINE_NAME]);
                $lines[$ln] = $name;
                // by: '' takes a friend's "suggested by" off this timeline (24 Dec 2026). Nothing can put one on here.
                if (($in['by'] ?? null) === '') { $by = lineBy(); unset($by[$ln]); }
            } else {
                if ($ln === 'main' || $ln === 'community') out(400, ['error' => 'kept']);
                foreach ($index as $p) if ($p['line'] === $ln) out(409, ['error' => 'used']);
                unset($lines[$ln]);
            }
        }
        postSave($index, $lines, $by);
        out(200, ['ok' => true, 'post' => postBox(postIndex())]);

    case 'post-take':
        if (!signedIn()) out(401, ['error' => 'signed-out']);
        $id = lockerId($in['id'] ?? null);
        if ($id === '') out(400, ['error' => 'drawing']);
        $index = postIndex();
        postTake($index, $id);
        out(200, ['ok' => true, 'post' => postBox($index)]);

    // ------------------------------------------------------------ her friends ask AJ (15 Dec 2026)
    case 'friend-ask':
        $book = lockerBook();
        if ($book === '') out(401, ['error' => 'signed-out']);
        $raw = sentDrawing(POST_ONE);
        $card = lockerDrawing($raw);
        if ($card === null) out(400, ['error' => 'drawing']);
        $id = $card['id'];
        lockerBack($book, $id);
        $index = friendIndex();
        $key = friendKey($book, $id);
        if (!isset($index[$key])) {
            $mine = 0;
            foreach ($index as $c) if ($c['book'] === $book) $mine++;
            if ($mine >= FRIEND_WAIT) out(409, ['error' => 'full', 'max' => FRIEND_WAIT]);
            if (count($index) >= FRIEND_ALL) out(409, ['error' => 'busy']);
        }
        // A drawing already on the gallery that is not this friend's own cannot be asked over.
        $shown = readData('friend-shown', []);
        if (isset(postIndex()[$id]) && ($shown[$id] ?? '') !== $book) out(409, ['error' => 'taken']);
        friendSave($index);
        $file = privateDir() . '/friend-wait/' . $key . '.php';
        if (!putFile($file, "<?php http_response_code(404); exit; __halt_compiler(); ?>\n" . $raw)) out(500, ['error' => 'store']);
        @chmod($file, 0600);
        $index[$key] = ['book' => $book, 'id' => $id, 'name' => lockerOwner(), 'title' => $card['title'], 'strokes' => $card['strokes'],
            'w' => $card['w'], 'h' => $card['h'], 'bytes' => strlen($raw), 'sent' => time()]
            + postFacts(array_intersect_key($_GET, ['took' => 1, 'levels' => 1, 'steps' => 1, 'created' => 1]));
        friendSave($index);
        $said = readData('friend-said', []);
        if (is_array($said) && isset($said[$book][$id])) { unset($said[$book][$id]); writeData('friend-said', $said); }
        out(200, ['ok' => true, 'mine' => friendMine($book)]);

    // A friend says where they would like a waiting drawing shown (24 Dec 2026, the switch `suggest`): one of
    // AJ's public timelines (never Main, which is her own work), or a NEW timeline by a name they suggest, 2 to
    // 30 letters like any timeline's name. It is a wish and nothing more: only AJ's sign-in is told it, and only
    // her yes shows a drawing or makes a timeline. The drawing is found from the sign-in, never from the
    // question, and it must be one of theirs that is waiting. Neither named: the wish is taken off.
    case 'friend-wish':
        $book = lockerBook();
        if ($book === '') out(401, ['error' => 'signed-out']);
        $id = lockerId($in['id'] ?? null);
        if ($id === '') out(400, ['error' => 'drawing']);
        $index = friendIndex();
        $key = friendKey($book, $id);
        if (!isset($index[$key])) out(404, ['error' => 'gone']);
        $wish = null;
        if (isset($in['name'])) {
            $name = lineName($in['name']);
            if ($name === '') out(400, ['error' => 'name', 'max' => LINE_NAME]);
            $wish = ['name' => $name];
        } elseif (isset($in['line'])) {
            $ln = lineId($in['line']);
            if ($ln === '' || $ln === 'main' || !isset(lineList()[$ln])) out(400, ['error' => 'line']);
            $wish = ['line' => $ln];
        }
        if ($wish === null) unset($index[$key]['wish']); else $index[$key]['wish'] = $wish;
        friendSave($index);
        out(200, ['ok' => true, 'mine' => friendMine($book)]);

    case 'friend-get':
        if (!signedIn()) out(401, ['error' => 'signed-out']);
        $key = friendKeyFrom($in['key'] ?? null);
        $index = friendIndex();
        if ($key === '' || !isset($index[$key])) out(404, ['error' => 'gone']);
        $doc = friendRaw($key);
        $card = $doc === '' ? null : lockerDrawing($doc);
        if ($card === null || $card['id'] !== $index[$key]['id']) out(500, ['error' => 'store']);
        http_response_code(200);
        echo '{"ok":true,"doc":' . $doc . '}';
        exit;

    case 'friend-yes':
        if (!signedIn()) out(401, ['error' => 'signed-out']);
        $key = friendKeyFrom($in['key'] ?? null);
        $index = friendIndex();
        if ($key === '' || !isset($index[$key])) out(404, ['error' => 'gone']);
        $c = $index[$key];
        $raw = friendRaw($key);
        $card = $raw === '' ? null : lockerDrawing($raw);
        if ($card === null || $card['id'] !== $c['id']) out(500, ['error' => 'store']);
        $id = $card['id'];
        $pidx = postIndex();
        $shown = readData('friend-shown', []);
        if (!is_array($shown)) $shown = [];
        if (isset($pidx[$id]) && ($shown[$id] ?? '') !== $c['book']) out(409, ['error' => 'taken']);
        if (!isset($pidx[$id]) && count($pidx) >= POST_COUNT) out(409, ['error' => 'full', 'max' => POST_COUNT]);
        $dir = postDir() . '/art';
        if (!is_dir($dir) && !@mkdir($dir, 0755, true)) out(500, ['error' => 'store']);
        // AJ chooses which public timeline it shows on (16 Dec 2026, Clive: "aj can choose where they show"): the
        // Community timeline unless she names another. It always carries the friend's sketchbook name.
        $ln = isset($in['line']) ? lineId($in['line']) : 'community';
        if (!isset(lineList()[$ln])) out(400, ['error' => 'line']);
        // A NEW timeline (24 Dec 2026, the switch `suggest`; Clive: "they can also suggest a new timeline when they
        // submit their pic and if [AJ] approves she can agree that it gets made or assign it to an existing
        // timeline"). Made here, inside AJ's yes, by the name she sends (the friend's, as she corrected it), and only
        // where that friend did suggest one for this drawing. It carries the friend's sketchbook name, "suggested by".
        $lines = null;
        $lby = null;
        if (isset($in['make'])) {
            $lines = lineList();
            if (!isset(friendWish($c, $lines)['name'])) out(400, ['error' => 'wish']);
            $made = lineName($in['make']);
            if ($made === '') out(400, ['error' => 'name', 'max' => LINE_NAME]);
            if (count($lines) >= LINE_MAX) out(409, ['error' => 'lines-full', 'max' => LINE_MAX]);
            do { $ln = 'l' . bin2hex(random_bytes(4)); } while (isset($lines[$ln]));
            $lines[$ln] = $made;
            $lby = lineBy() + [$ln => $c['name']];
        }
        $name = 'shelf_' . $id . '.json';
        if (!putFile($dir . '/' . $name, $raw, '.tmp')) out(500, ['error' => 'store']);
        $line = ['file' => $name, 'title' => $card['title'], 'day' => gmdate('Y-m-d', (int) $c['sent'] ?: time()),
            'on' => lineOn($ln), 'by' => $c['name']]
            + postFacts(['strokes' => $card['strokes'], 'w' => $card['w'], 'h' => $card['h']] + $c)
            + ['line' => $ln];
        if (isset($pidx[$id])) { postPicsGone($pidx[$id]); $pidx[$id] = $line; }
        else $pidx = [$id => $line] + $pidx;
        postSave($pidx, $lines, $lby);
        $shown[$id] = $c['book'];
        writeData('friend-shown', $shown);
        @unlink(privateDir() . '/friend-wait/' . $key . '.php');   // its copy is on the gallery now
        unset($index[$key]);
        friendSave($index);
        out(200, ['ok' => true, 'id' => $id, 'post' => postBox($pidx), 'wait' => friendWaitCards($index)]);

    case 'friend-no':
        if (!signedIn()) out(401, ['error' => 'signed-out']);
        $key = friendKeyFrom($in['key'] ?? null);
        $index = friendIndex();
        if ($key === '' || !isset($index[$key])) out(404, ['error' => 'gone']);
        $c = $index[$key];
        friendRetire($key);
        unset($index[$key]);
        friendSave($index);
        $said = readData('friend-said', []);
        if (!is_array($said)) $said = [];
        $said[$c['book']][$c['id']] = time();
        $said[$c['book']] = array_slice($said[$c['book']], -200, null, true);
        writeData('friend-said', $said);
        out(200, ['ok' => true, 'wait' => friendWaitCards($index)]);

    case 'friend-take':
        $book = lockerBook();
        if ($book === '') out(401, ['error' => 'signed-out']);
        $id = lockerId($in['id'] ?? null);
        if ($id === '') out(400, ['error' => 'drawing']);
        $index = friendIndex();
        $key = friendKey($book, $id);
        if (isset($index[$key])) {
            friendRetire($key);
            unset($index[$key]);
            friendSave($index);
        }
        $shown = readData('friend-shown', []);
        if (is_array($shown) && ($shown[$id] ?? '') === $book) {
            $pidx = postIndex();
            postTake($pidx, $id);
            unset($shown[$id]);
            writeData('friend-shown', $shown);
        }
        out(200, ['ok' => true, 'mine' => friendMine($book)]);

    // ============================================================ THE MAIN SITE'S FREE ACCOUNTS (the run accounts)
    // Every question below starts acct, and is refused before it gets here anywhere but the main site (the state
    // 'front'). An account is found from its sign-in, never from the question. A person who is not signed in is
    // told the same thing whether or not an address has an account.

    // SIGNING UP, the first half: an address, a password and the two ticks. Nothing is made yet: a code of six
    // numbers goes to the address, and the sign-up waits 30 minutes for it. An address that HAS an account gets the
    // very same answer and a letter with a code too; only the person who holds the code is told (acct-code).
    case 'acct-join':
        // A box no person sees or fills in. A robot that fills it gets the kind answer, and nothing is kept or sent.
        if (isset($in['web']) && $in['web'] !== '') { acctRest(); out(200, ['ok' => true, 'sent' => true, 'mins' => intdiv(ACCT_CODE, 60)]); }
        $mail = acctMail($in['email'] ?? null);
        if ($mail === '') out(400, ['error' => 'email']);
        $pw = passwordFrom($in);
        if (length($pw) < MIN_LEN || length($pw) > MAX_LEN) out(400, ['error' => 'length', 'min' => MIN_LEN]);
        if (strcasecmp($pw, $mail) === 0) out(400, ['error' => 'same']);
        // 18 or over, and the small print: two real ticks, or nothing happens.
        if (($in['adult'] ?? null) !== true || ($in['terms'] ?? null) !== true) out(400, ['error' => 'ticks']);
        $name = '';
        if (isset($in['name']) && $in['name'] !== '') {
            $name = acctName($in['name']);
            if ($name === '') out(400, ['error' => 'name', 'max' => ACCT_NAME]);
        }
        if (count(accts()) >= ACCT_MAX) out(403, ['error' => 'full']);
        $tk = lockerTryKey($mail);
        $from = acctFrom();
        $sent = acctSent();
        if (!acctMaySend($sent, $tk, $from)) out(429, ['error' => 'slow']);
        $sent[] = ['t' => time(), 'k' => $tk, 'ip' => $from];
        writeData('acct-sent', $sent);
        $code = sprintf('%06d', random_int(0, 999999));
        // EACH SIGN-UP WAITS BY ITSELF, with its own password and its own code: one asked for by somebody else, for the
        // same address, never takes the place of this one (acct-code, below, says why). Three an hour at most.
        $waiting = acctWaiting();
        $waiting[] = ['kind' => 'join', 'key' => $tk, 'mail' => $mail, 'hash' => password_hash($pw, PASSWORD_DEFAULT),
            'code' => password_hash($code, PASSWORD_DEFAULT), 'made' => time(), 'name' => $name, 'tell' => ($in['tell'] ?? null) === true];
        writeData('acct-waiting', $waiting);
        $went = acctLetter('code', $mail, $code);
        acctRest();
        if (!$went) out(502, ['error' => 'post']);
        out(200, ['ok' => true, 'sent' => true, 'mins' => intdiv(ACCT_CODE, 60)]);

    // SIGNING UP, the second half: the code, WITH THE PASSWORD THAT WAS TYPED WITH THE SIGN-UP. The two together
    // make the account and sign this device in. Why the password too: a stranger who knows somebody's address
    // could ask for a sign-up for it with a password of their own, and the owner of the address, typing the newest
    // code from their letters, would make an account the stranger could open. So a code only ever works with the
    // password of ITS OWN sign-up, which only the device that asked has.
    case 'acct-code':
        $raw = isset($in['email']) && is_string($in['email']) ? $in['email'] : '';
        $mail = acctMail($raw);
        $tk = lockerTryKey($mail === '' ? trim($raw) : $mail);
        $tries = acctTries();
        $wait = lockerPause($tries, $tk, ACCT_ALL_TRIES);
        if ($wait > 0) out(429, ['error' => 'paused', 'wait' => $wait]);
        $waiting = acctWaiting();
        $pw = passwordFrom($in);
        $at = -1;
        foreach ($waiting as $i => $one) {
            if ($mail !== '' && $one['kind'] === 'join' && $one['key'] === $tk && strcasecmp((string) ($one['mail'] ?? ''), $mail) === 0
                && $pw !== '' && length($pw) <= MAX_LEN && password_verify($pw, (string) ($one['hash'] ?? ''))) $at = $i;
        }
        if (!acctCodeGood($waiting, $at, acctCode($in['code'] ?? null))) {
            writeData('acct-waiting', $waiting);   // what has waited over 30 minutes is dropped here
            acctWrong($tries, $tk, 'code');
        }
        $w = $waiting[$at];
        $all = accts();
        // Only now, to the person who holds the code: this address has an account already. The code is used up.
        if (acctFind($all, $mail) !== '') {
            array_splice($waiting, $at, 1);
            writeData('acct-waiting', $waiting);
            out(409, ['error' => 'have']);
        }
        // If the last place went while the code was on its way, no account is made (the sign-up goes on waiting).
        if (count($all) >= ACCT_MAX) out(403, ['error' => 'full']);
        do { $id = 'a' . bin2hex(random_bytes(8)); } while (isset($all[$id]));
        $name = acctName($w['name'] ?? '');
        $tell = ($w['tell'] ?? false) === true;
        $all[$id] = ['mail' => (string) $w['mail'], 'hash' => (string) ($w['hash'] ?? ''), 'name' => $name === '' ? acctNameIdea() : $name,
            'made' => acctDay(), 'ticks' => acctDay((int) $w['made']), 'print' => ACCT_PRINT, 'last' => acctDay(), 'tell' => $tell]
            + ($tell ? ['told' => acctDay()] : []);
        writeData('accts', $all);
        array_splice($waiting, $at, 1);
        writeData('acct-waiting', $waiting);
        acctTriesClear($tries, $tk);
        acctStart($id);
        out(200, ['ok' => true, 'acct' => acctState($id)]);

    case 'acct-in':
        $raw = isset($in['email']) && is_string($in['email']) ? $in['email'] : '';
        $mail = acctMail($raw);
        $tk = lockerTryKey($mail === '' ? trim($raw) : $mail);
        $tries = acctTries();
        $wait = lockerPause($tries, $tk, ACCT_ALL_TRIES);
        if ($wait > 0) out(429, ['error' => 'paused', 'wait' => $wait]);
        $all = accts();
        $id = acctFind($all, $mail);
        $pw = passwordFrom($in);
        if (!acctPassGood($id === '' ? null : $all[$id], $pw)) acctWrong($tries, $tk, 'wrong');
        if (password_needs_rehash($all[$id]['hash'], PASSWORD_DEFAULT)) $all[$id]['hash'] = password_hash($pw, PASSWORD_DEFAULT);
        $all[$id]['last'] = acctDay();
        unset($all[$id]['tidy']);        // (the run paying) one sign-in brings an account back from the yearly tidy
        writeData('accts', $all);
        acctTriesClear($tries, $tk);
        acctStart($id);
        out(200, ['ok' => true, 'acct' => acctState($id)]);

    case 'acct-out':
        // (the run paying) ON A FAMILY'S DEVICE signing out closes whichever sketchbook is open, and the device
        // stays set up: its mark and its cookie are kept.
        if (PAYING && famIn()['fam']) {
            famSet('');
            out(200, ['ok' => true, 'acct' => acctState('') + ['fam' => true]]);   // (told it is a family's device still: its page shows the names)
        }
        $t = acctToken();
        if ($t !== '') {
            $h = hash('sha256', $t);
            writeData('acct-signins', array_values(array_filter(acctSignins(), function ($s) use ($h) { return !hash_equals($s['h'], $h); })));
        }
        // (A visitor, who has no cookie, is not sent one to take away.)
        if (($_COOKIE[ACCT_COOKIE] ?? '') !== '') sendCookie('', time() - 3600, ACCT_COOKIE);
        out(200, ['ok' => true, 'acct' => acctState('')]);

    // GETTING BACK IN, the first half: "I forgot my password". The same answer, as slowly, whether or not the
    // address has an account; a letter goes only to an address that has one.
    case 'acct-forgot':
        if (isset($in['web']) && $in['web'] !== '') { acctRest(); out(200, ['ok' => true, 'sent' => true, 'mins' => intdiv(ACCT_CODE, 60)]); }
        $mail = acctMail($in['email'] ?? null);
        if ($mail === '') out(400, ['error' => 'email']);
        $tk = lockerTryKey($mail);
        $sent = acctSent();
        if (!acctMaySend($sent, $tk)) out(429, ['error' => 'slow']);
        $sent[] = ['t' => time(), 'k' => $tk];
        writeData('acct-sent', $sent);
        $code = sprintf('%06d', random_int(0, 999999));
        $one = ['kind' => 'forgot', 'key' => $tk, 'code' => password_hash($code, PASSWORD_DEFAULT), 'made' => time()];
        $went = true;
        if (acctFind(accts(), $mail) !== '') {
            writeData('acct-waiting', acctWait(acctWaiting(), $one));
            $went = acctLetter('back', $mail, $code);
        }
        acctRest();
        if (!$went) out(502, ['error' => 'post']);
        out(200, ['ok' => true, 'sent' => true, 'mins' => intdiv(ACCT_CODE, 60)]);

    // GETTING BACK IN, the second half: the code and a new password. Every device is signed out, this one is signed in.
    case 'acct-new':
        $raw = isset($in['email']) && is_string($in['email']) ? $in['email'] : '';
        $mail = acctMail($raw);
        $tk = lockerTryKey($mail === '' ? trim($raw) : $mail);
        $tries = acctTries();
        $wait = lockerPause($tries, $tk, ACCT_ALL_TRIES);
        if ($wait > 0) out(429, ['error' => 'paused', 'wait' => $wait]);
        // The new password is looked at first, so a code is not used up on one that will not do.
        $pw = passwordFrom($in);
        if (length($pw) < MIN_LEN || length($pw) > MAX_LEN) out(400, ['error' => 'length', 'min' => MIN_LEN]);
        if ($mail !== '' && strcasecmp($pw, $mail) === 0) out(400, ['error' => 'same']);
        $waiting = acctWaiting();
        $all = accts();
        $id = acctFind($all, $mail);
        $at = $id === '' ? -1 : acctWaitAt($waiting, 'forgot', $tk);
        if (!acctCodeGood($waiting, $at, acctCode($in['code'] ?? null))) {
            writeData('acct-waiting', $waiting);
            acctWrong($tries, $tk, 'code');
        }
        $all[$id]['hash'] = password_hash($pw, PASSWORD_DEFAULT);
        $all[$id]['last'] = acctDay();
        unset($all[$id]['tidy']);        // (the run paying) one sign-in brings an account back from the yearly tidy
        writeData('accts', $all);
        array_splice($waiting, $at, 1);
        writeData('acct-waiting', $waiting);
        acctTriesClear($tries, $tk);
        acctSignOut($id);
        acctStart($id);
        acctLetter('pass', (string) $all[$id]['mail']);
        out(200, ['ok' => true, 'acct' => acctState($id)]);

    // A new password, signed in, with the present one. This device stays signed in; every other is signed out.
    case 'acct-pass':
        $id = acctId();
        if ($id === '') out(401, ['error' => 'signed-out']);
        $all = accts();
        $tk = lockerTryKey($all[$id]['mail']);
        $tries = acctTries();
        $wait = lockerPause($tries, $tk, ACCT_ALL_TRIES);
        if ($wait > 0) out(429, ['error' => 'paused', 'wait' => $wait]);
        if (!acctPassGood($all[$id], passwordFrom($in))) acctWrong($tries, $tk, 'wrong');
        $next = isset($in['next']) && is_string($in['next']) ? $in['next'] : '';
        if (length($next) < MIN_LEN || length($next) > MAX_LEN) out(400, ['error' => 'length', 'min' => MIN_LEN]);
        if (strcasecmp($next, $all[$id]['mail']) === 0) out(400, ['error' => 'same']);
        $all[$id]['hash'] = password_hash($next, PASSWORD_DEFAULT);
        writeData('accts', $all);
        acctTriesClear($tries, $tk);
        acctSignOut($id, true);
        acctLetter('pass', (string) $all[$id]['mail']);
        out(200, ['ok' => true, 'acct' => acctState($id)]);

    // A NEW EMAIL ADDRESS, the first half: signed in, with the password. A code goes to the NEW address; until it
    // is typed nothing changes. An address another account holds gets the very same answer (and a letter).
    case 'acct-mail':
        $id = acctId();
        if ($id === '') out(401, ['error' => 'signed-out']);
        $all = accts();
        $tk = lockerTryKey($all[$id]['mail']);
        $tries = acctTries();
        $wait = lockerPause($tries, $tk, ACCT_ALL_TRIES);
        if ($wait > 0) out(429, ['error' => 'paused', 'wait' => $wait]);
        if (!acctPassGood($all[$id], passwordFrom($in))) acctWrong($tries, $tk, 'wrong');
        $mail = acctMail($in['email'] ?? null);
        if ($mail === '') out(400, ['error' => 'email']);
        if (strcasecmp($mail, $all[$id]['mail']) === 0) out(400, ['error' => 'same']);
        $nk = lockerTryKey($mail);
        $sent = acctSent();
        if (!acctMaySend($sent, $nk)) out(429, ['error' => 'slow']);
        $sent[] = ['t' => time(), 'k' => $nk];
        writeData('acct-sent', $sent);
        $code = sprintf('%06d', random_int(0, 999999));
        writeData('acct-waiting', acctWait(acctWaiting(), ['kind' => 'mail', 'key' => $id, 'mail' => $mail, 'code' => password_hash($code, PASSWORD_DEFAULT), 'made' => time()]));
        $went = acctLetter('code', $mail, $code);
        acctRest();
        if (!$went) out(502, ['error' => 'post']);
        out(200, ['ok' => true, 'sent' => true, 'mins' => intdiv(ACCT_CODE, 60)]);

    // A NEW EMAIL ADDRESS, the second half: the code that went to it. A note goes to the OLD address, which does
    // not say the new one.
    case 'acct-mail-code':
        $id = acctId();
        if ($id === '') out(401, ['error' => 'signed-out']);
        $all = accts();
        $tk = lockerTryKey($all[$id]['mail']);
        $tries = acctTries();
        $wait = lockerPause($tries, $tk, ACCT_ALL_TRIES);
        if ($wait > 0) out(429, ['error' => 'paused', 'wait' => $wait]);
        $waiting = acctWaiting();
        $at = acctWaitAt($waiting, 'mail', $id);
        $mail = $at < 0 ? '' : acctMail($waiting[$at]['mail'] ?? null);
        if ($mail === '') $at = -1;
        if (!acctCodeGood($waiting, $at, acctCode($in['code'] ?? null))) {
            writeData('acct-waiting', $waiting);
            acctWrong($tries, $tk, 'code');
        }
        array_splice($waiting, $at, 1);
        writeData('acct-waiting', $waiting);
        if (acctFind($all, $mail) !== '') out(409, ['error' => 'have']);
        $old = (string) $all[$id]['mail'];
        $all[$id]['mail'] = $mail;
        writeData('accts', $all);
        acctTriesClear($tries, $tk);
        acctLetter('mail', $old);
        out(200, ['ok' => true, 'acct' => acctState($id)]);

    case 'acct-name':
        $id = acctId();
        if ($id === '') out(401, ['error' => 'signed-out']);
        $name = acctName($in['name'] ?? null);
        if ($name === '') out(400, ['error' => 'name', 'max' => ACCT_NAME]);
        $all = accts();
        $all[$id]['name'] = $name;
        writeData('accts', $all);
        out(200, ['ok' => true, 'acct' => acctState($id)]);

    // "Tell me when memberships open": a tick, and the day it was given. Unticked, the day goes too.
    case 'acct-tell':
        $id = acctId();
        if ($id === '') out(401, ['error' => 'signed-out']);
        if (!is_bool($in['tell'] ?? null)) out(400, ['error' => 'tell']);
        $all = accts();
        $all[$id]['tell'] = $in['tell'];
        if ($in['tell']) $all[$id]['told'] = acctDay(); else unset($all[$id]['told']);
        writeData('accts', $all);
        out(200, ['ok' => true, 'acct' => acctState($id)]);

    // CLOSING AN ACCOUNT: signed in, with the password, and asked twice (the page asks; the question must say
    // sure). Everything kept for it is removed: the address, the password, the name, the drawings, the sign-ins.
    case 'acct-close':
        $id = acctId();
        if ($id === '') out(401, ['error' => 'signed-out']);
        $all = accts();
        $mail = (string) $all[$id]['mail'];
        $tk = lockerTryKey($mail);
        $tries = acctTries();
        $wait = lockerPause($tries, $tk, ACCT_ALL_TRIES);
        if ($wait > 0) out(429, ['error' => 'paused', 'wait' => $wait]);
        if (!acctPassGood($all[$id], passwordFrom($in))) acctWrong($tries, $tk, 'wrong');
        if (($in['sure'] ?? null) !== 'close') out(400, ['error' => 'sure']);
        // (the run paying) A membership that is still running is stopped at the payment company first (payStop). If
        // that company does not answer, the account is NOT closed: a renewal is never left running for an account
        // that is gone. It is asked with the site's lock let go, so everything is read again after it.
        if (PAYING) {
            payStop($all[$id]);
            $all = accts();
            $tries = acctTries();
            if (!isset($all[$id])) out(401, ['error' => 'signed-out']);
        }
        acctBookGone($id);
        foreach (famBooks($all[$id]) as $k => $b) acctBookGone($id, (string) $k);   // (the run paying) and the family's others
        unset($all[$id]);
        writeData('accts', $all);
        writeData('acct-signins', acctSignins());   // a sign-in to an account that is gone no longer counts, and is not kept
        writeData('acct-waiting', array_values(array_filter(acctWaiting(), function ($w) use ($id, $tk) {
            return !(($w['kind'] === 'mail' && $w['key'] === $id) || ($w['kind'] !== 'mail' && $w['key'] === $tk));
        })));
        acctTriesClear($tries, $tk);
        sendCookie('', time() - 3600, ACCT_COOKIE);
        acctLetter('closed', $mail);
        out(200, ['ok' => true, 'closed' => true, 'acct' => acctState('')]);

    // ============================================================ MEMBERSHIPS AT THE MAIN SITE (the run paying)
    // Every question below starts pay, and gets here only at the main site with PAYING true. The account is found
    // from its sign-in, never from the question. What each does is written with payStart and payManage, above.
    case 'pay-start':
        $id = acctId();
        if ($id === '') out(401, ['error' => 'signed-out']);
        payStart($id, $in);

    case 'pay-manage':
        $id = acctId();
        if ($id === '') out(401, ['error' => 'signed-out']);
        payManage($id);

    // ============================================================ THE FAMILY (the run paying, leg P3)
    // Every question below starts fam, and gets here only at the main site with PAYING true. The first five are the
    // ADULT'S: the account is found from its sign-in, never from the question, and a child's open sketchbook is not
    // the account. The last two are asked on a family's device, by whoever is choosing a sketchbook.

    // ONE MORE SKETCHBOOK: a made-up name (the server suggests one) and a password of its own, four or more.
    case 'fam-add':
        $id = acctId();
        if ($id === '') out(401, ['error' => 'signed-out']);
        $c = accts()[$id];
        if (!famIs($c)) out(403, ['error' => 'family']);
        $pw = passwordFrom($in);
        if (length($pw) < FAM_MIN || length($pw) > MAX_LEN) out(400, ['error' => 'length', 'min' => FAM_MIN]);
        $name = isset($in['name']) ? acctName($in['name']) : acctNameIdea();
        if ($name === '') out(400, ['error' => 'name']);
        $books = famBooks($c);
        if (count($books) + 1 >= FAM_BOOKS) out(409, ['error' => 'full', 'max' => FAM_BOOKS]);   // the adult's own is one of the four
        do { $k = 'b' . bin2hex(random_bytes(4)); } while (isset($books[$k]));
        $books[$k] = ['name' => $name, 'hash' => password_hash($pw, PASSWORD_DEFAULT)];
        famKeep($id, $books);
        out(200, ['ok' => true, 'fam' => famState($id)]);

    // A sketchbook's made-up name is changed.
    case 'fam-name':
        $id = acctId();
        if ($id === '') out(401, ['error' => 'signed-out']);
        $books = famBooks(accts()[$id]);
        $k = $in['k'] ?? null;
        if (!is_string($k) || !isset($books[$k])) out(404, ['error' => 'book']);
        $name = acctName($in['name'] ?? null);
        if ($name === '') out(400, ['error' => 'name']);
        $books[$k]['name'] = $name;
        famKeep($id, $books);
        out(200, ['ok' => true, 'fam' => famState($id)]);

    // A NEW PASSWORD FOR A CHILD'S SKETCHBOOK, set by the adult with the adult's own password. The old one is never
    // told to anyone. That sketchbook is closed wherever it is open.
    case 'fam-pass':
        $id = acctId();
        if ($id === '') out(401, ['error' => 'signed-out']);
        $c = accts()[$id];
        $books = famBooks($c);
        $k = $in['k'] ?? null;
        if (!is_string($k) || !isset($books[$k])) out(404, ['error' => 'book']);
        $next = isset($in['next']) && is_string($in['next']) ? $in['next'] : '';
        if (length($next) < FAM_MIN || length($next) > MAX_LEN) out(400, ['error' => 'length', 'min' => FAM_MIN]);
        famAdult($c, $in);
        $books[$k]['hash'] = password_hash($next, PASSWORD_DEFAULT);
        famKeep($id, $books);
        famShut($id, $k);
        out(200, ['ok' => true, 'fam' => famState($id)]);

    // THIS DEVICE IS SET UP FOR THE FAMILY, by the adult, signed in on it, with the adult's own password again. Only
    // on such a device does a child's password open anything. Five devices at most.
    case 'fam-device':
        $id = acctId();
        if ($id === '') out(401, ['error' => 'signed-out']);
        $c = accts()[$id];
        if (!famIs($c)) out(403, ['error' => 'family']);
        famAdult($c, $in);
        $h = hash('sha256', acctToken());
        $n = 0;
        foreach (acctSignins() as $s) if ($s['k'] === $id && ($s['fam'] ?? false) === true && !hash_equals($s['h'], $h)) $n++;
        if ($n >= FAM_DEVICES) out(409, ['error' => 'devices', 'max' => FAM_DEVICES]);
        acctStart($id, true);
        out(200, ['ok' => true, 'fam' => famState($id, true)]);

    // A DEVICE IS TAKEN OUT OF THE FAMILY: this one, or (all) every one, from any device the adult is signed in on.
    // Whatever is open on a device taken out is closed with it. This device, if it was one, stays signed in as an
    // ordinary device.
    case 'fam-device-out':
        $id = acctId();
        if ($id === '') out(401, ['error' => 'signed-out']);
        $mine = famIn()['fam'];
        if (($in['all'] ?? false) === true) {
            $h = hash('sha256', acctToken());
            writeData('acct-signins', array_values(array_filter(acctSignins(), function ($s) use ($id, $h) {
                return $s['k'] !== $id || ($s['fam'] ?? false) !== true || hash_equals($s['h'], $h);
            })));
        }
        if ($mine) acctStart($id);
        out(200, ['ok' => true, 'fam' => famState($id, false)]);

    // A SKETCHBOOK IS OPENED BY ITS OWN PASSWORD, and only on a device the adult set up for the family: anywhere
    // else a child's password opens nothing. The adult's own ("a") opens with the adult's password, and that is
    // the adult signed in. A sketchbook that is not there is answered as a wrong password is. Five wrong tries
    // rest that one sketchbook 15 minutes, and no other.
    case 'fam-open':
        $me = famIn();
        if (!$me['fam']) out(401, ['error' => 'device']);
        $id = $me['id'];
        $all = accts();
        $books = famBooks($all[$id]);
        $k = is_string($in['k'] ?? null) && preg_match('/^(a|b[0-9a-f]{8})$/D', $in['k']) ? $in['k'] : '';
        $tk = lockerTryKey($k === 'a' ? (string) $all[$id]['mail'] : 'fam:' . $id . ':' . $k);
        $tries = acctTries();
        $wait = lockerPause($tries, $tk, ACCT_ALL_TRIES);
        if ($wait > 0) out(429, ['error' => 'paused', 'wait' => $wait]);
        $pw = passwordFrom($in);
        if ($k === 'a') $good = acctPassGood($all[$id], $pw);
        elseif (isset($books[$k])) $good = $pw !== '' && length($pw) <= MAX_LEN && password_verify($pw, $books[$k]['hash']);
        else $good = acctPassGood(null, $pw);   // costs the same time, and is never right
        if (!$good) acctWrong($tries, $tk, 'wrong');
        acctTriesClear($tries, $tk);
        $all[$id]['last'] = acctDay();   // the account is in use: a day, as at any sign-in
        unset($all[$id]['tidy']);
        writeData('accts', $all);
        famSet($k);
        out(200, ['ok' => true, 'fam' => famShown($id, $k), 'acct' => acctState()]);

    // The sketchbook open on a family's device is closed. The device stays set up.
    case 'fam-close':
        $me = famIn();
        if (!$me['fam']) out(401, ['error' => 'device']);
        famSet('');
        out(200, ['ok' => true, 'fam' => famShown($me['id'], '')]);
}
out(404, ['error' => 'unknown']);
