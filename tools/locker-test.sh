#!/usr/bin/env bash
# The sketchbook login, its locker (legs 2 and 3) and AJ's sign-in: every door and every refusal, asked straight of the server code.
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

echo "== the locker, leg 2: keeping a copy of a drawing (made-up test drawings)"
JN="$HERE/jar-nobody.txt"; JW="$HERE/jar-wren.txt"; INV3="word $(openssl rand -hex 5)"
doc() { # $1 id, $2 title, $3 updated
  printf '{"app":"qriousart","v":1,"id":"%s","title":"%s","w":1600,"h":1200,"created":1,"updated":%s,"log":[{"k":"s","tool":"pencil","t":0,"p":[10,10,128,0,0]},{"k":"undo","t":5}],"stamps":{}}' "$1" "$2" "$3"
}
put() { # $1 the drawing (text), $2 cookie jar, [$3 extra header]
  local out; printf '%s' "$1" > "$HERE/put.json"
  out="$(curl -sS -X POST "$B?a=locker-put" -H 'Content-Type: application/json' -H "${3:-X-QriousArt: 1}" -b "$2" -c "$2" --data-binary "@$HERE/put.json" -w '\n%{http_code}')"
  CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"
}
BOOK() { ls -d "$PRIV"/locker-book-robin.red-* 2>/dev/null | head -1; }
get locker-list "$JN";                                  want "A visitor is not told what is in any locker" 401 '"error":"signed-out"'
put "$(doc dtest1 'Test egg' 5)" "$JN";                 want "A visitor cannot put a drawing in a locker" 401 '"error":"signed-out"'
put "$(doc dtest1 'Test egg' 5)" "$JA";                 want "AJ's own sign-in is not a locker: it cannot put one either" 401 '"error":"signed-out"'
put "$(doc dtest1 'Test egg' 5)" "$JL" "X-Nothing: 1";  want "A drawing sent without the site's own header is refused" 403 'forbidden'
check "Nothing was kept by any of those" '[ -z "$(BOOK)" ]'
get locker-list "$JL";                                  want "A signed-in sketchbook starts with an empty locker and is told the limits" 200 '"items":[],"bytes":0,"max":{"one":3145728,"count":40,"total":41943040}'
put "$(doc dtest1 'Test egg' 5)" "$JL";                 want "A signed-in sketchbook keeps a studio drawing" 200 '"id":"dtest1","title":"Test egg","updated":5,"strokes":1'
check "The answer is the card only, never the drawing" '! echo "$RES" | grep -q "\"log\""'
check "It is kept in the private folder, exactly as sent" 'tail -n +2 "$(BOOK)/dtest1.php" | cmp -s - "$HERE/put.json"'
check "Its file shows nothing if it is ever asked for" 'head -1 "$(BOOK)/dtest1.php" | grep -q "http_response_code(404); exit; __halt_compiler();"'
get locker-list "$JL";                                  want "The list shows it" 200 '"title":"Test egg"'
get locker-get "$JL";                                   want "A drawing is never handed back to a plain address (a link cannot fetch one)" 404 '"error":"unknown"'
put '{"app":"qriousart","kind":"paper","v":1,"id":"ptest1","w":4,"h":3,"frames":["data:image/jpeg;base64,AAAA"],"log":[{"k":"s"}]}' "$JL"; want "A paper piece is refused" 400 '"error":"drawing"'
put 'not a drawing at all' "$JL";                       want "Something that is not a drawing file is refused" 400 '"error":"drawing"'
put '{"app":"qriousart","id":"dtest2","w":1600,"h":1200,"log":[]}' "$JL"; want "An empty drawing is refused" 400 '"error":"drawing"'
put "$(doc '../../x' 'Bad id' 5)" "$JL";                want "A drawing whose id is shaped like a path is refused" 400 '"error":"drawing"'
put "$(doc dtest3 "$(head -c 3000 /dev/zero | tr '\0' 'A')" 5)" "$JL"; want "A drawing with a very long piece of text in it is refused (a photo would be one)" 400 '"error":"drawing"'
php -r '$n=str_repeat("10,10,128,0,0,", 230000); echo "{\"app\":\"qriousart\",\"id\":\"dbig\",\"w\":1600,\"h\":1200,\"log\":[{\"k\":\"s\",\"p\":[".$n."1]}]}";' > "$HERE/big.json"
out="$(curl -sS -X POST "$B?a=locker-put" -H 'Content-Type: application/json' -H 'X-QriousArt: 1' -b "$JL" --data-binary "@$HERE/big.json" -w '\n%{http_code}')"
CODE="${out##*$'\n'}"; RES="${out%$'\n'*}";            want "A drawing over 3 MB is refused" 413 '"error":"big"'
check "None of the refused ones was kept" '[ "$(ls "$(BOOK)" | grep -c .)" = "2" ]'
put "$(doc dtest1 'Test egg' 9)" "$JL";                 want "Sending a newer one replaces the copy" 200 '"updated":9'
check "There is still one drawing in the locker" '[ "$(echo "$RES" | grep -o "\"id\"" | grep -c .)" = "1" ]'

echo "== one sketchbook cannot reach another's locker"
ask invite "{\"word\":\"$INV3\"}" "$JA";               want "AJ's sign-in sets an invite word for a second test login" 200 '"open":true'
ask locker-join "{\"invite\":\"$INV3\",\"name\":\"Wren\",\"password\":\"$PW\"}" "$JW"; want "A second sketchbook is made" 200 '"name":"Wren"'
get locker-list "$JW";                                  want "The second sketchbook sees an empty locker, not the first one's" 200 '"name":"Wren","items":[]'
ask locker-take '{"id":"dtest1"}' "$JW";                want "It cannot take out the first one's drawing" 200 '"items":[]'
put "$(doc dtest1 'Wren one' 7)" "$JW";                 want "It keeps a drawing of its own under the same id" 200 '"title":"Wren one"'
get locker-list "$JL";                                  want "The first sketchbook's drawing is untouched" 200 '"title":"Test egg","updated":9'
check "The two are kept in two separate folders" 'grep -q "Test egg" "$(BOOK)/dtest1.php" && grep -q "Wren one" "$PRIV"/locker-book-wren-*/dtest1.php'

echo "== the locker, leg 3: a drawing comes back down"
back() { # $1 json body, $2 cookie jar, [$3 extra header]
  local out
  out="$(curl -sS -o "$HERE/back.json" -X POST "$B?a=locker-get" -H 'Content-Type: application/json' -H "${3:-X-QriousArt: 1}" -b "$2" -c "$2" --data "$1" -w '%{http_code}')"
  CODE="$out"; RES="$(head -c 400 "$HERE/back.json")"
}
back '{"id":"dtest1"}' "$JN";                           want "A visitor is handed nothing" 401 '"error":"signed-out"'
back '{"id":"dtest1"}' "$JA";                           want "AJ's own sign-in is handed nothing" 401 '"error":"signed-out"'
back '{"id":"dtest1"}' "$JL" "X-Nothing: 1";            want "A question without the site's own header is handed nothing" 403 'forbidden'
out="$(curl -sS -X POST "$B?a=locker-get" -H 'Content-Type: application/json' -H 'X-QriousArt: 1' -H 'Origin: https://elsewhere.example' -b "$JL" --data '{"id":"dtest1"}' -w '\n%{http_code}')"
CODE="${out##*$'\n'}"; RES="${out%$'\n'*}";            want "A question from another website is handed nothing" 403 'forbidden'
back '{"id":"../../lockers"}' "$JL";                    want "An id shaped like a path is refused" 400 '"error":"drawing"'
back '{"id":"index"}' "$JL";                            want "The locker's own list file cannot be asked for as a drawing" 404 '"error":"gone"'
back '{"id":"dnever"}' "$JL";                           want "A drawing that is not in the locker" 404 '"error":"gone"'
back '{"id":"dtest1","book":"locker-book-wren","name":"Wren"}' "$JL"; want "Naming another sketchbook in the question changes nothing" 200 '"title":"Test egg"'
back '{"id":"dtest1"}' "$JL";                           want "The sketchbook is handed its own drawing" 200 '{"ok":true,"doc":{"app":"qriousart"'
printf '{"ok":true,"doc":%s}' "$(doc dtest1 'Test egg' 9)" > "$HERE/want.json"
check "It comes back exactly as it was sent" 'cmp -s "$HERE/back.json" "$HERE/want.json"'
get locker-list "$JL";                                  want "The copy is still in the locker afterwards" 200 '"title":"Test egg","updated":9'
back '{"id":"dtest1"}' "$JW";                           want "The second sketchbook is handed its own drawing under that id, not the first one's" 200 '"title":"Wren one"'
check "Nothing of the first sketchbook's came with it" '! grep -q "Test egg" "$HERE/back.json"'
ask locker-out '{}' "$JW";                              want "The second sketchbook signs out" 200 '"signedIn":false'
back '{"id":"dtest1"}' "$JW";                           want "Signed out, it is handed nothing" 401 '"error":"signed-out"'
printf '%s\n%s' '<?php http_response_code(404); exit; __halt_compiler(); ?>' '{"app":"qriousart","kind":"paper","id":"dodd","w":4,"h":3,"frames":["x"],"log":[{"k":"s"}]}' > "$(BOOK)/dodd.php"
php -r '$f=$argv[1]; $raw=file_get_contents($f); $at=strpos($raw,"\n"); $v=json_decode(substr($raw,$at+1),true); $v["dodd"]=["title"=>"x","updated"=>1,"strokes"=>1,"bytes"=>90,"sent"=>1]; file_put_contents($f, substr($raw,0,$at+1).json_encode($v));' "$(BOOK)/index.php"
back '{"id":"dodd"}' "$JL";                             want "A file in the folder that is not a studio drawing (the test plants one) is not handed out" 500 '"error":"store"'
ask locker-take '{"id":"dodd"}' "$JL";                  want "The planted file is taken out again" 200 '"ok":true'
check "A visitor still has no cookie" '! grep -q qa_ "$JN" 2>/dev/null'

echo "== the locker's limits"
php -r '$f=$argv[1]; $raw=file_get_contents($f); $at=strpos($raw,"\n"); $v=json_decode(substr($raw,$at+1),true); $v["dtest1"]["bytes"]=41943000; file_put_contents($f, substr($raw,0,$at+1).json_encode($v));' "$(BOOK)/index.php"
put "$(doc dtest4 'One too many' 5)" "$JL";             want "With 40 MB used (the test fakes it), another drawing is refused" 409 '"error":"space"'
put "$(doc dtest1 'Test egg' 10)" "$JL";                want "A newer copy of one already there still fits" 200 '"updated":10'
for i in $(seq 1 39); do put "$(doc "dfill$i" "Fill $i" 5)" "$JL"; done
want "The fortieth drawing is kept" 200 '"id":"dfill39"'
put "$(doc dtest4 'One too many' 5)" "$JL";             want "The forty-first is refused" 409 '"error":"full"'
put "$(doc dfill7 'Fill 7 again' 6)" "$JL";             want "A full locker still takes a newer copy of one it has" 200 '"title":"Fill 7 again"'

echo "== taking a drawing out"
ask locker-take '{"id":"../x"}' "$JL";                  want "A badly shaped id is refused" 400 '"error":"drawing"'
ask locker-take '{"id":"dtest1"}' "$JN";                want "A visitor cannot take anything out" 401 '"error":"signed-out"'
ask locker-take '{"id":"dtest1"}' "$JL";                want "The sketchbook takes its drawing out" 200 '"ok":true'
check "It is gone from the server for good" '[ ! -e "$(BOOK)/dtest1.php" ] && ! echo "$RES" | grep -q "\"id\":\"dtest1\""'
back '{"id":"dtest1"}' "$JL";                           want "A drawing taken out cannot be brought down any more" 404 '"error":"gone"'
check "A visitor still has no cookie after all of that" '! grep -q qa_ "$JN" 2>/dev/null'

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
