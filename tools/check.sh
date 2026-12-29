#!/usr/bin/env bash
# The quick round: the rules in CLAUDE.md, checked by a machine.
# Run it before every save:  bash tools/check.sh
# GitHub runs it again on every save to main, before anything is uploaded (.github/workflows/publish.yml).
# Each line it prints is PASS or FAIL. One FAIL stops the upload.
# A check is only ever made stricter here. To loosen one, ask Clive first.
set -u
cd "$(dirname "$0")/.."
fail=0
say()  { echo "FAIL  $1"; fail=1; }
ok()   { echo "PASS  $1"; }

# Text files in the project, never the .git folder, never pictures (-I skips them).
scan() { grep -rIE --exclude-dir=.git --exclude-dir=node_modules "$@"; }

# ---------------------------------------------------------------- 1. the pages and their files
[ -f public/index.html ] && ok "The front page is there." || say "public/index.html is missing."
grep -q 'content="BUILD_ID"' public/index.html 2>/dev/null && ok "The page carries the build stamp." || say "public/index.html has lost its build stamp (meta name=build, content=BUILD_ID)."

# Every file a page or a stylesheet asks for must be in public/.
missing=""
want() { # $1 = the file that asks, $2 = what it asks for
  local ref="$2" base
  ref="${ref%%#*}"; ref="${ref%%\?*}"
  case "$ref" in ""|http:*|https:*|//*|mailto:*|tel:*|data:*|blob:*|javascript:*|about:*) return ;; esac
  case "$ref" in /*) base="public$ref" ;; *) base="$(dirname "$1")/$ref" ;; esac
  [ -e "$base" ] || missing="$missing $1 asks for $2;"
}
while IFS= read -r page; do
  while IFS= read -r ref; do want "$page" "$ref"; done < <(grep -oE '(src|href|poster)="[^"]*"' "$page" | sed -E 's/^[a-z]+="//; s/"$//')
done < <(find public -name '*.html')
while IFS= read -r sheet; do
  while IFS= read -r ref; do want "$sheet" "$ref"; done < <(grep -oE 'url\([^)]*\)' "$sheet" | sed -E "s/^url\(//; s/\)$//; s/^[\"']//; s/[\"']$//")
done < <(find public -name '*.css')
[ -z "$missing" ] && ok "Every file a page asks for is there." || say "A page asks for a file that is not there:$missing"

# The server keeps a speed copy of scripts and styles, so the upload puts the save's number on the end of
# each address (tools/stamp.sh). That only works if every page asks for them in the one plain way.
odd=""
while IFS= read -r page; do
  case "$page" in public/*/*) odd="$odd $page is in a folder (the stamp only reaches pages in public/ itself);" ;; esac
  while IFS= read -r tag; do
    echo "$tag" | grep -qE '^<script src="js/[A-Za-z0-9._-]+\.js"></script>$' || odd="$odd $page: $tag;"
  done < <(grep -oE '<script[^>]*>(</script>)?' "$page" | grep -E 'src=' || true)
  while IFS= read -r tag; do
    echo "$tag" | grep -qE 'href="css/[A-Za-z0-9._-]+\.css"' || odd="$odd $page: $tag;"
  done < <(grep -oE '<link[^>]*rel="stylesheet"[^>]*>' "$page" || true)
done < <(find public -name '*.html')
[ -z "$odd" ] && ok "Every page asks for its scripts and styles in the way the stamp can reach." || say "The stamp would miss these, so the live site could run old files:$odd"
grep -q 'bash tools/stamp.sh' .github/workflows/publish.yml 2>/dev/null && [ -f tools/stamp.sh ] && ok "The upload stamps the pages (tools/stamp.sh)." || say "The upload no longer runs tools/stamp.sh, so the live site could run old scripts."

# Every script is at least well formed (needs node; GitHub's computer has it).
if command -v node >/dev/null 2>&1; then
  bad=""
  while IFS= read -r f; do node --check "$f" >/dev/null 2>&1 || bad="$bad $f"; done < <(find public tools -name '*.js')
  [ -z "$bad" ] && ok "Every script is well formed." || say "These scripts have a mistake in them:$bad"
elif [ -n "${CI:-}" ]; then
  say "node is missing on GitHub's computer, so the scripts could not be checked."
else
  echo "WAIT  node is not on this computer, so the scripts were not checked here. GitHub checks them."
fi

# ---------------------------------------------------------------- 2. the published pieces
# public/art/index.json and public/paper/index.json must be readable, and every piece they list must be there.
if command -v node >/dev/null 2>&1; then
  out="$(node tools/check-pieces.js 2>&1)"; rc=$?
  [ $rc -eq 0 ] && ok "$out" || say "$out"
fi

# Infinite zoom (8 Dec 2026, docs/ideas/infinite-zoom.md): the rules for a drawing with levels, tried on made-up drawings.
if command -v node >/dev/null 2>&1; then
  out="$(node tools/zoom-test.js 2>&1)"; rc=$?
  [ $rc -eq 0 ] && ok "$out" || say "$out"
fi

# ---------------------------------------------------------------- 3. the house rules
dash=$'\xe2\x80\x94'
found="$(scan -l -e "$dash" -e '&mdash;' -e '&#8212;' -e '&#x2014;' -e '\\u2014' public docs tools retired .github ./*.md 2>/dev/null | grep -v '^tools/check.sh$' | tr '\n' ' ')"
[ -z "$found" ] && ok "No em dashes." || say "An em dash was found in: $found"

# Anything shaped like a key, a token, a password or a login written into a file.
keys='-----BEGIN [A-Z ]*PRIVATE KEY|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{24,}|xox[baprs]-[A-Za-z0-9-]{10,}|AIza[0-9A-Za-z_-]{30,}|(password|passwd|pwd|secret|api[_-]?key|token)[[:space:]]*[:=][[:space:]]*["'"'"'][^"'"'"'$ ]{6,}["'"'"']|ftps?://[A-Za-z0-9]|[A-Za-z0-9._-]+:[^@/[:space:]$]{4,}@[a-z0-9.-]+\.[a-z]{2,}'
found="$(scan -il -e "$keys" public docs tools .github ./*.md 2>/dev/null | grep -v '^tools/check.sh$' | tr '\n' ' ')"
[ -z "$found" ] && ok "Nothing that looks like a key, a password or a login." || say "Something that looks like a key, a password or a login is in: $found"
[ ! -e upload-settings.json ] && [ ! -e public/upload-settings.json ] && [ ! -e retired/upload-settings.json ] && ok "No saved upload settings in the project." || say "upload-settings.json must never be in the project."

# A site for young people: nothing loads from anywhere else, nobody is tracked, nothing is sold, no AI is called.
found="$(scan -l '(src|href|action)="(https?:)?//|url\((https?:)?//|@import|fetch\(["'"'"'](https?:)?//|importScripts' public 2>/dev/null | tr '\n' ' ')"
[ -z "$found" ] && ok "Nothing loads from another site." || say "Something loads from another site in: $found"
found="$(scan -il 'google-analytics|googletagmanager|gtag\(|plausible\.io|matomo|hotjar|clarity\.ms|connect\.facebook|fbq\(|mixpanel|cdn\.segment' public 2>/dev/null | tr '\n' ' ')"
[ -z "$found" ] && ok "No analytics." || say "Analytics found in: $found"
# One cookie only, AJ's sign-in (Clive said yes on 8 Dec 2026): set in public/api/aj.php and nowhere else,
# never readable by a script, never sent from another site, and only ever sent back to the api/ folder.
found="$(scan -il 'document\.cookie|setcookie\(|session_start\(' public 2>/dev/null | grep -v '^public/api/aj\.php$' | tr '\n' ' ')"
[ -z "$found" ] && ok "No cookies, apart from AJ's sign-in." || say "A cookie is set or read in: $found"
if [ -f public/api/aj.php ]; then
  grep -q "'path' => '/api/'" public/api/aj.php && grep -q "'httponly' => true" public/api/aj.php && grep -q "'samesite' => 'Strict'" public/api/aj.php \
    && ok "AJ's sign-in cookie is kept to the api/ folder, out of reach of scripts and other sites." \
    || say "AJ's sign-in cookie must keep path /api/, httponly and SameSite Strict (public/api/aj.php)."
  # The sketchbook login (8 Dec 2026) has a second cookie. Both are set in the one place, so both keep those rules.
  [ "$(grep -c 'setcookie(' public/api/aj.php)" = "1" ] && ok "Every cookie is set in the one place that keeps those rules." || say "public/api/aj.php must set cookies in one place only (the function sendCookie)."
fi
# The sketchbook login is by invite only. Until 15 Dec 2026 no page but AJ's sign-in page linked to it. Then Clive
# asked "Can we have a login button" for her friends: one button, made in public/js/aj.js (mountLockerButton,
# behind the switch `friends`), links to it from every page. No other page or script may. Signing up still needs
# an invite word that AJ gives.
# 16 Dec 2026, one login (Clive agreed the shape: one login each and one sign-in page, and for a visitor who is not
# signed in "a plain notice on My timeline"): two more places may point at it, each exactly once and each held here.
# AJ's page sends a signed-out AJ to it (under the switch onelogin), and the notice on My timeline for a visitor
# who is not signed in has one Sign in link (under the switch backup). Nothing else may.
found="$(grep -lE "[\"'=]locker\.html" public/*.html public/js/*.js 2>/dev/null | grep -v -e '^public/signin\.html$' -e '^public/locker\.html$' -e '^public/js/aj\.js$' -e '^public/js/signin\.js$' -e '^public/js/timeline\.js$' | tr '\n' ' ')"
[ -z "$found" ] && [ "$(grep -cE "[\"'=]locker\.html" public/js/aj.js)" = "1" ] && grep -A4 '^  function mountLockerButton' public/js/aj.js | grep -q 'QA.isOn("friends")' \
  && [ "$(grep -cE "[\"'=(]\"?locker\.html" public/js/signin.js)" = "1" ] && grep -q 'if (ONE && name === "paneIn") { location.replace("locker.html"); return; }' public/js/signin.js \
  && [ "$(grep -cE "[\"'=]locker\.html" public/js/timeline.js)" = "1" ] && grep -q 'QA.el("a", { href: "locker.html", text: "Sign in" }),' public/js/timeline.js \
  && grep -q 'var BK = !(ONE && QA.isOn("backup")) ? null' public/js/timeline.js \
  && ok "The sign-in page is linked only from AJ's page, the one Sign in button (switch friends), and the not-signed-in notice on My timeline (switch backup)." \
  || say "A link to locker.html is in: $found (or public/js/aj.js, public/js/signin.js or public/js/timeline.js links to it more than once, or not behind its switch). That needs Clive's yes first."
found="$(scan -il 'api\.anthropic\.com|api\.openai\.com|generativelanguage\.googleapis|api\.mistral\.ai|openrouter\.ai|api\.replicate\.com|api-inference\.huggingface' public tools .github 2>/dev/null | grep -v '^tools/check.sh$' | tr '\n' ' ')"
[ -z "$found" ] && ok "No AI is called." || say "An AI service is called in: $found"
# (28 Dec 2026, memberships at the main site, the run paying, Clive: "Yes to all seven"; docs/ideas/paying.md, THE
# CONTRACT: "one program for the server still". The server's program is the one file that has to name the payment
# company, and it may only in its own marked part: from its line "memberships at the main site (the run paying)" to
# its line "the questions". That part answers only where PAYING is true, which it never is where the site lives
# (rule 3e, and bash tools/paying-test.sh). Every other line of that file, and every other file in public/, is
# looked through exactly as before: no page, script or style a browser is sent may hold a payment word.)
sold='checkout|stripe|paypal|pay now|add to (cart|basket)|card number'
found="$(scan -il "$sold" public 2>/dev/null | grep -v '^public/api/aj\.php$' | tr '\n' ' ')"
sed '/^\/\/ -* memberships at the main site (the run paying)$/,/^\/\/ -* the questions$/d' public/api/aj.php | grep -qiE "$sold" && found="$found public/api/aj.php (outside its part for memberships)"
[ "$(grep -c '^// -* memberships at the main site (the run paying)$' public/api/aj.php)" = "1" ] && [ "$(grep -c '^// -* the questions$' public/api/aj.php)" = "1" ] \
  || found="$found public/api/aj.php (the two lines that mark its part for memberships must be there once each)"
[ -z "$found" ] && ok "Nothing is sold where the site lives: no page, script or style holds a payment word, and the server's program names the payment company only in its one part for the main site's memberships." || say "A payment word is in: $found"

# Nobody but AJ and Clive puts words or pictures in front of other people: no server code, no forms that send.
# The one exception, with Clive's yes (8 Dec 2026): AJ's sign-in, public/api/aj.php, and the one script that talks to it, public/js/aj.js.
# Reworded on 8 Dec 2026 (the run aj-public, Clive: "Yes to all"; docs/ideas/aj-public.md): AJ, signed in, may put her own
# studio drawings in front of other people by a tap on "My timeline". It goes through those same two files, and the
# checks further down hold it to one tap in one place, to studio drawings, and to the limits agreed.
found="$(find public \( -name '*.php' -o -name '*.cgi' -o -name '*.py' -o -name '*.phtml' -o -name '*.pl' \) ! -path public/api/aj.php | tr '\n' ' ')"
[ -z "$found" ] && ok "No server code apart from AJ's sign-in." || say "Server code is in public/: $found That needs Clive's yes and the SAFE rules first."
found="$(scan -il '<form[^>]*action=|method="post"|XMLHttpRequest|sendBeacon|new WebSocket|fetch\([^)]*(POST|PUT)|method: *"(POST|PUT)"' public 2>/dev/null | grep -v '^public/js/aj\.js$' | grep -v '^public/api/aj\.php$' | tr '\n' ' ')"
[ -z "$found" ] && ok "Only the sign-in's one script talks to the server (public/js/aj.js)." || say "Something sends data away from the device in: $found That needs Clive's yes first."
# The locker, leg 2 (8 Dec 2026, Clive: "build leg 2"): the one thing a person makes that may leave their device is a
# studio drawing, to their own locker, by a tap on "My timeline". No other page or script may send one.
found="$(grep -lE 'locker\.put|lockerPut|locker-put' public/*.html public/js/*.js 2>/dev/null | grep -v -e '^public/js/aj\.js$' -e '^public/js/timeline\.js$' | tr '\n' ' ')"
[ -z "$found" ] && ok "A drawing is sent to a locker from one place only, the button on My timeline." || say "A drawing is sent to the locker from: $found Only the button on My timeline may do that."
[ "$(grep -c 'LK\.put(' public/js/timeline.js)" = "1" ] && ok "My timeline sends a drawing in one place only, inside a button's tap." || say "public/js/timeline.js must call LK.put in exactly one place (the tap on Keep a copy in my locker)."
# The locker kept up to date by itself (15 Dec 2026, Clive chose "Studio drawings"): the studio's save is the one
# other way a copy goes to a locker. Only the studio asks for it, in one place, and js/aj.js sends it only with the
# switch lockerauto on, in the first sketchbook, never for an older version.
found="$(grep -lE 'autoKeep\(' public/*.html public/js/*.js 2>/dev/null | grep -v -e '^public/js/aj\.js$' -e '^public/js/studio\.js$' | tr '\n' ' ')"
[ -z "$found" ] && [ "$(grep -c 'autoKeep(' public/js/studio.js)" = "1" ] \
  && grep -A1 '^  function akOn()' public/js/aj.js | grep -q 'QA.isOn("lockerauto") && !(QA.book && QA.book())' \
  && grep -q 'doc.snapOf || ' public/js/aj.js \
  && ok "A copy goes to a locker by itself only from the studio's save, studio drawings only, first sketchbook only." \
  || say "The locker kept up to date by itself has changed: only js/studio.js may call autoKeep, once, and js/aj.js must keep its checks (switch lockerauto, first sketchbook, no older versions). $found"
if [ -f public/api/aj.php ]; then
  grep -q '^const LOCKER_ONE = 10485760;' public/api/aj.php && grep -q '^const LOCKER_COUNT = 5000;' public/api/aj.php && grep -q '^const LOCKER_TOTAL = 10737418240;' public/api/aj.php \
    && ok "The locker's limits are as Clive agreed (15 Dec 2026): 10 MB a drawing, 5,000 drawings, 10 GB." \
    || say "The locker's limits were changed (public/api/aj.php). They are 10 MB a drawing, 5,000 drawings and 10 GB: ask Clive first."
  # Leg 3 (8 Dec 2026, Clive: "if possible start next leg", after the plan): a drawing comes back down, from a
  # sketchbook's own locker, by a tap on "Bring to this device" on the login page. One question on the server
  # hands a drawing back, it finds the folder from the sign-in and never from the question, and nothing else reads one.
  # (8 Dec 2026, the run aj-public, written in docs/ideas/aj-public.md first: the count of places that read a file
  # went from 4 to 5. The fifth is postRead, which reads the shelf's own public files and is held to the shelf's
  # folder here. It cannot reach a locker.)
  # (15 Dec 2026, her friends, Clive: "aj would be the one that decides": the count went from 5 to 6, and lockerBook()
  # from 5 to 8. The sixth reader is friendRaw, held to friend-wait/ below, and only AJ's sign-in reaches it. The
  # three new lockerBook() are friend-list, friend-ask and friend-take, each for the signed-in sketchbook's own.)
  # (16 Dec 2026, one login, Clive: "Everyones timeline is private. So every drawing starts there" and "Can we have
  # all images shown on time line but give the option to move it to scrap book or delete": the count of readers went
  # from 6 to 7 and lockerBook() from 8 to 11. The seventh reader is locker-thumb, the small picture of a drawing,
  # held below to the signed-in sketchbook's own folder by a name the code makes itself. The three new lockerBook()
  # are locker-thumb, locker-pic and locker-mark, each for the signed-in sketchbook's own and each held below.
  # A twelfth is in post-put, AJ's own sketchbook: lockerBack puts a drawing that goes on show back on her own
  # timeline if it sat in her scrapbook or bin. It only ever sets `where` to '', and reads no drawing.)
  # (21 Dec 2026, a step at a time, Clive: "Yes build legs 1 to 3", the switch `stepsend`: the count of readers went
  # from 7 to 8 and lockerBook() from 12 to 13. A drawing's file is now read in lockerWhole, with the file of steps
  # added since beside it (the eighth reader), and lockerWhole is called in ONE place, locker-get, for the
  # signed-in sketchbook's own folder. The thirteenth lockerBook() is locker-add, held further down.)
  # (24 Dec 2026, a friend suggests a timeline, Clive: "Build all three", the switch `suggest`: lockerBook() went
  # from 13 to 14. The fourteenth is friend-wish, for one of the signed-in sketchbook's own WAITING drawings, held
  # further down. It reads no drawing and no file was added to the readers.)
  # (28 Dec 2026, memberships at the main site, the run paying: the count of readers went from 8 to 11. The three
  # new ones read no drawing and no locker: the key file made by Clive's own hand (payKeys), the payment company's
  # answer where the server has no curl (payStripe), and that company's message as it arrived (payHook). Each is
  # held in rule 3e.)
  [ "$(grep -c "^    case 'locker-get':" public/api/aj.php)" = "1" ] && ! grep -qE "locker-(read|fetch|down)" public/api/aj.php public/js/*.js \
    && [ "$(grep -c "file_get_contents(" public/api/aj.php)" = "11" ] && [ "$(grep -c 'lockerBook()' public/api/aj.php)" = "14" ] \
    && [ "$(grep -c 'lockerWhole(' public/api/aj.php)" = "2" ] && grep -q '^        \$doc = lockerWhole(\$book, \$id);' public/api/aj.php \
    && grep -A3 '^function lockerStepsFile' public/api/aj.php | grep -q "return privateDir() . '/' . \$book . '/' . \$id . '.steps.php';" \
    && grep -q "^        lockerBack(lockerBook(), \$id);" public/api/aj.php && grep -A8 '^function lockerBack' public/api/aj.php | grep -q "\$index\[\$id\]\['where'\] = '';" \
    && grep -A3 '^function lockerPicFile' public/api/aj.php | grep -q "return privateDir() . '/' . \$book . '/' . \$id . '.pic.php';" \
    && [ "$(grep -c 'lockerPicFile(' public/api/aj.php)" = "4" ] && [ "$(grep -c 'lockerPicFile(\$book, \$id)' public/api/aj.php)" = "3" ] \
    && [ "$(grep -A3 -E "^    (if \(\\\$a === 'locker-thumb'\) \{|case 'locker-(pic|mark)':)" public/api/aj.php | grep -c "if (\$book === '') out(401")" = "3" ] \
    && grep -A6 "if (\$a === 'locker-thumb')" public/api/aj.php | grep -q "isset(lockerIndex(\$book)\[\$id\])" \
    && grep -A10 "^    case 'locker-pic':" public/api/aj.php | grep -q "if (!postJpeg(\$raw, 480)) out(400" \
    && grep -q '^const LOCKER_SMALL = 131072;' public/api/aj.php \
    && grep -A4 '^function postRead' public/api/aj.php | grep -q "postDir() . '/' . \$name" && ! grep -qE 'postRead\([^)]*(privateDir|locker)' public/api/aj.php \
    && ok "One question hands a locker drawing back, and only to the sketchbook signed in on that device." \
    || say "The way a drawing is read back out of a locker has changed (public/api/aj.php). It is one question, locker-get, for the signed-in sketchbook's own folder: ask Clive first."
fi
found="$(grep -lE 'locker\.get|locker-get' public/*.html public/js/*.js 2>/dev/null | grep -v -e '^public/js/aj\.js$' | tr '\n' ' ')"
[ -z "$found" ] && ok "Only the sign-in's one script asks for a drawing back from a locker." || say "A drawing is asked back from the locker in: $found Only public/js/aj.js may ask."
found="$(grep -lE 'LK\.get\(' public/*.html public/js/*.js 2>/dev/null | grep -v -e '^public/js/locker\.js$' | tr '\n' ' ')"
[ -z "$found" ] && [ "$(grep -c 'LK\.get(' public/js/locker.js)" = "1" ] && ok "A drawing comes down from a locker in one place only, the tap on Bring to this device." || say "public/js/locker.js must call LK.get in exactly one place (the tap on Bring to this device), and no other script may: $found"

# AJ chooses what is public (8 Dec 2026, the run aj-public): a drawing is put on show from one place only, a tap on
# one of AJ's switches on "My timeline", and only AJ's sign-in may. No other page or script may send one.
# (15 Dec 2026, Clive asked for "Put on my timeline" in the studio too: the studio became the second place, and a
# drawing now goes up with its pictures through QA.aj.post.publish, so PO.put became PO.publish.)
found="$(grep -lE 'post\.put|postPut|post-put|PO\.put|post\.publish|postPublish|PO\.publish|post-pic|postPics' public/*.html public/js/*.js 2>/dev/null | grep -v -e '^public/js/aj\.js$' -e '^public/js/timeline\.js$' -e '^public/js/studio\.js$' | tr '\n' ' ')"
[ -z "$found" ] && ! grep -qE 'PO\.put\(' public/js/timeline.js public/js/studio.js && ok "A drawing is put on show from two places only, AJ's taps on My timeline and in the studio." || say "A drawing is put on show from: $found Only AJ's taps on My timeline and in the studio may do that."
[ "$(grep -c 'PO\.publish(' public/js/timeline.js)" = "1" ] && [ "$(grep -c 'PO\.publish(' public/js/studio.js)" = "1" ] && ok "My timeline and the studio each put a drawing on show in one place only, inside a tap." || say "public/js/timeline.js (sendPublic) and public/js/studio.js (Put on my timeline) must each call PO.publish in exactly one place."
if [ -f public/api/aj.php ]; then
  grep -q '^const POST_ONE = 10485760;' public/api/aj.php && grep -q '^const POST_COUNT = 200;' public/api/aj.php \
    && ok "The limits on what AJ puts on show are as Clive agreed (15 Dec 2026): 10 MB a drawing, 200 public drawings." \
    || say "The limits on what AJ puts on show were changed (public/api/aj.php). They are 10 MB a drawing and 200 public drawings: ask Clive first."
  # Every question that changes what is public asks for AJ's sign-in first, and looks a drawing over with the locker's own check.
  [ "$(grep -A1 -E "^    case 'post-(put|mark|take|pic)':" public/api/aj.php | grep -c "if (!signedIn()) out(401")" = "4" ] \
    && grep -A2 "if (\$a === 'post-list')" public/api/aj.php | grep -q "if (!signedIn()) out(401" \
    && grep -A10 "^    case 'post-put':" public/api/aj.php | grep -q 'lockerDrawing(\$raw)' \
    && [ "$(grep -A1 -E "^    case '(post-line|post-facts|line-drop)':" public/api/aj.php | grep -c "if (!signedIn()) out(401")" = "3" ] \
    && [ "$(grep -A2 "^    case 'line-make':" public/api/aj.php | grep -c -E "case 'line-name':|case 'line-drop':")" = "2" ] \
    && grep -A2 "if (\$a === 'locker-names')" public/api/aj.php | grep -q "if (!signedIn()) out(401" \
    && grep -A1 "^    case 'locker-reset':" public/api/aj.php | grep -q "if (!signedIn()) out(401" \
    && grep -q '^const LINE_MAX = 10;' public/api/aj.php \
    && ok "Only AJ's sign-in can put a drawing on show, change where it shows, take it down or read her list, and only a studio drawing goes up." \
    || say "A post question in public/api/aj.php no longer asks for AJ's sign-in first, or no longer checks the drawing (lockerDrawing): ask Clive first."
  grep -q "'shelf_' . \$id . '.json'" public/api/aj.php && ! grep -qE "postDir\(\) \. '[^']*' \. \\\$(in|_GET|_POST|_REQUEST|_FILES)" public/api/aj.php \
    && ok "The server chooses the name of every file on the shelf itself." \
    || say "A file name on the shelf must be made by the server from the drawing's id (public/api/aj.php): ask Clive first."
fi

# Packed drawings and public pictures (15 Dec 2026, Clive: "Both" and the quick pictures): a packed drawing is
# unpacked a little at a time and stopped at the same limit as an unpacked one, and a public picture is a real
# JPEG of a set size (512 KB and 128 KB at most).
if [ -f public/api/aj.php ]; then
  grep -A20 '^function sentDrawing' public/api/aj.php | grep -q "if (strlen(\$raw) > \$top) out(413" && grep -A20 '^function sentDrawing' public/api/aj.php | grep -q '\$packed = sentBody(\$max)' \
    && grep -q '^const UNPACKED_MAX = 41943040;' public/api/aj.php && grep -A9 '^function unpackMax' public/api/aj.php | grep -q 'return \$n >= 536870912 ? UNPACKED_MAX : LOCKER_ONE;' && grep -A20 '^function sentDrawing' public/api/aj.php | grep -q 'lockerDrawing\|inflate_add' \
    && grep -q '^const POST_PIC = 524288;' public/api/aj.php && grep -q '^const POST_SMALL = 131072;' public/api/aj.php \
    && grep -q '^const POST_FULL = 1572864;' public/api/aj.php \
    && grep -qF "\$kinds = ['big' => ['pic', '', POST_PIC, 1200], 'small' => ['thumb', '_s', POST_SMALL, 480], 'full' => ['full', '_f', POST_FULL, 1600]];" public/api/aj.php \
    && grep -A12 "^    case 'post-pic':" public/api/aj.php | grep -q 'postJpeg(\$raw' \
    && ok "A packed drawing stops at the agreed limit when unpacked, and a public picture must be a real JPEG within its limits (800 across and 512 KB, 360 and 128 KB, and since 20 Dec 2026 the sharp one, 1600 and 1.5 MB)." \
    || say "The unpacking of a drawing or the check of a public picture changed (public/api/aj.php): ask Clive first."
fi

# Her friends (15 Dec 2026, Clive: "aj would be the one that decides if an image they make can be shown on the main
# gallery"). Only AJ's sign-in looks at, shows or turns down what a friend asked; a friend asks and takes back only
# their own, found from their sign-in; a waiting drawing is read from friend-wait/ only; a friend's drawing goes on
# the main gallery only, never AJ's own timeline; and only the tap on My timeline sends one.
# (16 Dec 2026, Clive: "we could also create a community timeline so when others submit work for public publication aj
# can choose where they show". So a friend's drawing no longer has one fixed place: AJ's yes names the public
# timeline, the Community timeline if she names none, and it always carries the friend's sketchbook name. The line
# below now holds that instead, and holds two more things: AJ's own sign-in is the sketchbook "aj", and nobody else
# can sign up with that name.)
if [ -f public/api/aj.php ]; then
  [ "$(grep -A1 -E "^    case 'friend-(get|yes|no)':" public/api/aj.php | grep -c "if (!signedIn()) out(401")" = "3" ] \
    && [ "$(grep -A2 -E "^    case 'friend-(ask|take)':" public/api/aj.php | grep -c "if (\$book === '') out(401")" = "2" ] \
    && grep -A6 "^    case 'friend-ask':" public/api/aj.php | grep -q 'lockerDrawing(\$raw)' \
    && grep -A3 '^function friendRaw' public/api/aj.php | grep -q "privateDir() . '/friend-wait/' . \$key . '.php'" \
    && grep -A46 "^    case 'friend-yes':" public/api/aj.php | grep -q "'on' => lineOn(\$ln), 'by' => \$c\['name'\]\]" \
    && grep -A22 "^    case 'friend-yes':" public/api/aj.php | grep -q "\$ln = isset(\$in\['line'\]) ? lineId(\$in\['line'\]) : 'community';" \
    && grep -A1 "^function lockerOwner" public/api/aj.php -A8 | grep -q "isset(\$all\[AJ_KEY\]) ? (string) \$all\[AJ_KEY\]\['name'\] : 'AJ'" \
    && grep -q "if (isset(\$all\[\$k\]) || \$k === AJ_KEY) out(409, \['error' => 'taken'\]);" public/api/aj.php \
    && grep -q "^const FRIEND_WAIT = 20;" public/api/aj.php && grep -q "^const FRIEND_ALL = 200;" public/api/aj.php \
    && ok "Only AJ decides what a friend's drawing does; a friend reaches only their own; AJ chooses the public timeline, Community if she names none." \
    || say "A friend question in public/api/aj.php changed who may ask it, where it reads, or where a drawing shows: ask Clive first."
fi
# A friend suggests a timeline (24 Dec 2026, Clive: "they can also suggest a new timeline when they submit their pic
# and if [AJ] approves she can agree that it gets made or assign it to an existing timeline. If they suggest one
# they get a note at the top eg portrait Gallery suggested by.."; switch suggest; a SAFE part). A wish is words a
# friend typed, so: it is only ever about one of their own WAITING drawings, found from their sign-in; it can never
# name Main; it is told to AJ's sign-in and back to its own sketchbook and to nobody else; and it makes nothing.
# Only AJ's yes makes the timeline, only where that friend suggested one, and the 10 timelines stay 10. Only that
# yes writes "suggested by" on a timeline, and only AJ's sign-in takes it off.
if [ -f public/api/aj.php ]; then
  grep -A2 "^    case 'friend-wish':" public/api/aj.php | grep -q "if (\$book === '') out(401" \
    && grep -A8 "^    case 'friend-wish':" public/api/aj.php | grep -q "\$key = friendKey(\$book, \$id);" \
    && grep -A8 "^    case 'friend-wish':" public/api/aj.php | grep -q "if (!isset(\$index\[\$key\])) out(404" \
    && grep -A18 "^    case 'friend-wish':" public/api/aj.php | grep -q "if (\$ln === '' || \$ln === 'main' || !isset(lineList()\[\$ln\])) out(400" \
    && grep -A14 "^    case 'friend-wish':" public/api/aj.php | grep -q "\$name = lineName(\$in\['name'\]);" \
    && grep -A36 "^    case 'friend-yes':" public/api/aj.php | grep -q "if (!isset(friendWish(\$c, \$lines)\['name'\])) out(400, \['error' => 'wish'\]);" \
    && grep -A36 "^    case 'friend-yes':" public/api/aj.php | grep -q "if (count(\$lines) >= LINE_MAX) out(409, \['error' => 'lines-full'" \
    && [ "$(grep -c 'lineBy() + \[' public/api/aj.php)" = "1" ] && grep -A38 "^    case 'friend-yes':" public/api/aj.php | grep -q "\$lby = lineBy() + \[\$ln => \$c\['name'\]\];" \
    && [ "$(grep -c "'wish' =>" public/api/aj.php)" = "1" ] && grep -A8 '^function friendWaitCards' public/api/aj.php | grep -q "\['wish' => \$w\]" && [ "$(grep -c "\['wish'\] = " public/api/aj.php)" = "1" ] \
    && grep -q '^const LINE_MAX = 10;' public/api/aj.php && grep -q '^const LINE_NAME = 30;' public/api/aj.php \
    && ok "A friend's wish is about their own waiting drawing only, never Main, told only to AJ, and makes nothing; only AJ's yes makes a suggested timeline and writes suggested by; 10 timelines stay 10." \
    || say "A friend suggests a timeline (public/api/aj.php): friend-wish, the make in friend-yes, or who writes suggested by on a timeline changed. Ask Clive first, then run bash tools/locker-test.sh."
fi
found="$(grep -lE 'friend-wish|friend\.wish|FR\.wish|lineUnby' public/*.html public/js/*.js 2>/dev/null | grep -v -e '^public/js/aj\.js$' -e '^public/js/timeline\.js$' -e '^public/js/signin\.js$' | tr '\n' ' ')"
[ -z "$found" ] && [ "$(grep -c 'FR\.wish(' public/js/timeline.js)" = "1" ] && ! grep -q 'FR\.wish\|friend-wish' public/js/signin.js && ! grep -q 'lineUnby' public/js/timeline.js \
  && grep -q 'var SUGGEST = LINES && QA.isOn("suggest");' public/js/timeline.js && grep -q '^    suggest: true' public/js/core.js \
  && ok "A friend's wish is sent from one place only, after the tap Send to AJ on My timeline; only AJ's page takes suggested by off (switch suggest)." \
  || say "A friend's wish is sent from: $found Only public/js/timeline.js may (FR.wish once, behind the switch suggest), and only public/js/signin.js may take suggested by off."

found="$(grep -lE 'friend-ask|friend\.ask|FR\.ask|post\.pics|PO\.pics' public/*.html public/js/*.js 2>/dev/null | grep -v -e '^public/js/aj\.js$' -e '^public/js/timeline\.js$' | tr '\n' ' ')"
[ -z "$found" ] && [ "$(grep -c 'FR\.ask(' public/js/timeline.js)" = "1" ] && [ "$(grep -c 'PO\.pics(' public/js/timeline.js)" = "1" ] \
  && ok "A friend's drawing is sent to AJ from one tap only, and gets its pictures from AJ's yes only." \
  || say "A friend's drawing is sent, or given pictures, from: $found Only the taps on My timeline may (FR.ask and PO.pics once each)."

# AJ's invite words (15 Dec 2026, Clive: "Can aj have a screen so she can see which words have been given with a note
# and if they have been claimed and have it so she can cancel them if logged in"). Only AJ's sign-in lists, makes or
# cancels one. The server makes the word and tells it once, in the answer that makes it; it is kept only scrambled,
# and never on the device. Only an OPEN word signs up. A used or cancelled word loses its scrambled copy but keeps its
# line: nothing in the list is ever removed. The limits on wrong invite words are as they were (5, then 15 minutes).
if [ -f public/api/aj.php ]; then
  [ "$(grep -A1 -E "^    case 'invite(-make|-cancel)?':" public/api/aj.php | grep -c "if (!signedIn()) out(401")" = "3" ] \
    && grep -A2 "if (\$a === 'invite-list')" public/api/aj.php | grep -q "if (!signedIn()) out(401" \
    && [ "$(grep -c "'word' => " public/api/aj.php)" = "1" ] && grep -q "out(200, \['ok' => true, 'word' => \$word, " public/api/aj.php \
    && grep -A14 "^    case 'invite-make':" public/api/aj.php | grep -q "'hash' => password_hash(\$word, PASSWORD_DEFAULT)" \
    && ! grep -A14 '^function inviteBox' public/api/aj.php | grep -q "'hash'" \
    && [ "$(grep -c 'unset($list\[' public/api/aj.php)" = "3" ] && [ "$(grep -c "unset(\$list\[\$[a-z]*\]\['hash'\]);" public/api/aj.php)" = "3" ] && ! grep -q 'array_splice($list' public/api/aj.php \
    && grep -q "if (\$e\['state'\] === 'open' && password_verify(\$word, " public/api/aj.php \
    && grep -A3 "^    case 'locker-join':" public/api/aj.php | grep -q '\$tries = inviteTries();' && grep -A3 "^    case 'locker-join':" public/api/aj.php | grep -q '\$wait = pausedFor(\$tries);' \
    && grep -q '^const MAX_TRIES = 5; ' public/api/aj.php && grep -q '^const PAUSE = 900; ' public/api/aj.php \
    && grep -q '^const INVITE_OPEN = 10; ' public/api/aj.php && grep -q '^const INVITE_LIST = 200; ' public/api/aj.php && grep -q '^const NOTE_MAX = 40; ' public/api/aj.php \
    && ok "Only AJ's sign-in sees, makes or cancels invite words; a word is told once and kept scrambled; only an open one signs up; nothing is removed from the list." \
    || say "AJ's invite words changed (public/api/aj.php): who may ask, how a word is kept, which words can sign up, the list's limits or the wrong-word limits. Ask Clive first."
fi
found="$(grep -lE 'invite-(list|make|cancel)|makeInvite|cancelInvite|locker\.invites|LK\.invites' public/*.html public/js/*.js 2>/dev/null | grep -v -e '^public/js/aj\.js$' -e '^public/js/signin\.js$' | tr '\n' ' ')"
[ -z "$found" ] && ! grep -qE 'localStorage|sessionStorage|indexedDB' public/js/signin.js && grep -q '^    invites: true' public/js/core.js \
  && ok "Only AJ's sign-in page asks about invite words, keeps no word on the device, and sits behind the switch invites." \
  || say "Invite words are asked about from: $found (or js/signin.js keeps something on the device, or the switch invites is missing). Only AJ's sign-in page may."

# The invitation (24 Dec 2026, Clive: "could we have the invite link copy the sign up address secret words and an
# invitation of what they are joining"; switch invitecard). It is words made on AJ's page from the one answer that
# tells a word, kept nowhere, and the server is not asked anything new. Its link ends #join= and the word: the part
# after # never reaches a server, only the sign-up page reads it, once, and takes it out of the address bar.
found="$(grep -lE '#join|location\.hash' public/*.html public/js/*.js 2>/dev/null | grep -v -e '^public/js/signin\.js$' -e '^public/js/locker\.js$' | tr '\n' ' ')"
[ -z "$found" ] && [ "$(grep -c 'invitation(r\.word)' public/js/signin.js)" = "1" ] && [ "$(grep -c 'location\.hash' public/js/locker.js)" = "1" ] \
  && ! grep -q 'location\.hash' public/js/signin.js && ! grep -qE 'localStorage|sessionStorage|indexedDB' public/js/locker.js \
  && grep -A6 'exec(location.hash)' public/js/locker.js | grep -q 'history.replaceState(null, "", location.pathname + location.search)' \
  && grep -q 'QA.isOn("invitecard") && /^#join' public/js/locker.js && grep -q '^    invitecard: true' public/js/core.js \
  && ok "The invitation is made on AJ's page only, from the one answer that tells a word; its link's word is read once by the sign-up page, taken out of the address bar and kept nowhere (switch invitecard)." \
  || say "The invitation changed: $found only public/js/signin.js may make it (once, from the answer that tells the word) and only public/js/locker.js may read #join, once, clearing the address bar, behind the switch invitecard, keeping nothing."

# Layers moved by dragging (24 Dec 2026, Clive: "Could we have it so layers can be ordered by dragging them up and
# down?"; switch layerdrag). The move is ONE new kind of step, "order", written at the top of the engine: an
# addition, so a drawing without it draws as before. No layer is drawn again by it or by its Undo, the quick
# opening knows it, and the studio keeps it in one place only. The server's program was not touched for it.
grep -q '{k:"order", ids:\[layer ids, the bottom one first\]}' public/js/engine.js \
  && grep -A2 '^      case "order":' public/js/engine.js | grep -q 'this._reorder(op.ids);' \
  && grep -q 'else if (o.k === "order") this._unorder();' public/js/engine.js \
  && grep -q 'if (op.k === "order") { ids = ordered(ids, op.ids); continue; }' public/js/engine.js \
  && [ "$(grep -c 'k: "order"' public/js/studio.js)" = "1" ] && grep -q 'var DRAG = QA.isOn("layerdrag")' public/js/studio.js \
  && grep -q '^    layerdrag: true' public/js/core.js && ! grep -q "'order'" public/api/aj.php \
  && [ -f tools/tests/order.js ] && [ -f tools/tests/layerdrag.js ] \
  && ok "Layers are moved by one step, order: written in the format, done and undone with no layer drawn again, known to the quick opening, kept by the studio in one place (switch layerdrag)." \
  || say "The step order changed (public/js/engine.js, public/js/studio.js): it must stay in the format notes, in _do, in Undo (_unorder), in adopt, and be kept by the studio in one place behind the switch layerdrag. Run node tools/tests/order.js and node tools/tests/same.js."

# The server writes these itself. In the project they would overwrite AJ's hidden pieces, or worse, her password.
found="$(find public/api \( -name 'hidden.json' -o -path 'public/api/private*' -o -name 'invite*.php' -o -name 'locker*.php' -o -name 'locker-book*' -o -path 'public/api/friend-*' -o -name 'password.php' -o -name 'signins.php' \) 2>/dev/null | tr '\n' ' ')"
[ -z "$found" ] && ok "The server's own sign-in files are not in the project." || say "These belong to the server only and must not be in the project: $found"
if [ -f public/api/aj.php ]; then
  if command -v php >/dev/null 2>&1; then
    php -l public/api/aj.php >/dev/null 2>&1 && ok "The sign-in code is well formed." || say "public/api/aj.php has a mistake in it (php -l)."
  elif [ -n "${CI:-}" ]; then
    say "php is missing on GitHub's computer, so the sign-in code could not be checked."
  else
    echo "WAIT  php is not on this computer, so the sign-in code was not checked here. GitHub checks it."
  fi
  [ -f public/api/.htaccess ] && grep -q 'Require all denied' public/api/.htaccess && ok "The api/ folder is shut apart from the sign-in and the hidden list." || say "public/api/.htaccess must shut the api/ folder (Require all denied)."
fi

# The shelf (docs/DOOR.md): what AJ posts will be kept in shelf/ on the server and never in the project, or an
# upload would overwrite her work with an old copy. The project holds the folder's rule and nothing else.
found="$(find public/shelf -type f ! -path public/shelf/.htaccess 2>/dev/null | tr '
' ' ')"
[ -z "$found" ] && ok "Nothing on the shelf is in the project." || say "These belong to the server only and must not be in the project: $found"
if [ -d public/shelf ]; then
  grep -q 'Require all denied' public/shelf/.htaccess 2>/dev/null && ok "The shelf hands out lists, pieces and small pictures only." || say "public/shelf/.htaccess must shut the shelf to everything but its lists, pieces and small pictures (Require all denied)."
fi
found="$(find public/art public/paper -type f -iname 'shelf_*' 2>/dev/null | tr '
' ' ')"
[ -z "$found" ] && ok "No piece in the project has a name kept for the shelf." || say "A name that starts shelf_ is kept for the shelf on the server: $found"

# One login (16 Dec 2026, Clive: "Everyones timeline is private. So every drawing starts there."; "Yes to both, start
# the relay but do not lose the picture of the dog please.. or the heart or the apple.."). The page side of it:
# each part behind its own switch; one sign-in page; drawings already on a device go to the server only on a tap;
# on a device two people use, one sketchbook's drawings are never shown to, or saved into, another, and pressing
# Sign out puts a sketchbook's drawings out of sight there; a new password is typed and sent, never kept.
grep -q '^    onelogin: true' public/js/core.js && grep -q '^    lines: true' public/js/core.js && grep -q '^    names: true' public/js/core.js && grep -q '^    backup: true' public/js/core.js \
  && ok "One login, the public timelines, the login names and the backups each have their own switch." \
  || say "public/js/core.js must keep the switches onelogin, lines, names and backup, one for each part of one login."
grep -q 'if (ONE && name === "paneIn") { location.replace("locker.html"); return; }' public/js/signin.js \
  && grep -q 'name.toLowerCase() === "aj"' public/js/locker.js \
  && ok "There is one sign-in page: AJ's page sends a signed-out AJ to it, and it knows the name AJ." \
  || say "One sign-in page: public/js/signin.js must send its sign-in to locker.html under the switch onelogin, and public/js/locker.js must take the name AJ."
[ "$(grep -c 'LK\.keepMany(' public/js/timeline.js)" = "1" ] && grep -q '\$("saveAll").onclick = function () { LK.keepMany(ids); refresh(); };' public/js/timeline.js \
  && ok "Drawings already on a device go to the server only when Save them now is tapped." \
  || say "public/js/timeline.js must call LK.keepMany in exactly one place, inside the tap on Save them now."
grep -q 'if (ONE() && who && own && own !== who) return Promise.resolve({ ok: false, status: 409, error: "other" });' public/js/aj.js \
  && grep -q 'signOut: function () { return ask("signout").then(whoOut); },' public/js/aj.js \
  && grep -q 'signOut: function () { return ask("locker-out").then(whoOut); },' public/js/aj.js \
  && grep -q 'signOut: function () { return ask("acct-out").then(whoOut); },' public/js/aj.js \
  && grep -q 'return !o || typeof o !== "string" || o === who;' public/js/core.js \
  && ok "On a shared device one sketchbook's drawings are not shown to or saved into another, and Sign out puts them out of sight." \
  || say "The shared-device rule: lockerPut in public/js/aj.js refuses another sketchbook's drawing, both sign-outs go through whoOut, and QA.store.list in public/js/core.js leaves out another sketchbook's drawings."
[ "$(grep -c 'LK\.reset(' public/js/signin.js)" = "1" ] && ! grep -q 'Storage' public/js/signin.js && grep -q 'a.value = b.value = "";' public/js/signin.js \
  && ok "A new password AJ sets for a friend is sent once and kept nowhere on the page." \
  || say "public/js/signin.js must call LK.reset in one place, clear both boxes after, and keep nothing in the browser's storage."
# The backups (the switch `backup`; Clive: "How do we stop people losing work?"): the file is made on a tap, in the
# browser, and opening one never replaces a piece without first keeping what was there as an older version.
[ "$(grep -c 'dl.addEventListener("click", download);' public/js/timeline.js)" = "1" ] && [ "$(grep -c 'download()' public/js/timeline.js)" = "2" ] \
  && [ "$(grep -c 'if (want === "get") download();' public/js/timeline.js)" = "1" ] \
  && grep -q 'var wanted = QA.isOn("menu") ? new URLSearchParams(location.search).get("backup") || "" : "";' public/js/timeline.js \
  && grep -q 'var want = wanted; wanted = "";' public/js/timeline.js \
  && grep -q 'return (have ? QA.store.snapshot(d.id) : Promise.resolve()).then(function () {' public/js/timeline.js \
  && grep -q 'return (have ? PP.store.snapshot(p.id) : Promise.resolve()).then(function () { return PP.store.save(p); })' public/js/timeline.js \
  && grep -q "if (have && (d.updated || 0) <= (have.updated || 0)) { same++; return; }" public/js/timeline.js \
  && ok "A backup file is made only on a tap, and opening one keeps what was here before bringing in a newer piece." \
  || say "The backups in public/js/timeline.js: download() runs from the one button, and once from the menu's own row (switch menu), and nowhere else; and open() must keep an older version (snapshot) before it saves a newer piece, and leave a piece that is not newer."
grep -q 'var FEED = QA.isOn("onelogin") && QA.isOn("lines") ? "line:main" : "feed";' public/js/home.js \
  && ok "The front page shows the Main timeline." || say "public/js/home.js must show the Main timeline (line:main) under the switches onelogin and lines."

# The front page in one frame, and the menu (16 Dec 2026, Clive: "tidy the front page to have the timeline images
# scroll vertically at the side of the drawing image, but have it that if someone clicks one of them it changes the
# image being drawn", "all visible on the screen without scroll even on a mobile", "If signed in you should not see
# sign in button any more and instead of settings could we have a drop down menu with settings sign out time line
# and scap book and recycle bin.. and download all editable pics For signed out users.. and load a editable pic
# file.."). Since then the backup's download() may also start from the menu's row "Download all my drawings", once
# per arrival (the check above holds that to one place). Each part has its own switch.
grep -q '^    frame: true,' public/js/core.js && grep -q '^    along: true,' public/js/core.js && grep -q '^    menu: true,' public/js/core.js \
  && ok "The switches frame, along and menu are in QA.SWITCHES." || say "public/js/core.js must keep the switches frame, along and menu in QA.SWITCHES."
grep -q '<main class="wrap fr" id="main">' public/index.html && grep -q 'id="frStrip"' public/index.html \
  && grep -q 'var FRAME = QA.isOn("frame"), ALONG = FRAME && QA.isOn("along");' public/js/home.js \
  && grep -q 'mainEl.classList.remove("fr");' public/js/home.js \
  && grep -q 'b.addEventListener("click", function () { var at = pieces.indexOf(piece); if (at >= 0) playHero(at, "tap"); });' public/js/home.js \
  && grep -q 'box.style.setProperty("--fr-h", Math.max(130, Math.min(640, h)) + "px");' public/js/home.js \
  && ok "The front page: the frame fits the screen, a tap on a side picture changes the drawing, and the old page comes back with the switch off." \
  || say "public/index.html and public/js/home.js must keep the frame (switch frame): fitted to the screen, a tap on a side picture plays that drawing, and the old layout with the switch off."
# The menu shows a name only to the person who is signed in, links only to this site's own pages, signs out through
# the two sign-outs that already exist, and offers the two backup rows only to a visitor who is not signed in.
grep -q 'function MENU() { return ONE() && QA.isOn("menu"); }' public/js/aj.js \
  && grep -q 'if (!MENU() || !sum || menuDone) return;' public/js/aj.js \
  && grep -q 'sum.textContent = inn ? "Hi " + m.name : "Menu";' public/js/aj.js \
  && grep -q 'if (!inn && QA.isOn("backup")) {' public/js/aj.js \
  && grep -q '(m.aj ? QA.aj.signOut() : ACCT ? QA.aj.acct.signOut() : QA.aj.locker.signOut()).then(function (r) {' public/js/aj.js \
  && [ "$(grep -c 'ask("acct-out")' public/js/aj.js)" = "1" ] \
  && [ "$(grep -c 'ask("signout")' public/js/aj.js)" = "1" ] && [ "$(grep -c 'lockerAsk("signout")\|lockerAsk("out")\|"locker-out"' public/js/aj.js)" -le "1" ] \
  && [ "$(grep -c 'row("http\|row("//' public/js/aj.js)" = "0" ] \
  && ok "The menu (switch menu): a name only for who is signed in, this site's pages only, the same sign-outs (AJ's, a sketchbook's, and an account's at the main site), backup rows only when not signed in." \
  || say "public/js/aj.js: the menu must stay behind MENU(), show a name only when signed in, link only to this site's pages, sign out through QA.aj.signOut, QA.aj.locker.signOut or (at the main site) QA.aj.acct.signOut, and offer the backup rows only when not signed in."
grep -q 'if (ONE()) { button.hidden = !on || MENU(); if (lkBtn) lkBtn.hidden = on; }' public/js/aj.js && grep -q 'if (MENU()) b.hidden = true;' public/js/aj.js \
  && ok "Signed in, the Sign in button is not shown (switch menu)." || say "public/js/aj.js: with the switch menu on, the Sign in button must not show for someone who is signed in."

# Step pictures (16 Dec 2026, Clive: "see the steps for the dog takes 10 seconds to load ... can you fix?"; the
# switch stepquick): drawn a little at a time, and only pictures of a drawing that is already public are kept on
# the device, under a mark that changes when the drawing or its cuts change.
grep -q '^    stepquick: true,' public/js/core.js && grep -q 'while (i < log.length && Date.now() - t < 24) {' public/js/steps.js \
  && grep -q 'var key = src.kind === "art" && QA.pics ? "steps:" + QA.pieceUrl("art", src.ref) : "";' public/js/lesson.js \
  && grep -q 'if (!rec || rec.tag !== mark || !Array.isArray(rec.pics) || rec.pics.length !== steps.length) { drawThem(); return; }' public/js/lesson.js \
  && ok "Step pictures are drawn in short turns, and kept on the device only for a public drawing that has not changed (switch stepquick)." \
  || say "public/js/steps.js and public/js/lesson.js must keep the quick step pictures (switch stepquick): short turns, kept only for a public drawing, drawn afresh when the drawing or its cuts change."

# The ghost's strength and a slower front page (16 Dec 2026, Clive: "can we have a slider to set the opacity of the
# draw along lines and on the front page reduce the speed of drawing by 40%"; the switches ghostfade and heroslow).
grep -q '^    ghostfade: true,' public/js/core.js && grep -q '^    heroslow: true,' public/js/core.js \
  && grep -q 'id="ghostFade" type="range" min="10" max="100"' public/studio.html \
  && grep -q '#ghost { pointer-events: none; opacity: var(--ghost-o, .6); }' public/css/site.css \
  && grep -q 'tl.totalSkip / 38000 \* (QA.isOn("heroslow") ? 0.6 : 1)' public/js/home.js \
  && grep -qF 'speed: limit ? Math.max(1, tl.totalSkip / HERO_MS)' public/js/home.js \
  && grep -qF 'var heroAsk = 0, HERO_MS = 28000, HERO_MAX = 30000;' public/js/home.js \
  && grep -qF 'if (gone >= HERO_MAX && piece.pic) { stopped = true; pl.pause();' public/js/home.js \
  && ok "The ghost's strength has a slider that can never hide it altogether, and the front page draws 40% slower, in 30 seconds at most (switch hero30)." \
  || say "The ghost slider (public/studio.html, 10 to 100, switch ghostfade) or the front page's slower drawing (public/js/home.js, switch heroslow) has changed."

# My timeline stays still (19 Dec 2026, Clive: "when we go to delete something it does not always seem to delete it.
# It just highlights the button and sits there"). The list is rebuilt in the background only when something it shows
# has changed, never under a finger or a button at work; Delete, Move and Duplicate go through work(), which says
# what it is doing and cannot stay stuck; and a drawing brought down from the server is not drawn again in one go.
grep -q '^    calm: true' public/js/core.js \
  && grep -q 'if (sigNow() !== shownSig) { quietRefresh(); return; }' public/js/timeline.js \
  && [ "$(grep -c '      work(b, ' public/js/timeline.js)" = "3" ] \
  && grep -q 'return !!\$("timeline").querySelector("\[data-hold\], .btn.danger, button:disabled, select:disabled");' public/js/timeline.js \
  && grep -q 'var thumb = calm && pic ? Promise.resolve(pic) : calm && QA.Painting ? inTurns()' public/js/aj.js \
  && grep -q 'going: akGoing, drop: akDrop,' public/js/aj.js \
  && [ "$(grep -c 'QA.idbAgain(' public/js/core.js public/js/paper.js | awk -F: '{s+=$2} END {print s}')" = "6" ] \
  && ok "My timeline stays still: no rebuild every 5 seconds, buttons that say what they are doing and never stay stuck, a drawing brought down without freezing the page (switch calm)." \
  || say "My timeline's steadiness has changed (public/js/timeline.js: work, holding, sigNow; public/js/aj.js: keepHere, akGoing, akDrop; public/js/core.js: QA.idbAgain; the switch calm)."

# Delete does not wait, and the bin is light (21 Dec 2026, the switch binquick; Clive: "on her timeline delete seems
# to get stuck on big images"). Two things were found, each made to happen in a test browser: Delete tapped while
# that drawing's copy was going up waited for the whole upload (and gave up after 45 seconds on a big one); and My
# timeline read every drawing in the device's recycle bin whole each time it was shown, just to count them. Now the
# copy is cut short (akStop: it only stops a sending, it sends nothing) and the bin is counted from small cards kept
# in a store of their own. The pieces in the bin are kept exactly as before. (That store is the fifth use of
# QA.idbAgain counted just above.)
grep -q '^    binquick: true,' public/js/core.js \
  && grep -qF 'function akStop(id) {' public/js/aj.js \
  && grep -qF 'stop: akStop,' public/js/aj.js \
  && grep -qF 'if (akNow === id && akCut) { try { akCut.abort(); } catch (e) {} }' public/js/aj.js \
  && grep -qF 'if (where === "bin" && QA.isOn("binquick") && LK.stop) {' public/js/timeline.js \
  && grep -qF 'function binLate(id) {' public/js/timeline.js \
  && grep -qF 'indexedDB.open(QA.bookKey("qriousart-bincards"), 1)' public/js/core.js \
  && grep -qF 'return cardsOn() ? binCards().then(null, whole) : whole();' public/js/core.js \
  && grep -qF 'return binTx("readwrite", function (s) { s.put(item); }).then(function () {' public/js/core.js \
  && ok "Delete does not wait for a copy that is going up, and the recycle bin is counted from small cards, never by reading every piece in it (switch binquick); a piece goes into the bin whole before it leaves its store, as before." \
  || say "Delete or the recycle bin has changed (public/js/aj.js: akStop; public/js/timeline.js: moveTo, binLate; public/js/core.js: QA.bin, binCards; the switch binquick). A piece must be in the bin whole before it leaves its store."

# Edit picture, and Edit as a new copy (20 Dec 2026, Clive: "can we just have edit picture as well as edit as a new
# copy"). Edit picture opens the piece as it is, with no older version written first; Edit as a new copy opens a copy.
# A drawing that comes down from the server over one on the device still keeps that one first (js/aj.js).
grep -q '^    editcopy: true' public/js/core.js \
  && grep -A3 '^    if (EDIT2) {$' public/js/timeline.js | grep -q 'location.href = editHref(e.kind, e.local);' \
  && [ "$(grep -c 'copyEditBtn(e)' public/js/timeline.js)" = "4" ] \
  && grep -q 'return (had ? QA.store.snapshot(d.id) : Promise.resolve()).then(function () { return QA.store.save(d, card); });' public/js/aj.js \
  && grep -q 'if (ev.persisted) { opening = false; refresh(); }' public/js/timeline.js \
  && ok "My timeline has Edit picture (opens at once, no older version kept first) and Edit as a new copy (switch editcopy); a drawing from the server still never replaces one on the device without keeping it." \
  || say "Edit on My timeline has changed (public/js/timeline.js: goEdit, copyEditBtn, the switch editcopy), or a drawing from the server no longer keeps the one on the device first (public/js/aj.js keepHere)."

# More brushes and blending with settings (20 Dec 2026, Clive: "add charcoal dry and neon and paint affect brushes
# to the art pad. Could we also improve the blend options ... some settings like hardness and opacity"; switches
# brushes and blendset; docs/ideas/brushes.md). The eight brushes are in the engine whatever the switches say, so a
# drawing made with them always replays. A blend stroke with none of bs, bh, bk is rubbed exactly as it always was:
# the old lines of the rub are still there, word for word.
grep -q '^    brushes: true' public/js/core.js \
  && grep -q '^    blendset: true' public/js/core.js \
  && [ "$(grep -cE '^    (charcoal|chalk|crayon|marker|airbrush|drybrush|splatter|neon): \{ name: ' public/js/engine.js)" = "8" ] \
  && grep -qF 'var so = this.bs ? Math.min(0.98, (0.06 + 0.9 * this.bs) * (0.55 + 0.45 * pr)) : 0.3 + 0.5 * pr;' public/js/engine.js \
  && grep -qF 'var sm = this.bs ? Math.min(0.985, (0.25 + 0.74 * this.bs) * (0.85 + 0.15 * pr)) : 0.62 + 0.33 * pr;' public/js/engine.js \
  && grep -qF 'this.mask = typeof op.bh === "number" ? hardMask(op.bh) : softMask();' public/js/engine.js \
  && grep -qF '      ctx.drawImage(mask, 0, 0, 64, 64, x - r, y - r, d, d);' public/js/engine.js \
  && grep -qF 'if (BLENDSET && BSET[tool]) { op.bs = BSET[tool].s; op.bh = BSET[tool].h; if (BSET[tool].k) op.bk = 1; }' public/js/studio.js \
  && grep -qF 'id="brushBtn" data-switch="brushes"' public/studio.html \
  && grep -qF 'id="blendSet" data-switch="blendset"' public/studio.html \
  && ok "The studio has the Brushes tray (eight brushes, switch brushes) and Strength, Hardness and Keep edges for the blend tools (switch blendset); a blend stroke with no settings is rubbed as it always was." \
  || say "The brushes or the blend settings have changed (public/js/engine.js: QA.TOOLS, Stroker.rub and stamp; public/js/studio.js; public/studio.html; the switches brushes and blendset). An old blend stroke must still be rubbed exactly as before."

# The handy tools (20 Dec 2026, Clive: "Run the handy tools relay please"; switches strength, drip, layerplus,
# inside, pick, taps; docs/ideas/handy.md). The engine knows the new things whatever the switches say, so a drawing
# that has them always replays. A stroke with no "a" is laid at the tool's own strength and one with no "in" goes
# everywhere, as always. A copied layer's first picture can always be made again from the steps. Picking a colour
# and the finger taps write nothing into a drawing but an ordinary undo or redo.
grep -q '^    strength: true' public/js/core.js \
  && grep -q '^    drip: true' public/js/core.js \
  && grep -q '^    layerplus: true' public/js/core.js \
  && grep -q '^    inside: true' public/js/core.js \
  && grep -q '^    pick: true' public/js/core.js \
  && grep -q '^    taps: true' public/js/core.js \
  && grep -qF 'function laidAlpha(op, T) { return typeof op.a === "number" && op.a >= 1 && op.a < 100 ? T.alpha * op.a / 100 : T.alpha; }' public/js/engine.js \
  && grep -qE '^    drip: \{ name: "Drip", ' public/js/engine.js \
  && grep -qF 'x.globalAlpha = al; x.globalCompositeOperation = inside ? "source-atop" : T.blend;' public/js/engine.js \
  && grep -qF 'if (!this.layer(op.id)) this._addLayer(op.id, typeof op.from === "number" ? this.layer(op.from) : null);' public/js/engine.js \
  && grep -qF 'if (born && born.from && this._derive(layer, born.from, born.at)) this._keepBase(layer);' public/js/engine.js \
  && [ "$(grep -c 'this.fade\[op.id\] = Number(op.a);' public/js/engine.js)" = "1" ] \
  && grep -qF 'else if (op.k === "fade") fade[op.id] = Number(op.a);' public/js/engine.js \
  && grep -qF 'else if (op.k === "vis" || op.k === "fade") keep[i] = true;' public/js/slim.js \
  && grep -qF 'if (STRENGTH && strengthOf(tool) < 100) op.a = strengthOf(tool);' public/js/studio.js \
  && grep -qF 'if (take && c) { setColour(c); QA.toast("Colour picked up."); }' public/js/studio.js \
  && grep -qF 'if (T.n === 2) undo(); else redo();' public/js/studio.js \
  && grep -qF 'id="strengthSet" data-switch="strength"' public/studio.html \
  && grep -qF 'id="dupLayer" type="button" data-switch="layerplus"' public/studio.html \
  && grep -qF 'for="layerLock" data-switch="inside"' public/studio.html \
  && grep -qF 'id="dropBtn" type="button" data-switch="pick"' public/studio.html \
  && ok "The studio has the handy tools (brush Strength, the Drip brush, a layer's Strength and Copy, Colour inside only, Pick up, finger taps for Undo and Redo), each behind its switch; strokes and steps without them are done as they always were." \
  || say "The handy tools have changed (public/js/engine.js: laidAlpha, _commit, _addLayer, _derive, the step fade; public/js/studio.js; public/studio.html; public/js/slim.js; the switches strength, drip, layerplus, inside, pick, taps). A stroke with no a and no in must still be laid exactly as before."

# Quicker opening (20 Dec 2026, Clive: "it always seems to load with the stroke count ... I think we need to do the
# small fixes"; switches catchup and standing). Kept layer pictures of an earlier moment of the same drawing are
# used and the steps since are done; a drawing with a deleted layer can use its kept pictures; and when a drawing
# must be drawn again, only the steps left standing are drawn. The picture is the same to the dot each way, and
# with the switches off every step is done in turn as before.
grep -q '^    catchup: true' public/js/core.js \
  && grep -q '^    standing: true' public/js/core.js \
  && grep -qF 'Painting.prototype.standing = function (log) {' public/js/engine.js \
  && grep -qF 'Painting.prototype.lay = function (op) { this._do(op); this._chg = "all"; };' public/js/engine.js \
  && grep -qF 'for (i = 0; i < doc.log.length; i++) P.apply(doc.log[i]);' public/js/engine.js \
  && grep -qF 'if (op.k === "layer+" && gone[op.id]) return false;' public/js/engine.js \
  && grep -qF 'else if (QA.isOn("catchup") && pics.n > 0 && pics.n < d.log.length && pics.sig === logSig(d, pics.n) && P.adopt(d.log.slice(0, pics.n), pics)) from = pics.n;' public/js/studio.js \
  && grep -qF 'var todo = from ? d.log.slice(from) : QA.isOn("standing") ? P.standing(d.log) : d.log;' public/js/studio.js \
  && ok "Opening is quicker (switches catchup, standing): older kept pictures are used and caught up, a deleted layer no longer stops quick open, and a drawing drawn again draws only the steps left standing; switched off, every step is done in turn as before." \
  || say "Quicker opening has changed (public/js/engine.js: standing, lay, adopt, QA.renderFinal; public/js/studio.js: showLevel; the switches catchup and standing). The picture must be the same to the dot whichever way a drawing is opened."

# Shaping a layer (20 Dec 2026, docs/ideas/shape.md; Clive: "the merge down and move resize turn and flip a then warp
# as a one stop relay"). Three steps added to the format, each undone like a stroke, each behind a switch; a drawing
# with none of them is drawn exactly as before. Nothing is sent anywhere.
grep -q '^    merge: true,' public/js/core.js && grep -q '^    shape: true,' public/js/core.js && grep -q '^    warp: true' public/js/core.js \
  && grep -qF 'case "merge":' public/js/engine.js && grep -qF 'case "shape":' public/js/engine.js \
  && grep -qF 'function onLayer(o) { return o.k === "s" || o.k === "clear" || o.k === "shape" || o.k === "merge" || o.k === "fill"; }' public/js/engine.js \
  && grep -qF 'else if (o.k !== "merge" || !this._unmerge(o)) this._rebuildAll();' public/js/engine.js \
  && grep -qF 'Painting.prototype._remerge = function (layer, op, upto) {' public/js/engine.js \
  && grep -qF 'function warpDraw(mesh, box, k, S, sw, sh, sx, sy, D, dw, dh, dx, dy) {' public/js/engine.js \
  && grep -qF 'if (po && po.id === layer.id) {' public/js/engine.js \
  && grep -qF 'id="mergeLayer" type="button" data-switch="merge"' public/studio.html \
  && grep -qF 'id="shapeLayer" type="button" data-switch="shape"' public/studio.html \
  && grep -qF 'id="warpLayer" type="button" data-switch="warp"' public/studio.html \
  && grep -qF 'var op = { k: "merge", layer: into, from: from, t: now() };' public/js/studio.js \
  && grep -qF 'return { k: "shape", layer: pose.id, m: m };' public/js/studio.js \
  && grep -qF 'return { k: "shape", layer: pose.id, box: pose.wbox.slice(), w: w };' public/js/studio.js \
  && grep -qF 'if (pose) { poseDown(e); e.preventDefault(); return; }' public/js/studio.js \
  && grep -qF 'if (pose) endPose(true);' public/js/studio.js \
  && ok "A layer can be shaped (switches merge, shape, warp): Merge down, Move or resize (move, resize, turn, flip) and Warp are steps in the drawing, undone like a stroke; while a layer is being shaped nothing is drawn." \
  || say "Shaping a layer has changed (public/js/engine.js: the steps merge and shape, _unmerge, _remerge, warpDraw, pose; public/js/studio.js: the Merge down button and the pose; public/studio.html: the three buttons; the switches merge, shape, warp). A drawing must come out the same to the dot drawn whole, replayed, undone and opened quickly."

# Undo on a merged layer stays quick (21 Dec 2026, speed only; Clive: "why AJ's latest drawing might lag ... has used
# the merge layer function a couple of times"). Measured: after a merged drawing was closed and opened again, one
# Undo drew the merged layers again from their first stroke, twice over for each copy-and-merge (21 seconds in the
# studio, 43 at worst, for a drawing that draws whole in 7). Now the picture just after a merge is held, and when
# other layers would have to be made again at more cost than the whole drawing, the whole drawing is drawn once.
grep -qF 'Painting.prototype._pinAt = function (id, n) {' public/js/engine.js \
  && grep -qF 'layer.n++; this._snap(layer, true); this._pinAt(layer.id, layer.n);' public/js/engine.js \
  && grep -qF 'if (toll && toll + own > all) { this._rebuildAll(); return; }' public/js/engine.js \
  && grep -qF 'Painting.prototype._hold = function (id) {' public/js/engine.js \
  && ok "Undo on a merged layer stays quick: the picture after a merge is held, and merged layers are never made again at more cost than drawing the whole drawing once." \
  || say "The held pictures have changed (public/js/engine.js: _pinAt, _hold, _toll, _trimSnaps, _rebuildLayer). The picture must be the same to the dot, and an Undo after a merge must not draw the merged layers again."

# Neat lines and shapes, and Perspective (21 Dec 2026, the switches neat and persp; AJ asked for "a straight line
# tool and some standard shape tools" and to "add a square and warp its perspective"). A neat line or shape is an
# ORDINARY STROKE whose points the studio sets out, so nothing about a replay or an older drawing changes; nothing
# is laid on the layer until the lift. Perspective is Warp with four corner handles and writes the same warp step.
grep -q '^    neat: true,' public/js/core.js && grep -q '^    persp: true,' public/js/core.js \
  && grep -qF 'id="neat"' public/studio.html && grep -qF 'id="neatEvenSet" data-switch="neat" hidden' public/studio.html \
  && grep -qF 'id="posePersp" type="button" data-switch="persp"' public/studio.html \
  && grep -qF 'if (NEAT && S.shape) {' public/js/studio.js \
  && grep -qF 'for (i = 0; i < p.length; i += 2) push(d, p[i], p[i + 1], 0.6, 0, i ? 4 : 0);' public/js/studio.js \
  && grep -qF 'if (drawing.shape) { drawing = null; neatOff(); return; }' public/js/studio.js \
  && grep -qF 'if (pose.persp && h) perspFill(pose.pts);' public/js/studio.js \
  && grep -qF 'ORDINARY STROKE whose' public/js/engine.js \
  && ! grep -qE '\.sh\b|\["sh"\]' public/js/engine.js \
  && ok "The studio draws neat lines and shapes (switch neat) as ordinary strokes, laid only on the lift, and Warp has Perspective (switch persp), which writes the same warp step; the engine never reads a stroke's sh." \
  || say "Neat lines and shapes or Perspective have changed (public/js/studio.js: neatTo, neatPts, neatEnd, perspFill; public/studio.html: neat, neatEven, posePersp; the switches neat and persp). A neat shape must stay an ordinary stroke, and the engine must not read sh."

# Choosing the steps herself (24 Dec 2026, Clive: "have this automatic breakdown but also have a button that says
# select steps ... slide through the replay and click generate step at each point"; switch choosesteps). The site's
# own cuts are as they were, 24 steps is still the most, a step is still {at, cap} inside the drawing, and the page
# sends nothing anywhere.
grep -q '^    choosesteps: true,' public/js/core.js && grep -q 'var CHOOSE = QA.isOn("choosesteps");' public/js/steps-desk.js \
  && grep -qF 'id="chooseBtn" type="button" data-switch="choosesteps"' public/steps.html && grep -q '^  ST.marks = function (doc) {' public/js/steps.js \
  && grep -q '^  ST.MAX = 24; ' public/js/steps.js && grep -q '^  var AUTO_MAX = 12; ' public/js/steps.js \
  && grep -qF 'var changed = S[i].tool !== S[i - 1].tool, paused = S[i].gap >= PAUSE;' public/js/steps.js \
  && ! grep -qE 'fetch\(|XMLHttpRequest|sendBeacon|QA\.aj\b' public/js/steps-desk.js && [ -f tools/tests/choose.js ] \
  && ok "Choosing the steps herself (switch choosesteps): the site's own cuts and the 24 steps are as they were, and the step card maker sends nothing." \
  || say "The step card maker changed (public/js/steps-desk.js: CHOOSE, the chooser; public/js/steps.js: ST.marks, ST.MAX, ST.auto; public/steps.html; the switch choosesteps). Run node tools/tests/choose.js."
# A fade between two colours (24 Dec 2026, Clive: AJ "would quite like a two colour fade"; switch fade2). Nothing
# new in the drawing: the same "fill" with g and c2 that fades always had. Only the way the two are chosen is new,
# and with the switch off the old tick box is back.
grep -q '^    fade2: true,' public/js/core.js && grep -q 'var FADE2 = QA.isOn("fade2") && QA.isOn("grad");' public/js/studio.js \
  && grep -qF 'id="fadeTwo" data-switch="fade2"' public/studio.html && grep -qF 'op.c2 = FADE2 ? AR.to : S.prev;' public/js/studio.js \
  && [ "$(grep -c 'c2' public/js/engine.js)" = "3" ] && grep -qF '!rub && HEX.test(op.c2 || "") ? op.c2 :' public/js/engine.js && [ -f tools/tests/fade2.js ] \
  && ok "A fade between two colours (switch fade2) is the fill with g and c2 the format always had: only the choosing is new." \
  || say "The two-colour fade changed (public/js/studio.js: FADE2, fadeChips, areaFill; public/studio.html: fadeTwo; the switch fade2), or the engine's c2 did. Run node tools/tests/fade2.js and node tools/tests/same.js."
# Areas: fill, fade, painting only inside (21 Dec 2026, docs/ideas/areas.md; the switches area, fill, keepin, grad;
# Clive: "an option to fill or draw only inside a freehand drawn shape", then "Build all 4"). An area is found
# ONCE, on the device the drawing is made on (public/js/area.js, which only the studio asks for and which sends
# nothing anywhere), and travels inside the drawing, so a replay never looks for one. A "fill" is laid by the very
# code that lays a stroke. Choosing an area never draws. The four small extras (neatmore, holdline, shades,
# recent) change nothing in a drawing's file. (The step "fill" joined the steps that count on a layer, onLayer
# above, on the same day.) holdline is OFF since 24 Dec 2026: a line drawn slowly was taken for one held still
# and was straightened, and Clive asked for that to stop. It is not switched on again without his word.
grep -q '^    area: true,' public/js/core.js && grep -q '^    fill: true,' public/js/core.js && grep -q '^    keepin: true,' public/js/core.js \
  && grep -q '^    grad: true,' public/js/core.js && grep -q '^    neatmore: true,' public/js/core.js && grep -q '^    holdline: false,' public/js/core.js \
  && grep -q '^    shades: true,' public/js/core.js && grep -q '^    recent: true,' public/js/core.js \
  && [ -f public/js/area.js ] && ! grep -qE 'fetch\(|api/|XMLHttpRequest|sendBeacon|WebSocket|localStorage|indexedDB' public/js/area.js \
  && [ "$(grep -l 'js/area.js' public/*.html | tr '\n' ' ')" = "public/studio.html " ] \
  && grep -qF 'QA.area = { MAX: 300 };' public/js/area.js && grep -qF 'var MAX_RUNS = 60000;' public/js/area.js \
  && grep -qF 'case "fill":' public/js/engine.js \
  && grep -qF 'if (M) cutTo(b, R[i], M, op.ao === 1);' public/js/engine.js \
  && grep -qF 'if (typeof op.ar !== "number") return null;' public/js/engine.js \
  && grep -qF 'layer, { end: function () {}, rects: function () { return [r]; } });' public/js/engine.js \
  && grep -qF 'if (!inside && under(op, T)) x.globalCompositeOperation = "destination-over";' public/js/engine.js \
  && grep -qF 'if (AR.on && !AR.keep) return areaDown(e);' public/js/studio.js \
  && grep -qF 'if (tool === "soften" || tool === "smudge") { QA.toast("The Blender and Smudge cannot be kept to an area yet.' public/js/studio.js \
  && grep -qF 'if (QA.area) chain.forEach(function (d) { QA.area.tidy(d, d === doc && AR ? AR.id : 0); });' public/js/studio.js \
  && grep -qF 'id="areaBtn" type="button" data-switch="area"' public/studio.html \
  && grep -qF 'id="areaFill" type="button" data-switch="fill"' public/studio.html \
  && grep -qF 'id="areaKeep" type="button" data-switch="keepin"' public/studio.html \
  && grep -qF 'id="areaFade" type="button" data-switch="grad"' public/studio.html \
  && grep -qF 'return o.k === "s" || o.k === "fill"; })) return { gone: true };' public/js/aj.js \
  && ok "Areas (switches area, fill, keepin, grad): an area is found once by the studio's own script, which sends nothing, and travels in the drawing; a fill is laid by the code that lays a stroke; choosing an area never draws; a drawing of fills alone counts as drawn." \
  || say "Areas have changed (public/js/area.js; public/js/engine.js: _mask, cutTo, _fill, the step fill, ar, ao, un; public/js/studio.js: the Area bar; public/studio.html; the switches area, fill, keepin, grad, neatmore, holdline, shades, recent). An area must be found once and carried in the drawing, a drawing with none must be drawn exactly as before, and docs/ideas/areas.md says the rest."
# A step at a time (21 Dec 2026, Clive: "Yes build legs 1 to 3"; docs/ideas/step-save.md; the switches stepsave,
# stepsend, moments). The studio writes the new steps of a drawing by themselves and a whole copy now and then;
# signed in, the open page sends the new steps to the sketchbook on the server (locker-add); a drawing notes
# earlier moments. What is held here: steps are only ever joined on EXACTLY where a list ends, on the device and
# on the server; the whole copy is still written every half minute; a page never writes over a newer drawing;
# the new question finds the sketchbook from the sign-in, takes only steps, keeps the limits, and is asked by
# js/aj.js alone, only for the drawing open in the studio, only started by the studio's save.
grep -q '^    stepsave: true,' public/js/core.js && grep -q '^    stepsend: true,' public/js/core.js && grep -q '^    moments: true,' public/js/core.js \
  && grep -qF 'if (!d || !Array.isArray(p.ops) || p.from !== d.log.length) return;' public/js/core.js \
  && grep -qF 'if (((e && e.t) || 0) !== (p.prev || 0)) return;' public/js/core.js \
  && grep -qF 'if (typeof seen === "number" && rq.result && (rq.result.updated || 0) > seen) { out.err = elsewhere();' public/js/core.js \
  && grep -qF 'markOf(id).then(function (m) { if (m > seen) throw elsewhere(); })' public/js/core.js \
  && grep -qF 'if (!cut || !(c.value.at >= cut)) c["delete"]();' public/js/core.js \
  && grep -qF 'QA.STEPS_WAIT = 2500;' public/js/core.js \
  && grep -qF 'QA.WHOLE_EVERY = 30000; QA.STEP_WAIT = 5000; QA.STEP_REST = 120000;' public/js/studio.js \
  && grep -qF 'var whole = force || !known || Date.now() - JR.at > QA.WHOLE_EVERY || Date.now() - JR.rest < QA.STEP_REST;' public/js/studio.js \
  && grep -qF 'if (e && e.elsewhere) return forked(r, meta);' public/js/studio.js \
  && grep -qF 'spareNow(); if (!STEP || unsaved()) save(true); keepLayers();' public/js/studio.js \
  && grep -qF 'return save(true).then(function (ok) {' public/js/studio.js \
  && grep -qF 'QA.SAVE_STUCK = 45000;' public/js/studio.js \
  && ok "A step at a time on the device: steps join on exactly, the whole copy is still written every half minute, and a page never writes over a newer drawing." \
  || say "The step save on the device has changed (public/js/core.js: QA.parts, QA.store.save, step, get; public/js/studio.js: save, writeOut, forked; the switch stepsave). Steps must only ever be joined on exactly where a list ends, the whole copy must still be written every half minute (QA.WHOLE_EVERY = 30000) until Clive says it may be lengthened, and a page must never write an older drawing over a newer one."
found="$(grep -lE 'locker-add' public/*.html public/js/*.js 2>/dev/null | grep -v '^public/js/aj\.js$' | tr '\n' ' ')"
live="$(grep -lE 'QA\.aj\.live\(|aj\.live\(' public/*.html public/js/*.js 2>/dev/null | grep -v '^public/js/studio\.js$' | tr '\n' ' ')"
[ -z "$found" ] && [ -z "$live" ] && [ "$(grep -c 'ask("locker-add"' public/js/aj.js)" = "2" ] \
  && [ "$(grep -c 'QA.aj.live(' public/js/studio.js)" = "1" ] \
  && grep -qF 'function stepOn() { return QA.isOn("stepsend") && QA.isOn("stepsave") && QA.isOn("savesafe") && !!QA.parts; }' public/js/aj.js \
  && grep -qF 'var live = stepOn() ? liveNow() : null, want0 = m[id].want;' public/js/aj.js \
  && grep -qF 'return live ? stepPut(doc, live.was, cut ? cut.signal : null) : lockerPut(doc, cut ? cut.signal : null);' public/js/aj.js \
  && grep -qF 'if (ONE() && who && own && own !== who) return Promise.resolve({ ok: false, status: 409, error: "other" });' public/js/aj.js \
  && grep -qF 'return keepOther(id).then(function (kept) { return kept ? whole() : { ok: false, status: 409, error: "newer" }; });' public/js/aj.js \
  && [ "$(grep -c 'stepPut(' public/js/aj.js)" = "2" ] \
  && grep -qF 'if (QA.aj && root && !root.snapOf && (ok || SEND)) QA.aj.autoKeep(root.id);' public/js/studio.js \
  && grep -qF 'QA.aj.live(function () { return root && !root.snapOf ? { doc: root, was: openedUpd } : null; });' public/js/studio.js \
  && ok "A step at a time to the server: only js/aj.js asks, only for the drawing open in the studio, only started by the studio's save, never an older version, never into another sketchbook." \
  || say "The sending of new steps has changed (public/js/aj.js: stepOn, stepPut, akRun; public/js/studio.js: QA.aj.live, the one autoKeep). Only js/aj.js may ask locker-add, only for the drawing open in the studio, only started by the studio's save; newer work from another device must be kept before this device's drawing goes up. A SAFE part: ask Clive first. $found $live"
if [ -f public/api/aj.php ]; then
  grep -q '^const STEPS_ONE = 2097152;' public/api/aj.php && grep -q '^const LEVELS_MAX = 8;' public/api/aj.php \
    && [ "$(grep -c "^    case 'locker-add':" public/api/aj.php)" = "1" ] \
    && grep -A3 "^    case 'locker-add':" public/api/aj.php | grep -q "if (\$book === '') out(401, \['error' => 'signed-out'\]);" \
    && grep -A2 "^    case 'locker-add':" public/api/aj.php | grep -q '\$book = lockerBook();' \
    && grep -qF '$raw = sentBody(STEPS_ONE);' public/api/aj.php \
    && grep -qF "if (\$lv >= count(\$n) || \$from !== \$n[\$lv] || \$prev != \$last[\$lv]) return 'whole';" public/api/aj.php \
    && grep -qF "foreach (\$d as \$k => \$v) if (!in_array(\$k, ['id', 'updated', 'parts'], true)) return null;" public/api/aj.php \
    && grep -qF "foreach (\$p as \$k => \$v) if (!in_array(\$k, ['lv', 'from', 'prev', 'ops', 'head'], true)) return null;" public/api/aj.php \
    && grep -qF "isset(\$h['log']) || isset(\$h['kind']) || isset(\$h['frames']) || isset(\$h['voice'])" public/api/aj.php \
    && grep -qF 'if (!lockerNoLongText($d)) return null;' public/api/aj.php \
    && grep -qF "if ((int) \$c['bytes'] + strlen(\$line) > unpackMax()) out(413, ['error' => 'big', 'max' => unpackMax()]);" public/api/aj.php \
    && grep -qF "if (lockerBytes(\$index) + strlen(\$line) > LOCKER_TOTAL) out(409, ['error' => 'space', 'max' => LOCKER_TOTAL]);" public/api/aj.php \
    && grep -qF "if (!isset(\$index[\$id]) || !is_file(\$file)) out(404, ['error' => 'gone']);" public/api/aj.php \
    && grep -qF "\$lock = \$a === 'locker-add' ? null : @fopen(privateDir() . '/lock', 'c');" public/api/aj.php \
    && [ "$(grep -c '^        bookLock(\$book);' public/api/aj.php)" = "6" ] && grep -A4 '^function lockerBack' public/api/aj.php | grep -q 'bookLock(\$book);' \
    && [ "$(grep -c '@unlink(lockerStepsFile(\$book, \$id));' public/api/aj.php)" = "2" ] \
    && [ "$(grep -c '^add ' tools/locker-test.sh)" -ge 30 ] \
    && [ -f tools/tests/stepsave.js ] && [ -f tools/tests/stepsend.js ] && [ -f tools/tests/moments.js ] && [ -f tools/tests/class30.js ] \
    && ok "The new steps of a drawing (locker-add): found from the sign-in, steps only, joined on exactly, 2 MB a piece, inside the drawing's and the locker's limits, a lock for each sketchbook." \
    || say "The question that takes new steps has changed (public/api/aj.php: locker-add, lockerSteps, bookLock). It finds the sketchbook from the sign-in and never from the question, takes only steps that join on exactly, 2 MB a piece at most, and keeps the limits of a drawing and of a locker. A SAFE part: ask Clive first."
fi
grep -qF 'delete d.moments;' public/js/slim.js \
  && grep -qF 'c.log = d.log.slice(0, m.n[k]);' public/js/core.js \
  && grep -qF 'if (MOM && !d.snapOf) { QA.moments.note(d); momentAt = Date.now(); }' public/js/studio.js \
  && grep -qF 'c.id = QA.newDoc().id; delete c.snapOf;' public/js/timeline.js \
  && ! grep -qE 'moments' public/js/aj.js public/api/aj.php \
  && ok "Earlier moments: a note only, a copy is made from one and the drawing itself is never cut, and nothing about it is sent by a tap." \
  || say "Earlier moments have changed (public/js/core.js: QA.moments; public/js/studio.js; public/js/timeline.js: momentsOpen; public/js/slim.js). A moment is a note only; My timeline makes a COPY from one and never cuts the drawing itself."


# A save can never fail without a word (21 Dec 2026, the switch savesafe; Clive: "she reloaded it and she lost
# an hours work ... it only seems to have saved an old state", on an iPad, with no message). The device's store
# can take a question and never answer: every question now has a time limit and is asked once more of a store
# opened afresh. The studio's save answers true or false; the drawing is written even if its small picture
# cannot be made; a warning stays while nothing is being saved, whatever the reason; a rescue copy is kept in
# this browser and brought back by itself; and a button that leaves the studio asks first. Nothing is sent.
grep -q '^    savesafe: true,' public/js/core.js \
  && grep -qF 'QA.IDB_WAIT = [6000, 25000];' public/js/core.js \
  && grep -qF 'QA.PICS_WAIT = 3000;' public/js/core.js \
  && [ "$(grep -c 'QA.idbFresh(function' public/js/core.js)" = "6" ] && grep -qF 'window.QA.idbFresh(function' public/js/paper.js \
  && grep -qF 'over = true; late(); rej(new Error("The device' public/js/core.js \
  && grep -qF 'if (safe && lost) forget();' public/js/core.js \
  && grep -qF 'QA.rescue = (function () {' public/js/core.js \
  && grep -qF 'return saved.then(function () { if (r === root) savedOk(upd, at); return true; }, function (e) {' public/js/studio.js \
  && grep -qF '      if (r === root) saveBad();' public/js/studio.js \
  && grep -qF '} catch (e) { if (!SAFE) throw e; t = t || lastThumb; }' public/js/studio.js \
  && grep -qF 'QA.SAVE_LATE = 60000;' public/js/studio.js \
  && grep -qF 'if (u && !SV.bad && t - SV.since > QA.SAVE_LATE) saveBad();' public/js/studio.js \
  && grep -qF 'if (ok === false && !window.confirm(' public/js/studio.js \
  && grep -qF 'thenGo(function () { location.href = "index.html"; });' public/js/studio.js \
  && grep -qF 'thenGo(showNew);' public/js/studio.js \
  && grep -qF 'window.addEventListener("pagehide", spareNow);' public/js/studio.js \
  && grep -qF 'QA.rescue.get(id)]).then(function (r) {' public/js/studio.js \
  && grep -qF 'id="saveMark" data-switch="savesafe"' public/studio.html \
  && grep -qF 'id="saveWarn" hidden role="alert" data-switch="savesafe"' public/studio.html \
  && [ -f tools/tests/savesafe.js ] \
  && ok "A save cannot fail silently (switch savesafe): the device's store has a time limit and is opened afresh; the studio says Saved or NOT SAVED, warns and stays warning, keeps a rescue copy and asks before leaving." \
  || say "The save protection has changed (public/js/core.js: QA.idbAgain, QA.IDB_WAIT, QA.rescue; public/js/studio.js: save, savedOk, saveBad, thenGo, the rescue copy at opening; public/studio.html: saveMark, saveWarn; the switch savesafe). A child lost an hour of drawing on 21 Dec 2026 because a save failed with no word. Do not loosen this without Clive's say-so."

# The timeline's lightbox and sharp pictures (20 Dec 2026, switches tlbox and sharp; Clive: "Now do the timeline
# lightbox and sharper pictures"). The lightbox only shows: it never talks to the server. A sharp picture goes up
# only with AJ's sign-in, through QA.aj.post (pics or sharp), from My timeline's and the studio's taps or her tap
# on "Make sharp pictures".
grep -qF 'sharp: true,' public/js/core.js && grep -qF 'tlbox: true,' public/js/core.js \
  && [ -f public/js/lightbox.js ] && ! grep -qE 'fetch\(|api/|XMLHttpRequest|sendBeacon' public/js/lightbox.js \
  && grep -qF '<script src="js/lightbox.js"></script>' public/timeline.html \
  && grep -qF 'return PO.sharp(d, !e.big);' public/js/timeline.js \
  && [ "$(grep -c 'PO\.sharp(' public/js/timeline.js)" = "1" ] \
  && ! grep -lE 'post\.sharp|postSharp|PO\.sharp' public/*.html public/js/*.js | grep -v -e '^public/js/aj\.js$' -e '^public/js/timeline\.js$' | grep -q . \
  && ok "The timeline has the lightbox (switch tlbox), which only shows; sharp pictures (switch sharp) go up only through AJ's sign-in, by her taps." \
  || say "public/js/lightbox.js must not talk to the server, and a sharp picture may go up only from public/js/timeline.js (Make sharp pictures) and the existing put-on-show taps."

# The simple front page (20 Dec 2026, switch simple; Clive: "Can we just simplify it? ... I think we need a
# redesign"). One drawing is drawn, once; the small pictures of the others link to the timeline's lightbox; nothing
# else on the page is drawn from a drawing's strokes; the timeline opens its lightbox from ?see= only for a public
# drawing's file name.
PICS_FN="$(sed -n '/^  function buildPics() {/,/^  }/p' public/js/home.js)"
grep -qF 'simple: true,' public/js/core.js \
  && grep -qF 'var SIMPLE = FRAME && QA.isOn("simple");' public/js/home.js \
  && grep -qF 'var SEEPIC = !SIMPLE && QA.isOn("seepic") && !!$("picDlg");' public/js/home.js \
  && grep -qF 'if (!FRAME || SIMPLE) return;' public/js/home.js \
  && grep -qF 'if (!box || !QA.steps || !QA.isOn("lessons") || SIMPLE) return;' public/js/home.js \
  && grep -qF 'if (SIMPLE) { heroDrawn = true; setTimeout(function () { if (asked === heroAsk) letGo(piece); }, 0); stillBar(); return; }' public/js/home.js \
  && [ -n "$PICS_FN" ] && ! echo "$PICS_FN" | grep -qE 'renderFinal|getDoc|QA\.piece\(|fetch\(|canvas' \
  && grep -qF 'if (!/^[a-z0-9][a-z0-9._-]*\.json$/i.test(seeFirst)) seeFirst = "";' public/js/timeline.js \
  && ok "The simple front page (switch simple): one drawing drawn once, the others as small pictures that open the timeline's lightbox, nothing else drawn from strokes." \
  || say "public/js/home.js: with the switch simple, buildPics must only show pictures the server keeps (no drawing from strokes), and the strip, Draw along and the front page lightbox stay off. public/js/timeline.js must check the ?see= name."

# The front page as a gallery, the full-screen lightbox and drawing inside it (20 Dec 2026, switches gallery,
# fullbox, boxwatch, picwarn; Clive: "Yes build it as one relay"). A phone reads no drawing file until a tap. The
# lightbox still never talks to the server: each page hands it the drawing.
grep -qF 'gallery: true,' public/js/core.js && grep -qF 'fullbox: true,' public/js/core.js && grep -qF 'boxwatch: true,' public/js/core.js && grep -qF 'picwarn: true,' public/js/core.js \
  && grep -qF '<script src="js/lightbox.js"></script>' public/index.html \
  && grep -qF 'if (PHONEPIC && how !== "watch" && !piece.demo) {' public/js/home.js \
  && grep -qF 'snaps: 2, patch: true, rest: 1,' public/js/lightbox.js \
  && grep -qF 'return postPics(doc, full).then(function (p) { if (p.ok) return p; r.noPics = true; return r; }, function () { r.noPics = true; return r; });' public/js/aj.js \
  && ok "The front page is a gallery (switch gallery): a phone starts on the picture; the lightbox is full screen and can draw the drawing (fullbox, boxwatch); AJ is told when pictures fail (picwarn)." \
  || say "public/js/home.js, public/js/lightbox.js, public/js/aj.js or public/index.html no longer hold the gallery front page, the full-screen lightbox or the picture warning."

# A phone or tablet never draws a whole public drawing from its strokes on the timeline (20 Dec 2026, switch
# nostrokes; Clive: "it is taking a time to start drawing and locks up if clicked image").
grep -qF 'nostrokes: true,' public/js/core.js \
  && grep -qF 'var NOSTROKES = QA.isOn("nostrokes") && navigator.maxTouchPoints > 0;' public/js/timeline.js \
  && grep -qF 'if (NOSTROKES && !e.local && e.kind === "studio") {' public/js/timeline.js \
  && grep -qF 'else if (NOSTROKES && e.doc && !e.local) a.appendChild(' public/js/timeline.js \
  && ok "On a phone or tablet the timeline never draws a whole public drawing from its strokes (switch nostrokes)." \
  || say "public/js/timeline.js: with the switch nostrokes, a phone or tablet must not draw a public drawing from its strokes (its card and its big view)."

# The front page is light on phones (20 Dec 2026, switch herolite; Clive: "we do not want it to be a heavy loading
# page"): the replay keeps 2 pictures, shows only what changed and rests after each frame; it waits when it cannot
# be seen; a phone with little memory, or one found struggling, is shown the finished pictures. Nothing is drawn
# differently: the engine's new options only change when and how much is shown.
grep -qF 'herolite: true,' public/js/core.js \
  && grep -qF 'snaps: LITE ? 2 : 0, patch: LITE, rest: LITE ? 1 : 0,' public/js/home.js \
  && grep -qF 'var wait = !heroSeen || document.hidden || ($("picDlg") && $("picDlg").open) || (GALLERY && QA.lightbox.isOpen());' public/js/home.js \
  && grep -qF 'still = (typeof mem === "number" && mem > 0 && mem <= 2) || !!save;' public/js/home.js \
  && grep -qF 'var max = this.snapMax > 0 ? this.snapMax : this.lite ? 2 : SNAP_MAX;' public/js/engine.js \
  && grep -qF 'if (this.ctx) { if (this.patch) this.P.paint(this.ctx); else this.P.render(this.ctx); }' public/js/engine.js \
  && grep -qF 'id="heroPlay" type="button" hidden>Watch it draw</button>' public/index.html \
  && grep -qF 'var PHONE = QA.isOn("herolite") && navigator.maxTouchPoints > 0, pcs = {}, waiting = {};' public/js/home.js \
  && ok "The front page is light on phones (switch herolite): its drawing rests between frames, keeps 2 pictures, waits when it cannot be seen, and a struggling phone is shown the finished pictures with Watch it draw." \
  || say "public/js/home.js, public/js/engine.js and public/index.html must keep the light front page (switch herolite)."

# The front page starts light (20 Dec 2026, switches cover, seepic, homefresh): the finished picture stands in the
# frame until the drawing's file is here, a tap opens the finished picture large, and the list is read again when
# the page is come back to. Nothing new is asked of the server: the pictures are the ones a public drawing carries.
grep -qF 'cover: true,' public/js/core.js && grep -qF 'seepic: true,' public/js/core.js && grep -qF 'homefresh: true,' public/js/core.js \
  && grep -qF '<img id="heroPic" alt="" hidden>' public/index.html \
  && grep -qF 'id="heroSee" type="button" data-switch="seepic"' public/index.html \
  && grep -qF '<dialog id="picDlg" class="pic-dlg" aria-labelledby="picH" data-switch="seepic">' public/index.html \
  && grep -qF 'cover(COVER && piece.pic && (LITE ? how !== "watch" : !cache[piece.file]) ? piece : null);' public/js/home.js \
  && grep -qF 'if (piece.pic) box.appendChild(QA.el("img", { src: QA.pieceUrl("art", piece.full && !still ? piece.full : piece.pic), alt: title }));' public/js/home.js \
  && grep -qF 'if (ev.persisted) { buildMine(); if (QA.isOn("homefresh")) readFeed(true); }' public/js/home.js \
  && grep -qF 'swipe: true,' public/js/core.js && grep -qF 'hero30: true,' public/js/core.js \
  && grep -qF 'id="picNext" type="button" aria-label="The next picture" data-switch="swipe" hidden' public/index.html \
  && ! grep -qE 'api/|credentials|method:' public/js/home.js \
  && ok "The front page starts light (switches cover, seepic, homefresh, swipe): the finished picture shows at once, See the picture opens it large in a lightbox that goes through the Main timeline, and the list is read again on coming back; the front page asks the server's program nothing." \
  || say "public/index.html and public/js/home.js must keep the cover picture (switch cover), See the picture (switch seepic) and the fresh list on coming back (switch homefresh), and public/js/home.js must not talk to the server's program."

# Smooth controls on a replay (16 Dec 2026, Clive: "The speed and play sliders are also fairly unresponsive on playback
# of a picture"; "could it just cover the bottom play controls?"). A frame of a replay draws against a deadline, both
# kinds of replay, a jump along the bar is drawn in short turns, and the end card sits in the controls, not on the picture.
[ "$(grep -c 'due()' public/js/engine.js)" -ge 2 ] && [ "$(grep -c 'seek(.*, 24) === false' public/js/replay.js public/js/studio.js | awk -F: '{s+=$2} END {print s}')" = "2" ] \
  && grep -q '^    smooth: true' public/js/core.js \
  && awk '/<footer class="controls"/{f=1} /<\/footer>/{f=0} f && /id="endcard"/{ok=1} END{exit !ok}' public/replay.html \
  && ok "A replay's frame has a time limit, a jump along the bar is drawn in short turns, and the end card sits in the controls." \
  || say "A replay must stay smooth: due() in both ticks of public/js/engine.js, seek(..., 24) in replay.js and studio.js, the switch smooth, and the end card inside the controls of replay.html."

# Share this replay, Share this image (26 Dec 2026, switch share; Clive: "share this replay or share this image. So it
# shares on WhatsApp with nice preview image and explanation"). Only a drawing on show has a share page or a button:
# the page is made from the public list and the hidden list alone, reads no sign-in, takes the site's address from
# the code and never from the question, and everything it prints is made safe. js/share.js sends nothing.
sp="$(sed -n '/^function sharePiece/,/^\/\/ -----/p' public/api/aj.php)"
echo "$sp" | grep -qF "\$p = postIndex()[\$d] ?? null;" && echo "$sp" | grep -qF "in_array(\$p['file'], hiddenList()['art'], true)" \
  && ! echo "$sp" | grep -qE 'signedIn|locker|friend|COOKIE|HTTP_HOST|writeData|putFile|privateDir' \
  && [ "$(grep -c 'sharePage(' public/api/aj.php)" = "2" ] && [ "$(grep -c 'sharePiece(' public/api/aj.php)" = "2" ] \
  && grep -q "^const SITE = '$(node tools/address.js --print 2>/dev/null)';" public/api/aj.php \
  && grep -qF 'if (!QA.isOn("share") || !QA.isOn("shelf") || !it || !idOf(it.file)) return [];' public/js/share.js \
  && ! grep -qE 'QA\.store|QA\.aj|method:|XMLHttpRequest|sendBeacon' public/js/share.js && [ "$(grep -c 'fetch(' public/js/share.js)" = "1" ] && grep -qF 'fetch(it.pic)' public/js/share.js \
  && grep -qF 'if (!e.local && e.kind === "studio" && e.file) it.share = ' public/js/timeline.js \
  && grep -q '^    share: true' public/js/core.js && [ -f public/img/share.jpg ] \
  && ok "Only a drawing on show can be shared (switch share): its share page reads the public list, never a sign-in, a locker or a waiting drawing." \
  || say "Sharing changed (sharePiece and sharePage in public/api/aj.php, public/js/share.js, public/js/timeline.js): only a drawing on show may have a share page or a Share button. Ask Clive first, then run bash tools/locker-test.sh."

# A NEW HOME (the run newhome, 27 Dec 2026; docs/ideas/newhome.md; Clive: the site moves to a new address, "a copy
# and a change of address, no new features ... Delete nothing. If something could lose a drawing, stop and ask.").
# Four things, each held here and tried by node tools/tests/move.js:
# (b) THE ADDRESS THROUGH ONE SETTING: tools/site.json. tools/address.js says whether every place agrees and whether
# the address is typed by hand anywhere. The project's own copy is never "paused" or "moved": only a stamped copy is.
adr="$(node tools/address.js 2>&1)"
echo "$adr" | grep -q '^PASS' && grep -q 'node tools/address.js --print' .github/workflows/publish.yml \
  && grep -q '^  QA.MOVED = { mode: "", to: "" };$' public/js/core.js && grep -q "^const MOVED_MODE = '';$" public/api/aj.php && grep -q "^const MOVED_TO = '';$" public/api/aj.php \
  && [ "$(grep -c 'QA\.MOVED = ' public/js/*.js | awk -F: '{n+=$2} END{print n}')" = "1" ] && [ "$(grep -c 'QA\.ADDRESS = ' public/js/*.js | awk -F: '{n+=$2} END{print n}')" = "1" ] \
  && ok "The site's address comes from one setting (tools/site.json): every page, the server and the upload's live check read it, and it is typed by hand nowhere." \
  || say "The address changed by hand, or the project's own copy says it has moved: $adr Change tools/site.json, then run node tools/address.js --write. Only a stamped copy (node tools/address.js --stamp) may be paused or moved."
# (e) THE UPLOAD WHILE A MOVE IS ON (leg 3, 27 Dec 2026; Clive: "Yes, move it"). Two spaces, two logins, one recipe
# (.github/workflows/publish.yml). Held here: what goes where comes from the one setting (--plan); the old address
# only ever gets a COPY stamped paused or moved; which login opens which space is asked of the spaces themselves
# before any upload (.github/scripts/which-space.sh, which only reads), so the site can only go to the space that
# serves its address and the copy to the space that serves the old one; and nothing but a save to main uploads.
pub=.github/workflows/publish.yml
gate="$(awk '/^      - name:/{last=""} /^        if:/{last=$0} /uses: SamKirkland\/FTP-Deploy-Action|ftp-seed-state\.sh "/{n++; if (last !~ /env\.UPLOAD == .true./) bad++} END{print n+0 "/" bad+0}' "$pub")"
dest="$(awk '/^      - name:/{srv=""} /^          server: /{srv=$0} /^          local-dir: /{n++; want=($0 ~ /old-site/) ? "outputs.old_login ==" : "outputs.site_login =="; if ($0 !~ /^          local-dir: \.\/(old-site|public)\/$/ || index(srv, want) == 0) bad++} END{print n+0 "/" bad+0}' "$pub")"
node tools/address.js --plan >/dev/null 2>&1 \
  && grep -qF 'node tools/address.js --plan >> "$GITHUB_OUTPUT"' "$pub" \
  && grep -qF "UPLOAD: \${{ github.ref == 'refs/heads/main' }}" "$pub" \
  && [ "$gate" = "6/0" ] && [ "$dest" = "4/0" ] \
  && grep -qF 'node tools/address.js --stamp old-site --as "$OLD" --mode "$OLD_MODE" --to "$SITE"' "$pub" \
  && [ "$(grep -cF 'local-dir: ./old-site/' "$pub")" = "2" ] && [ "$(grep -cF 'local-dir: ./public/' "$pub")" = "2" ] \
  && [ "$(grep -c 'bash \.github/scripts/which-space\.sh "' "$pub")" = "2" ] \
  && [ "$(grep -n 'which-space\.sh "' "$pub" | head -1 | cut -d: -f1)" -lt "$(grep -n 'ftp-seed-state\.sh "' "$pub" | head -1 | cut -d: -f1)" ] \
  && grep -qF '[ "$first" = "$SITE" ] && site_login=first' "$pub" && grep -qF '[ "$new" = "$OLD" ] && old_login=new' "$pub" \
  && grep -qF '[ -n "$new" ] && [ "$first" = "$new" ] && stop' "$pub" \
  && [ -f .github/scripts/which-space.sh ] && ! grep -qE -- ' -T |--upload-file|-X |--quote|-Q |--ftp-create-dirs' .github/scripts/which-space.sh \
  && [ ! -f .github/workflows/publish-second.yml ] && [ "$(ls .github/workflows | wc -l)" = "1" ] \
  && ok "While a move is on, the upload sends the site to the space that serves its address and a paused or moved copy to the space of the old one, asks the spaces themselves which is which first, and uploads only for a save to main." \
  || say "The upload for the move changed (.github/workflows/publish.yml, .github/scripts/which-space.sh, tools/site.json): every upload step must wait for main ($gate uploads/unguarded), each must go to the login its space was asked for ($dest uploads/wrong), the old address must only ever get the stamped copy, and nothing may be sent before the spaces are asked. Ask Clive first."
# (d) A SIGN-IN AT ONE ADDRESS NEVER WORKS AT THE OTHER. The cookie names no shared address; each sign-in's note says
# the address it was made at, and counts only there; a note from before that was made at the first address.
# (Three of each since the run accounts: AJ's sign-in, the sketchbook login, and an account's sign-in at the main site.)
sc="$(sed -n '/^function sendCookie/,/^}/p' public/api/aj.php)"
[ "$(grep -c 'setcookie(' public/api/aj.php)" = "1" ] && ! echo "$sc" | grep -qi 'domain' && echo "$sc" | grep -q "'path' => '/api/'" \
  && [ "$(grep -c "madeHere(\$s)" public/api/aj.php)" = "3" ] && [ "$(grep -c "'at' => SITE" public/api/aj.php)" = "3" ] \
  && grep -q "^function madeHere(array \$s): bool { return (\$s\['at'\] ?? FIRST_SITE) === SITE; }$" public/api/aj.php \
  && grep -q "^const FIRST_SITE = 'https://" public/api/aj.php \
  && ok "A sign-in at one address never works at the other: the cookie goes back only to the address that set it, and each sign-in counts only at the address it was made at." \
  || say "Sign-ins are no longer kept to their own address (sendCookie, madeHere, signins, lockerSignins, startSignin and lockerStart in public/api/aj.php). Ask Clive first, then run node tools/tests/move.js."
# (c) THE OLD ADDRESS, PAUSED AND MOVED. Paused: the server refuses every change before it looks at anything. Moved: a
# share link is forwarded (a forward a browser does not keep for ever), every other question changes nothing, and a
# page goes to the same page at the new address, or to Move my things if the device keeps anything.
mv="$(sed -n "/^if (MOVED_MODE === 'moved') {/,/^if (\$method === 'GET'/p" public/api/aj.php)"
echo "$mv" | grep -q "header('Location: ' . \$to, true, 302);" && echo "$mv" | grep -q "out(410, \['error' => 'moved', 'to' => MOVED_TO\]);" \
  && echo "$mv" | grep -q "^if (MOVED_MODE === 'paused' && \$method !== 'GET' && \$method !== 'HEAD') out(503, \['error' => 'moving', 'to' => MOVED_TO\]);" \
  && ! echo "$mv" | grep -qE 'writeData|putFile|sendCookie|file_put_contents|signedIn\(|lockerOwner\(' \
  && [ "$(grep -n "^if (MOVED_MODE === 'moved') {" public/api/aj.php | cut -d: -f1)" -lt "$(grep -n "^if (\$method === 'GET' || \$method === 'HEAD') {" public/api/aj.php | cut -d: -f1)" ] \
  && grep -qF 'var on = M.to + location.href.slice(location.origin.length);' public/js/core.js \
  && grep -qF 'QA.movedGo = QA.kept().then(function (n) { location.replace(n && QA.isOn("move") ? "move.html" : on); },' public/js/core.js \
  && grep -qF 'rq.onupgradeneeded = function () { try { rq.transaction.abort(); } catch (e) {} };' public/js/core.js \
  && ok "A paused address changes nothing, and a moved one forwards share links and pages, sending a device that keeps things to Move my things first." \
  || say "The move changed (the block that starts if (MOVED_MODE === 'moved') in public/api/aj.php, and QA.kept and the forward in public/js/core.js). It must come before every question, write nothing, and never send a device past its own drawings. Ask Clive first, then run node tools/tests/move.js."
first=""
for page in public/*.html; do [ "$(grep -oE '<script src="[^"]+"' "$page" | head -1)" = '<script src="js/core.js"' ] || first="$first $page"; done
[ -z "$first" ] && ok "Every page runs js/core.js first, so a moved address forwards before anything else on the page runs." || say "These pages do not run js/core.js first, so a moved address would run them before forwarding:$first"
# (a) MOVE MY THINGS (switch move). The page sends nothing and never carries a sign-in. And it must know every store
# and every small note a device keeps: a new one fails here until someone has said whether it travels.
stores="$(grep -ohE 'indexedDB\.open\((window\.)?(QA\.bookKey\()?"[a-z-]+"' public/js/*.js | grep -oE '"[a-z-]+"' | sort -u | tr -d '"' | tr '\n' ' ')"
notes="$(grep -ohE "[\"']qa-[a-z0-9-]+[\"']" public/js/*.js public/*.html | tr -d "\"'" | sort -u | tr '\n' ' ')"
known="qa-aj-key qa-autokeep qa-backup-at qa-blendset qa-book qa-brush qa-copied qa-doodles qa-elsewhere qa-fingers qa-finished qa-ghost qa-ghost-fade qa-host qa-locker-key qa-moved-at qa-moving qa-owner qa-pads qa-rescue qa-scrap qa-settings qa-slimmed qa-strength qa-toast qa-trail qa-unpacked qa-who qa-zoomback qa-zoomguide "
[ "$stores" = "qriousart qriousart-bin qriousart-bincards qriousart-layers qriousart-paper qriousart-pics qriousart-steps " ] && [ "$notes" = "$known" ] \
  && ! grep -qE 'fetch\(|XMLHttpRequest|sendBeacon|WebSocket|QA\.aj\b|api/' public/js/move.js && ! grep -q 'aj\.js' public/move.html \
  && grep -qF '"qa-aj-key": "never", "qa-locker-key": "never"' public/js/move.js && grep -q '^    move: true' public/js/core.js \
  && grep -qF 'if (!make) { try { rq.transaction.abort(); } catch (e) {} return; }' public/js/move.js \
  && ! grep -qE '\.(delete|clear)\(|deleteDatabase|removeItem' public/js/move.js && [ -f tools/tests/move.js ] \
  && ok "Move my things (switch move) sends nothing, never carries a sign-in, never removes anything, and knows every store and note a device keeps." \
  || say "Move my things changed, or a device keeps something new (stores: $stores notes: $notes). Say in public/js/move.js and docs/SCRIPT-NOTES.md whether the new thing travels, add its name here, and run node tools/tests/move.js. The page may send nothing and remove nothing."

# ---------------------------------------------------------------- 3b. the main site (the run mainsite, 28 Dec 2026)
# docs/ideas/mainsite.md. The main site is a copy of the site stamped "front" for the first address, with its own
# files (main/) laid over it. These hold what Clive was told: the main site's files never live in public/; the front
# door sends nothing, asks the server nothing and loads nothing from another site; only the pages named in
# js/core.js work at the first address and every other page still goes on to AJ's address; the server's program
# there still says "moved" (it forwards a share link and changes nothing); the sign-in script is silent there; and
# a copy stamped "front" differs from a copy stamped "moved" ONLY by the main site's own files and one line.
if [ -f main/index.html ]; then
  fr_bad=""
  head -n 30 main/index.html | grep -n '<script' | head -1 | grep -q 'src="js/core.js"' || fr_bad="$fr_bad the front door does not run js/core.js first;"
  grep -q 'content="BUILD_ID"' main/index.html && grep -q '<meta property="og:url" content="https://front.invalid/"' main/index.html || fr_bad="$fr_bad the front door has lost its build stamp or the line the upload reads its address from;"
  grep -rnIE "XMLHttpRequest|sendBeacon|WebSocket|EventSource|api/|shelf/|\.php|document\.cookie|indexedDB|localStorage|sessionStorage" main/js main/*.html >/dev/null && fr_bad="$fr_bad the front door speaks of the server, a cookie or the device's stores;"
  [ "$(grep -ohE 'fetch\([^)]*\)' main/js/*.js | sort -u | tr '\n' ' ')" = 'fetch("art/dawg.qriousart.json") ' ] || fr_bad="$fr_bad the front door fetches something other than its one drawing;"
  [ "$(grep -ohE 'QA\.settings\.set\([^)]*\)' main/js/*.js | sort -u | tr '\n' ' ')" = 'QA.settings.set("front", x[0]) ' ] || fr_bad="$fr_bad the front door writes something other than the look chosen;"
  grep -rnIE "(https?:)?//[a-z0-9.-]+\.[a-z]{2,}" main/*.html main/css main/js | grep -vE 'https://front\.invalid/|^main/js/[a-z]+\.js:[0-9]+: *(//|/\*)' >/dev/null && fr_bad="$fr_bad an address of another site is written in the main site's files;"
  for f in $(node tools/address.js --front-files); do case "$f" in index.html|art/index.json) ;; *) [ -e "public/$f" ] && fr_bad="$fr_bad main/$f has the name of a file of the site itself;" ;; esac; done
  [ -e public/js/front.js ] || [ -e public/css/front.css ] && fr_bad="$fr_bad the front door is in public/;"
  grep -qF 'QA.FRONT_PAGES = ["", "index.html", "studio.html", "replay.html", "steps.html", "lesson.html", "timeline.html", "move.html"];' public/js/core.js \
    && grep -qF 'QA.FRONT = QA.MOVED.mode === "front";' public/js/core.js && grep -qF 'QA.FRONT_KEEP = 3;' public/js/core.js \
    && grep -qF 'if (!shelfP && QA.FRONT) shelfP = Promise.resolve({});' public/js/core.js \
    && grep -q '^    front: true' public/js/core.js && grep -qF 'if (QA.MOVED.mode === "front" && !QA.isOn("front")) QA.MOVED.mode = "moved";' public/js/core.js || fr_bad="$fr_bad the pages of the main site, its three drawings or its empty shelf changed in js/core.js;"
  # THE DOG DRAWS ITSELF (28 Dec 2026, Clive, from his phone: "make the fromt page auto draw and not have the zoom
  # in pic of the apple in the dogs eye when it finishes drawing", and the zoom "slower and more detailed"). It
  # starts by itself only once the picture is in view, on a phone too, so a visit that never reaches the picture
  # fetches nothing heavy; never by itself for a visitor who asked for less motion; and only the front door asks
  # the engine for the slow zoom and the bare ending: the engine does neither unless asked, and no other page asks.
  grep -qF 'if (calm) return;' main/js/front.js && grep -qF '    }, { threshold: 0.5 }).observe($("heroBox"));' main/js/front.js \
    && grep -qF '    if (!window.IntersectionObserver) return go();' main/js/front.js \
    && grep -qF '    function go() { setTimeout(function () { if (!player && !document.hidden) watch(); }, 900); }' main/js/front.js \
    && [ "$(grep -c 'watch()' main/js/front.js)" = "2" ] && [ "$(grep -c 'go()' main/js/front.js)" = "3" ] \
    && grep -qF 'var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;' main/js/front.js \
    && grep -qF 'rest: 1, zoom: 2, bare: true,' main/js/front.js \
    && grep -qF 'this.zoom = opts.zoom > 0 ? opts.zoom : 0; this.bare = !!opts.bare; this._u = 0;' public/js/engine.js \
    && grep -qF 'else to = this.clock + dt * Math.min(this.speed, z ? 1 : 4);' public/js/engine.js \
    && grep -qF 'if (this.bare && i) ctx.globalAlpha = Math.max(0, Math.min(1, (this._u - i + 1) * 2));' public/js/engine.js \
    && ! grep -rqE 'bare: true|zoom: [0-9]' public/js \
    || fr_bad="$fr_bad the Dog must draw itself only once its picture is in view and never for a visitor who asked for less motion, and the slow zoom and the bare ending are the front door's alone (main/js/front.js, Journey in public/js/engine.js; run node tools/tests/front.js);"
  # The small print (leg 2, the switch smallprint): a page of words. No form, nothing to type into; it is one of the
  # main site's pages only while its switch is on; and it cannot be switched on with a blank left to fill in.
  if [ -f main/smallprint.html ]; then
    grep -n '<script' main/smallprint.html | head -1 | grep -q 'src="js/core.js"' && ! grep -qiE '<(form|input|textarea|select|button|iframe|img)[ >]' main/smallprint.html || fr_bad="$fr_bad the small print does not run js/core.js first, or holds a form, a picture or something to type into;"
    grep -qF 'if (QA.isOn("smallprint")) QA.FRONT_PAGES.push("smallprint.html");' public/js/core.js && grep -qE '^    smallprint: (true|false),' public/js/core.js \
      && grep -qF 'e.hidden = !QA.isOn("smallprint");' main/js/front.js && [ "$(grep -c 'smallprint.html' main/index.html)" = "$(grep -c 'data-small hidden' main/index.html)" ] || fr_bad="$fr_bad the small print's switch no longer decides whether it is a page of the main site, or the front door points at it without the switch;"
    grep -q '^    smallprint: true,' public/js/core.js && grep -rq 'TO FILL IN' main && fr_bad="$fr_bad the small print is switched on with a blank still to fill in (TO FILL IN);"
  fi
  grep -qF "const php = m.mode === 'front' ? (m.accounts ? 'front' : 'moved') : m.mode;" tools/address.js && grep -qF "const accounts = mode === 'front' && /^    accounts: true,/m.test(fs.readFileSync(path.join(dir, 'js', 'core.js'), 'utf8'));" tools/address.js \
    || fr_bad="$fr_bad the server's program at the main site would no longer say moved while the switch accounts is off;"
  # THE SIGN-IN SCRIPT AT THE MAIN SITE (reshaped by the run accounts, leg A4). With the switch accounts OFF it is
  # silent there (QUIET), as before. With it on, only the acct questions and the locker's eight drawing questions
  # are ever asked there (mayAsk); everything of AJ's stays silent (FRONT): her state, what is hidden, what is on
  # show, friends, names, invite words. Ten places in the script can ask the server; an eleventh fails here.
  # (28 Dec 2026, the run paying, leg P5, Clive: "Yes to all seven": the line mayAsk now ends "|| mayPay(action)",
  # and mayPay is true only with the switch paying on, at the main site, for the questions rule 3e names. And the
  # places that can ask are ELEVEN: the new one, payGet, reads what an account is told about its membership and
  # its family, and asks only where mayPay says so. A twelfth fails here.)
  [ "$(grep -c 'if (FRONT) return Promise.resolve' public/js/aj.js)" = "5" ] && grep -qF 'if (!hiddenP && FRONT) hiddenP = Promise.resolve(norm(null));' public/js/aj.js \
    && [ "$(grep -c 'if (FRONT || !QA.isOn' public/js/aj.js)" = "1" ] && [ "$(grep -c 'if (QUIET || !QA.isOn' public/js/aj.js)" = "1" ] \
    && grep -qF 'var ACCT = FRONT && !!QA.isOn && QA.isOn("accounts");' public/js/aj.js && grep -qF 'var QUIET = FRONT && !ACCT;' public/js/aj.js \
    && grep -qF 'function mayAsk(action) { return !FRONT || (ACCT && /^(acct(-[a-z-]+)?|locker-(list|thumb|put|add|pic|mark|take|get))(&|$)/.test(action)) || mayPay(action); }' public/js/aj.js \
    && grep -qF 'var PAY = ACCT && QA.isOn("paying");' public/js/aj.js \
    && grep -qF 'if (!mayAsk(action)) return Promise.resolve({ status: 0, error: "offline" });' public/js/aj.js \
    && grep -qF 'if (QUIET) return Promise.resolve({ ok: false, signedIn: false, open: false, name: "", count: null });' public/js/aj.js \
    && grep -qF 'if (!mayAsk("locker-list")) return Promise.resolve({ ok: false, status: 0, error: "offline" });' public/js/aj.js \
    && grep -qF '|| !mayAsk("locker-thumb")) return Promise.resolve("");' public/js/aj.js \
    && [ "$(grep -c 'fetch(' public/js/aj.js)" = "11" ] && [ "$(grep -c 'API + (ACCT ? "?a=acct" : "?a=locker")' public/js/aj.js)" = "1" ] \
    || fr_bad="$fr_bad the sign-in script is no longer silent at the main site (with the switch accounts off it asks nothing there; with it on, only the account's own questions);"
  fr_big="$(find main -type f ! -path 'main/art/*' ! -path 'main/img/*' -exec cat {} + | tr -d '\r' | wc -c | tr -d ' ')"
  # 104 KB from 29 Dec 2026, for new words at the top of the front door (Clive: "Yes, rewrite it", to "the weight limit raised a little"); before that 100 KB.
  [ "$fr_big" -le 106496 ] || fr_bad="$fr_bad the front door's own files are over 104 KB;"
  [ -z "$(find main/art main/img -type f -size +12M 2>/dev/null)" ] || fr_bad="$fr_bad a piece of the main site is over 12 MB;"
  # The rehearsal: two copies of public/, one stamped "moved", one "front". They may differ only as said above.
  fr_tmp="$(mktemp -d)"
  cp -a public "$fr_tmp/moved" && cp -a public "$fr_tmp/front" \
    && node tools/address.js --stamp "$fr_tmp/moved" --as https://first.example --mode moved --to https://second.example >/dev/null 2>&1 \
    && node tools/address.js --stamp "$fr_tmp/front" --as https://first.example --mode front --to https://second.example >/dev/null 2>&1 \
    || fr_bad="$fr_bad a copy could not be stamped as the main site;"
  fr_diff="$(diff -rq "$fr_tmp/moved" "$fr_tmp/front" 2>/dev/null | sed -E "s#$fr_tmp/(moved|front)/?##g" | sort | tr '\n' ';')"
  # (With the switch accounts ON the server's program differs too, by its one line: "front" in place of "moved". Rule 3d.)
  fr_acct=""; grep -q '^    accounts: true,' public/js/core.js && fr_acct="yes"
  # (With the switch paying ON as well, since 29 Dec 2026, by one more line, named word for word: PAYING true in place of
  # false, as the contract of the run paying says tools/address.js writes it; and with payopen on too, by PAYOPEN the
  # same way. Rule 3e holds who is told. Nothing else may differ, and with paying off it is the one line, as before.)
  fr_php="< const MOVED_MODE = 'moved';;> const MOVED_MODE = 'front';;"
  if grep -q '^    paying: true,' public/js/core.js; then
    fr_php="$fr_php< const PAYING = false;;> const PAYING = true;;"
    ! grep -q '^    payopen: true,' public/js/core.js || fr_php="$fr_php< const PAYOPEN = false;;> const PAYOPEN = true;;"
  fi
  [ -z "$fr_acct" ] || [ "$(diff "$fr_tmp/moved/api/aj.php" "$fr_tmp/front/api/aj.php" | grep '^[<>]' | sed -E 's/^([<>] const PAYOPEN = (true|false);) .*$/\1/' | tr '\n' ';')" = "$fr_php" ] \
    || fr_bad="$fr_bad with accounts on, the server's program in the main site's copy may differ from the moved copy by its one line only (and, with paying on, by the line PAYING, with payopen on by the line PAYOPEN, and by no other);"
  fr_want="$( { echo "Files index.html and index.html differ"; echo "Files art/index.json and art/index.json differ"; echo "Files js/core.js and js/core.js differ"; \
    [ -n "$fr_acct" ] && echo "Files api/aj.php and api/aj.php differ"; \
    for f in $(node tools/address.js --front-files); do case "$f" in index.html|art/index.json) ;; */*) d="${f%/*}"; [ -d "public/$d" ] && echo "Only in $d: ${f##*/}" || echo "Only in : ${d%%/*}" ;; *) echo "Only in : $f" ;; esac; done; } | sort -u | tr '\n' ';')"
  [ "$fr_diff" = "$fr_want" ] || fr_bad="$fr_bad a copy stamped front differs from one stamped moved by more than the main site's own files ($fr_diff);"
  [ "$(diff "$fr_tmp/moved/js/core.js" "$fr_tmp/front/js/core.js" 2>/dev/null | grep -c '^[<>]')" = "2" ] || fr_bad="$fr_bad the first script of a front copy differs from a moved one by more than its one line;"
  fr_says="moved"; [ -n "$fr_acct" ] && fr_says="front"   # (what the server's program in that copy says: "front" only with the switch accounts on)
  grep -q "^const MOVED_MODE = '$fr_says';" "$fr_tmp/front/api/aj.php" 2>/dev/null && grep -q 'src="js/front.js"' "$fr_tmp/front/index.html" 2>/dev/null \
    && grep -q '<meta property="og:url" content="https://first.example/"' "$fr_tmp/front/index.html" 2>/dev/null || fr_bad="$fr_bad a front copy does not have the front door as its front page, or its server program does not say $fr_says (moved, or front once the switch accounts is on);"
  rm -rf "$fr_tmp"
  grep -q "^const MOVED_MODE = '';" public/api/aj.php && grep -qF 'QA.MOVED = { mode: "", to: "" };' public/js/core.js || fr_bad="$fr_bad the project's own files say paused, moved or front;"
  [ -f tools/tests/front.js ] || fr_bad="$fr_bad tools/tests/front.js is missing;"
  [ -z "$fr_bad" ] && ok "The main site (a copy stamped front): its files live in main/ and are only laid over a copy; the front door sends nothing, asks the server nothing and loads nothing from elsewhere; every page but its own still goes on to AJ's address; the server's program there still says moved." \
    || say "The main site changed:$fr_bad Read docs/ideas/mainsite.md, and run node tools/tests/front.js."
fi

# ---------------------------------------------------------------- 3c. AJ's studio for AJ and her friends only (28 Dec 2026)
# The switch friendsonly (Clive, 27 and 28 Dec 2026: "Yes", and "Just studio"). It counts only once the main site is
# live: QA.MAIN is written by tools/address.js from the one setting, and is empty until the setting says "front".
# Held here: the line is the setting's; only the studio's two doors to a NEW drawing are held; the server is asked
# through QA.aj.me alone (a device that never signed in asks nothing); nobody is turned away when the server does
# not answer; a drawing the device keeps is never held; and the notice has no link to the sign-in page (rule above).
fo_bad=""
fo_want=""; [ "$(node tools/address.js --plan 2>/dev/null | sed -n 's/^old_mode=//p')" = "front" ] && fo_want="$(node tools/address.js --plan | sed -n 's/^old=//p')"
grep -qF "  QA.MAIN = \"${fo_want}\";" public/js/core.js || fo_bad="$fo_bad js/core.js does not say the main site's address as the setting has it (node tools/address.js --write);"
grep -q '^    friendsonly: true' public/js/core.js \
  && grep -qF 'QA.FRIENDS_ONLY = !QA.MOVED.mode && /^https?:\/\/[a-z0-9.:-]+$/.test(QA.MAIN) && QA.MAIN !== QA.ADDRESS && location.origin === QA.ADDRESS && QA.isOn("friendsonly");' public/js/core.js || fo_bad="$fo_bad when it counts changed in js/core.js;"
[ "$(grep -l 'FRIENDS_ONLY' public/js/*.js | tr '\n' ' ')" = "public/js/core.js public/js/studio.js " ] || fo_bad="$fo_bad a script other than the studio's holds a door;"
[ "$(grep -c 'QA.FRIENDS_ONLY' public/js/studio.js)" = "4" ] \
  && grep -qF 'return QA.aj.me().then(function (m) { return !m || !m.ok || !!m.signedIn; }, function () { return true; });' public/js/studio.js \
  && grep -qF 'if (QA.FRIENDS_ONLY && !showNew.friend) { friendRoom().then(function (ok) { if (!ok) { friendOnly(); return; }' public/js/studio.js \
  && grep -qF 'if (QA.FRIENDS_ONLY && !fresh.friend) { friendRoom().then(function (ok) { if (!ok) { friendOnly(); return; }' public/js/studio.js || fo_bad="$fo_bad the studio's two doors, or who is let through, changed;"
[ -f tools/tests/friendsonly.js ] || fo_bad="$fo_bad tools/tests/friendsonly.js is missing;"
[ -z "$fo_bad" ] && ok "AJ's studio for AJ and her friends only (switch friendsonly): it counts only once the main site is live${fo_want:+ (it is: the setting says front)}, holds only a NEW studio drawing, never one the device keeps, and turns nobody away when the server does not answer." \
  || say "AJ's studio for AJ and her friends only changed:$fo_bad Read docs/ideas/mainsite.md, and run node tools/tests/friendsonly.js."

# ---------------------------------------------------------------- 3d. the main site's free accounts (the run accounts, 28 Dec 2026)
# docs/ideas/mainsite.md, THE CONTRACT (Clive: "yes to the rest. Can we make a one stop relay for these legs."). A SAFE
# part: built on a side line, both switches off, live only on his "Yes, go live". Held here: the two switches; the
# numbers (300 accounts, three drawings kept, three more in the bin); in the state "front" the server's program opens
# only the main site's own private folder, never the old one; where the site lives every acct question is refused
# before anything is looked at; in the state "front" everything but the acct questions and the locker's eight drawing
# questions is refused as moved; a letter is written into a folder ONLY on PHP's own server, and sent by the
# server's own post everywhere else; and accounts cannot be switched on while the small print's date is not set.
ac_bad=""
A=public/api/aj.php
grep -qE '^    accounts: (true|false),' public/js/core.js && grep -qE '^    joinopen: (true|false),' public/js/core.js || ac_bad="$ac_bad the switches accounts and joinopen are not both in js/core.js;"
grep -q '^    joinopen: true,' public/js/core.js && ! grep -q '^    accounts: true,' public/js/core.js && ac_bad="$ac_bad the front door's buttons (joinopen) are switched on without accounts;"
grep -q '^const ACCT_MAX = 300; ' $A && grep -q '^const ACCT_KEEP = 3; ' $A && grep -q '^const ACCT_BIN = 3; ' $A \
  || ac_bad="$ac_bad the numbers changed (300 free accounts, three drawings kept, three more in the bin: ask Clive first);"
grep -q '^const ACCT_CODE = 1800; ' $A && grep -q "^const ACCT_COOKIE = 'qa_acct';" $A || ac_bad="$ac_bad a code no longer lasts 30 minutes, or the account's cookie changed its name;"
pd="$(sed -n '/^function privateDir/,/^}/p' $A)"
echo "$pd" | grep -qF "\$main = MOVED_MODE === 'front';" \
  && echo "$pd" | grep -qF "\$outside = dirname(__DIR__, 2) . (\$main ? '/qriousart-main-private' : '/qriousart-private');" \
  && echo "$pd" | grep -qF "\$inside = __DIR__ . (\$main ? '/main-private' : '/private');" \
  && [ "$(grep -c "qriousart-private'" $A)" = "1" ] && [ "$(grep -c "dirname(__DIR__, 2)" $A)" = "1" ] && [ "$(grep -c "__DIR__ \. " $A)" = "2" ] \
  || ac_bad="$ac_bad the private folder: in the state front the program must open qriousart-main-private and never the old folder (privateDir);"
ac_gate="$(grep -n "^if (MOVED_MODE !== 'front' && strncmp(\$a, 'acct', 4) === 0) out(404, \['error' => 'unknown'\]);$" $A | cut -d: -f1)"
ac_front="$(grep -n "^if (MOVED_MODE === 'front') {$" $A | cut -d: -f1)"
ac_get="$(grep -n "^if (\$method === 'GET' || \$method === 'HEAD') {" $A | cut -d: -f1)"
[ -n "$ac_gate" ] && [ -n "$ac_front" ] && [ -n "$ac_get" ] && [ "$ac_gate" -lt "$ac_front" ] && [ "$ac_front" -lt "$ac_get" ] \
  || ac_bad="$ac_bad where the site lives an acct question must be refused before every other question (the line after the move's block);"
fb="$(sed -n "/^if (MOVED_MODE === 'front') {$/,/^}/p" $A)"
grep -qF "const FRONT_LOCKER = ['locker-list', 'locker-thumb', 'locker-put', 'locker-add', 'locker-pic', 'locker-mark', 'locker-take', 'locker-get'];" $A \
  && echo "$fb" | grep -qF "if (strncmp(\$a, 'acct', 4) !== 0 && !in_array(\$a, FRONT_LOCKER, true) && !\$paying) out(410, ['error' => 'moved', 'to' => MOVED_TO]);" \
  && echo "$fb" | grep -qF "\$paying = PAYING && preg_match('/^(pay|fam)(-|\$)/D', \$a) === 1;" && [ "$(echo "$fb" | grep -c 'paying')" = "3" ] \
  && echo "$fb" | grep -qF "header('Location: ' . \$to, true, 302);" \
  && [ "$(grep -c "MOVED_MODE === 'front'" $A)" -ge 2 ] \
  || ac_bad="$ac_bad in the state front everything but the acct questions, the locker's eight drawing questions and (only where PAYING is true) the questions that start pay or fam must be refused as moved, and a share link forwarded;"
po="$(sed -n '/^function acctPost/,/^}/p' $A)"
# (28 Dec 2026, the daily work, leg P4 of the run paying: PHP_SAPI is named a third time, in the one line that starts
# the daily work from the command line. Held in rule 3e. A letter is still written into a folder only on PHP's own server.)
[ "$(grep -c "PHP_SAPI" $A)" = "3" ] && [ "$(grep -c "PHP_SAPI === 'cli-server'" $A)" = "2" ] && sed -n '/^function payKeys/,/^}/p' $A | grep -q "PHP_SAPI === 'cli-server' && preg_match(" \
  && [ "$(grep -c "acct-post" $A)" = "1" ] && [ "$(grep -cE '(^|[^a-zA-Z_>])mail\(' $A)" = "1" ] \
  && echo "$po" | grep -qF "if (PHP_SAPI === 'cli-server') {" && echo "$po" | grep -qF "\$dir = privateDir() . '/acct-post';" \
  && echo "$po" | grep -qF "return @mail(\$to, \$subject, " && echo "$po" | grep -qF "\$from = 'info@' . parse_url(SITE, PHP_URL_HOST);" \
  && echo "$po" | grep -qF "if (\$to === '' || acctMail(\$to) !== \$to || preg_match('/[\\r\\n]/', \$subject)) return false;" \
  && [ "$(echo "$po" | grep -n "PHP_SAPI === 'cli-server'" | cut -d: -f1)" -lt "$(echo "$po" | grep -n "acct-post" | cut -d: -f1)" ] \
  && [ "$(echo "$po" | grep -n "^    }$" | head -1 | cut -d: -f1)" -lt "$(echo "$po" | grep -n "return @mail(" | cut -d: -f1)" ] \
  && ! sed '/^function payStripe/,/^}/d' $A | grep -qiE 'smtp|fsockopen|curl_|sendgrid|mailgun|postmark|api\.' \
  || ac_bad="$ac_bad the post: a letter must be written into a folder only on PHP's own server (acctPost), sent by the server's own post otherwise, from the info address made from SITE, and never to an odd address;"
# The small print says both wordings and shows the true one; accounts cannot be on with its date not set, and the
# date the server notes with an account's ticks is the page's own.
ac_day="$(grep -oE '<time data-acct="on" hidden datetime="[^"]*"' main/smallprint.html | sed -E 's/.*datetime="//; s/"$//')"
grep -qF 'e.hidden = (e.getAttribute("data-acct") === "on") !== QA.isOn("accounts");' main/js/front.js \
  && [ "$(grep -o 'data-acct="on"' main/smallprint.html | wc -l | tr -d ' ')" = "$(grep -o 'data-acct="on" hidden' main/smallprint.html | wc -l | tr -d ' ')" ] \
  && ! grep -q 'data-acct="off" hidden' main/smallprint.html && [ -n "$ac_day" ] && grep -q "^const ACCT_PRINT = '${ac_day}';" $A \
  || ac_bad="$ac_bad the small print must hold its words about accounts hidden until the switch shows them, and its date must be the one the server notes (ACCT_PRINT);"
grep -q '^    accounts: true,' public/js/core.js && { grep -rqE 'DATE-TO-SET|DATE TO SET' main $A || ! echo "$ac_day" | grep -qE '^20[0-9]{2}-[01][0-9]-[0-3][0-9]$'; } && ac_bad="$ac_bad accounts are switched on while the small print's new date is not set (DATE-TO-SET in main/smallprint.html and public/api/aj.php);"
# THE SERVER (leg A2). An account is found from its sign-in and never from the question; the locker's drawing
# questions find the account's one sketchbook the same way; AJ's sign-in never counts at the main site; one cookie
# more, set only by a sign-in; what is kept for an account is the contract's list; the limits; five letters.
lo="$(sed -n '/^function lockerOwner/,/^}/p' $A)"; lb="$(sed -n '/^function lockerBook/,/^}/p' $A)"; si="$(sed -n '/^function signedIn/,/^}/p' $A)"
# (28 Dec 2026, the family, leg P3 of the run paying: these two lines now ask famName and famBook, which answer the
# signed-in account's own sketchbook exactly as before, and in a family the one open on that device. Both are held
# in rule 3e, with famIn, which finds who is in from the sign-in and from nothing else.)
echo "$lo" | sed -n 5p | grep -qF "    if (MOVED_MODE === 'front') return famName();" \
  && echo "$lb" | sed -n 4p | grep -qF "    if (MOVED_MODE === 'front') return famBook();" \
  && echo "$si" | sed -n 3p | grep -qF "    if (MOVED_MODE === 'front') return false;" \
  && sed -n '/^function acctId/,/^}/p' $A | sed -n 3p | grep -qF "    if (MOVED_MODE !== 'front') return '';" \
  && grep -q "^    return preg_match('/^a\[0-9a-f\]{16}\$/D', \$id) ? 'acct-book-' \. \$id : '';$" $A \
  && [ "$(grep -c "acct-book-" $A)" = "1" ] \
  || ac_bad="$ac_bad at the main site the sketchbook must be the signed-in account's own, found from its sign-in (lockerOwner, lockerBook, signedIn, acctId, acctBook);"
[ "$(grep -A1 -E "^    case 'acct-(pass|mail|mail-code|name|tell|close)':" $A | grep -c "^        \$id = acctId();")" = "6" ] \
  && [ "$(grep -A2 -E "^    case 'acct-(pass|mail|mail-code|name|tell|close)':" $A | grep -c "^        if (\$id === '') out(401, \['error' => 'signed-out'\]);")" = "6" ] \
  && [ "$(grep -c "^    case 'acct-" $A)" = "12" ] && [ "$(grep -c "acctId()" $A)" = "17" ] \
  || ac_bad="$ac_bad a question about an account must find the account from its sign-in, first thing (12 questions, six of them signed in);"
[ "$(grep -c "sendCookie(\$t, \$until, ACCT_COOKIE);" $A)" = "1" ] && sed -n '/^function acctStart/,/^}/p' $A | grep -qF "sendCookie(\$t, \$until, ACCT_COOKIE);" \
  && [ "$(grep -c "acctStart(" $A)" = "6" ] && [ "$(grep -c "ACCT_COOKIE" $A)" = "5" ] \
  && sed -n '/^function acctSignins/,/^}/p' $A | grep -qF 'madeHere($s)' && sed -n '/^function acctStart/,/^}/p' $A | grep -qF "'at' => SITE" \
  || ac_bad="$ac_bad the account's cookie must be set only by a sign-in (acctStart, after a right code, a right password or a new password), and count only at its own address;"
grep -qF "\$all[\$id] = ['mail' => (string) \$w['mail'], 'hash' => (string) (\$w['hash'] ?? ''), 'name' => \$name === '' ? acctNameIdea() : \$name," $A \
  && grep -qF "'made' => acctDay(), 'ticks' => acctDay((int) \$w['made']), 'print' => ACCT_PRINT, 'last' => acctDay(), 'tell' => \$tell]" $A \
  && grep -qF "+ (\$tell ? ['told' => acctDay()] : []);" $A && [ "$(grep -c '^        \$all\[\$id\] = \[' $A)" = "1" ] \
  && [ "$(grep -c "\$all\[\$id\]\['[a-z]*'\] = " $A)" = "14" ] && [ "$(grep -c "^    \$all\[\$id\]\['pay'\] = \$new;$" $A)" = "1" ] && [ "$(grep -c "^    \$all\[\$id\]\['books'\] = \$books;$" $A)" = "1" ] && [ "$(grep -cE "\\\$all\[\\\$id\]\['(hash|last|mail|name|tell|told)'\] = " $A)" = "11" ] && [ "$(grep -c "REMOTE_ADDR" $A)" = "1" ] && grep -q "return gmdate('Y-m-d', " $A \
  || ac_bad="$ac_bad what is kept for an account changed (the contract's list: the address, the password scrambled, the name, three days, the small print's date, one tick and its day; the internet address only as a scrambled fingerprint). Ask Clive first, and change the small print first;"
grep -q '^const ACCT_SENT_ONE = 3; ' $A && grep -q '^const ACCT_SENT_ALL = 60; ' $A && grep -q '^const ACCT_FROM_ONE = 20; ' $A && grep -q '^const ACCT_ALL_TRIES = 300; ' $A \
  && grep -q '^const ACCT_DEVICES = 5; ' $A && grep -q '^const ACCT_NAME = 30; ' $A && grep -q '^const ACCT_MAIL = 190; ' $A \
  && grep -qF "if (MOVED_MODE === 'front' && !isset(\$index[\$id]) && acctCount(\$index, false) >= acctKeep()) out(409, ['error' => 'full', 'max' => acctKeep()]);" $A \
  && grep -qF "if (\$where === 'bin' && !\$binned && acctCount(\$index, true) >= acctKeep(true)) out(409, ['error' => 'bin-full', 'max' => acctKeep(true)]);" $A \
  && grep -qF "if (\$where !== 'bin' && \$binned && acctCount(\$index, false) >= acctKeep()) out(409, ['error' => 'full', 'max' => acctKeep()]);" $A \
  && grep -qF "return \$bin ? (\$member ? PAY_BIN : ACCT_BIN) : (\$member ? PAY_KEEP : ACCT_KEEP);" $A && [ "$(grep -c 'acctKeep(' $A)" = "5" ] && [ "$(grep -cE '\b(ACCT_KEEP|ACCT_BIN)\b' $A)" = "6" ] \
  && grep -qF "if (count(accts()) >= ACCT_MAX) out(403, ['error' => 'full']);" $A && grep -qF "if (count(\$all) >= ACCT_MAX) out(403, ['error' => 'full']);" $A \
  && [ "$(grep -c "if (!acctMaySend(" $A)" = "3" ] \
  || ac_bad="$ac_bad a limit changed (codes sent: 3 an address and 60 the site in an hour, 20 sign-ups from one place in a day; 300 wrong tries; five devices; three kept and three in the bin; 300 accounts at both halves of a sign-up);"
# (28 Dec 2026, leg P4 of the run paying: the post is asked in 12 places now, not 6. The six new ones are the six
# new letters, all in payLetter, held in rule 3e. The five letters here are as they were.)
[ "$(grep -c "acctPost(" $A)" = "12" ] && [ "$(sed -n '/^function acctLetter/,/^}/p' $A | grep -c "return acctPost(\$to, '")" = "5" ] \
  && [ "$(grep -c "acctLetter('code', \$mail, \$code)" $A)" = "2" ] && [ "$(grep -c "acctLetter('back', \$mail, \$code)" $A)" = "1" ] \
  && [ "$(grep -c "acctLetter('pass', (string) \$all\[\$id\]\['mail'\])" $A)" = "2" ] && [ "$(grep -c "acctLetter('mail', \$old)" $A)" = "1" ] && [ "$(grep -c "acctLetter('closed', \$mail)" $A)" = "1" ] \
  && [ "$(grep -c "acctLetter(" $A)" = "8" ] \
  || ac_bad="$ac_bad the letters: five, the same words for everyone, each sent from one place in the program (acctLetter), and nothing typed in one but the address it goes to;"
# THE POST (leg A3): the five letters by their names, lines kept short, and the upload's last read knows the state.
al="$(sed -n '/^function acctLetter/,/^}/p' $A)"
for sub in 'Your QriousArt code' 'Getting back in to QriousArt' 'Your QriousArt password was changed' 'Your QriousArt email address was changed' 'Your QriousArt account is closed'; do
  echo "$al" | grep -qF "return acctPost(\$to, '$sub', \"Hello,\\n\\n" || ac_bad="$ac_bad the letter \"$sub\" is missing or no longer starts Hello;"
done
echo "$po" | grep -qF "\$body = wordwrap(\$body, 76, \"\\n\", false);" && echo "$al" | grep -qF "\$site = \"    \" . SITE . \"\\n\";" \
  && ! echo "$al" | grep -qE "\\\$(name|pw|in|_|w|c)\b" && [ "$(echo "$al" | grep -c 'SITE')" = "1" ] \
  || ac_bad="$ac_bad a letter must be words only, the same for everyone: its lines kept short, the site's own address its only link, and nothing a person typed in it (acctLetter);"
grep -qF 'acct="$(curl -sS --max-time 20 "$OLD/api/aj.php?a=acct" || true)"' .github/workflows/publish.yml \
  && grep -qF "if [ \"\$OLD_MODE\" = \"front\" ] && grep -q '^    accounts: true,' public/js/core.js; then" .github/workflows/publish.yml \
  && [ "$(grep -c "grep -q '^    accounts: true,' public/js/core.js" .github/workflows/publish.yml)" = "2" ] \
  || ac_bad="$ac_bad the upload must tell the first address's program front only with the switch accounts on, and read an account question back after it uploads (.github/workflows/publish.yml);"
# A sign-up's code works only with the password of its own sign-up, and one sign-up never takes another's place.
jc="$(sed -n "/^    case 'acct-code':/,/^    case 'acct-in':/p" $A)"; jj="$(sed -n "/^    case 'acct-join':/,/^    case 'acct-code':/p" $A)"
echo "$jc" | grep -qF "&& \$pw !== '' && length(\$pw) <= MAX_LEN && password_verify(\$pw, (string) (\$one['hash'] ?? ''))) \$at = \$i;" \
  && echo "$jc" | grep -qF "if (!acctCodeGood(\$waiting, \$at, acctCode(\$in['code'] ?? null))) {" && ! echo "$jc" | grep -q "acctWaitAt(" \
  && ! echo "$jj" | grep -q "acctWait(" && echo "$jj" | grep -qF "\$waiting[] = ['kind' => 'join', " \
  || ac_bad="$ac_bad a sign-up's code must work only with the password typed with that sign-up, and a second sign-up for an address must never take the place of the first (acct-join, acct-code);"
# The rehearsal: the copy the upload makes for the first address is told "front" ONLY with the switch accounts on,
# and then differs from the copy of today by that switch's line and the program's one word, and by nothing else.
# (Since 29 Dec 2026 the program's lines are named word for word, not counted: with the switch paying on, the line PAYING
# goes with the word "front", and with payopen on the line PAYOPEN, as the contract of the run paying says. No other.)
ac_php="< const MOVED_MODE = 'moved';;> const MOVED_MODE = 'front';;"
if grep -q '^    paying: true,' public/js/core.js; then
  ac_php="$ac_php< const PAYING = false;;> const PAYING = true;;"
  ! grep -q '^    payopen: true,' public/js/core.js || ac_php="$ac_php< const PAYOPEN = false;;> const PAYOPEN = true;;"
fi
ac_tmp="$(mktemp -d)"
cp -a public "$ac_tmp/off" && cp -a public "$ac_tmp/on" && sed -i -E 's/^    accounts: (true|false),/    accounts: false,/' "$ac_tmp/off/js/core.js" && sed -i -E 's/^    accounts: (true|false),/    accounts: true,/' "$ac_tmp/on/js/core.js" \
  && node tools/address.js --stamp "$ac_tmp/off" --as https://first.example --mode front --to https://second.example >/dev/null 2>&1 \
  && node tools/address.js --stamp "$ac_tmp/on" --as https://first.example --mode front --to https://second.example >/dev/null 2>&1 \
  && grep -q "^const MOVED_MODE = 'moved';" "$ac_tmp/off/api/aj.php" && grep -q "^const MOVED_MODE = 'front';" "$ac_tmp/on/api/aj.php" \
  && [ "$(diff -rq "$ac_tmp/off" "$ac_tmp/on" | sed -E "s#$ac_tmp/(off|on)/##g" | sort | tr '\n' ';')" = "Files api/aj.php and api/aj.php differ;Files js/core.js and js/core.js differ;" ] \
  && [ "$(diff "$ac_tmp/off/api/aj.php" "$ac_tmp/on/api/aj.php" | grep '^[<>]' | sed -E 's/^([<>] const PAYOPEN = (true|false);) .*$/\1/' | tr '\n' ';')" = "$ac_php" ] && [ "$(diff "$ac_tmp/off/js/core.js" "$ac_tmp/on/js/core.js" | grep -c '^[<>]')" = "2" ] \
  || ac_bad="$ac_bad the copy for the first address must be told front only with the switch accounts on, and differ from today's copy by nothing else (tools/address.js);"
rm -rf "$ac_tmp"
# THE PAGES (leg A4). The account page is one of the main site's own files and one of its pages only while the
# switch accounts is on. It asks the server nothing itself: every question goes through the one sign-in script
# (QA.aj.acct), which rule 3b holds silent with the switch off. It loads five scripts of this site and nothing else.
# The front door's buttons are hidden in the page and shown only with both switches on, and are plain links.
# A drawing goes up from the account page only by the tap on "Save the chosen drawings to my account" (the same one
# line of copies My timeline's "Save them now" uses). A password is put in a question and nowhere else. At the main
# site My timeline offers nothing of AJ's (her sign-in, what is on show, friends).
if [ -f main/account.html ]; then
  [ "$(grep -o '<script[^>]*>' main/account.html | tr '\n' ' ')" = '<script src="js/core.js"> <script src="js/aj.js"> <script src="js/front.js"> <script src="js/engine.js"> <script src="js/account.js"> ' ] \
    && ! grep -qiE '<(iframe|img|link[^>]*href="(https?:)?//|form[^>]*action)' main/account.html && grep -q '<meta name="robots" content="noindex">' main/account.html \
    || ac_bad="$ac_bad the account page loads something other than its five scripts, or a form there has somewhere to send itself;"
  grep -qF 'if (QA.isOn("accounts")) QA.FRONT_PAGES.push("account.html");' public/js/core.js && [ "$(grep -c 'account\.html' public/js/core.js)" = "1" ] \
    || ac_bad="$ac_bad the account page must be one of the main site's pages only while the switch accounts is on (js/core.js);"
  grep -qF 'if (!A || !A.on) { location.replace("index.html"); return; }' main/js/account.js \
    && ! grep -qE 'fetch\(|\.cookie|QA\.settings\.set|QA\.store\.(save|put|remove|delete|clear)|QA\.bin\.|innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|new Function' main/js/account.js \
    && [ "$(grep -c 'LK\.keepMany(' main/js/account.js)" = "1" ] && grep -qF 'saving = LK.keepMany(ids);' main/js/account.js && grep -qF 'go.onclick = function () {' main/js/account.js \
    && [ "$(grep -c 'LK\.' main/js/account.js)" = "2" ] && grep -qF 'var states = ids.map(function (id) { return LK.autoState(id); });' main/js/account.js \
    || ac_bad="$ac_bad the account page's script must ask only through QA.aj.acct, send a drawing only by the tap on Save the chosen drawings, and change nothing the device keeps;"
  ! grep -qE 'console\.|history\.|location\.(hash|search|href) *=|setItem|\.name *=|postMessage|navigator\.(clipboard|sendBeacon)|\.textContent = [^;]*(pw|Pass)' main/js/account.js \
    && grep -qF 'if (view !== "code") held = null;' main/js/account.js && grep -qF 'function clear() { Array.prototype.forEach.call(arguments, function (id) { $(id).value = ""; }); }' main/js/account.js \
    || ac_bad="$ac_bad the account page's script may put a password in the question that needs it and nowhere else: not in the address bar, a note on the device, the page's words or anywhere it could be read later;"
  # The small print in a box over the sign-up form (28 Dec 2026): the form's tick is given only by the tick at the END
  # of the small print's words, by the person's own tap (never by scrolling alone, never ticked in the page); the words
  # are this site's own small print page and nothing else.
  [ "$(grep -c 'terms\.checked *=' main/js/account.js)" = "1" ] && grep -qF 'terms.checked = agree.checked;' main/js/account.js \
    && [ "$(grep -c 'agree\.checked *=' main/js/account.js)" = "1" ] && grep -qF 'agree.checked = !!given;' main/js/account.js && ! grep -qE '\.checked *= *true' main/js/account.js \
    && grep -qF 'terms.addEventListener("click", function (ev) { if (terms.checked && spShow(false)) ev.preventDefault(); });' main/js/account.js \
    && grep -qF 'agree.addEventListener("change", function () {' main/js/account.js && ! grep -qE 'addEventListener\("scroll"|onscroll|IntersectionObserver' main/js/account.js \
    && [ "$(grep -c 'createElement("iframe")' main/js/account.js)" = "1" ] && [ "$(grep -cE '\.src *=' main/js/account.js)" = "1" ] && grep -qF 'f.src = "smallprint.html";' main/js/account.js \
    && ! grep -qiE '<input[^>]*checked' main/account.html && [ "$(grep -c 'id="spAgree"' main/account.html)" = "1" ] \
    && [ "$(tr '\n' ' ' < main/account.html | grep -oE '<dialog class="sp" id="spBox".*id="spText".*id="spAgree".*</dialog>' | wc -l | tr -d ' ')" = "1" ] \
    || ac_bad="$ac_bad the small print's tick must be given only at the end of the small print in its box, by the person, and the box may show only this site's own small print page;"
  # (Seven things on the front door are for when accounts are open: the two buttons, a line on the Free card and four
  # sentences. Each is hidden in the page itself. The four sentences have their wording of today beside them, marked "off".)
  # (28 Dec 2026, the run paying, leg P5: the front door names the account page on FOUR lines now. The two new ones
  # are the links "Become a member", hidden in the page and shown only with the switch payopen: rule 3e holds them.)
  [ "$(grep -o 'data-join hidden' main/index.html | wc -l | tr -d ' ')" = "7" ] && [ "$(grep -o 'data-join="off"' main/index.html | wc -l | tr -d ' ')" = "4" ] \
    && [ "$(grep -o 'data-join' main/index.html | wc -l | tr -d ' ')" = "11" ] && [ "$(grep -c 'account\.html' main/index.html)" = "4" ] \
    && grep -qF 'function (e) { e.hidden = (e.getAttribute("data-join") === "off") === (QA.isOn("accounts") && QA.isOn("joinopen")); });' main/js/front.js \
    || ac_bad="$ac_bad the front door's two buttons and its words about accounts must be hidden in the page, shown only with both switches on, and the buttons lead only to the account page;"
  grep -qF 'var AJ = QA.aj && QA.isOn("signin") && !QA.FRONT ? QA.aj : null;' public/js/timeline.js \
    && grep -qF 'var PO = QA.aj && !second && !QA.FRONT && QA.isOn("signin") && QA.isOn("shelf") && QA.isOn("post") ? QA.aj.post : null;' public/js/timeline.js \
    && grep -qF 'var FR = QA.aj && !second && !QA.FRONT && QA.isOn("friends") && QA.isOn("locker") ? QA.aj.friend : null;' public/js/timeline.js \
    || ac_bad="$ac_bad at the main site My timeline must offer nothing of AJ's (her sign-in, what is on show, friends);"
  [ "$(grep -c 'ask("acct-' public/js/aj.js)" = "12" ] && grep -qF 'on: ACCT,' public/js/aj.js \
    && grep -qF 'if (ACCT) { if (l.signedIn && /^[0-9a-f]{16}$/.test(l.who || "")) localStorage.setItem(WHO, l.who); }' public/js/aj.js \
    && ! grep -E 'ask\("acct-' public/js/aj.js | grep -qE 'localStorage|sessionStorage' \
    || ac_bad="$ac_bad the account questions in the sign-in script changed (twelve doors, each asked in one place; the shared-device key is the server's own);"
  [ -f tools/tests/accounts.js ] || ac_bad="$ac_bad tools/tests/accounts.js is missing;"
fi
[ -x tools/accounts-test.sh ] || ac_bad="$ac_bad tools/accounts-test.sh is missing;"
[ -z "$ac_bad" ] && ok "The main site's free accounts (switches accounts and joinopen, the run accounts): 300 accounts, three drawings and three in the bin; the state front opens only the main site's own private folder and refuses everything of AJ's; where the site lives every acct question is refused; a letter is written to a folder only on PHP's own server." \
  || say "The main site's free accounts changed:$ac_bad Read docs/ideas/mainsite.md (THE CONTRACT), ask Clive first, then run bash tools/accounts-test.sh."

# ---------------------------------------------------------------- 3e. memberships and the family account
# MEMBERSHIPS AND THE FAMILY ACCOUNT AT THE MAIN SITE (the run paying, the main site's leg 4; switches paying and
# payopen; docs/ideas/paying.md, THE CONTRACT). A SAFE part: Clive's yes for anything here. A check is only ever
# made stricter here. To loosen one, ask Clive first. The tests that try it: bash tools/paying-test.sh.
pay_bad=""
# The two switches. payopen only counts with paying, paying only with accounts; and paying cannot be on while the
# small print's date has not been set for it (rule 10: the small print changes first, with a new date).
grep -qE '^    paying: (true|false),' public/js/core.js && grep -qE '^    payopen: (true|false),' public/js/core.js \
  || pay_bad="$pay_bad the switches paying and payopen are gone from public/js/core.js;"
grep -q '^    payopen: true,' public/js/core.js && ! grep -q '^    paying: true,' public/js/core.js && pay_bad="$pay_bad the switch payopen is on without paying;"
grep -q '^    paying: true,' public/js/core.js && ! grep -q '^    accounts: true,' public/js/core.js && pay_bad="$pay_bad the switch paying is on without accounts;"
pay_day="$(sed -n "s/^const ACCT_PRINT = '\(20[0-9][0-9]-[01][0-9]-[0-3][0-9]\)';$/\1/p" $A | tr -d '-')"
grep -q '^    paying: true,' public/js/core.js && { grep -rq 'PAY-DAY-TO-SET' main $A || [ "${pay_day:-0}" -le 20261228 ]; } \
  && pay_bad="$pay_bad paying is switched on while the small print's date is not set for it (PAY-DAY-TO-SET in main/smallprint.html; the date there and ACCT_PRINT in public/api/aj.php must be the day paying goes on);"
# The small print holds both wordings and shows the true one: every wording for paying is hidden in the page.
[ "$(grep -o 'data-pay="on"' main/smallprint.html | wc -l | tr -d ' ')" = "$(grep -o 'data-pay="on" hidden' main/smallprint.html | wc -l | tr -d ' ')" ] \
  && [ "$(grep -o 'data-pay="on" hidden' main/smallprint.html | wc -l | tr -d ' ')" -ge 10 ] && ! grep -q 'data-pay="off" hidden' main/smallprint.html \
  && grep -qF 'var pay = QA.isOn("accounts") && QA.isOn("paying");' main/js/front.js && grep -qF 'else if ((v === "on") !== pay) e.hidden = true;' main/js/front.js \
  || pay_bad="$pay_bad the small print must hold both wordings about memberships, the new one hidden in the page and shown only with accounts and paying both on (main/js/front.js);"
# THE NUMBERS CLIVE SET (rule 6): 500, four, 100.
grep -q '^const PAY_KEEP = 500; ' $A && grep -q '^const FAM_BOOKS = 4; ' $A && grep -q '^const PAY_FOUND = 100; ' $A \
  && [ "$(grep -cE '^const (PAY_KEEP|FAM_BOOKS|PAY_FOUND) = ' $A)" = "3" ] \
  || pay_bad="$pay_bad the numbers Clive set changed: 500 drawings in a member's sketchbook, four sketchbooks in a family, 100 founding marks (PAY_KEEP, FAM_BOOKS, PAY_FOUND);"
# In the project's own file paying is off: only tools/address.js ever writes true, into a copy made for the first address.
[ "$(grep -cE '^const PAYING = ' $A)" = "1" ] && grep -q '^const PAYING = false;$' $A && [ "$(grep -cE '^const PAYOPEN = ' $A)" = "1" ] && grep -q '^const PAYOPEN = false; ' $A \
  || pay_bad="$pay_bad in the project's own public/api/aj.php PAYING and PAYOPEN must say false (only tools/address.js writes true, into the first address's copy);"
# WHERE THE SITE LIVES EVERY pay AND fam QUESTION IS REFUSED, before anything is looked at.
pay_gate="$(grep -nxF "if (MOVED_MODE !== 'front' && preg_match('/^(pay|fam)(-|\$)/D', \$a) === 1) out(404, ['error' => 'unknown']);" $A | cut -d: -f1)"
pay_front="$(grep -n "^if (MOVED_MODE === 'front') {$" $A | cut -d: -f1)"
[ -n "$pay_gate" ] && [ -n "$pay_front" ] && [ "$pay_gate" -lt "$pay_front" ] && [ "$(grep -n "^if (MOVED_MODE === 'moved') {$" $A | cut -d: -f1)" -lt "$pay_gate" ] \
  || pay_bad="$pay_bad where the site lives every pay and fam question must be refused before any other question is looked at (the line after the acct one);"
# STRIPE'S MESSAGE IS THE ONLY QUESTION THAT MAY COME FROM OUTSIDE A BROWSER. Every other change needs the site's
# own header, and between the line that turns away everything but a POST and the line that asks for that header
# there may be one line of code and no other: the door for Stripe's message, open only where paying is.
pay_door="$(sed -n "/^if (\$method !== 'POST') out(405, \['error' => 'method'\]);$/,/^if ((\$_SERVER\['HTTP_X_QRIOUSART'\] ?? '') !== '1') out(403, \['error' => 'forbidden'\]);$/p" $A | sed '1d;$d' | grep -vE '^[[:space:]]*(//.*)?$')"
[ "$(grep -c "HTTP_X_QRIOUSART" $A)" = "1" ] && [ "$(grep -cF "if ((\$_SERVER['HTTP_X_QRIOUSART'] ?? '') !== '1') out(403, ['error' => 'forbidden']);" $A)" = "1" ] \
  && [ "$pay_door" = "if (PAYING && \$a === 'pay-hook') payHook();" ] \
  && [ "$(grep -c "'pay-hook'" $A)" -le 1 ] \
  || pay_bad="$pay_bad Stripe's message must be the only question let past the site's own header, by one line and no other (if (PAYING && \$a === 'pay-hook') payHook(););"
# NOTHING SHAPED LIKE A STRIPE KEY, A SIGNING SECRET OR A PRODUCT REFERENCE IS ANYWHERE IN THE PROJECT. The key file
# is made by Clive's own hand on the server and nowhere else. (The tests make up their own by chance on each run.)
pay_keys="$(grep -rIlE --exclude-dir=.git --exclude-dir=node_modules '(sk|rk|pk)_(test|live)_[A-Za-z0-9]{10,}|whsec_[A-Za-z0-9]{10,}|(price|prod)_[A-Za-z0-9]{10,}' . 2>/dev/null | tr '\n' ' ')"
[ -z "$pay_keys" ] || pay_bad="$pay_bad something shaped like a Stripe key, signing secret or product reference is in the project (in: $pay_keys): take it out, and if it was real, tell Clive to make a new one in Stripe at once;"
[ -z "$(find . -name 'pay-key*' -not -path './.git/*' -not -path './node_modules/*' 2>/dev/null)" ] || pay_bad="$pay_bad a key file (pay-key) is in the project: it belongs only on the server, by Clive's hand;"
# NO PRICE IS WRITTEN IN THE PROGRAM: the sums are set by Clive in Stripe, and shown on the site's own pages.
grep -qE '£|&pound;|GBP|[0-9] *pounds' $A && pay_bad="$pay_bad a sum of money is written in the server's program: the prices are Clive's, set in Stripe;"
# ---- the server's paying questions (leg P2)
# THE KEY FILE IS READ IN ONE PLACE (payKeys), only at the main site with PAYING true, and never written by the program.
pk="$(sed -n '/^function payKeys/,/^}/p' $A)"
[ "$(grep -c "pay-key\.php'" $A)" = "1" ] && echo "$pk" | grep -qF "\$file = privateDir() . '/pay-key.php';" \
  && echo "$pk" | grep -qF "if (MOVED_MODE !== 'front' || !PAYING) return \$k;" \
  && echo "$pk" | grep -qF "if (trim((string) array_shift(\$lines)) !== '<?php http_response_code(404); exit; ?>') return \$k;" \
  && echo "$pk" | grep -qF "|| \$got['one'] === \$got['family']) return \$k;" \
  && [ "$(echo "$pk" | grep -c "PHP_SAPI === 'cli-server'")" = "1" ] && ! grep -E "(file_put_contents|writeData|putFile|unlink|rename|chmod|copy)\(.*pay-key" $A | grep -q . \
  || pay_bad="$pay_bad the key file must be read in one place (payKeys), only at the main site with PAYING true, used only with its first line and all four of its lines, and never written by the program;"
# NO KEY, SECRET OR PRODUCT REFERENCE IN AN ANSWER OR A LETTER: nothing read from the key file is ever handed to out() or to the post.
grep -E "(^|[^a-zA-Z_])(out|acctPost|acctLetter|error_log|file_put_contents|writeData)\(.*(\\\$k\[|\\\$got\[|payKeys\(\)\[)" $A | grep -q . \
  && pay_bad="$pay_bad something read from the key file is put in an answer, a letter or a file;"
# THE ONE PLACE THE PROGRAM TALKS TO ANOTHER SERVER (payStripe): Stripe's, by four questions and no other.
px="$(sed -n '/^function payStripe/,/^}/p' $A)"
[ "$(grep -oE "https?://[A-Za-z0-9.-]+" $A | sort -u | grep -c .)" = "7" ] \
  && [ "$(grep -oE "https?://[A-Za-z0-9.-]+" $A | sort -u | grep -vE "^https://([a-z]+\.)?$(node tools/address.js --print | sed -E 's#^https?://([a-z]+\.)?##; s#\.#\\.#g')\$" | tr '\n' ' ')" = "http://127 https://api.stripe.com https://billing.stripe.com https://checkout.stripe.com https://ogp.me " ] \
  && [ "$(grep -c 'https://api\.stripe\.com' $A)" = "1" ] && echo "$px" | grep -qF "\$url = (\$k['at'] !== '' ? \$k['at'] : 'https://api.stripe.com') . \$path;" \
  && echo "$px" | grep -qF "|| !preg_match('#^/v1/(checkout/sessions|billing_portal/sessions|subscriptions/sub_[A-Za-z0-9]{6,120})\$#D', \$path)) return [0, []];" \
  && [ "$(grep -c 'curl_' $A)" = "$(echo "$px" | grep -c 'curl_')" ] && [ "$(grep -c 'stream_context_create' $A)" = "1" ] && echo "$px" | grep -q 'stream_context_create' \
  && [ "$(grep -c 'payStripe(' $A)" = "4" ] && [ "$(grep -c 'payAsk(' $A)" = "4" ] && [ "$(grep -cE "pay(Stripe|Ask)\('(GET|POST|DELETE)', '/v1/" $A)" = "5" ] \
  && [ "$(grep -c "payAsk('POST', '/v1/checkout/sessions', " $A)" = "1" ] && [ "$(grep -c "payAsk('POST', '/v1/billing_portal/sessions', \['customer' => \$cus, 'return_url' => SITE \. '/account.html'\]);" $A)" = "1" ] \
  && [ "$(grep -cE "pay(Stripe|Ask)\('(GET|DELETE)', '/v1/subscriptions/' \. \\\$sub\)" $A)" = "3" ] \
  || pay_bad="$pay_bad the program must talk to one other server only, Stripe's, in one place (payStripe), by four questions: a payment started, a membership read, a membership stopped, the page to manage one;"
# A PAYMENT IS STARTED with the kind, the two addresses to come back to and our own reference: never an address or a name.
ps="$(sed -n '/^function payStart/,/^}/p' $A)"
echo "$ps" | grep -qF "[\$code, \$s] = payAsk('POST', '/v1/checkout/sessions', ['mode' => 'subscription', 'line_items[0][price]' => \$k[\$kind], 'line_items[0][quantity]' => 1," \
  && echo "$ps" | grep -qF "'success_url' => SITE . '/account.html#thanks', 'cancel_url' => SITE . '/account.html#member'," \
  && echo "$ps" | grep -qF "'client_reference_id' => \$ref, 'subscription_data[metadata][ref]' => \$ref]);" \
  && echo "$ps" | grep -qF "\$ref = payRef(\$id);" && ! echo "$ps" | grep -qiE "mail|name|writeData" \
  && echo "$ps" | grep -qF "\$url = \$code === 200 ? payUrl(\$s['url'] ?? null, 'https://checkout.stripe.com/') : '';" \
  && grep -qF "\$url = \$code === 200 ? payUrl(\$s['url'] ?? null, 'https://billing.stripe.com/') : '';" $A \
  && grep -qF "return 'q' . substr(hash_hmac('sha256', 'pay:' . \$id, \$salt), 0, 32);" $A \
  || pay_bad="$pay_bad a payment must be started with the kind, the two addresses to come back to and our own reference and nothing else (never the email address or a name), nothing kept for it, and the browser sent only to Stripe's own pages (payStart, payManage, payRef);"
# STRIPE'S MESSAGE: refused unless its secret checks, before anything in it is read; one same refusal; no cookie, no
# sign-in; the account found from our own reference; Stripe asked for the membership as it is now.
ph="$(sed -n '/^function payHook/,/^}/p' $A)"; pa="$(sed -n '/^function payApply/,/^}/p' $A)"
[ "$pay_door" = "if (PAYING && \$a === 'pay-hook') payHook();" ] && [ "$(grep -c 'payHook(' $A)" = "2" ] && grep -q '^const PAY_HOOK_AGE = 300; ' $A \
  && echo "$ph" | grep -qF "if (\$k && \$t > 0 && \$raw !== '' && strlen(\$raw) <= 262144 && abs(time() - \$t) <= PAY_HOOK_AGE) {" \
  && echo "$ph" | grep -qF "\$want = hash_hmac('sha256', \$t . '.' . \$raw, \$k['hook']);" && echo "$ph" | grep -qF "foreach (\$sigs as \$sig) if (hash_equals(\$want, \$sig)) \$good = true;" \
  && echo "$ph" | grep -qF "\$e = \$good ? json_decode(\$raw, true) : null;" && [ "$(echo "$ph" | grep -c 'json_decode')" = "1" ] && [ "$(echo "$ph" | grep -c '\$good = ')" = "2" ] \
  && [ "$(grep -c "'error' => 'hook'" $A)" = "1" ] \
  && [ "$(echo "$ph" | grep -n "out(400, \['error' => 'hook'\]);" | cut -d: -f1)" -lt "$(echo "$ph" | grep -n '\$o\[' | head -1 | cut -d: -f1)" ] \
  && [ "$(echo "$ph" | grep -n '\$o = ' | cut -d: -f1)" -gt "$(echo "$ph" | grep -n "out(400, \['error' => 'hook'\]);" | cut -d: -f1)" ] \
  && ! echo "$ph$pa" | grep -qE 'sendCookie|setcookie|acctStart|startSignin|lockerStart|acctId\(\)|_COOKIE|acctSignins' \
  && ! echo "$ph$pa" | grep -qiE "mail|name" \
  && echo "$pa" | grep -qF "foreach (\$all as \$i => \$c) if (hash_equals(payRef((string) \$i), \$ref)) \$id = (string) \$i;" \
  && echo "$pa" | grep -qF "\$ref = \$s['metadata']['ref'] ?? '';" && [ "$(grep -c 'payApply(' $A)" = "2" ] \
  && echo "$ph" | grep -qF "[\$code, \$s] = payStripe('GET', '/v1/subscriptions/' . \$sub);" && echo "$ph" | grep -qF "if (\$code === 200) payApply(\$s, \$k);" \
  || pay_bad="$pay_bad Stripe's message must be refused unless its secret checks, before anything in it is read, by one same answer; set no cookie and sign nobody in; find the account from our own reference; and believe only what Stripe answers when asked for the membership (payHook, payApply);"
# WHAT IS KEPT FOR A MEMBERSHIP is the contract's list; the founding count only goes up, to 100; a member is one paid until a day not yet past.
echo "$pa" | grep -qF "\$new = ['kind' => \$kind, 'until' => acctDay(\$end), 'renews' => (\$s['cancel_at_period_end'] ?? false) !== true && empty(\$s['cancel_at']), 'cus' => \$cus, 'sub' => \$sub];" \
  && echo "$pa" | grep -qF "if (\$n < PAY_FOUND) {" && echo "$pa" | grep -qF "writeData('pay-count', \$n + 1);" && [ "$(grep -c "'pay-count'" $A)" = "2" ] \
  && [ "$(echo "$pa" | grep -oE "\\\$new\['[a-z0-9]+'\]" | sort -u | tr '\n' ' ')" = "\$new['found'] \$new['r30'] \$new['r7'] \$new['renews'] \$new['until'] " ] \
  && grep -qF "return PAYING && is_array(\$p) && is_string(\$p['until'] ?? null) && \$p['until'] >= acctDay();" $A && grep -q '^const PAY_BIN = 50; ' $A \
  && sed -n "/^    case 'acct-close':/,/^    case 'pay-start':/p" $A | grep -qF "payStop(\$all[\$id]);" \
  && [ "$(sed -n "/^    case 'acct-close':/,/^    case 'pay-start':/p" $A | grep -n 'payStop(' | cut -d: -f1)" -lt "$(sed -n "/^    case 'acct-close':/,/^    case 'pay-start':/p" $A | grep -n 'acctBookGone(' | head -1 | cut -d: -f1)" ] \
  && sed -n '/^function payStop/,/^}/p' $A | grep -qF "if (\$code !== 200 && \$code !== 404) out(502, ['error' => 'stripe']);" \
  || pay_bad="$pay_bad what is kept for a membership changed (the kind, paid until which day, whether it renews, Stripe's two codes, the founding number, the days the reminders went), or the founding count, or who counts as a member, or closing an account no longer stops its membership first. Ask Clive first, and change the small print first;"
[ "$(grep -c "^    case 'pay-" $A)" = "2" ] && [ "$(grep -A2 -E "^    case 'pay-(start|manage)':" $A | grep -c "^        if (\$id === '') out(401, \['error' => 'signed-out'\]);")" = "2" ] \
  && grep -A3 "^    if (\$a === 'pay') {" $A | grep -q "^        if (\$id === '') out(401, \['error' => 'signed-out'\]);" \
  && [ "$(grep -c 'payStart(' $A)" = "2" ] && grep -q '^        payStart(\$id, \$in);$' $A && [ "$(grep -c 'payManage(' $A)" = "2" ] && grep -q '^        payManage(\$id);$' $A \
  && grep -q "^        out(200, \['ok' => true, 'pay' => payState(\$id)\]);$" $A && [ "$(grep -c 'payState(' $A)" = "2" ] \
  || pay_bad="$pay_bad a paying question must find the account from its sign-in, first thing (pay, pay-start, pay-manage);"
# The rehearsal: tools/address.js writes PAYING true ONLY into a copy for the first address with accounts and paying
# both on (and PAYOPEN only with payopen as well); such a copy differs from one with paying off by those lines and no other.
grep -qF "const paying = accounts && /^    paying: true,/m.test(core), payopen = paying && /^    payopen: true,/m.test(core);" tools/address.js \
  && grep -qF "[/^(const PAYING = )(?:true|false)(;)/m, '\$1' + (m.paying ? 'true' : 'false') + '\$2']," tools/address.js \
  && grep -qF "const must = { 'js/core.js': 3, 'api/aj.php': 5 };" tools/address.js \
  || pay_bad="$pay_bad tools/address.js must write PAYING and PAYOPEN from the copy's own switches, and only with accounts on;"
pay_tmp="$(mktemp -d)"
pay_set() { cp -a public "$pay_tmp/$1" && sed -i -E "s/^    accounts: (true|false),/    accounts: $2,/; s/^    paying: (true|false),/    paying: $3,/; s/^    payopen: (true|false),/    payopen: $4,/" "$pay_tmp/$1/js/core.js"; }
pay_says() { grep -q "^const PAYING = $2;\$" "$pay_tmp/$1/api/aj.php" && grep -q "^const PAYOPEN = $3; " "$pay_tmp/$1/api/aj.php"; }
pay_set off true false false && pay_set on true true false && pay_set open true true true && pay_set lone true false true && pay_set noacct false true true && pay_set home true true true && pay_set moved true true true && pay_set paused true true true \
  && for v in off on open lone noacct; do node tools/address.js --stamp "$pay_tmp/$v" --as https://first.example --mode front --to https://second.example >/dev/null 2>&1 || echo bad; done | { ! grep -q bad; } \
  && node tools/address.js --stamp "$pay_tmp/home" --as https://second.example --main https://first.example >/dev/null 2>&1 \
  && node tools/address.js --stamp "$pay_tmp/moved" --as https://first.example --mode moved --to https://second.example >/dev/null 2>&1 \
  && node tools/address.js --stamp "$pay_tmp/paused" --as https://first.example --mode paused --to https://second.example >/dev/null 2>&1 \
  && pay_says off false false && pay_says on true false && pay_says open true true && pay_says lone false false && pay_says noacct false false \
  && pay_says home false false && pay_says moved false false && pay_says paused false false \
  && [ "$(diff -rq "$pay_tmp/off" "$pay_tmp/on" | sed -E "s#$pay_tmp/(off|on)/##g" | sort | tr '\n' ';')" = "Files api/aj.php and api/aj.php differ;Files js/core.js and js/core.js differ;" ] \
  && [ "$(diff "$pay_tmp/off/api/aj.php" "$pay_tmp/on/api/aj.php" | grep -c '^[<>]')" = "2" ] && [ "$(diff "$pay_tmp/off/js/core.js" "$pay_tmp/on/js/core.js" | grep -c '^[<>]')" = "2" ] \
  && [ "$(diff "$pay_tmp/on/api/aj.php" "$pay_tmp/open/api/aj.php" | grep -c '^[<>]')" = "2" ] \
  || pay_bad="$pay_bad the copy for the first address must be told PAYING only with the switches accounts and paying both on (and PAYOPEN only with payopen too), differ from a copy with paying off by those lines and no other, and no other kind of copy may ever be told so (tools/address.js);"
rm -rf "$pay_tmp"
# ---- the family (leg P3)
# WHO IS IN ON A DEVICE is found from its sign-in and from nothing in a question (famIn). Only the adult is the
# account (acctId). A child's sketchbook, and a family's device with nobody in, is not.
fi="$(sed -n '/^function famIn/,/^}/p' $A)"; fb2="$(sed -n '/^function famBook(/,/^}/p' $A)"; fn="$(sed -n '/^function famName/,/^}/p' $A)"; fl="$(sed -n '/^function famLook/,/^}/p' $A)"
grep -q '^const FAM_MIN = 4; ' $A && grep -q '^const FAM_DEVICES = 5; ' $A && grep -q '^const FAM_DAYS = 365; ' $A && grep -q '^const FAM_OPEN = 43200; ' $A \
  && echo "$fi" | grep -qF "    if (MOVED_MODE !== 'front') return \$none;" \
  && echo "$fi" | grep -qF "        if ((\$s['fam'] ?? false) !== true) return ['id' => \$s['k'], 'who' => 'a', 'fam' => false];" \
  && echo "$fi" | grep -qF "        if (!PAYING) return \$none;" \
  && echo "$fi" | grep -qF "        \$who = is_string(\$s['who'] ?? null) && (int) (\$s['wu'] ?? 0) > time() ? \$s['who'] : '';" \
  && echo "$fi" | grep -qF "        if (\$who !== 'a' && !isset(famBooks(accts()[\$s['k']] ?? [])[\$who])) \$who = '';" \
  && echo "$fi" | grep -qF "        if (!hash_equals(\$s['h'], \$h)) continue;" \
  && ! echo "$fi$fb2$fn" | grep -qE '_GET|_POST|_REQUEST|\$in\b|php://' \
  && sed -n '/^function acctId/,/^}/p' $A | grep -qF "    return \$me['who'] === 'a' ? \$me['id'] : '';" \
  && [ "$(sed -n '/^function acctId/,/^}/p' $A | grep -c .)" = "6" ] \
  || pay_bad="$pay_bad who is in on a device must be found from its sign-in and nothing else, and only the adult may be the account: a child's open sketchbook, and a family's device with nobody in, is not (famIn, acctId);"
# THE SKETCHBOOK A DEVICE REACHES is its own: the adult's, or the one a child opened there by its password. The one
# other case is the adult overseeing, by four questions and no more.
echo "$fb2" | grep -qF "    if (\$me['who'] === 'a') return is_string(\$famLook ?? null) ? famDir(\$me['id'], \$famLook) : acctBook(\$me['id']);" \
  && echo "$fb2" | grep -qF "    return \$me['who'] === '' ? '' : famDir(\$me['id'], \$me['who']);" \
  && grep -qF "    return preg_match('/^a[0-9a-f]{16}\$/D', \$id) && preg_match('/^b[0-9a-f]{8}\$/D', \$k) ? 'fam-book-' . \$id . '-' . \$k : '';" $A \
  && [ "$(grep -c "fam-book-" $A)" = "1" ] \
  && [ "$(grep -c 'famLook = ' $A)" = "3" ] && [ "$(grep -c '^\$famLook = null;$' $A)" = "1" ] \
  && grep -q "^        \$famLook = famLook(\$_GET\['k'\] ?? null);$" $A && grep -q "^    \$famLook = famLook(\$in\['k'\] ?? null);$" $A \
  && echo "$fl" | grep -qF "    \$id = acctId();" && echo "$fl" | grep -qF "    if (\$id === '') out(401, ['error' => 'signed-out']);" \
  && echo "$fl" | grep -qF "    if (!is_string(\$k) || !isset(famBooks(accts()[\$id])[\$k])) out(404, ['error' => 'book']);" \
  && [ "$(grep -cE '(^|[^$A-Za-z_>])\$a = ' $A)" = "4" ] \
  && grep -A3 "^    if (\$a === 'fam-list' || \$a === 'fam-thumb') {$" $A | grep -q "^        \$a = \$a === 'fam-list' ? 'locker-list' : 'locker-thumb';$" \
  && grep -A4 "^if (\$a === 'fam-get' || \$a === 'fam-bin') {$" $A | grep -q "^    \$a = \$a === 'fam-get' ? 'locker-get' : 'locker-mark';$" \
  && grep -A3 "^if (\$a === 'fam-get' || \$a === 'fam-bin') {$" $A | grep -q "^    if (\$a === 'fam-bin') \$in\['where'\] = 'bin';$" \
  || pay_bad="$pay_bad at the main site a device must reach its own sketchbook only. The adult overseeing is the one other case: four questions (to list, to see a small picture, to fetch a drawing, to bin one), each for one of the signed-in adult's own account's sketchbooks, and no way to draw on, replace or remove a child's drawing (famBook, famLook);"
# KEPT FOR A FAMILY'S OTHER SKETCHBOOKS: a made-up name and a scrambled password, written in one place.
grep -qF "\$out[(string) \$k] = ['name' => \$b['name'], 'hash' => \$b['hash']];" $A \
  && grep -qF "        \$books[\$k] = ['name' => \$name, 'hash' => password_hash(\$pw, PASSWORD_DEFAULT)];" $A \
  && [ "$(grep -c "\['books'\] = " $A)" = "1" ] && sed -n '/^function famKeep/,/^}/p' $A | grep -qF "    \$all[\$id]['books'] = \$books;" \
  && grep -qF "        if (count(\$books) + 1 >= FAM_BOOKS) out(409, ['error' => 'full', 'max' => FAM_BOOKS]);" $A \
  && grep -qF "        if (length(\$pw) < FAM_MIN || length(\$pw) > MAX_LEN) out(400, ['error' => 'length', 'min' => FAM_MIN]);" $A \
  && grep -qF "        if (length(\$next) < FAM_MIN || length(\$next) > MAX_LEN) out(400, ['error' => 'length', 'min' => FAM_MIN]);" $A \
  && ! sed -n '/^function famList/,/^}/p;/^function famState/,/^}/p;/^function famShown/,/^}/p' $A | grep -qE "hash|mail|pay" \
  && grep -qF "                'who' => substr(hash('sha256', 'who:' . \$me['id'] . ':' . \$me['who']), 0, 16), 'child' => true];" $A \
  && grep -qF "    \$member = PAYING && payMember(\$c) && (\$me['who'] === 'a' || famIs(\$c));" $A \
  && grep -qF "        foreach (famBooks(\$all[\$id]) as \$k => \$b) acctBookGone(\$id, (string) \$k);" $A \
  || pay_bad="$pay_bad what is kept for a family's other sketchbooks changed (a made-up name and a scrambled password, four sketchbooks, a password of four or more), or a child's sketchbook is told more than its name, or closing an account no longer removes them. Ask Clive first, and change the small print first;"
# THE FAMILY'S QUESTIONS: five are the adult's and find the account from its sign-in, first thing; two are asked on a
# family's device. A device is set up only with the adult's own password, by the one sign-in function.
[ "$(grep -c "^    case 'fam-" $A)" = "7" ] \
  && [ "$(grep -A1 -E "^    case 'fam-(add|name|pass|device|device-out)':" $A | grep -c "^        \$id = acctId();")" = "5" ] \
  && [ "$(grep -A2 -E "^    case 'fam-(add|name|pass|device|device-out)':" $A | grep -c "^        if (\$id === '') out(401, \['error' => 'signed-out'\]);")" = "5" ] \
  && [ "$(grep -A2 -E "^    case 'fam-(open|close)':" $A | grep -c "^        if (!\$me\['fam'\]) out(401, \['error' => 'device'\]);")" = "2" ] \
  && [ "$(grep -A1 -E "^    case 'fam-(open|close)':" $A | grep -c "^        \$me = famIn();")" = "2" ] \
  && [ "$(grep -c 'acctStart(\$id, true);' $A)" = "1" ] \
  && fd="$(sed -n "/^    case 'fam-device':/,/^    case 'fam-device-out':/p" $A)" \
  && [ "$(echo "$fd" | grep -n 'famAdult(\$c, \$in);' | cut -d: -f1)" -lt "$(echo "$fd" | grep -n 'acctStart(\$id, true);' | cut -d: -f1)" ] \
  && echo "$fd" | grep -qF "        if (!famIs(\$c)) out(403, ['error' => 'family']);" \
  && echo "$fd" | grep -qF "        if (\$n >= FAM_DEVICES) out(409, ['error' => 'devices', 'max' => FAM_DEVICES]);" \
  && fp="$(sed -n "/^    case 'fam-pass':/,/^    case 'fam-device':/p" $A)" \
  && [ "$(echo "$fp" | grep -n 'famAdult(\$c, \$in);' | cut -d: -f1)" -lt "$(echo "$fp" | grep -n "password_hash(\$next, PASSWORD_DEFAULT)" | cut -d: -f1)" ] \
  && echo "$fp" | grep -qF "        famShut(\$id, \$k);" \
  && fo="$(sed -n "/^    case 'fam-open':/,/^    case 'fam-close':/p" $A)" \
  && echo "$fo" | grep -qF "        elseif (isset(\$books[\$k])) \$good = \$pw !== '' && length(\$pw) <= MAX_LEN && password_verify(\$pw, \$books[\$k]['hash']);" \
  && echo "$fo" | grep -qF "        if (\$k === 'a') \$good = acctPassGood(\$all[\$id], \$pw);" \
  && echo "$fo" | grep -qF "        \$tk = lockerTryKey(\$k === 'a' ? (string) \$all[\$id]['mail'] : 'fam:' . \$id . ':' . \$k);" \
  && [ "$(echo "$fo" | grep -n 'if (!\$good) acctWrong(\$tries, \$tk, .wrong.);' | cut -d: -f1)" -lt "$(echo "$fo" | grep -n 'famSet(\$k);' | cut -d: -f1)" ] \
  && [ "$(echo "$fo" | grep -n 'if (\$wait > 0) out(429' | cut -d: -f1)" -lt "$(echo "$fo" | grep -n 'password_verify' | cut -d: -f1)" ] \
  && [ "$(grep -c 'famSet(' $A)" = "4" ] && [ "$(grep -c 'famSet(\$k);' $A)" = "1" ] \
  && sed -n '/^function famAdult/,/^}/p' $A | grep -qF "    if (!acctPassGood(\$c, passwordFrom(\$in))) acctWrong(\$tries, \$tk, 'wrong');" \
  && sed -n '/^function acctStart/,/^}/p' $A | grep -qF "    if (\$fam) \$others[] = \$new + ['fam' => true, 'who' => 'a', 'wu' => time() + FAM_OPEN]; else \$mine[] = \$new;" \
  && sed -n '/^function acctStart/,/^}/p' $A | grep -qF "        if (\$oh !== '' && (\$fam || \$marked) && hash_equals(\$s['h'], \$oh)) continue;" \
  && grep -A3 "^    case 'acct-out':" $A | grep -qF "        if (PAYING && famIn()['fam']) {" \
  || pay_bad="$pay_bad a family question changed who may ask it: five are the adult's, found from the sign-in first thing; a device is set up for the family, and a child's password changed, only with the adult's own password; a sketchbook opens only on such a device, by its own password, with five wrong tries resting it;"
# ---- the daily work and its letters (leg P4)
# STARTED IN ONE PLACE, ONLY FROM THE COMMAND LINE (the host's own timer): no question from the web can start it.
# Where there are no memberships it does nothing and opens nothing. It never asks Stripe.
pd="$(sed -n '/^function payDaily/,/^}/p' $A)"; pu="$(sed -n '/^function payDue/,/^}/p' $A)"; pl="$(sed -n '/^function payLetter/,/^}/p' $A)"
[ "$(grep -c "PHP_SAPI === 'cli'" $A)" = "1" ] && [ "$(grep -c 'payDaily(' $A)" = "2" ] && [ "$(grep -c "'daily'" $A)" = "1" ] && [ "$(grep -c 'argv' $A)" = "3" ] \
  && grep -A3 "^if (PHP_SAPI === 'cli') {$" $A | sed -n 2p | grep -qF '    echo payDaily($argv ?? []), "\n";' \
  && grep -A3 "^if (PHP_SAPI === 'cli') {$" $A | sed -n 3p | grep -q '^    exit;$' \
  && [ "$(grep -n "^if (PHP_SAPI === 'cli') {$" $A | cut -d: -f1)" -lt "$(grep -n '^\$method = ' $A | cut -d: -f1)" ] \
  && echo "$pd" | sed -n 3p | grep -qF "    if (MOVED_MODE !== 'front' || !PAYING || (\$argv[1] ?? '') !== 'daily') return 'QriousArt daily work: nothing to do here.';" \
  && ! echo "$pd$pu$pl" | grep -qE 'payStripe|payAsk|payKeys|payStop|curl_|_GET|_POST|_COOKIE|_SERVER|sendCookie|acctStart' \
  || pay_bad="$pay_bad the daily work must be started in one place, only from the command line with the one word daily, do nothing where there are no memberships, and never ask Stripe (payDaily);"
# WHAT IS DUE, AND WHEN: the days Clive set. A member, a membership that still renews, and an account within a year
# of a membership's end are never tidied. "Memberships are open" goes only in a copy with the buttons on, once.
grep -q '^const PAY_REMIND = 30; ' $A && grep -q '^const PAY_REMIND_2 = 7; ' $A && grep -q '^const TIDY_AFTER = 365; ' $A \
  && grep -q '^const TIDY_SECOND = 30; ' $A && grep -q '^const TIDY_ASIDE = 14; ' $A && grep -q '^const TIDY_GONE = 90; ' $A \
  && echo "$pu" | grep -qF "    if (\$member && \$renews) {" \
  && echo "$pu" | grep -qF "        if (\$left <= PAY_REMIND_2 && !isset(\$p['r7'])) return 'r7';" \
  && echo "$pu" | grep -qF "        if (\$left > PAY_REMIND_2 && \$left <= PAY_REMIND && !isset(\$p['r30'])) return 'r30';" \
  && echo "$pu" | grep -qF "    if (PAYOPEN && (\$c['tell'] ?? false) === true) return \$member ? 'used' : 'open';" && [ "$(grep -c 'PAYOPEN' $A)" = "3" ] \
  && echo "$pu" | grep -qF "    \$free = !\$member && !\$renews && (\$until === '' || payDays(\$until, \$today) > TIDY_AFTER);" \
  && echo "$pu" | grep -qF "    if (!\$free || payDays(is_string(\$c['last'] ?? null) ? \$c['last'] : \$today, \$today) < TIDY_AFTER) return \$t ? 'clear' : '';" \
  && echo "$pu" | grep -qF "    if (!isset(\$t['t1'])) return 't1';" \
  && echo "$pu" | grep -qF "    if (!isset(\$t['t2'])) return payDays((string) \$t['t1'], \$today) >= TIDY_SECOND ? 't2' : '';" \
  && echo "$pu" | grep -qF "    if (!isset(\$t['aside'])) return payDays((string) \$t['t2'], \$today) >= TIDY_ASIDE ? 'aside' : '';" \
  && echo "$pu" | grep -qF "    return payDays((string) \$t['aside'], \$today) >= TIDY_GONE ? 'removed' : '';" \
  && [ "$(grep -c 'payDue(' $A)" = "2" ] \
  || pay_bad="$pay_bad what the daily work does, and when, changed (reminders about 30 and 7 days before a renewal; Memberships are open once, only with the buttons on; the yearly tidy after 365 days, then 30, then 14, then 90; never a member, never a membership that still renews, never within a year of a membership's end). Ask Clive first (payDue);"
# EACH THING'S DAY IS KEPT BEFORE ITS LETTER GOES, so nothing is sent twice; only "removed" removes; what is kept
# for it is the day a reminder went, the tidy's three days, and the tick used up. One sign-in lets the tidy's days go.
[ "$(echo "$pd" | grep -n "writeData('accts', \$all);" | sed -n 2p | cut -d: -f1)" -lt "$(echo "$pd" | grep -n 'payLetter(\$job, \$mail)' | cut -d: -f1)" ] \
  && [ "$(grep -c 'payLetter(' $A)" = "2" ] \
  && echo "$pd" | grep -qF "            if (in_array(\$job, ['used', 'clear', 'aside'], true) || payLetter(\$job, \$mail) || \$job === 'removed') continue;" \
  && echo "$pd" | grep -qF "            if (\$job === 'removed') {" && [ "$(grep -c 'unset(\$all\[\$id\]);' $A)" = "2" ] && [ "$(echo "$pd" | grep -c 'unset(\$all\[\$id\]);')" = "1" ] \
  && [ "$(echo "$pd" | grep -n "if (\$job === 'removed') {" | cut -d: -f1)" -lt "$(echo "$pd" | grep -n 'unset(\$all\[\$id\]);' | cut -d: -f1)" ] \
  && [ "$(echo "$pd" | grep -n 'unset(\$all\[\$id\]);' | cut -d: -f1)" -lt "$(echo "$pd" | grep -n '            } else {' | cut -d: -f1)" ] \
  && echo "$pd" | grep -qF "                if (\$job === 'r30' || \$job === 'r7') \$all[\$id]['pay'][\$job] = \$today;" \
  && echo "$pd" | grep -qF "                elseif (\$job === 'open' || \$job === 'used') \$all[\$id]['tell'] = false;" \
  && echo "$pd" | grep -qF "                else \$all[\$id]['tidy'] = (is_array(\$was['tidy'] ?? null) ? \$was['tidy'] : []) + [\$job => \$today];" \
  && echo "$pd" | grep -qF "                if (\$job === 'open' || \$job === 'used') unset(\$all[\$id]['told']);" \
  && [ "$(grep -cE "\['pay'\]\[[^]]+\] = " $A)" = "3" ] && [ "$(grep -cE "\\\$all\[\\\$mine\]\['pay'\]\['(until|renews)'\] = " $A)" = "2" ] && [ "$(grep -c "\$all\[\$id\]\['tidy'\] = " $A)" = "1" ] \
  && [ "$(grep -c "unset(\$all\[\$id\]\['tidy'\]);" $A)" = "4" ] \
  && [ "$(grep -A1 "^        \$all\[\$id\]\['last'\] = acctDay();" $A | grep -c "^        unset(\$all\[\$id\]\['tidy'\]);")" = "3" ] \
  || pay_bad="$pay_bad the daily work must keep each thing's day before its letter goes, remove an account only at the end of the tidy, keep no more than those days, and let them go at one sign-in (payDaily);"
# THE SIX NEW LETTERS: the same words for everyone, no day, no sum, nothing a person typed, sent from one place.
[ "$(grep -c "acctPost(" $A)" = "12" ] && [ "$(echo "$pl" | grep -c "return acctPost(\$to, '")" = "6" ] \
  && ! echo "$pl" | grep -v "^        case '" | grep -q '[0-9£]' && ! echo "$pl" | grep -qiE 'stripe|&pound;|http' \
  && [ "$(echo "$pl" | grep -oE '\$[a-zA-Z_]+' | sort -u | tr '\n' ' ')" = "\$end \$kind \$renew \$site \$to " ] \
  && echo "$pl" | grep -qF "    \$end = \"\\nQriousArt\\n\" . \$site . \"\\nThis letter was sent by itself. To ask anything, answer it and a person will read what you write.\\n\";" \
  || pay_bad="$pay_bad the six new letters must be the same words for everyone, with no day, no sum and nothing a person typed, each sent from one place (payLetter);"
for sub in 'Your QriousArt membership renews in about a month' 'Your QriousArt membership renews in about a week' 'Memberships are open at QriousArt' \
           'Your QriousArt account has not been used for a year' 'Your QriousArt account will be set aside soon' 'Your QriousArt account has been removed'; do
  echo "$pl" | grep -qF "return acctPost(\$to, '$sub', \"Hello,\\n\\n" || pay_bad="$pay_bad the letter \"$sub\" is missing or no longer starts Hello;"
done
# THE PAGES (leg P5). THE SIGN-IN SCRIPT asks about a membership or a family only with the switch paying on, at the
# main site, and only the sixteen questions one line names (mayPay). Each is asked from one place. The script is
# sent to every browser, so it never holds the payment company's name, a price or anything shaped like a key.
pj=public/js/aj.js
grep -qF 'function mayPay(action) { return PAY && /^(pay(-start|-manage)?|fam(-(add|name|pass|device|device-out|open|close|list|thumb|get|bin))?)(&|$)/.test(action); }' $pj \
  && grep -qF 'var PAY = ACCT && QA.isOn("paying");' $pj && [ "$(grep -c 'mayPay(' $pj)" = "4" ] && [ "$(grep -c 'payGet(' $pj)" = "4" ] \
  && grep -A1 '^  function payGet(action) {$' $pj | grep -qF '    if (!mayPay(action)) return Promise.resolve({ ok: false, status: 0, error: "offline" });' \
  && [ "$(grep -oE '"(pay|fam)(-[a-z-]+)?[&"]' $pj | sort | tr '\n' ' ')" = '"fam" "fam-add" "fam-bin" "fam-close" "fam-device" "fam-device-out" "fam-get" "fam-list& "fam-name" "fam-open" "fam-pass" "fam-thumb" "fam-thumb& "pay" "pay-manage" "pay-start" ' ] \
  && grep -qF '      on: PAY,' $pj && grep -qF 'mayPay("fam-thumb") ? smallOf("fam-thumb&k="' $pj \
  && ! grep -qiE '£|&pound;|\bGBP\b|whsec_|(sk|pk|rk)_(test|live)_' $pj \
  || pay_bad="$pay_bad the sign-in script may ask about a membership or a family only with the switch paying on at the main site, only the questions mayPay names, each from one place, and it holds no price and no key (public/js/aj.js);"
# THE ACCOUNT PAGE. NOTHING IS PAID ON IT: it goes to another address in one line only, with the address the server
# gave for one of Stripe's own pages. Every new part is hidden in the page itself and shown only by what the server
# says. It holds no price. With a test key it says "TEST: no money moves." And overseeing a child's sketchbook has
# four questions and no more: its list, a small picture, a drawing to save as a file, and into its own bin.
pa=main/js/account.js; ph=main/account.html
[ "$(grep -c 'location\.assign(' $pa)" = "1" ] && grep -qF '      if (r.ok && r.url) location.assign(r.url);' $pa \
  && grep -qF '  var P = QA.aj.pay, F = QA.aj.fam, pick = null;' $pa && grep -A1 '^  function pay(n) {$' $pa | grep -qF '    if (!P.on) return;' \
  && [ "$(grep -oE '\b[PF]\.[a-zA-Z]+\(' $pa | sort | uniq -c | tr -s ' ' | tr '\n' ';')" = " 1 F.add(; 1 F.bin(; 1 F.close(; 1 F.device(; 1 F.deviceOut(; 1 F.get(; 1 F.list(; 1 F.name(; 1 F.open(; 1 F.pass(; 1 F.small(; 2 F.state(; 1 P.manage(; 1 P.start(; 1 P.state(;" ] \
  && ! grep -qE '£|&pound;|\bGBP\b' $pa $ph \
  && [ "$(grep -c 'TEST: no money moves\.' $ph)" = "1" ] && grep -qF '<p class="says" id="payTest" hidden>TEST: no money moves.</p>' $ph \
  && grep -qF '$("payTest").hidden = !p.test; $("payBuy").hidden = !buy; $("payMan").hidden = !p.manage;' $pa \
  && grep -qF 'var buy = p.open && !p.member && (QA.isOn("payopen") || h === "#member"), any = buy || p.member || !!p.kind;' $pa \
  && [ "$(grep -o 'data-kind="' $ph | wc -l | tr -d ' ')" = "2" ] && grep -qF 'By paying you agree to <a href="smallprint.html">the small print</a>.' $ph \
  && [ "$(sed -n '/^<section id="vKid" hidden>$/,/^<\/section>$/p' $ph | grep -ciE 'mail|address|password')" = "0" ] \
  && [ "$(sed -n '/^<section id="vKid" hidden>$/,/^<\/section>$/p' $ph | grep -cF '<p class="soft">The grown-up who set this up can see your drawings here.</p>')" = "1" ] \
  && grep -qF 'if (s.child) { $("kidName").textContent = s.name; show("kid"); return; }' $pa \
  || pay_bad="$pay_bad the account page must pay for nothing itself, go only to the address the server gave, show its membership and family parts only by what the server says, hold no price, say TEST with a test key, and oversee by four questions only;"
for part in '<section id="vFam" hidden>' '<section id="vKid" hidden>' '<div id="payBox" hidden>' '<div id="payBuy" hidden>' '<p id="payMan" hidden>' '<div id="famBox" hidden>' '<form id="fFam" novalidate hidden>' '<div id="lookBox" hidden>'; do
  [ "$(grep -cF "$part" $ph)" = "1" ] || pay_bad="$pay_bad the account page's part $part must be hidden in the page itself;"
done
# The server tells a family's device that it is one, in two lines, so that no other visitor's page asks about a family.
grep -qF "        if (\$me['fam'] && \$me['who'] === '') return ['signedIn' => false, 'open' => count(\$all) < ACCT_MAX, 'fam' => true];" $A \
  && grep -qF "            out(200, ['ok' => true, 'acct' => acctState('') + ['fam' => true]]);" $A && grep -qF '      if (s.fam) { F.state().then(' $pa \
  || pay_bad="$pay_bad only a family's device with no sketchbook open is told that it is one, and only then does the account page ask for the names;"
# THE FRONT DOOR. What leads to paying is hidden in the page and shown only with accounts, paying and payopen all
# on: two links, each to the account page's membership part, and five wordings; eight wordings of today are marked
# "off". With payopen off the front door reads exactly as it did.
pi=main/index.html
[ "$(grep -o 'data-payopen hidden' $pi | wc -l | tr -d ' ')" = "5" ] && [ "$(grep -o 'data-payopen="off"' $pi | wc -l | tr -d ' ')" = "8" ] \
  && [ "$(grep -o 'data-payopen' $pi | wc -l | tr -d ' ')" = "13" ] && [ "$(grep -o 'account\.html#member' $pi | wc -l | tr -d ' ')" = "2" ] \
  && [ "$(grep -cF '<a class="btn go" data-payopen hidden href="account.html#member">Become a member</a>' $pi)" = "2" ] \
  && [ "$(grep -cF '<span class="btn off" aria-disabled="true" data-payopen="off">Opening soon</span>' $pi)" = "2" ] \
  && grep -qF 'var po = pay && QA.isOn("payopen");' main/js/front.js && grep -qF 'var pay = QA.isOn("accounts") && QA.isOn("paying");' main/js/front.js \
  && grep -qF 'function (e) { e.hidden = (e.getAttribute("data-payopen") === "off") === po; });' main/js/front.js \
  || pay_bad="$pay_bad what leads to paying on the front door must be hidden in the page, shown only with accounts, paying and payopen all on, and lead only to the account page's membership part;"
[ -x tools/paying-test.sh ] && [ -f tools/tests/pretend-stripe.js ] && [ -f tools/tests/paying.js ] || pay_bad="$pay_bad tools/paying-test.sh, tools/tests/pretend-stripe.js or tools/tests/paying.js is missing;"
[ -z "$pay_bad" ] && ok "Memberships and the family account (switches paying and payopen, the run paying): 500 drawings, four sketchbooks, 100 founding marks; where the site lives every pay and fam question is refused; Stripe's message is the only question from outside a browser; nothing shaped like a Stripe key is in the project; paying cannot be on with the small print's date not set." \
  || say "Memberships and the family account changed:$pay_bad Read docs/ideas/paying.md (THE CONTRACT), ask Clive first, then run bash tools/paying-test.sh."

# ---------------------------------------------------------------- 4. the weight
# What a visitor's browser can download. Since 15 Dec 2026 (Clive: "Can go whatever size is needed but keep
# efficient") the server's own program, public/api/, is not counted (no browser ever downloads it), nor anything the
# server wrote on this computer during a test (public/shelf/art/). Windows line ends are not counted either, so
# this computer and GitHub get the same number. Since 27 Dec 2026 the limit is 1500 KB (Clive: "can we
# increase the size limit to 1500 MB so that you have a bit more room to work with"; taken as 1500 KB, see DECISIONS.md).
# From 21 Dec 2026 it was 1000 KB (Clive: "Please increase my
# KB limit to 1000 KB"); from 16 Dec 2026 it was 800 KB (Clive: "raise weight to 800kb"); before that 500 KB.
bytes="$(find public -type f ! -path 'public/art/*' ! -path 'public/paper/*' ! -path 'public/doodles/*' ! -path 'public/api/*' ! -path 'public/shelf/art/*' ! -path 'public/shelf/retired/*' ! -name index.json -exec cat {} + | tr -d '\r' | wc -c | tr -d ' ')"
kb=$(( (bytes + 1023) / 1024 ))
[ "$bytes" -le 1536000 ] && ok "The site's own files are ${kb} KB (the limit is 1500, not counting public/art/, public/paper/ and the server's program in public/api/)." || say "The site's own files are ${kb} KB. The limit is 1500 KB, not counting public/art/, public/paper/ and public/api/."
big="$(find public/art public/paper -type f -size +12M 2>/dev/null | tr '\n' ' ')"
[ -z "$big" ] && ok "No published piece is over 12 MB." || say "Over 12 MB: $big"

echo
[ "$fail" -eq 0 ] && echo "The quick round passed." || { echo "The quick round FAILED."; exit 1; }
