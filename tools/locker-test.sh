#!/usr/bin/env bash
# The sketchbook login and AJ's sign-in: every door and every refusal, asked straight of the server code.
# ON THIS COMPUTER ONLY. It never touches the live site: the address below is this computer's own.
# First start the site with PHP's own server, from the project folder:
#     php -S 127.0.0.1:8791 -t public
# then, in another window:
#     bash tools/locker-test.sh
# The passwords and invite words are made up by chance on each run, held in memory and never printed or kept.
# It EMPTIES this computer's test folder (qriousart-private/, which is never saved) before and after.
# Each line it prints is PASS or FAIL.
set -u
cd "$(dirname "$0")/.."
PROJ="$(pwd)"
B="http://127.0.0.1:8791/api/aj.php"
curl -sS --max-time 5 "$B?a=ping" 2>/dev/null | grep -q '"app":"qriousart"' || { echo "The site is not running on this computer. Start it first:  php -S 127.0.0.1:8791 -t public"; exit 1; }
HERE="$(mktemp -d)"
PRIV="$PROJ/qriousart-private"
JA="$HERE/jar-admin.txt"; JL="$HERE/jar-locker.txt"; JV="$HERE/jar-visitor.txt"; JL2="$HERE/jar-locker2.txt"
rm -rf "$PRIV"

AJPW="t-$(openssl rand -hex 9)"; INV1="Word $(openssl rand -hex 5)"; INV2="word $(openssl rand -hex 5)"
PW="t-$(openssl rand -hex 9)"; BAD="nope-$(openssl rand -hex 5)"
pass=0; fail=0
RES=""; CODE=""
ask() { # $1 action, $2 json body, $3 cookie jar, [$4 extra header]
  local out
  out="$(curl -sS -X POST "$B?a=$1" -H 'Content-Type: application/json' -H "${4:-X-QriousArt: 1}" -b "$3" -c "$3" --data "$2" -w '\n%{http_code}')"
  CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"
}
get() { local out; out="$(curl -sS "$B?a=$1" -b "$2" -c "$2" -w '\n%{http_code}')"; CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"; }
want() { # $1 what, $2 code wanted, $3 text the answer must hold
  if [ "$CODE" = "$2" ] && echo "$RES" | grep -qF -- "$3"; then echo "PASS  $1  ($CODE $RES)"; pass=$((pass+1));
  else echo "FAIL  $1  wanted $2 with $3, got $CODE $RES"; fail=$((fail+1)); fi
}
check() { if eval "$2"; then echo "PASS  $1"; pass=$((pass+1)); else echo "FAIL  $1"; fail=$((fail+1)); fi; }

echo "== a visitor, before anything is set"
get locker "$JV";                                       want "A visitor is told: not signed in, sign-up shut" 200 '"signedIn":false,"name":null,"open":false'
check "A visitor is not told how many logins exist" '! echo "$RES" | grep -q count'
check "A visitor is given no cookie" '! grep -q qa_ "$JV" 2>/dev/null'
ask locker-join "{\"invite\":\"$INV1\",\"name\":\"Robin\",\"password\":\"$PW\"}" "$JV";   want "Sign-up with no invite word set is refused" 403 '"error":"shut"'
ask invite "{\"word\":\"$INV1\"}" "$JV";               want "A visitor cannot set the invite word" 401 '"error":"signed-out"'
ask locker-in "{\"name\":\"Robin\",\"password\":\"$PW\"}" "$JV" "X-Nothing: 1";            want "A question without the site's own header is refused" 403 'forbidden'
out="$(curl -sS -X POST "$B?a=locker-in" -H 'Content-Type: application/json' -H 'X-QriousArt: 1' -H 'Origin: https://elsewhere.example' --data '{}' -w '\n%{http_code}')"
CODE="${out##*$'\n'}"; RES="${out%$'\n'*}";            want "A question from another website is refused" 403 'forbidden'

echo "== AJ's sign-in sets the invite word"
ask setup "{\"password\":\"$AJPW\"}" "$JA";            want "AJ's password is chosen (a made-up test one)" 200 '"signedIn":true'
ask invite "{\"word\":\"abc\"}" "$JA";                 want "An invite word that is too short is refused" 400 '"error":"length"'
ask invite "{\"word\":\"$INV1\"}" "$JA";               want "Signed in as AJ, the invite word is set" 200 '"open":true,"count":0'
get locker "$JV";                                       want "A visitor now sees sign-up is open" 200 '"open":true'
check "The invite word is kept scrambled, not as typed" '! grep -rqiF -- "$INV1" "$PRIV" && grep -q "\"hash\":\"\\$" "$PRIV/invite.php"'

echo "== signing up"
ask locker-join "{\"invite\":\"$BAD\",\"name\":\"Robin\",\"password\":\"$PW\"}" "$JL";    want "A wrong invite word is refused" 401 '"error":"invite","left":4'
ask locker-join "{\"invite\":\"$BAD\",\"name\":\"!!\",\"password\":\"x\"}" "$JL";         want "A wrong invite word says nothing about the name" 401 '"error":"invite","left":3'
ask locker-join "{\"invite\":\"$INV1\",\"name\":\"R\",\"password\":\"$PW\"}" "$JL";       want "A one-letter name is refused" 400 '"error":"name"'
ask locker-join "{\"invite\":\"$INV1\",\"name\":\"<b>Robin</b>\",\"password\":\"$PW\"}" "$JL"; want "A name with odd marks is refused" 400 '"error":"name"'
ask locker-join "{\"invite\":\"$INV1\",\"name\":\"abcdefghijklmnopqrstuvwxyz\",\"password\":\"$PW\"}" "$JL"; want "A name that is too long is refused" 400 '"error":"name"'
ask locker-join "{\"invite\":\"$INV1\",\"name\":\"Robin\",\"password\":\"short\"}" "$JL"; want "A short password is refused" 400 '"error":"length"'
ask locker-join "{\"invite\":\"$INV1\",\"name\":\"Robin\",\"password\":\"$INV1\"}" "$JL"; want "A password the same as the invite word is refused" 400 '"error":"same"'
UP="$(echo "$INV1" | tr 'a-z' 'A-Z')"
hdr="$(curl -sS -D - -o "$HERE/body.txt" -X POST "$B?a=locker-join" -H 'Content-Type: application/json' -H 'X-QriousArt: 1' -c "$JL" --data "{\"invite\":\"  $UP \",\"name\":\"Robin  Red\",\"password\":\"$PW\"}")"
CODE="$(echo "$hdr" | head -1 | grep -oE '[0-9]{3}')"; RES="$(cat "$HERE/body.txt")"
want "The right invite word (capitals and spaces forgiven) makes the login and signs in" 200 '"signedIn":true,"name":"Robin Red"'
ck="$(echo "$hdr" | grep -i '^set-cookie: qa_locker=')"
check "Its cookie is for api/ only, out of reach of scripts, never sent from another site" 'echo "$ck" | grep -qi "path=/api/" && echo "$ck" | grep -qi "httponly" && echo "$ck" | grep -qi "samesite=strict"'
check "No cookie for AJ's sign-in came with it" '! echo "$hdr" | grep -qi "set-cookie: qa_aj="'
get locker "$JL";                                       want "The device is signed in to its sketchbook" 200 '"signedIn":true,"name":"Robin Red","open":false'
check "The password is kept scrambled, not as typed" '! grep -rqF -- "$PW" "$PRIV" && grep -q "\"hash\":\"\\$" "$PRIV/lockers.php"'
check "The sign-in key is kept as a fingerprint, not as sent" 'tok="$(grep qa_locker "$JL" | awk "{print \$NF}")"; [ -n "$tok" ] && ! grep -rqF -- "$tok" "$PRIV"'

echo "== the word is used up"
get locker "$JV";                                       want "Sign-up shut itself after one login" 200 '"open":false'
ask locker-join "{\"invite\":\"$INV1\",\"name\":\"Second\",\"password\":\"$PW\"}" "$JV"; want "The same invite word cannot make a second login" 403 '"error":"shut"'

echo "== a sketchbook login has no power over the site"
ask hide '{"kind":"art","file":"x.json"}' "$JL";       want "It cannot hide a piece" 401 '"error":"signed-out"'
ask invite "{\"word\":\"$INV2\"}" "$JL";               want "It cannot set an invite word" 401 '"error":"signed-out"'
get state "$JL";                                        want "AJ's sign-in does not count it as signed in" 200 '"signedIn":false'

echo "== signing out and in"
ask locker-out '{}' "$JL";                              want "Signing out" 200 '"signedIn":false'
get locker "$JL";                                       want "After signing out the device is not signed in" 200 '"signedIn":false'
ask locker-in "{\"name\":\"Robin Red\",\"password\":\"$BAD\"}" "$JL";   want "A wrong password is refused" 401 '"error":"wrong","left":4'
ask locker-in "{\"name\":\"Nobody Here\",\"password\":\"$BAD\"}" "$JL"; want "A name that does not exist gets the very same answer" 401 '"error":"wrong","left":4'
ask locker-in "{\"name\":\"robin red\",\"password\":\"$PW\"}" "$JL";    want "The right password signs in (capitals in the name forgiven)" 200 '"signedIn":true,"name":"Robin Red"'
ask locker-in "{\"name\":\"Robin Red\",\"password\":\"$PW\"}" "$JL2";   want "A second device signs in too" 200 '"signedIn":true'
ask locker-out '{}' "$JL2";                             want "Signing out on the second device" 200 '"signedIn":false'
get locker "$JL";                                       want "The first device is still signed in" 200 '"signedIn":true'

echo "== too many wrong passwords"
for i in 1 2 3 4; do ask locker-in "{\"name\":\"Robin Red\",\"password\":\"$BAD$i\"}" "$JV"; done
want "The fourth wrong password warns: one try left" 401 '"left":1'
ask locker-in "{\"name\":\"Robin Red\",\"password\":\"$BAD\"}" "$JV";   want "The fifth wrong password starts the 15 minute rest" 429 '"error":"paused"'
ask locker-in "{\"name\":\"Robin Red\",\"password\":\"$PW\"}" "$JV";    want "During the rest even the right password is refused" 429 '"error":"paused"'
check "No sign-in was handed out during the rest" '! grep -q qa_locker "$JV" 2>/dev/null'
ask locker-in "{\"name\":\"Someone Else\",\"password\":\"$BAD\"}" "$JV"; want "Another name is not rested by it" 401 '"error":"wrong"'
get locker "$JL";                                       want "A device already signed in stays signed in through the rest" 200 '"signedIn":true'

echo "== a taken name, and too many wrong invite words"
ask invite "{\"word\":\"$INV2\"}" "$JA";               want "AJ's sign-in sets a second invite word" 200 '"open":true,"count":1'
ask locker-join "{\"invite\":\"$INV2\",\"name\":\"ROBIN RED\",\"password\":\"$PW\"}" "$JV"; want "A name already taken is refused" 409 '"error":"taken"'
get locker "$JV";                                       want "A refused sign-up does not use the word up" 200 '"open":true'
for i in 1 2 3 4; do ask locker-join "{\"invite\":\"$BAD$i\",\"name\":\"Second\",\"password\":\"$PW\"}" "$JV"; done
want "The fourth wrong invite word warns: one try left" 401 '"left":1'
ask locker-join "{\"invite\":\"$BAD\",\"name\":\"Second\",\"password\":\"$PW\"}" "$JV";  want "The fifth wrong invite word rests sign-up" 429 '"error":"paused"'
ask locker-join "{\"invite\":\"$INV2\",\"name\":\"Second\",\"password\":\"$PW\"}" "$JV"; want "During the rest even the right invite word is refused" 429 '"error":"paused"'
ask invite '{"word":""}' "$JA";                         want "AJ's sign-in shuts sign-up" 200 '"open":false,"count":1'

echo "== when the rest is over (the test winds the clock back in the test folder)"
php -r '$f=$argv[1]; $raw=file_get_contents($f); $at=strpos($raw,"\n"); $v=json_decode(substr($raw,$at+1),true); foreach($v as &$t){$t["t"]-=1000;} file_put_contents($f, substr($raw,0,$at+1).json_encode($v));' "$PRIV/locker-tries.php"
ask locker-in "{\"name\":\"Robin Red\",\"password\":\"$PW\"}" "$JV";    want "After the rest the right password signs in again" 200 '"signedIn":true'

echo "== AJ's own sign-in still works as before"
get state "$JA";                                        want "AJ's sign-in is still signed in" 200 '"ready":true,"signedIn":true'
ask hide '{"kind":"art","file":"test-piece.json"}' "$JA"; want "Hide still works for AJ" 200 '"art":["test-piece.json"]'
ask show '{"kind":"art","file":"test-piece.json"}' "$JA"; want "Show again still works for AJ" 200 '"art":[]'
ask signout '{}' "$JA";                                 want "AJ's sign-out still works" 200 '"signedIn":false'
ask signin "{\"password\":\"$AJPW\"}" "$JA";           want "AJ's sign-in still works" 200 '"signedIn":true'
get locker "$JV";                                       want "Signing in as AJ did not touch the sketchbook sign-in" 200 '"signedIn":true,"name":"Robin Red"'
ask setup "{\"password\":\"$AJPW\"}" "$JV";            want "AJ's password still cannot be chosen twice" 409 '"error":"ready"'

echo
echo "$pass passed, $fail failed."
rm -rf "$HERE" "$PRIV"
rm -f "$PROJ/public/api/hidden.json"
[ "$fail" -eq 0 ]
