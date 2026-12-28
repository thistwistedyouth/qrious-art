#!/usr/bin/env bash
# MEMBERSHIPS AND THE FAMILY ACCOUNT AT THE MAIN SITE (the run paying, the main site's leg 4; docs/ideas/paying.md,
# THE CONTRACT): every door and every refusal, asked straight of the server's program.
# WRITTEN BEFORE THE SERVER ANSWERED THEM (leg P1).
# ON THIS COMPUTER ONLY. It never touches a live site, and it never talks to Stripe: a PRETEND STRIPE
# (tools/tests/pretend-stripe.js) stands in for it on this computer. It needs nothing started first: it makes
# copies of public/ in a scratch folder and starts PHP's own server for each:
#   FRONT (port 8775)  the copy the upload makes for the first address with the switches `accounts` and `paying` on:
#                      the main site, where memberships live.
#   HOME  (port 8776)  the site where it lives (AJ's address): every pay and fam question must be refused there.
#   OFF   (port 8777)  the first address's copy with `accounts` on and `paying` OFF: as it is live today.
#   the pretend Stripe (port 8778).
# MADE-UP PEOPLE ONLY: the addresses end .example, the passwords are made by chance on each run, held in memory and
# never printed or kept. NO KEY IS EVER USED: the "key", the "signing secret" and the two "price references" are
# made up by chance on each run and written into the test's own scratch folder, standing in for Clive's hand.
# NO LETTER IS EVER SENT: on PHP's own server the program writes each one into a folder; the daily work, which is
# started from the command line as the host's timer starts it, is given a catcher in place of the post.
# Each line it prints is PASS or FAIL.   Run:  bash tools/paying-test.sh
set -u
cd "$(dirname "$0")/.."
PROJ="$(pwd)"
W="$(mktemp -d)"
PF=8775; PH=8776; PO=8777; PP=8778
F="http://127.0.0.1:$PF/api/aj.php"; H="http://127.0.0.1:$PH/api/aj.php"; O="http://127.0.0.1:$PO/api/aj.php"; PS="http://127.0.0.1:$PP"
MP="$W/front/qriousart-main-private"; OLDP="$W/front/qriousart-private"
pids=""
tidy() { for p in $pids; do kill "$p" 2>/dev/null; done; rm -rf "$W"; }
trap tidy EXIT
# A path as a program of this computer wants it (on Windows the shell's own paths are not the system's).
sysp() { if command -v cygpath >/dev/null 2>&1; then cygpath -m "$1"; else echo "$1"; fi; }

copy() { # $1 where: a copy of public/ with nothing a test left behind in it
  mkdir -p "$(dirname "$W/$1")" && cp -a public "$W/$1" && rm -rf "$W/$1/api/private" "$W/$1/api/main-private" "$W/$1/api/hidden.json" "$W/$1/shelf/art" "$W/$1/shelf/retired" "$W/$1/shelf/index.json"
}
sw() { sed -i -E "s/^    $2: (true|false),/    $2: $3,/" "$W/$1/js/core.js"; }   # one switch in one copy
copy front/public; copy front/open; copy home/public; copy off/public
sw front/public accounts true; sw front/public paying true; sw front/public payopen false
sw front/open accounts true; sw front/open paying true; sw front/open payopen true      # the same site once the buttons are on
sw off/public accounts true; sw off/public paying false; sw off/public payopen false
node tools/address.js --stamp "$W/front/public" --as "http://127.0.0.1:$PF" --mode front --to "http://127.0.0.1:$PH" >/dev/null || { echo "The front copy could not be stamped."; exit 1; }
node tools/address.js --stamp "$W/front/open" --as "http://127.0.0.1:$PF" --mode front --to "http://127.0.0.1:$PH" >/dev/null || { echo "The open copy could not be stamped."; exit 1; }
node tools/address.js --stamp "$W/home/public" --as "http://127.0.0.1:$PH" --main "http://127.0.0.1:$PF" >/dev/null || { echo "The home copy could not be stamped."; exit 1; }
node tools/address.js --stamp "$W/off/public" --as "http://127.0.0.1:$PF" --mode front --to "http://127.0.0.1:$PH" >/dev/null || { echo "The off copy could not be stamped."; exit 1; }

# THE MADE-UP KEY, SIGNING SECRET AND PRICE REFERENCES. Each is put together here from pieces and chance, so that
# nothing shaped like a real one is ever written in the project. They live only in the scratch folder.
KEY="sk""_test_$(openssl rand -hex 12)"; LIVEKEY="sk""_live_$(openssl rand -hex 12)"; HOOK="whsec""_$(openssl rand -hex 16)"
P1="price""_$(openssl rand -hex 8)"; P4="price""_$(openssl rand -hex 8)"
mkdir -p "$W/stripe"
printf '{"key":"%s","hook":"%s","hookUrl":"%s?a=pay-hook","one":"%s","family":"%s"}' "$KEY" "$HOOK" "$F" "$P1" "$P4" > "$W/stripe/pretend.json"
SLOG="$W/stripe/stripe-log.txt"; : > "$SLOG"
# THE KEY FILE, as Clive's hand would make it in the main site's private folder: the line that shows nothing, then
# four lines. (The fifth, pretend, is listened to on PHP's own server only: it says where the pretend Stripe is.)
GUARD='<?php http_response_code(404); exit; ?>'
keyfile() { # $1 the key, [$2 "noguard"]
  mkdir -p "$MP"
  { [ "${2:-}" = "noguard" ] || echo "$GUARD"; echo "key = $1"; echo "hook = $HOOK"; echo "one = $P1"; echo "family = $P4"; echo "pretend = $PS"; } > "$MP/pay-key.php"
}

# The old private folder at the first address, as the pause left it. The main site must never open it.
mkdir -p "$OLDP"
php -r '$g="<?php http_response_code(404); exit; ?>\n"; file_put_contents($argv[1]."/password.php", $g.json_encode(["hash"=>password_hash($argv[2], PASSWORD_DEFAULT),"set"=>1700000000]));' "$OLDP" "t-$(openssl rand -hex 9)"
oldsum() { (cd "$OLDP" && find . -type f -exec sha256sum {} + | sort | sha256sum | cut -c1-64; find . | sort | sha256sum | cut -c1-64) | tr '\n' ' '; }
OLD0="$(oldsum)"

# A small helper for reading and changing what the private folder holds (its first line shows nothing and is kept).
cat > "$W/h.js" <<'HELPER'
const fs = require('fs');
const [cmd, a, b, c] = process.argv.slice(2);
const at = (o, p) => p.split('.').reduce((x, k) => (x == null ? undefined : x[k]), o);
const say = v => console.log(v === undefined || v === null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v));
if (cmd === 'json') { let j = {}; try { j = JSON.parse(fs.readFileSync(0, 'utf8')); } catch (e) {} say(at(j, a)); process.exit(0); }
const raw = fs.existsSync(a) ? fs.readFileSync(a, 'utf8') : '\nnull', nl = raw.indexOf('\n');
let all = JSON.parse(raw.slice(nl + 1) || 'null') || {};
const key = Object.keys(all).find(k => String((all[k] || {}).mail || '').toLowerCase() === String(b).toLowerCase());
if (cmd === 'id') say(key);
if (cmd === 'get') say(key ? at(all[key], c) : undefined);
if (cmd === 'keys') { const o = key ? (c ? at(all[key], c) : all[key]) : null; say(o ? Object.keys(o).sort().join(',') : ''); }
if (cmd === 'set') {   // a patch laid over the account's record: null takes a thing away
  if (!key) process.exit(1);
  (function lay(o, p) { Object.keys(p).forEach(k => { if (p[k] === null) delete o[k]; else if (typeof p[k] === 'object' && !Array.isArray(p[k]) && typeof o[k] === 'object' && o[k]) lay(o[k], p[k]); else o[k] = p[k]; }); })(all[key], JSON.parse(c));
  fs.writeFileSync(a, raw.slice(0, nl + 1) + JSON.stringify(all));
}
HELPER
HJ="$(sysp "$W/h.js")"
jv() { node "$HJ" json "$1"; }                                   # a value out of JSON on its way past
rec() { node "$HJ" get "$(sysp "$MP/accts.php")" "$1" "$2"; }      # one thing kept for the account with this address
reckeys() { node "$HJ" keys "$(sysp "$MP/accts.php")" "$1" "${2:-}"; }
alter() { node "$HJ" set "$(sysp "$MP/accts.php")" "$1" "$2"; }    # made-up dates: what an account's record says
acid() { node "$HJ" id "$(sysp "$MP/accts.php")" "$1"; }

serve() { php -d memory_limit=1024M -S "127.0.0.1:$1" -t "$W/$2" >/dev/null 2>&1 & pids="$pids $!"; }
serve $PF front/public; serve $PH home/public; serve $PO off/public
node tools/tests/pretend-stripe.js "$PP" "$(sysp "$W/stripe")" >/dev/null 2>&1 & pids="$pids $!"
for i in $(seq 1 80); do curl -sS --max-time 2 "$O?a=ping" 2>/dev/null | grep -q qriousart && curl -sS --max-time 2 "$H?a=ping" 2>/dev/null | grep -q qriousart && curl -sS --max-time 2 "$F?a=ping" 2>/dev/null | grep -q qriousart && [ -f "$W/stripe/pretend.ready" ] && break; sleep 0.2; done

pass=0; fail=0; RES=""; CODE=""; B="$F"; ALLRES="$W/all-answers.txt"; : > "$ALLRES"
ask() { # $1 action, $2 json body, $3 cookie jar, [$4 extra header]
  local out
  out="$(curl -sS -X POST "$B?a=$1" -H 'Content-Type: application/json' -H "${4:-X-QriousArt: 1}" -b "$3" -c "$3" --data "$2" -w '\n%{http_code}')"
  CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"; echo "$RES" >> "$ALLRES"
}
get() { local out; out="$(curl -sS "$B?a=$1" -b "$2" -c "$2" -w '\n%{http_code}')"; CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"; echo "$RES" >> "$ALLRES"; }
want() { # $1 what, $2 code wanted, $3 text the answer must hold
  if [ "$CODE" = "$2" ] && echo "$RES" | grep -qF -- "$3"; then echo "PASS  $1  ($CODE ${RES:0:260})"; pass=$((pass+1));
  else echo "FAIL  $1  wanted $2 with $3, got $CODE ${RES:0:400}"; fail=$((fail+1)); fi
}
check() { if eval "$2"; then echo "PASS  $1"; pass=$((pass+1)); else echo "FAIL  $1"; fail=$((fail+1)); fi; }
held() { [ -f "$MP/$1.php" ] && tail -n +2 "$MP/$1.php" || echo 'null'; }
# Letters: on PHP's own server they are written into acct-post/; the daily work's go to the catcher's folder.
SENT="$W/sent"; mkdir -p "$SENT"
lfiles() { grep -lx "To: $1" "$MP"/acct-post/*.txt "$SENT"/*.txt 2>/dev/null | sort -t/ -k1; }
letter() { ls -t $(lfiles "$1") 2>/dev/null | head -1; }
letters() { lfiles "$1" | wc -l | tr -d ' '; }
code_of() { local f; f="$(grep -lx "To: $1" "$MP"/acct-post/*.txt 2>/dev/null | sort | tail -1)"; [ -n "$f" ] && grep -oE '^ +[0-9]{6}$' "$f" | tr -d ' ' | tail -1; }
subjects() { for f in $(lfiles "$1"); do sed -n 's/^Subject: //p' "$f" | head -1; done | sort | tr '\n' '|'; }
rest() { rm -f "$MP/acct-tries.php" "$MP/acct-sent.php"; }   # the limits start again (the test's own doing, between parts)
doc() { # $1 id, $2 title, $3 updated
  printf '{"app":"qriousart","v":1,"id":"%s","title":"%s","w":1600,"h":1200,"created":1,"updated":%s,"log":[{"k":"s","tool":"pencil","t":0,"p":[10,10,128,0,0]},{"k":"undo","t":5}],"stamps":{}}' "$1" "$2" "$3"
}
put() { # $1 the drawing (text), $2 cookie jar
  local out; printf '%s' "$1" > "$W/put.json"
  out="$(curl -sS -X POST "$B?a=locker-put" -H 'Content-Type: application/json' -H 'X-QriousArt: 1' -b "$2" -c "$2" --data-binary "@$W/put.json" -w '\n%{http_code}')"
  CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"
}
# A made-up person makes a free account and is signed in: $1 address, $2 password, $3 jar, [$4 more json fields]
member() {
  ask acct-join "{\"email\":\"$1\",\"password\":\"$2\",\"adult\":true,\"terms\":true${4:+,$4}}" "$3"
  ask acct-code "{\"email\":\"$1\",\"code\":\"$(code_of "$1")\",\"password\":\"$2\"}" "$3"
  [ "$CODE" = "200" ] || { echo "FAIL  a made-up account could not be made for the test ($CODE $RES)"; fail=$((fail+1)); }
  rest
}
# The pretend Stripe is asked to do something, as a person or Clive would on Stripe's own pages.
stripe() { DID="$(curl -sS -X POST "$PS/_do" -H 'Content-Type: application/json' --data "$1")"; }
told() { echo "$DID" | jv told.code; }
# One of Stripe's messages made by hand, to try what the pretend Stripe would never send: $1 the body, $2 the
# signing secret, $3 seconds ago it was signed, [$4 the header's name]
hook() {
  local t out sig; t=$(( $(date +%s) - ${3:-0} ))
  sig="$(printf '%s' "$t.$1" | openssl dgst -sha256 -hmac "$2" | sed 's/^.*= *//')"
  out="$(curl -sS -X POST "$B?a=pay-hook" -H 'Content-Type: application/json' -H "${4:-Stripe-Signature}: t=$t,v1=$sig" -c "$W/jar-hook.txt" --data-binary "$1" -w '\n%{http_code}')"
  CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"; echo "$RES" >> "$ALLRES"
}
day() { date -u -d "$1" +%F; }
TODAY="$(day today)"
# THE DAILY WORK, started as the host's timer starts it: from the command line, never by a question. The post is
# given a catcher (PHP's own setting for it), so the very code that sends a letter runs, and nothing leaves.
cat > "$W/catch.php" <<'CATCHER'
<?php $d = $argv[1]; if (!is_dir($d)) mkdir($d, 0700, true);
file_put_contents($d . '/' . sprintf('%.4f', microtime(true)) . '-' . bin2hex(random_bytes(3)) . '.txt', str_replace("\r", '', stream_get_contents(STDIN)));
CATCHER
PHPBIN="$(sysp "$(command -v php)")"
daily() { DAILY="$(php -d sendmail_path="$PHPBIN $(sysp "$W/catch.php") $(sysp "$SENT")" "$(sysp "$W/front/${1:-public}/api/aj.php")" daily 2>&1)"; }

R="$(openssl rand -hex 4)"
PAT="pat-$R@qa-test.example"; SAM="sam-$R@qa-test.example"; LEE="lee-$R@qa-test.example"; FAY="fay-$R@qa-test.example"; TIM="tim-$R@qa-test.example"; UNA="una-$R@qa-test.example"; VIC="vic-$R@qa-test.example"
PW1="t-$(openssl rand -hex 9)"; PW2="t-$(openssl rand -hex 9)"; PW3="t-$(openssl rand -hex 9)"; PW4="t-$(openssl rand -hex 9)"; PW5="t-$(openssl rand -hex 9)"; BAD="nope-$(openssl rand -hex 5)"
KID1="k$(openssl rand -hex 2)"; KID2="k$(openssl rand -hex 2)"; KID3="k$(openssl rand -hex 2)"; KIDNEW="k$(openssl rand -hex 3)"
J1="$W/jar-pat.txt"; JS="$W/jar-sam.txt"; JL="$W/jar-lee.txt"; JF="$W/jar-fay.txt"; JT="$W/jar-tim.txt"; JV="$W/jar-visitor.txt"; JD="$W/jar-family-device.txt"; JD2="$W/jar-second-device.txt"; JX="$W/jar-elsewhere.txt"; JU="$W/jar-una.txt"; JC="$W/jar-vic.txt"

echo "== the copies"
get ping "$JV";                                         want "The main site's program says the state front" 200 '"front":true'
B="$O"; get pay "$JV";                                  want "With the switch paying off, a paying question is refused as moved, as today" 410 '"error":"moved"'
get fam "$JV";                                          want "And a family question" 410 '"error":"moved"'
ask pay-start '{"kind":"one"}' "$JV";                   want "And starting a payment" 410 '"error":"moved"'
ask fam-open '{"k":"a","password":"x"}' "$JV";          want "And opening a sketchbook" 410 '"error":"moved"'
out="$(curl -sS -X POST "$O?a=pay-hook" -H 'Stripe-Signature: t=1,v1=00' --data '{}' -w '\n%{http_code}')"
check "With the switch off, a message that says it is from Stripe is refused as moved, like every other question" 'echo "$out" | tail -1 | grep -qx 410'
get acct "$JV";                                         want "With the switch off, the account question answers as it does today" 200 '"acct":{"signedIn":false,"open":true}'
check "Word for word" '[ "$RES" = "{\"ok\":true,\"acct\":{\"signedIn\":false,\"open\":true}}" ]'
B="$H"; get pay "$JV";                                  want "Where the site lives, a paying question is refused" 404 '"error":"unknown"'
get fam "$JV";                                          want "Where the site lives, a family question is refused" 404 '"error":"unknown"'
for q in pay-start pay-manage pay-hook fam-add fam-name fam-pass fam-device fam-device-out fam-open fam-close fam-get fam-bin; do
  ask $q '{"kind":"one","k":"a","password":"x"}' "$JV"; [ "$CODE" = "404" ] && echo "$RES" | grep -q '"error":"unknown"' || { echo "FAIL  $q is not refused where the site lives ($CODE $RES)"; fail=$((fail+1)); }
done
check "Where the site lives, every other pay and fam question is refused (12 of them)" 'true'
out="$(curl -sS -X POST "$H?a=pay-hook" -H 'Stripe-Signature: t=1,v1=00' --data '{}' -w '\n%{http_code}')"
check "Where the site lives, a message that says it is from Stripe is refused before anything is looked at" 'echo "$out" | tail -1 | grep -qx 404'
get state "$JV";                                        want "Where the site lives, AJ's own questions still answer" 200 '"signedIn":false'
B="$F"

echo "== a visitor at the main site, and questions from outside a browser"
get acct "$JV";                                         want "A visitor is told what a visitor is told today, and no more" 200 '"acct":{"signedIn":false,"open":true}'
check "Word for word" '[ "$RES" = "{\"ok\":true,\"acct\":{\"signedIn\":false,\"open\":true}}" ]'
get pay "$JV";                                          want "A visitor is told nothing about paying" 401 '"error":"signed-out"'
get fam "$JV";                                          want "A visitor is told nothing about a family" 401 '"error":"signed-out"'
for q in pay-start pay-manage fam-add fam-name fam-pass fam-device fam-device-out fam-get fam-bin; do
  ask $q '{"kind":"one","k":"a","password":"x","next":"abcd","name":"Red Owl","id":"d1"}' "$JV"; [ "$CODE" = "401" ] && echo "$RES" | grep -q '"error":"signed-out"' || { echo "FAIL  a visitor can ask $q ($CODE $RES)"; fail=$((fail+1)); }
done
check "A visitor cannot pay, manage, or do anything to a family (9 questions)" 'true'
ask fam-open '{"k":"a","password":"x"}' "$JV";          want "On a device no adult set up, no sketchbook can be opened by a password" 401 '"error":"device"'
ask fam-close '{}' "$JV";                               want "Nor closed" 401 '"error":"device"'
check "A visitor was given no cookie by any of it" '! grep -q qa_ "$JV" 2>/dev/null'
ask pay-start '{"kind":"one"}' "$JV" "X-Nothing: 1";    want "Starting a payment without the site's own header is refused" 403 'forbidden'
ask fam-open '{"k":"a","password":"x"}' "$JV" "X-Nothing: 1"; want "And opening a sketchbook" 403 'forbidden'
out="$(curl -sS -X POST "$F?a=pay-start" -H 'Content-Type: application/json' -H 'X-QriousArt: 1' -H 'Origin: https://elsewhere.example' --data '{}' -w '\n%{http_code}')"
check "A paying question from another website is refused" 'echo "$out" | tail -1 | grep -qx 403'
out="$(curl -sS "$F?a=pay-start" -w '\n%{http_code}')"; check "A payment is never started at a plain address" 'echo "$out" | tail -1 | grep -qx 404'
out="$(curl -sS "$F?a=pay-hook" -w '\n%{http_code}')";  check "Stripe's door does not answer a plain address either" 'echo "$out" | tail -1 | grep -qx 404'
for q in daily pay-daily pay-day pay-tidy pay-remind pay-tell fam-daily; do
  ask $q '{}' "$JV"; c1="$CODE"; get $q "$JV"; [ "$c1" != "200" ] && [ "$CODE" != "200" ] || { echo "FAIL  the daily work can be started by a visitor's question $q"; fail=$((fail+1)); }
done
check "No question starts the daily work: a visitor cannot (7 likely names tried, both ways)" 'true'

echo "== with no key file, paying is shut"
member "$PAT" "$PW1" "$J1" '"name":"Blue Fox"'
member "$TIM" "$PW5" "$JT" '"tell":true'
check "No key file is there yet" '[ ! -e "$MP/pay-key.php" ]'
get pay "$J1";                                          want "A signed-in account is told paying is not open" 200 '"pay":{"open":false,"test":false,"member":false,"kind":"","until":"","renews":false,"founding":0,"keep":3,"manage":false}'
ask pay-start '{"kind":"one"}' "$J1";                   want "A payment cannot be started" 503 '"error":"shut"'
ask pay-manage '{}' "$J1";                              want "Nor a membership managed" 503 '"error":"shut"'
hook '{"id":"evt_x","type":"checkout.session.completed","data":{"object":{}}}' "$HOOK" 0; want "A message for Stripe's door is refused: there is no secret to check it with" 400 '"error":"hook"'
check "The pretend Stripe was asked nothing" '[ ! -s "$SLOG" ]'
keyfile "$KEY" noguard
get pay "$J1";                                          want "A key file without its first line, the one that shows nothing, is not used: paying stays shut" 200 '"open":false'
printf '%s\nkey = %s\n' "$GUARD" "$KEY" > "$MP/pay-key.php"
get pay "$J1";                                          want "A key file with a line missing is not used either" 200 '"open":false'
printf '%s\nkey = not a key\nhook = %s\none = %s\nfamily = %s\npretend = %s\n' "$GUARD" "$HOOK" "$P1" "$P4" "$PS" > "$MP/pay-key.php"
get pay "$J1";                                          want "Nor one whose key is not shaped like a key" 200 '"open":false'
keyfile "$LIVEKEY"
get pay "$J1";                                          want "With a live key, the pages are not told it is a test" 200 '"open":true,"test":false'
keyfile "$KEY"
KEYSUM="$(sha256sum "$MP/pay-key.php" | cut -c1-64)"
get pay "$J1";                                          want "With a test key, every paying page is told: TEST" 200 '"pay":{"open":true,"test":true,"member":false,"kind":"","until":"","renews":false,"founding":0,"keep":3,"manage":false}'
get acct "$J1";                                         want "The account question still answers as it does today" 200 '"signedIn":true'
check "And says nothing of paying" '! echo "$RES" | grep -qiE "pay|member|until|found"'

echo "== a payment is started"
ask pay-start '{"kind":"gift"}' "$J1";                  want "A kind of membership that does not exist is refused" 400 '"error":"kind"'
ask pay-start '{}' "$J1";                               want "And none at all" 400 '"error":"kind"'
check "Stripe was not asked for either" '[ ! -s "$SLOG" ]'
ask pay-start '{"kind":"one"}' "$J1";                   want "A payment for one sketchbook is started, and the page is given Stripe's address to go to" 200 "\"url\":\"$PS/pay/cs_"
URL1="$(echo "$RES" | jv url)"; CS1="${URL1##*/}"
check "The answer holds the address and nothing else" 'echo "$RES" | grep -qxE "\{\"ok\":true,\"url\":\"[^\"]+\"\}"'
check "Stripe was asked once, with the right key" '[ "$(wc -l < "$SLOG" | tr -d " ")" = "1" ] && grep -q "\"key\":\"right\"" "$SLOG"'
check "Stripe was told: a membership, the one-sketchbook price, and where to come back to on this site" 'grep -qF "\"mode\":\"subscription\"" "$SLOG" && grep -qF "\"line_items[0][price]\":\"$P1\"" "$SLOG" && grep -qF "\"success_url\":\"http://127.0.0.1:$PF/account.html#thanks\"" "$SLOG" && grep -qF "\"cancel_url\":\"http://127.0.0.1:$PF/account.html#member\"" "$SLOG"'
REF1="$(grep -oE '"client_reference_id":"[^"]+"' "$SLOG" | head -1 | cut -d'"' -f4)"
check "Stripe was given a reference our own server made (letters and numbers by chance, no address, no name)" 'echo "$REF1" | grep -qE "^q[0-9a-f]{32}$"'
check "And the same reference on the membership itself" 'grep -qF "\"subscription_data[metadata][ref]\":\"$REF1\"" "$SLOG"'
check "THE EMAIL ADDRESS WAS NOT HANDED TO STRIPE, nor the sketchbook's name, nor the account's own id" '! grep -qiF -e "$PAT" -e "qa-test" -e "Blue Fox" -e "email" -e "$(acid "$PAT")" "$SLOG"'
FIELDS="$(head -1 "$SLOG" | node -e 'const j=JSON.parse(require("fs").readFileSync(0,"utf8")); console.log(Object.keys(j.fields).sort().join(","))')"
check "Those are all the fields Stripe was sent (got: $FIELDS)" '[ "$FIELDS" = "cancel_url,client_reference_id,line_items[0][price],line_items[0][quantity],mode,subscription_data[metadata][ref],success_url" ]'
check "Nothing was kept for a payment that is only started" '[ "$(reckeys "$PAT")" = "hash,last,made,mail,name,print,tell,ticks" ]'
get pay "$J1";                                          want "COMING BACK PROVES NOTHING: until Stripe's own message, the account is not a member" 200 '"member":false'
put "$(doc d1 One 1000)" "$J1"; put "$(doc d2 Two 1000)" "$J1"; put "$(doc d3 Three 1000)" "$J1"
put "$(doc d4 Four 1000)" "$J1";                        want "And a free account still keeps three drawings" 409 '"error":"full","max":3'

echo "== Stripe's message turns the membership on"
stripe "{\"do\":\"pay\",\"cs\":\"$CS1\"}"; SUB1="$(echo "$DID" | jv sub)"; CUS1="$(echo "$DID" | jv cus)"
check "Stripe's message is taken (the site answered 200)" '[ "$(told)" = "200" ]'
check "The site set no cookie in answering it" '[ -z "$(echo "$DID" | jv told.cookie)" ]'
get pay "$J1";                                          want "The account is a member: one sketchbook, paid until a year from today, renewing, founding member 1" 200 "\"pay\":{\"open\":true,\"test\":true,\"member\":true,\"kind\":\"one\",\"until\":\"$(day '+365 days')\",\"renews\":true,\"founding\":1,\"keep\":500,\"manage\":true}"
check "KEPT FOR A MEMBERSHIP, AND NO MORE: the kind, paid until which day, whether it renews, Stripe's two reference codes, the founding number (got: $(reckeys "$PAT" pay))" '[ "$(reckeys "$PAT" pay)" = "cus,found,kind,renews,sub,until" ]'
check "And the account itself gained only that (got: $(reckeys "$PAT"))" '[ "$(reckeys "$PAT")" = "hash,last,made,mail,name,pay,print,tell,ticks" ]'
check "The two reference codes are Stripe's own, for the member and the membership" '[ "$(rec "$PAT" pay.cus)" = "$CUS1" ] && [ "$(rec "$PAT" pay.sub)" = "$SUB1" ]'
check "Paid until is a day, not a time of day" 'rec "$PAT" pay.until | grep -qE "^[0-9]{4}-[0-9]{2}-[0-9]{2}$"'
get locker-list "$J1";                                  want "A member's sketchbook keeps 500 drawings" 200 '"keep":500'
check "The locker's own numbers did not change" 'echo "$RES" | grep -qF "\"one\":10485760,\"count\":5000,\"total\":10737418240"'
put "$(doc d4 Four 1000)" "$J1";                        want "So a fourth drawing is kept" 200 '"id":"d4"'
put "$(doc d5 Five 1000)" "$J1";                        want "And a fifth" 200 '"id":"d5"'
get pay "$JT";                                          want "Another account is not a member because of it" 200 '"member":false'
put "$(doc t1 T1 1)" "$JT"; put "$(doc t2 T2 1)" "$JT"; put "$(doc t3 T3 1)" "$JT"
put "$(doc t4 T4 1)" "$JT";                             want "A free account's numbers did not change: three" 409 '"error":"full","max":3'
get locker-list "$JT";                                  want "And it is told three, and three in the bin, as before" 200 '"keep":3,"bin":3'
ask pay-start '{"kind":"one"}' "$J1";                   want "A member cannot start a second payment" 409 '"error":"have"'
ask pay-start '{"kind":"family"}' "$J1";                want "Nor one of the other kind (that is changed on Stripe's own page)" 409 '"error":"have"'

echo "== the same message twice, and an old one after a new one"
BEFORE="$(held accts)"
stripe "{\"do\":\"again\",\"cs\":\"$CS1\"}"
check "THE SAME MESSAGE TWICE changes nothing" '[ "$(told)" = "200" ] && [ "$(held accts)" = "$BEFORE" ]'
get pay "$J1";                                          want "Still founding member 1, not 2" 200 '"founding":1'
stripe "{\"do\":\"set\",\"sub\":\"$SUB1\",\"cancel_at_period_end\":true}"
stripe "{\"do\":\"tell\",\"sub\":\"$SUB1\"}"
get pay "$J1";                                          want "Renewing is stopped on Stripe's page: still a member to the end of the year paid for, and it will not renew" 200 "\"member\":true,\"kind\":\"one\",\"until\":\"$(day '+365 days')\",\"renews\":false"
stripe "{\"do\":\"tell\",\"sub\":\"$SUB1\",\"was\":{\"cancel_at_period_end\":false}}"
get pay "$J1";                                          want "AN OLDER MESSAGE NEVER UNDOES A NEWER ONE: a late message from before the stop changes nothing" 200 '"renews":false'
stripe "{\"do\":\"tell\",\"sub\":\"$SUB1\",\"was\":{\"status\":\"canceled\"},\"type\":\"customer.subscription.deleted\"}"
get pay "$J1";                                          want "Nor does a message that says more than is true at Stripe: the site asks Stripe itself" 200 '"member":true'
stripe "{\"do\":\"set\",\"sub\":\"$SUB1\",\"cancel_at_period_end\":false}"; stripe "{\"do\":\"tell\",\"sub\":\"$SUB1\"}"
get pay "$J1";                                          want "Renewing switched on again" 200 '"renews":true'
stripe '{"do":"basil","basil":true}'
stripe "{\"do\":\"set\",\"sub\":\"$SUB1\",\"end\":$(( $(date +%s) + 500 * 86400 ))}"; stripe "{\"do\":\"tell\",\"sub\":\"$SUB1\"}"
get pay "$J1";                                          want "A renewal moves the day (told in Stripe's newer shape, where the day sits on the item)" 200 "\"until\":\"$(day '+500 days')\""
stripe '{"do":"basil","basil":false}'
stripe "{\"do\":\"set\",\"sub\":\"$SUB1\",\"end\":$(( $(date +%s) + 365 * 86400 ))}"; stripe "{\"do\":\"tell\",\"sub\":\"$SUB1\"}"
get pay "$J1";                                          want "And in the older shape" 200 "\"until\":\"$(day '+365 days')\""

echo "== only Stripe's own message, checked by its secret before anything in it is read"
GOOD="{\"id\":\"evt_hand\",\"object\":\"event\",\"type\":\"customer.subscription.updated\",\"data\":{\"object\":{\"id\":\"$SUB1\",\"object\":\"subscription\"}}}"
BEFORE="$(held accts)"; N0="$(wc -l < "$SLOG" | tr -d ' ')"
hook "$GOOD" "whsec""_$(openssl rand -hex 16)" 0;        want "A message signed with another secret is refused" 400 '{"error":"hook"}'
REFUSED="$RES"
hook "$GOOD" "$HOOK" 900;                               want "A rightly signed message that is 15 minutes old is refused" 400 '{"error":"hook"}'
hook "$GOOD" "$HOOK" -900;                              want "And one dated 15 minutes ahead" 400 '{"error":"hook"}'
hook "$GOOD" "$HOOK" 0 "X-Signature";                   want "A message with no signature is refused" 400 '{"error":"hook"}'
out="$(curl -sS -X POST "$F?a=pay-hook" -H 'Stripe-Signature: t=,v1=' --data-binary "$GOOD" -w '\n%{http_code}')"; CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"; want "An empty signature" 400 '{"error":"hook"}'
out="$(curl -sS -X POST "$F?a=pay-hook" -H 'Stripe-Signature: nonsense' --data-binary "$GOOD" -w '\n%{http_code}')"; CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"; want "A signature that is not one" 400 '{"error":"hook"}'
t="$(date +%s)"; sig="$(printf '%s' "$t.$GOOD" | openssl dgst -sha256 -hmac "$HOOK" | sed 's/^.*= *//')"
out="$(curl -sS -X POST "$F?a=pay-hook" -H "Stripe-Signature: t=$t,v1=$sig" --data-binary "${GOOD/updated/deleted}" -w '\n%{http_code}')"; CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"; want "A message changed after it was signed" 400 '{"error":"hook"}'
out="$(curl -sS -X POST "$F?a=pay-hook" -H 'X-QriousArt: 1' -H "Stripe-Signature: t=$t,v1=00" -b "$J1" --data-binary "$GOOD" -w '\n%{http_code}')"; CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"; want "A member's own browser cannot stand in for Stripe" 400 '{"error":"hook"}'
check "Every refusal is the one same answer" '[ "$RES" = "$REFUSED" ]'
check "None of them changed anything, and Stripe was asked nothing for them" '[ "$(held accts)" = "$BEFORE" ] && [ "$(wc -l < "$SLOG" | tr -d " ")" = "$N0" ]'
hook 'this is not a message' "$HOOK" 0;                 want "A rightly signed message that is not a message is refused the same way" 400 '{"error":"hook"}'
hook "$GOOD" "$HOOK" 0;                                 want "The same message, rightly signed and fresh, is taken" 200 '{"ok":true}'
check "Taking it set no cookie and signed nobody in" '! grep -q qa_ "$W/jar-hook.txt" 2>/dev/null'
stripe '{"do":"raw","type":"customer.created","object":{"id":"cus_x","email":"someone@qa-test.example","name":"Some One"}}'
check "A message about something else is shrugged off (200, nothing changes)" '[ "$(told)" = "200" ] && [ "$(held accts)" = "$BEFORE" ]'
stripe '{"do":"raw","type":"customer.subscription.updated","object":{"id":"sub_0000000000000000aa","object":"subscription","metadata":{"ref":"'"$REF1"'"}}}'
check "A message about a membership Stripe does not have changes nothing, though it names a real reference" '[ "$(held accts)" = "$BEFORE" ]'
stripe "{\"do\":\"raw\",\"type\":\"checkout.session.completed\",\"object\":{\"id\":\"cs_x\",\"mode\":\"subscription\",\"client_reference_id\":\"$REF1\",\"customer_email\":\"$TIM\",\"customer_details\":{\"email\":\"$TIM\",\"name\":\"Tim\"},\"subscription\":\"$SUB1\"}}"
check "THE ACCOUNT IS FOUND FROM OUR OWN REFERENCE, never from an address or a name in the message: Tim is not made a member" '[ "$(rec "$TIM" pay)" = "" ]'
check "And nothing from a message is kept but what the contract lists (no address, no name)" '! held accts | grep -qiE "customer_details|Some One|someone@"'
stripe '{"do":"down","down":true}'
stripe "{\"do\":\"tell\",\"sub\":\"$SUB1\"}"
check "If Stripe does not answer when the site asks it, the message is not taken, so Stripe sends it again later" '[ "$(told)" = "502" ] && [ "$(held accts)" = "$BEFORE" ]'
ask pay-start '{"kind":"one"}' "$JT";                   want "And a payment cannot be started while Stripe does not answer" 502 '"error":"stripe"'
stripe '{"do":"down","down":false}'

echo "== manage my membership"
ask pay-manage '{}' "$JT";                              want "An account that never paid has nothing to manage" 409 '"error":"none"'
ask pay-manage '{}' "$J1";                              want "A member is given the address of Stripe's own page" 200 "\"url\":\"$PS/portal/bps_"
check "Stripe was asked for it by the member's own reference code, and where to come back to" 'tail -1 "$SLOG" | grep -qF "\"customer\":\"$CUS1\"" && tail -1 "$SLOG" | grep -qF "\"return_url\":\"http://127.0.0.1:$PF/account.html\""'
ask pay-manage '{"customer":"cus_someone_else"}' "$J1"; want "A reference code sent in the question is not listened to" 200 '"url"'
check "Stripe was asked for the member's own again" 'tail -1 "$SLOG" | grep -qF "\"customer\":\"$CUS1\""'

echo "== a membership ends: nothing is removed"
stripe "{\"do\":\"set\",\"sub\":\"$SUB1\",\"status\":\"canceled\",\"ended_at\":$(date +%s),\"canceled_at\":$(date +%s)}"
stripe "{\"do\":\"tell\",\"sub\":\"$SUB1\",\"type\":\"customer.subscription.deleted\"}"
get pay "$J1";                                          want "The membership has ended" 200 '"member":false'
check "It is told the kind it was and that it does not renew, and keeps three again" 'echo "$RES" | grep -qF "\"renews\":false" && echo "$RES" | grep -qF "\"keep\":3"'
get locker-list "$J1";                                  want "NOTHING IS REMOVED: all five drawings are still there" 200 '"id":"d5"'
check "All five" '[ "$(echo "$RES" | grep -o "\"id\":\"d[1-5]\"" | wc -l | tr -d " ")" = "5" ]'
ask locker-get '{"id":"d4"}' "$J1";                     want "Each can still be opened and saved as a file" 200 '"title":"Four"'
put "$(doc d4 Four-again 2000)" "$J1";                  want "And carried on with" 200 '"title":"Four-again"'
put "$(doc d6 Six 1000)" "$J1";                         want "Only adding more needs a membership: a sixth is not kept while it holds three or more" 409 '"error":"full","max":3'
check "Founding member 1 keeps the number through it" '[ "$(rec "$PAT" pay.found)" = "1" ]'
ask pay-start '{"kind":"one"}' "$J1";                   want "A payment can be started again" 200 '"url"'
CS1B="$(echo "$RES" | jv url)"; CS1B="${CS1B##*/}"
stripe "{\"do\":\"pay\",\"cs\":\"$CS1B\"}"; SUB1B="$(echo "$DID" | jv sub)"
get pay "$J1";                                          want "Paying again makes a member again, with the same founding number" 200 '"member":true,"kind":"one"'
check "The same number, and the new membership's reference" 'echo "$RES" | grep -qF "\"founding\":1" && [ "$(rec "$PAT" pay.sub)" = "$SUB1B" ]'
stripe "{\"do\":\"tell\",\"sub\":\"$SUB1\",\"type\":\"customer.subscription.deleted\"}"
get pay "$J1";                                          want "A late message about the OLD membership does not end the new one" 200 '"member":true'

echo "== a payment given back"
member "$SAM" "$PW2" "$JS"
ask pay-start '{"kind":"one"}' "$JS"; CS2="$(echo "$RES" | jv url)"; CS2="${CS2##*/}"
stripe "{\"do\":\"pay\",\"cs\":\"$CS2\"}"; SUB2="$(echo "$DID" | jv sub)"
get pay "$JS";                                          want "A second member is founding member 2" 200 '"founding":2'
put "$(doc s1 S1 1)" "$JS"; put "$(doc s2 S2 1)" "$JS"; put "$(doc s3 S3 1)" "$JS"; put "$(doc s4 S4 1)" "$JS"
stripe "{\"do\":\"refund\",\"sub\":\"$SUB2\",\"part\":true}"
get pay "$JS";                                          want "Part of a payment given back does not end a membership" 200 '"member":true'
stripe "{\"do\":\"refund\",\"sub\":\"$SUB2\"}"
check "Stripe's message about the whole payment given back is taken" '[ "$(told)" = "200" ]'
get pay "$JS";                                          want "ALL OF A PAYMENT GIVEN BACK ends the membership at once" 200 '"member":false'
check "And it does not renew" 'echo "$RES" | grep -qF "\"renews\":false"'
check "The site stopped the membership at Stripe too, so no renewal is left running" '[ "$(curl -sS -X POST "$PS/_do" --data "{\"do\":\"state\"}" | jv "subs.$SUB2.status")" = "canceled" ]'
check "The founding number is taken off" '[ "$(rec "$SAM" pay.found)" = "" ]'
get locker-list "$JS";                                  want "The drawings stay" 200 '"id":"s4"'
member "$LEE" "$PW3" "$JL"
ask pay-start '{"kind":"one"}' "$JL"; CS3="$(echo "$RES" | jv url)"; CS3="${CS3##*/}"
stripe "{\"do\":\"pay\",\"cs\":\"$CS3\"}"; SUB3="$(echo "$DID" | jv sub)"
get pay "$JL";                                          want "A NUMBER FREED BY A REFUND IS NOT GIVEN OUT AGAIN: the next member is 3" 200 '"founding":3'
stripe "{\"do\":\"refund\",\"sub\":\"$SUB1\"}"
get pay "$J1";                                          want "A payment given back on a membership that had already ended changes nothing for the member's new one" 200 '"member":true'

echo "== the founding count: 100, and no more"
check "The count is kept by the server, a number and nothing else" '[ "$(held pay-count)" = "3" ]'
cp "$MP/pay-count.php" "$W/count-keep.php"; printf '%s\n99' "$GUARD" > "$MP/pay-count.php"
member "$UNA" "$PW4" "$JU"
ask pay-start '{"kind":"one"}' "$JU"; CSU="$(echo "$RES" | jv url)"; CSU="${CSU##*/}"
stripe "{\"do\":\"pay\",\"cs\":\"$CSU\"}"; SUBU="$(echo "$DID" | jv sub)"
get pay "$JU";                                          want "The hundredth member is founding member 100" 200 '"founding":100'
member "$VIC" "$PW4" "$JC"
ask pay-start '{"kind":"one"}' "$JC"; CSV="$(echo "$RES" | jv url)"; CSV="${CSV##*/}"
stripe "{\"do\":\"pay\",\"cs\":\"$CSV\"}"; SUBV="$(echo "$DID" | jv sub)"
get pay "$JC";                                          want "The next is a member with no founding mark" 200 '"member":true,"kind":"one"'
check "No mark, and none kept" 'echo "$RES" | grep -qF "\"founding\":0" && [ "$(reckeys "$VIC" pay)" = "cus,kind,renews,sub,until" ]'
check "The count stays at 100" '[ "$(held pay-count)" = "100" ]'

echo "== a family: four sketchbooks, each with a password of its own"
member "$FAY" "$PW3" "$JF" '"name":"Amber Hare"'
get fam "$JF";                                          want "An account with no family membership has its one sketchbook" 200 '"fam":{"family":false,"max":4,"books":[{"k":"a","name":"Amber Hare","mine":true}],"devices":0,"device":false,"me":"a"}'
ask fam-add "{\"name\":\"Red Owl\",\"password\":\"$KID1\"}" "$JF"; want "Without a family membership no sketchbook is added" 403 '"error":"family"'
ask fam-add "{\"name\":\"Red Owl\",\"password\":\"$KID1\"}" "$J1"; want "Nor by a member with one sketchbook" 403 '"error":"family"'
ask fam-device "{\"password\":\"$PW3\"}" "$JF";         want "Nor is a device set up for a family there is not" 403 '"error":"family"'
ask pay-start '{"kind":"family"}' "$JF";                want "A payment for a family is started" 200 '"url"'
CS4="$(echo "$RES" | jv url)"; CS4="${CS4##*/}"
check "Stripe was told the family price" 'tail -1 "$SLOG" | grep -qF "\"line_items[0][price]\":\"$P4\""'
stripe "{\"do\":\"pay\",\"cs\":\"$CS4\"}"; SUB4="$(echo "$DID" | jv sub)"
get pay "$JF";                                          want "The account is a family member" 200 '"member":true,"kind":"family"'
ask fam-add "{\"name\":\"Red Owl\",\"password\":\"abc\"}" "$JF"; want "A sketchbook's password under four letters or numbers is refused" 400 '"error":"length","min":4'
ask fam-add "{\"name\":\"R\",\"password\":\"$KID1\"}" "$JF"; want "A one-letter name is refused" 400 '"error":"name"'
ask fam-add "{\"name\":\"Red Owl\",\"password\":\"$KID1\"}" "$JF"; want "A second sketchbook is made, with a password of four letters or numbers" 200 '"name":"Red Owl"'
K1="$(echo "$RES" | jv fam.books.1.k)"
check "The server made its key (b and letters and numbers by chance)" 'echo "$K1" | grep -qE "^b[0-9a-f]{8}$"'
ask fam-add "{\"password\":\"$KID2\"}" "$JF";           want "With no name sent, the server suggests a made-up one of two plain words" 200 '"ok":true'
check "Two plain words" 'echo "$RES" | jv fam.books.2.name | grep -qE "^[A-Z][a-z]+ [A-Z][a-z]+$"'
K2="$(echo "$RES" | jv fam.books.2.k)"
ask fam-add "{\"name\":\"Misty Wren\",\"password\":\"$KID3\"}" "$JF"; want "A fourth sketchbook" 200 '"name":"Misty Wren"'
K3="$(echo "$RES" | jv fam.books.3.k)"
ask fam-add "{\"name\":\"Sunny Moth\",\"password\":\"$KID1\"}" "$JF"; want "FOUR IN ALL, the adult's own counted: a fifth is refused" 409 '"error":"full","max":4'
check "Each sketchbook's password is kept scrambled, never as typed" '! grep -rqF -e "$KID1" -e "$KID2" -e "$KID3" "$MP" && [ "$(held accts | grep -o "\"hash\":\"\\\$2y\\\$" | wc -l | tr -d " ")" -ge 4 ]'
check "KEPT FOR A SKETCHBOOK, AND NO MORE: its made-up name and its scrambled password (got: $(rec "$FAY" books | node -e 'const j=JSON.parse(require("fs").readFileSync(0,"utf8")); console.log(Object.keys(j[Object.keys(j)[0]]).sort().join(","))'))" '[ "$(rec "$FAY" books | node -e "const j=JSON.parse(require(\"fs\").readFileSync(0,\"utf8\")); console.log(Object.keys(j[Object.keys(j)[0]]).sort().join(\",\"))")" = "hash,name" ]'
ask fam-name "{\"k\":\"$K1\",\"name\":\"Golden Finch\"}" "$JF"; want "The adult can change a sketchbook's name" 200 '"name":"Golden Finch"'
ask fam-name "{\"k\":\"b00000000\",\"name\":\"Golden Finch\"}" "$JF"; want "But not one that is not theirs" 404 '"error":"book"'
ask fam-name "{\"k\":\"$K1\",\"name\":\"Golden Finch\"}" "$J1"; want "Another account cannot name it" 404 '"error":"book"'

echo "== a device set up for the family: the lock"
ask fam-open "{\"k\":\"$K1\",\"password\":\"$KID1\"}" "$JX"; want "A CHILD'S PASSWORD WORKS NOWHERE ELSE: on a device the adult did not set up it opens nothing" 401 '"error":"device"'
ask fam-device "{\"password\":\"$BAD\"}" "$JF";         want "Setting a device up needs the adult's own password" 401 '"error":"wrong"'
rest
# Each device has a sign-in of its own: the adult signs in on one more device.
signin() { ask acct-in "{\"email\":\"$FAY\",\"password\":\"$PW3\"}" "$1"; }
signin "$JD"   # the family's tablet: the adult is signed in on it
ask fam-device "{\"password\":\"$PW3\"}" "$JD";         want "With it, this device is set up for the family" 200 '"device":true'
check "The family's devices are kept scrambled, never as the device holds them" '! grep -qF -- "$(grep qa_acct "$JD" | tr -d "\r" | awk "{print \$NF}")" "$MP/acct-signins.php"'
check "Still one cookie, the sign-in's own, and no other" '[ "$(grep -c "qa_" "$JD")" = "1" ] && grep -q qa_acct "$JD"'
get fam "$JF";                                          want "The adult, on another device, sees one device set up" 200 '"devices":1,"device":false'
ask acct-out '{}' "$JD";                                want "The adult signs out on the family's device, and it is told it is a family's device still" 200 '"acct":{"signedIn":false,"open":true,"fam":true}'
# (leg P5: a family's device with no sketchbook open is told "fam": true and nothing else, so that its page can ask
# for the names. No other device is ever told it: the visitor and the ordinary device just below.)
get acct "$JD";                                         want "Nobody is signed in there, and the device is told only that it is a family's" 200 '"acct":{"signedIn":false,"open":true,"fam":true}'
get acct "$W/nobody.txt";                               want "A visitor is told nothing of the kind" 200 '"acct":{"signedIn":false,"open":true}}'
get acct "$JF";                                         check "Nor is the adult's ordinary device" '[ "$CODE" = "200" ] && echo "$RES" | grep -q "\"signedIn\":true" && ! echo "$RES" | grep -q "\"fam\""'
get fam "$JD";                                          want "But the device still shows the family's sketchbook names, and nothing else" 200 '"fam":{"device":true,"me":"","books":[{"k":"a","name":"Amber Hare"},{"k":"'"$K1"'","name":"Golden Finch"}'
check "No address, no count of devices, no drawing" '! echo "$RES" | grep -qiE "qa-test|devices|email|items"'
get pay "$JD";                                          want "It is told nothing about paying" 401 '"error":"signed-out"'
get locker-list "$JD";                                  want "And no sketchbook is open" 401 '"error":"signed-out"'
ask fam-open "{\"k\":\"$K1\",\"password\":\"$KID2\"}" "$JD"; want "Another sketchbook's password does not open this one" 401 '"error":"wrong","left":4'
ask fam-open "{\"k\":\"$K1\",\"password\":\"$PW3\"}" "$JD"; want "Nor does the adult's" 401 '"error":"wrong","left":3'
ask fam-open "{\"k\":\"b00000000\",\"password\":\"$KID1\"}" "$JD"; want "A sketchbook that is not there is answered like a wrong password" 401 '"error":"wrong"'
ask fam-open "{\"k\":\"$K1\",\"password\":\"$KID1\"}" "$JD"; want "ITS OWN PASSWORD OPENS IT" 200 '"me":"'"$K1"'"'
get acct "$JD";                                         want "The device is told the sketchbook's name, and that someone is in" 200 '"signedIn":true,"open":true,"name":"Golden Finch"'
check "A child's sketchbook is told no email address, and is marked as one" '! echo "$RES" | grep -qiE "email|qa-test" && echo "$RES" | grep -qF "\"child\":true"'
get locker-list "$JD";                                  want "It has a sketchbook of its own, empty, that keeps 500" 200 '"items":[]'
check "500, while the family is a member" 'echo "$RES" | grep -qF "\"keep\":500"'
put "$(doc k1 Kid-one 1000)" "$JD";                     want "A drawing is kept in it" 200 '"id":"k1"'
put "$(doc k2 Kid-two 1000)" "$JD"; put "$(doc k3 Kid-three 1000)" "$JD"; put "$(doc k4 Kid-four 1000)" "$JD"
want "And a fourth" 200 '"id":"k4"'
for q in acct-pass acct-mail acct-mail-code acct-name acct-tell acct-close pay-start pay-manage fam-add fam-name fam-pass fam-device fam-device-out fam-get fam-bin; do
  ask $q "{\"password\":\"$KID1\",\"next\":\"$KIDNEW\",\"email\":\"x@qa-test.example\",\"name\":\"Bad Name\",\"tell\":true,\"sure\":\"close\",\"kind\":\"one\",\"k\":\"$K2\",\"id\":\"k1\",\"all\":true}" "$JD"
  [ "$CODE" = "401" ] && echo "$RES" | grep -q '"error":"signed-out"' || { echo "FAIL  a child's sketchbook can ask $q ($CODE $RES)"; fail=$((fail+1)); }
done
check "AN OPEN SKETCHBOOK HAS NO POWER OVER THE ACCOUNT: it cannot change the password, the address or the name, close the account, pay, or touch the family (15 questions)" 'true'
get pay "$JD";                                          want "It is told nothing about paying" 401 '"error":"signed-out"'
ask fam-close '{}' "$JD";                               want "The sketchbook is closed" 200 '"me":""'
get locker-list "$JD";                                  want "Then nothing of it can be reached" 401 '"error":"signed-out"'
ask fam-open "{\"k\":\"$K2\",\"password\":\"$KID2\"}" "$JD"; want "A second child opens theirs" 200 '"me":"'"$K2"'"'
get locker-list "$JD";                                  want "ONE SKETCHBOOK'S DRAWINGS ARE NEVER SHOWN TO ANOTHER: it is empty" 200 '"items":[]'
ask locker-get '{"id":"k1"}' "$JD";                     want "The first child's drawing cannot be fetched from it" 404 '"error":"gone"'
ask locker-mark '{"id":"k1","where":"bin"}' "$JD";      want "Nor binned" 404 '"error":"gone"'
ask locker-take '{"id":"k1"}' "$JD";                    want "Nor taken out (the answer is its own empty list)" 200 '"items":[]'
put "$(doc k1 Second-kids 1000)" "$JD";                 want "The same id in another sketchbook is another drawing" 200 '"title":"Second-kids"'
ask locker-get '{"id":"k1","k":"'"$K1"'","book":"'"$K1"'"}' "$JD"; want "A sketchbook named in the question is not listened to" 200 '"title":"Second-kids"'
ask fam-close '{}' "$JD"
for i in 1 2 3 4; do ask fam-open "{\"k\":\"$K3\",\"password\":\"$BAD\"}" "$JD"; done
want "The fourth wrong password for a sketchbook" 401 '"error":"wrong","left":1'
ask fam-open "{\"k\":\"$K3\",\"password\":\"$BAD\"}" "$JD"; want "FIVE WRONG TRIES REST IT 15 minutes" 429 '"error":"paused"'
ask fam-open "{\"k\":\"$K3\",\"password\":\"$KID3\"}" "$JD"; want "While it rests the right password is not looked at" 429 '"error":"paused"'
ask fam-open "{\"k\":\"$K1\",\"password\":\"$KID1\"}" "$JD"; want "Another sketchbook is not held up" 200 '"me":"'"$K1"'"'
ask fam-close '{}' "$JD"; rest
ask fam-open "{\"k\":\"a\",\"password\":\"$KID1\"}" "$JD"; want "The adult's own sketchbook does not open with a child's password" 401 '"error":"wrong"'
ask fam-open "{\"k\":\"a\",\"password\":\"$PW3\"}" "$JD"; want "It opens with the adult's own password, and that is the adult signed in" 200 '"me":"a"'
get acct "$JD";                                         want "With the address back to its owner" 200 "\"email\":\"$FAY\""
get locker-list "$JD";                                  want "And the adult's own sketchbook, not a child's" 200 '"name":"Amber Hare"'
ask fam-close '{}' "$JD"; rest

echo "== the adult oversees, by the adult's own sign-in"
out="$(curl -sS "$F?a=fam-list&k=$K1" -b "$JF" -w '\n%{http_code}')"; CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"; want "The adult sees every sketchbook: the first child's four drawings" 200 '"id":"k4"'
out="$(curl -sS "$F?a=fam-list&k=$K1" -b "$J1" -w '\n%{http_code}')"; CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"; want "Another account's adult does not" 404 '"error":"book"'
out="$(curl -sS "$F?a=fam-list&k=$K1" -b "$JV" -w '\n%{http_code}')"; CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"; want "Nor a visitor" 401 '"error":"signed-out"'
ask fam-get "{\"k\":\"$K1\",\"id\":\"k2\"}" "$JF";      want "And can fetch a drawing, to save it as a file or copy it into the adult's own sketchbook" 200 '"title":"Kid-two"'
ask fam-get "{\"k\":\"$K1\",\"id\":\"k2\"}" "$J1";      want "Another account cannot" 404 '"error":"book"'
ask fam-bin "{\"k\":\"$K1\",\"id\":\"k3\"}" "$JF";      want "The adult can move a child's drawing to that sketchbook's bin, which keeps it" 200 '"where":"bin"'
check "It is still on the server, in the child's own sketchbook" 'find "$MP" -name "k3.php" | grep -q "fam-book-"'
for q in fam-put fam-take fam-add-steps fam-mark fam-pic; do
  ask $q "{\"k\":\"$K1\",\"id\":\"k1\"}" "$JF"; [ "$CODE" = "404" ] || { echo "FAIL  the adult has a way to change a child's drawing: $q ($CODE $RES)"; fail=$((fail+1)); }
done
check "The adult has no way to draw on, replace or remove a child's drawing (5 likely names tried)" 'true'
put "$(doc a1 Adults-copy 1000)" "$JF";                 want "A copy the adult makes goes into the adult's own sketchbook" 200 '"id":"a1"'
out="$(curl -sS "$F?a=fam-list&k=$K1" -b "$JF")";       check "And the child's is as it was" 'echo "$out" | grep -qF "\"title\":\"Kid-two\"" && ! echo "$out" | grep -qF "Adults-copy"'
ask fam-pass "{\"k\":\"$K1\",\"password\":\"$BAD\",\"next\":\"$KIDNEW\"}" "$JF"; want "A new password for a child needs the adult's own password" 401 '"error":"wrong"'
rest
ask fam-open "{\"k\":\"$K1\",\"password\":\"$KID1\"}" "$JD"
ask fam-pass "{\"k\":\"$K1\",\"password\":\"$PW3\",\"next\":\"abc\"}" "$JF"; want "A new one under four letters or numbers is refused" 400 '"error":"length","min":4'
ask fam-pass "{\"k\":\"$K1\",\"password\":\"$PW3\",\"next\":\"$KIDNEW\"}" "$JF"; want "The adult sets a new password for a child" 200 '"ok":true'
check "The adult is never told the old one, and neither is kept as typed" '! echo "$RES" | grep -qF -- "$KID1" && ! grep -rqF -e "$KID1" -e "$KIDNEW" "$MP"'
get locker-list "$JD";                                  want "The sketchbook that was open with the old password is closed" 401 '"error":"signed-out"'
ask fam-open "{\"k\":\"$K1\",\"password\":\"$KID1\"}" "$JD"; want "The old password no longer opens it" 401 '"error":"wrong"'
ask fam-open "{\"k\":\"$K1\",\"password\":\"$KIDNEW\"}" "$JD"; want "The new one does" 200 '"me":"'"$K1"'"'
get locker-list "$JD";                                  want "And the drawings are all there, the binned one in its bin" 200 '"id":"k3"'
rest

echo "== a device taken out of the family again"
signin "$JD2"; ask fam-device "{\"password\":\"$PW3\"}" "$JD2"; want "A second device is set up" 200 '"devices":2'
ask fam-device-out '{}' "$JD2";                         want "The adult takes that device out" 200 '"devices":1,"device":false'
get acct "$JD2";                                        want "The adult is still signed in on it, as on any device" 200 '"signedIn":true'
ask acct-out '{}' "$JD2"
get fam "$JD2";                                         want "Signed out, it is an ordinary device again: no names" 401 '"error":"signed-out"'
ask fam-open "{\"k\":\"$K2\",\"password\":\"$KID2\"}" "$JD2"; want "And no password opens a sketchbook on it" 401 '"error":"device"'
ask fam-device-out '{"all":true}' "$JF";                want "The adult takes every device out, from any device they are signed in on" 200 '"devices":0'
get locker-list "$JD";                                  want "The sketchbook open on the family's tablet is closed" 401 '"error":"signed-out"'
get fam "$JD";                                          want "And the tablet no longer shows the family's names" 401 '"error":"signed-out"'
ask fam-open "{\"k\":\"$K1\",\"password\":\"$KIDNEW\"}" "$JD"; want "Nor opens a sketchbook" 401 '"error":"device"'
signin "$JD"; ask fam-device "{\"password\":\"$PW3\"}" "$JD"; ask acct-out '{}' "$JD"
for i in 2 3 4 5; do signin "$W/jar-d$i.txt"; ask fam-device "{\"password\":\"$PW3\"}" "$W/jar-d$i.txt"; done
want "Five devices can be set up" 200 '"devices":5'
signin "$W/jar-d6.txt"; ask fam-device "{\"password\":\"$PW3\"}" "$W/jar-d6.txt"; want "A sixth is refused" 409 '"error":"devices","max":5'
rest

echo "== when a family membership ends"
stripe "{\"do\":\"set\",\"sub\":\"$SUB4\",\"status\":\"canceled\",\"ended_at\":$(date +%s),\"canceled_at\":$(date +%s)}"
stripe "{\"do\":\"tell\",\"sub\":\"$SUB4\",\"type\":\"customer.subscription.deleted\"}"
get pay "$JF";                                          want "The family's membership has ended" 200 '"member":false'
get fam "$JD";                                          want "EVERY SKETCHBOOK STAYS: the device still shows the names" 200 '"name":"Golden Finch"'
ask fam-open "{\"k\":\"$K1\",\"password\":\"$KIDNEW\"}" "$JD"; want "And each opens with its password" 200 '"me":"'"$K1"'"'
get locker-list "$JD";                                  want "To look, and to save: the drawings are there" 200 '"id":"k4"'
check "It keeps three again" 'echo "$RES" | grep -qF "\"keep\":3"'
ask locker-get '{"id":"k2"}' "$JD";                     want "A drawing still comes down" 200 '"title":"Kid-two"'
put "$(doc k9 Kid-nine 1000)" "$JD";                    want "NONE CAN ADD A DRAWING while it holds three or more" 409 '"error":"full","max":3'
ask fam-close '{}' "$JD"
ask fam-open "{\"k\":\"$K3\",\"password\":\"$KID3\"}" "$JD"
put "$(doc m1 Third-kids 1000)" "$JD";                  want "A sketchbook that holds fewer than three can still add one" 200 '"id":"m1"'
ask fam-close '{}' "$JD"
ask fam-add "{\"name\":\"Quiet Newt\",\"password\":\"$KID1\"}" "$JF"; want "No sketchbook is added without the membership" 403 '"error":"family"'
out="$(curl -sS "$F?a=fam-list&k=$K1" -b "$JF" -w '\n%{http_code}')"; CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"; want "The adult still oversees" 200 '"id":"k4"'

echo "== closing an account that has a membership"
ask pay-start '{"kind":"family"}' "$JF"; CS5="$(echo "$RES" | jv url)"; CS5="${CS5##*/}"
stripe "{\"do\":\"pay\",\"cs\":\"$CS5\"}"; SUB5="$(echo "$DID" | jv sub)"
get pay "$JF";                                          want "The family pays again" 200 '"member":true,"kind":"family"'
BOOKS0="$(ls "$MP" | grep -cE '^fam-book-a[0-9a-f]{16}-b[0-9a-f]{8}$')"   # the folders (each has a lock file beside it)
check "Its three more sketchbooks have folders the server named, from nothing anyone typed" '[ "$BOOKS0" = "3" ] && ! ls "$MP" | grep -qiE "finch|wren|hare|fay|qa-test"'
stripe '{"do":"down","down":true}'
ask acct-close "{\"password\":\"$PW3\",\"sure\":\"close\"}" "$JF"; want "If Stripe does not answer, the account is NOT closed: a renewal must not be left running for an account that is gone" 502 '"error":"stripe"'
get acct "$JF";                                         want "It is still there, signed in" 200 '"signedIn":true'
stripe '{"do":"down","down":false}'
ask acct-close "{\"password\":\"$PW3\",\"sure\":\"close\"}" "$JF"; want "With Stripe answering, it is closed" 200 '"closed":true'
check "The site stopped the membership at Stripe first" '[ "$(curl -sS -X POST "$PS/_do" --data "{\"do\":\"state\"}" | jv "subs.$SUB5.status")" = "canceled" ] && grep -q "\"method\":\"DELETE\",\"path\":\"/v1/subscriptions/$SUB5\"" "$SLOG"'
check "Everything in it is removed: the address, every sketchbook, the family's devices" '! grep -rqF -- "$FAY" "$MP"/*.php && [ "$(ls "$MP" | grep -c "^fam-book-")" = "0" ] && ! find "$MP" -name "k1.php" | grep -q .'
get fam "$JD";                                          want "The family's tablet no longer shows any names" 401 '"error":"signed-out"'
stripe "{\"do\":\"tell\",\"sub\":\"$SUB5\",\"type\":\"customer.subscription.deleted\"}"
check "Stripe's last message about it is shrugged off: there is no such account now" '[ "$(told)" = "200" ]'
get pay "$J1";                                          want "Another member is untouched" 200 '"member":true'
rest

echo "== the daily work: reminders about 30 and 7 days before a membership renews"
N_SENT0="$(ls "$SENT" | wc -l | tr -d ' ')"
daily
check "Started from the command line, it runs and says what it did" 'echo "$DAILY" | grep -q "QriousArt daily work"'
check "With nothing due it sends nothing" '[ "$(ls "$SENT" | wc -l | tr -d " ")" = "$N_SENT0" ]'
alter "$PAT" "{\"pay\":{\"until\":\"$(day '+29 days')\"}}"
daily
check "29 days before a renewal, one reminder goes" '[ "$(letters "$PAT")" = "2" ] && subjects "$PAT" | grep -qF "renews in about a month"'
daily
check "RUN TWICE IN A DAY, NOTHING IS SENT TWICE" '[ "$(letters "$PAT")" = "2" ]'
check "The day the reminder went is kept, and no more (got: $(reckeys "$PAT" pay))" '[ "$(reckeys "$PAT" pay)" = "cus,found,kind,r30,renews,sub,until" ] && [ "$(rec "$PAT" pay.r30)" = "$TODAY" ]'
alter "$PAT" "{\"pay\":{\"until\":\"$(day '+6 days')\"}}"
daily; daily
check "6 days before, the second reminder goes, once" '[ "$(letters "$PAT")" = "3" ] && subjects "$PAT" | grep -qF "renews in about a week"'
alter "$LEE" "{\"pay\":{\"until\":\"$(day '+5 days')\",\"renews\":false}}"
daily
check "A membership that will not renew gets no reminder" '[ "$(letters "$LEE")" = "1" ]'
alter "$UNA" "{\"pay\":{\"until\":\"$(day '+200 days')\"}}"
daily
check "Nor one that renews in 200 days" '[ "$(letters "$UNA")" = "1" ]'
stripe "{\"do\":\"set\",\"sub\":\"$SUB1B\",\"end\":$(( $(date +%s) + 365 * 86400 ))}"; stripe "{\"do\":\"tell\",\"sub\":\"$SUB1B\"}"
check "When the membership renews, the days the reminders went are let go, ready for next year" '[ "$(reckeys "$PAT" pay)" = "cus,found,kind,renews,sub,until" ]'

echo "== the daily work: Memberships are open, once, only on Clive's word"
check "Tim ticked the box at sign-up" '[ "$(rec "$TIM" tell)" = "true" ]'
daily
check "Until the buttons are on (the switch payopen), no such letter goes" '[ "$(letters "$TIM")" = "1" ]'
daily open
check "With the buttons on, one letter goes to an account that ticked the box" '[ "$(letters "$TIM")" = "2" ] && subjects "$TIM" | grep -qF "Memberships are open"'
check "And to nobody who did not" '[ "$(letters "$SAM")" = "1" ] && [ "$(letters "$VIC")" = "1" ]'
daily open; daily open
check "ONCE: run again and again, it is never sent twice" '[ "$(letters "$TIM")" = "2" ]'
check "The tick is used up, with its day: nothing more is kept to remember the letter by" '[ "$(rec "$TIM" tell)" = "false" ] && [ "$(reckeys "$TIM")" = "hash,last,made,mail,name,print,tell,ticks" ]'

echo "== the daily work: the yearly tidy of free accounts nobody signs in to (made-up dates)"
alter "$TIM" "{\"last\":\"$(day '-364 days')\"}"
daily
check "364 days since the last sign-in: nothing" '[ "$(letters "$TIM")" = "2" ]'
alter "$TIM" "{\"last\":\"$(day '-366 days')\"}"
daily; daily
check "A year with no sign-in: the first letter, once" '[ "$(letters "$TIM")" = "3" ] && subjects "$TIM" | grep -qF "not been used for a year"'
check "The day it went is kept (got: $(reckeys "$TIM" tidy))" '[ "$(reckeys "$TIM" tidy)" = "t1" ] && [ "$(rec "$TIM" tidy.t1)" = "$TODAY" ]'
alter "$TIM" "{\"tidy\":{\"t1\":\"$(day '-29 days')\"}}"
daily
check "29 days after the first letter: nothing yet" '[ "$(letters "$TIM")" = "3" ]'
alter "$TIM" "{\"tidy\":{\"t1\":\"$(day '-31 days')\"}}"
daily; daily
check "A month after it: the second letter, once" '[ "$(letters "$TIM")" = "4" ] && subjects "$TIM" | grep -qF "will be set aside"'
alter "$TIM" "{\"tidy\":{\"t1\":\"$(day '-45 days')\",\"t2\":\"$(day '-13 days')\"}}"
daily
check "13 days after the second: not set aside yet" '[ "$(rec "$TIM" tidy.aside)" = "" ]'
alter "$TIM" "{\"tidy\":{\"t2\":\"$(day '-15 days')\"}}"
daily
check "Two weeks after the second letter the account is SET ASIDE: marked with the day, and nothing removed" '[ "$(rec "$TIM" tidy.aside)" = "$TODAY" ] && [ "$(reckeys "$TIM" tidy)" = "aside,t1,t2" ]'
check "Its drawings are all still on the server" '[ "$(find "$MP/acct-book-$(acid "$TIM")" -name "t[123].php" | wc -l | tr -d " ")" = "3" ]'
alter "$TIM" "{\"tidy\":{\"aside\":\"$(day '-89 days')\"}}"
daily
check "89 days set aside: still there" '[ -n "$(acid "$TIM")" ]'
ask acct-in "{\"email\":\"$TIM\",\"password\":\"$PW5\"}" "$JT"; want "ONE SIGN-IN BRINGS IT BACK" 200 '"signedIn":true'
check "The marks are gone, and the three drawings are there" '[ "$(reckeys "$TIM")" = "hash,last,made,mail,name,print,tell,ticks" ]'
get locker-list "$JT";                                  want "All three" 200 '"id":"t3"'
alter "$TIM" "{\"last\":\"$(day '-500 days')\",\"tidy\":{\"t1\":\"$(day '-140 days')\",\"t2\":\"$(day '-110 days')\",\"aside\":\"$(day '-91 days')\"}}"
TIMID="$(acid "$TIM")"
daily
check "Set aside three months and never signed in to: the account is REMOVED, with its drawings" '[ -z "$(acid "$TIM")" ] && [ ! -e "$MP/acct-book-$TIMID" ] && ! grep -rqF -- "$TIM" "$MP"/*.php'
check "A last letter says so" '[ "$(letters "$TIM")" = "5" ] && subjects "$TIM" | grep -qF "has been removed"'
ask acct-in "{\"email\":\"$TIM\",\"password\":\"$PW5\"}" "$JT"; want "It no longer signs in" 401 '"error":"wrong"'
rest
alter "$PAT" "{\"last\":\"$(day '-800 days')\"}"
daily
check "A MEMBER IS NEVER TIDIED, however long since a sign-in" '[ "$(rec "$PAT" tidy)" = "" ] && [ "$(letters "$PAT")" = "3" ]'
alter "$SAM" "{\"last\":\"$(day '-800 days')\"}"
daily
check "Nor is someone whose membership ended less than a year ago: their drawings stay at least a year" '[ "$(rec "$SAM" tidy)" = "" ]'
alter "$SAM" "{\"pay\":{\"until\":\"$(day '-366 days')\"}}"
daily
check "A year after a membership ended, with no sign-in for a year, the first letter goes" '[ "$(rec "$SAM" tidy.t1)" = "$TODAY" ]'
alter "$UNA" "{\"last\":\"$(day '-800 days')\",\"pay\":{\"until\":\"$(day '-400 days')\",\"renews\":true}}"
daily
check "An account whose membership Stripe still renews is left alone, whatever the dates say" '[ "$(rec "$UNA" tidy)" = "" ]'
check "The daily work never asked Stripe anything" '! grep -q "pretend-daily" "$SLOG"; N1="$(wc -l < "$SLOG" | tr -d " ")"; daily; [ "$(wc -l < "$SLOG" | tr -d " ")" = "$N1" ]'
# Everything a copy keeps outside its public folder: every name, and every file's fingerprint. (The folders may be
# there already, made by a visitor's questions earlier in this round, so they are compared before and after.)
snap() { (cd "$W/$1" && for d in $(ls -A | grep -vx public); do find "$d" | sort; find "$d" -type f -exec sha256sum {} + | sort; done | sha256sum | cut -c1-64); }
SNAP0="$(snap home)"
out="$(php "$(sysp "$W/home/public/api/aj.php")" daily 2>&1)"
check "Where the site lives, the daily work does nothing at all: it says so, and not one file is made or changed" 'echo "$out" | grep -qi "nothing to do" && [ "$(snap home)" = "$SNAP0" ] && [ ! -e "$W/home/qriousart-main-private" ]'
SNAP0="$(snap off)"
out="$(php "$(sysp "$W/off/public/api/aj.php")" daily 2>&1)"
check "With the switch paying off, it does nothing at all: it says so, and not one file is made or changed" 'echo "$out" | grep -qi "nothing to do" && [ "$(snap off)" = "$SNAP0" ]'
out="$(php "$(sysp "$W/front/public/api/aj.php")" 2>&1; php "$(sysp "$W/front/public/api/aj.php")" tidy 2>&1; php "$(sysp "$W/front/public/api/aj.php")" pay-hook 2>&1)"
check "From the command line the one word is daily: without it, or with another, nothing is done" '[ "$(echo "$out" | grep -ci "nothing to do")" = "3" ]'

echo "== the letters"
ALLSUB="$(sed -n 's/^Subject: //p' "$MP"/acct-post/*.txt "$SENT"/*.txt | sort -u | tr '\n' '|')"
check "The new kinds of letter are these six, word for word, beside the two older ones this round's own sign-ups and its one closed account used (got: $ALLSUB)" '[ "$ALLSUB" = "Memberships are open at QriousArt|Your QriousArt account has been removed|Your QriousArt account has not been used for a year|Your QriousArt account is closed|Your QriousArt account will be set aside soon|Your QriousArt code|Your QriousArt membership renews in about a month|Your QriousArt membership renews in about a week|" ]'
check "Each of the daily work's letters went through the server's own post (the catcher took $(ls "$SENT" | wc -l | tr -d ' '))" '[ "$(ls "$SENT" | wc -l | tr -d " ")" -ge 7 ]'
check "Every one is from the info address at the site, and says how to answer" '[ "$(grep -L "^From: QriousArt <info@127.0.0.1>" "$SENT"/*.txt | wc -l | tr -d " ")" = "0" ] && [ "$(grep -L "answer it" "$SENT"/*.txt | wc -l | tr -d " ")" = "0" ]'
check "Words only: no page, no picture, nothing that follows the reader" '[ "$(grep -L "^Content-Type: text/plain; charset=utf-8" "$SENT"/*.txt | wc -l | tr -d " ")" = "0" ] && ! grep -rhiE "<[a-z]|img|href|utm_|track" "$SENT" | grep -vx "From: QriousArt <info@127\.0\.0\.1>" | grep -q .'
check "THE SAME WORDS FOR EVERYONE: nothing a person typed is in one (no name, no password), and no day, sum or number of theirs" '! grep -rqF -e "Blue Fox" -e "Amber Hare" -e "$PW1" -e "$PW5" "$SENT" && ! sed "1,/^\$/d" "$SENT"/*.txt | grep -qE "[0-9]{4}-[0-9]{2}-[0-9]{2}|£|[0-9]+ (January|February|March|April|May|June|July|August|September|October|November|December)"'
check "The only address in a letter is the one it goes to, and the site's own" '! grep -rhoE "[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+" "$SENT" | grep -v "^info@127\.0\.0\.1$" | sort -u | while read -r a; do grep -rlF -- "$a" "$SENT" | while read -r f; do grep -qx "To: $a" "$f" || echo other; done; done | grep -q other'
check "The only link in a letter is the site's own address" '! grep -rhoE "https?://[^ ]+" "$SENT" | grep -vx "http://127.0.0.1:8775" | grep -q .'
check "No line of a letter is longer than 78 characters" '! grep -rqE "^.{79,}$" "$SENT"'
EMD="$(printf '\xe2\x80\x94')"
check "No letter has the long dash the house rules forbid" '! grep -rq "$EMD" "$SENT" "$MP/acct-post"'
check "No letter names Stripe's key, its secret, a price reference or a reference code" '! grep -rqF -e "$KEY" -e "$HOOK" -e "$P1" -e "$P4" -e "$CUS1" -e "$SUB1" "$SENT" "$MP/acct-post"'

echo "== the key file, and what the private folder holds"
check "THE KEY FILE IS AS CLIVE'S HAND LEFT IT, byte for byte: the program only ever reads it" '[ "$(sha256sum "$MP/pay-key.php" | cut -c1-64)" = "$KEYSUM" ]'
check "NO ANSWER the server ever gave holds the key, the signing secret or a price reference" '! grep -qF -e "$KEY" -e "$LIVEKEY" -e "$HOOK" -e "$P1" -e "$P4" "$ALLRES"'
check "Nor is any of them written anywhere but the key file" '! grep -rlF -e "$KEY" -e "$HOOK" -e "$P1" -e "$P4" "$MP" | grep -v "/pay-key\.php$" | grep -q .'
out="$(curl -sS -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PF/api/main-private/pay-key.php")"
check "The key file cannot be asked for by its address" '[ "$out" = "404" ]'
NAMES="$(ls -A "$MP" | grep -vE '^(accts|acct-signins|acct-waiting|acct-tries|acct-sent|acct-salt|pay-key|pay-count)\.php$|^lock$|^(acct-book-a[0-9a-f]{16}|fam-book-a[0-9a-f]{16}-b[0-9a-f]{8})(\.lock)?$|^acct-post$' | tr '\n' ' ')"
check "Every name in the private folder is one the server made, or the key file (anything else: ${NAMES:-none})" '[ -z "$NAMES" ]'
KEPT="$(held accts | node -e 'const j=JSON.parse(require("fs").readFileSync(0,"utf8")); const s=new Set(); Object.values(j).forEach(c=>{Object.keys(c).forEach(k=>s.add(k)); ["pay","tidy"].forEach(g=>Object.keys(c[g]||{}).forEach(k=>s.add(g+"."+k)));}); console.log([...s].sort().join(","))')"
check "KEPT, AND NO MORE, across every account at the end (got: $KEPT)" 'echo ",$KEPT," | grep -qE "^,(books,|hash,|last,|made,|mail,|name,|pay,|pay\.cus,|pay\.found,|pay\.kind,|pay\.r30,|pay\.r7,|pay\.renews,|pay\.sub,|pay\.until,|print,|tell,|ticks,|tidy,|tidy\.aside,|tidy\.t1,|tidy\.t2,|told,)+$"'
check "Every private file starts with the line that shows nothing" '[ "$(find "$MP" -name "*.php" -type f | while read -r f; do head -c 5 "$f" | grep -q "<?php" || echo bad; done | wc -l | tr -d " ")" = "0" ]'
check "THE OLD PRIVATE FOLDER IS AS IT WAS, BYTE FOR BYTE, after everything" '[ "$(oldsum)" = "$OLD0" ]'
check "The site where it lives made no folder of the main site's through all of this, and the copy with paying off made no key or count" '[ ! -e "$W/home/qriousart-main-private" ] && [ ! -e "$W/off/qriousart-main-private/pay-count.php" ]'
check "The pretend Stripe was only ever asked four kinds of thing" '[ "$(node -e "const fs=require(\"fs\"); const s=new Set(); fs.readFileSync(process.argv[1],\"utf8\").split(\"\\n\").filter(Boolean).forEach(l=>{const j=JSON.parse(l); s.add(j.method+\" \"+j.path.replace(/(sub)_[a-f0-9]+/,\"\$1\"));}); console.log([...s].sort().join(\"|\"))" "$(sysp "$SLOG")")" = "DELETE /v1/subscriptions/sub|GET /v1/subscriptions/sub|POST /v1/billing_portal/sessions|POST /v1/checkout/sessions" ]'
check "And never once with a wrong key, or with anyone's address or made-up name" '! grep -q "\"key\":\"wrong\"" "$SLOG" && ! grep -qiE "qa-test|Blue Fox|Amber Hare|Golden Finch" "$SLOG"'

# QA_LETTERS=<a folder>: one letter of each new kind is copied there to be read (made-up addresses only), for Clive.
if [ -n "${QA_LETTERS:-}" ]; then
  mkdir -p "$QA_LETTERS" && sed -n 's/^Subject: //p' "$SENT"/*.txt | sort -u | while read -r sub; do
    f="$(grep -lx "Subject: $sub" "$SENT"/*.txt | head -1)"; [ -n "$f" ] && cp "$f" "$QA_LETTERS/$(echo "$sub" | tr 'A-Z ' 'a-z-').txt"
  done
fi
echo
echo "$pass passed, $fail failed."
[ "$fail" -eq 0 ]
