#!/usr/bin/env bash
# The sketchbook login, its locker (legs 2 and 3), AJ's sign-in, and AJ choosing what is public (the questions
# that start "post"): every door and every refusal, asked straight of the server code.
# ON THIS COMPUTER ONLY. It never touches the live site: the address below is this computer's own.
# First start the site with PHP's own server, from the project folder:
#     php -d memory_limit=1024M -S 127.0.0.1:${QA_PORT:-8791} -t public   (1024M as on the live server, so the 40 MB stop is tried)
# then, in another window:
#     bash tools/locker-test.sh
# The passwords and invite words are made up by chance on each run, held in memory and never printed or kept.
# It EMPTIES this computer's test folder (qriousart-private/, which is never saved) and this computer's test
# shelf (public/shelf/, all but its rule, never saved either) before and after.
# Each line it prints is PASS or FAIL.
set -u
cd "$(dirname "$0")/.."
PROJ="$(pwd)"
B="http://127.0.0.1:${QA_PORT:-8791}/api/aj.php"
curl -sS --max-time 5 "$B?a=ping" 2>/dev/null | grep -q '"app":"qriousart"' || { echo "The site is not running on this computer. Start it first:  php -S 127.0.0.1:${QA_PORT:-8791} -t public"; exit 1; }
HERE="$(mktemp -d)"
PRIV="$PROJ/qriousart-private"
JA="$HERE/jar-admin.txt"; JL="$HERE/jar-locker.txt"; JV="$HERE/jar-visitor.txt"; JL2="$HERE/jar-locker2.txt"
SHELF="$PROJ/public/shelf"; S="http://127.0.0.1:${QA_PORT:-8791}/shelf"
rm -rf "$PRIV" "$SHELF/art" "$SHELF/retired"; rm -f "$SHELF/index.json"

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
ask invite "{\"word\":\"$INV1\"}" "$JA";               want "Signed in as AJ, the invite word is set" 200 '"open":true,"aj":true,"count":0'
get locker "$JV";                                       want "A visitor now sees sign-up is open" 200 '"open":true'
check "The invite word is kept scrambled, not as typed" '! grep -rqiF -- "$INV1" "$PRIV" && grep -q "\"hash\":\"\\$" "$PRIV/invites.php"'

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
ask invite "{\"word\":\"$INV2\"}" "$JA";               want "AJ's sign-in sets a second invite word" 200 '"open":true,"aj":true,"count":1'
ask locker-join "{\"invite\":\"$INV2\",\"name\":\"ROBIN RED\",\"password\":\"$PW\"}" "$JV"; want "A name already taken is refused" 409 '"error":"taken"'
get locker "$JV";                                       want "A refused sign-up does not use the word up" 200 '"open":true'
for i in 1 2 3 4; do ask locker-join "{\"invite\":\"$BAD$i\",\"name\":\"Second\",\"password\":\"$PW\"}" "$JV"; done
want "The fourth wrong invite word warns: one try left" 401 '"left":1'
ask locker-join "{\"invite\":\"$BAD\",\"name\":\"Second\",\"password\":\"$PW\"}" "$JV";  want "The fifth wrong invite word rests sign-up" 429 '"error":"paused"'
ask locker-join "{\"invite\":\"$INV2\",\"name\":\"Second\",\"password\":\"$PW\"}" "$JV"; want "During the rest even the right invite word is refused" 429 '"error":"paused"'
ask invite '{"word":""}' "$JA";                         want "AJ's sign-in shuts sign-up" 200 '"open":false,"aj":true,"count":1'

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
# Since 16 Dec 2026 (one login) AJ's own sign-in is her sketchbook too, the one named "aj", and no other.
put "$(doc daj1 'AJ egg' 5)" "$JA";                     want "AJ's own sign-in is her sketchbook too: her drawing is kept in it" 200 '"name":"AJ"'
check "AJ's drawing is in her own folder, and in nobody else's" '[ -f "$PRIV/locker-book-aj-0/daj1.php" ] && [ "$(find "$PRIV" -name "daj1.php" | wc -l | tr -d " ")" = "1" ]'
put "$(doc dtest1 'Test egg' 5)" "$JL" "X-Nothing: 1";  want "A drawing sent without the site's own header is refused" 403 'forbidden'
check "Nothing was kept by any of those" '[ -z "$(BOOK)" ]'
get locker-list "$JL";                                  want "A signed-in sketchbook starts with an empty locker and is told the limits" 200 '"items":[],"bytes":0,"max":{"one":10485760,"count":5000,"total":10737418240,"unpacked":'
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
php -r '$n=str_repeat("10,10,128,0,0,", 760000); echo "{\"app\":\"qriousart\",\"id\":\"dbig\",\"w\":1600,\"h\":1200,\"log\":[{\"k\":\"s\",\"p\":[".$n."1]}]}";' > "$HERE/big.json"
out="$(curl -sS -X POST "$B?a=locker-put" -H 'Content-Type: application/json' -H 'X-QriousArt: 1' -b "$JL" --data-binary "@$HERE/big.json" -w '\n%{http_code}')"
CODE="${out##*$'\n'}"; RES="${out%$'\n'*}";            want "A drawing over 10 MB is refused" 413 '"error":"big"'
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
back '{"id":"dtest1"}' "$JA";                           want "AJ's own sign-in is handed nothing from someone else's locker" 404 '"error":"gone"'
back '{"id":"daj1"}' "$JA";                             want "AJ's own sign-in is handed her own drawing" 200 '"id":"daj1"'
back '{"id":"daj1"}' "$JL";                             want "A friend is handed nothing from AJ's sketchbook" 404 '"error":"gone"'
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
php -r '$f=$argv[1]; $raw=file_get_contents($f); $at=strpos($raw,"\n"); $v=json_decode(substr($raw,$at+1),true); $v["dtest1"]["bytes"]=10737418200; file_put_contents($f, substr($raw,0,$at+1).json_encode($v));' "$(BOOK)/index.php"
put "$(doc dtest4 'One too many' 5)" "$JL";             want "With 10 GB used (the test fakes it), another drawing is refused" 409 '"error":"space"'
put "$(doc dtest1 'Test egg' 10)" "$JL";                want "A newer copy of one already there still fits" 200 '"updated":10'
# 5,000 real drawings would take too long: the test plants placeholder lines in the locker's list, and takes them out after.
php -r '$f=$argv[1]; $raw=file_get_contents($f); $at=strpos($raw,"\n"); $v=json_decode(substr($raw,$at+1),true); $v["dtest1"]["bytes"]=900; for($i=count($v); $i<4999; $i++) $v["dfake".$i]=["title"=>"x","updated"=>1,"strokes"=>1,"bytes"=>1,"sent"=>1]; file_put_contents($f, substr($raw,0,$at+1).json_encode($v));' "$(BOOK)/index.php"
put "$(doc dfill7 'Fill 7' 5)" "$JL";                   want "The five-thousandth drawing is kept" 200 '"id":"dfill7"'
put "$(doc dtest4 'One too many' 5)" "$JL";             want "The five-thousand-and-first is refused" 409 '"error":"full"'
put "$(doc dfill7 'Fill 7 again' 6)" "$JL";             want "A full locker still takes a newer copy of one it has" 200 '"title":"Fill 7 again"'
php -r '$f=$argv[1]; $raw=file_get_contents($f); $at=strpos($raw,"\n"); $v=json_decode(substr($raw,$at+1),true); foreach(array_keys($v) as $k) if(strpos($k,"dfake")===0) unset($v[$k]); file_put_contents($f, substr($raw,0,$at+1).json_encode($v));' "$(BOOK)/index.php"

echo "== taking a drawing out"
ask locker-take '{"id":"../x"}' "$JL";                  want "A badly shaped id is refused" 400 '"error":"drawing"'
ask locker-take '{"id":"dtest1"}' "$JN";                want "A visitor cannot take anything out" 401 '"error":"signed-out"'
ask locker-take '{"id":"dtest1"}' "$JL";                want "The sketchbook takes its drawing out" 200 '"ok":true'
check "It is gone from the server for good" '[ ! -e "$(BOOK)/dtest1.php" ] && ! echo "$RES" | grep -q "\"id\":\"dtest1\""'
back '{"id":"dtest1"}' "$JL";                           want "A drawing taken out cannot be brought down any more" 404 '"error":"gone"'
check "A visitor still has no cookie after all of that" '! grep -q qa_ "$JN" 2>/dev/null'

echo "== AJ chooses what is public: who may not (made-up test drawings)"
post() { # $1 the drawing (text), $2 where it shows (what follows on=), $3 cookie jar, [$4 extra header]
  local out; printf '%s' "$1" > "$HERE/post.json"
  out="$(curl -sS -D "$HERE/post-hdr.txt" -X POST "$B?a=post-put&on=$2" -H 'Content-Type: application/json' -H "${4:-X-QriousArt: 1}" -b "$3" -c "$3" --data-binary "@$HERE/post.json" -w '\n%{http_code}')"
  CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"
}
web() { # $1 an address on the shelf, as any browser would ask for it
  CODE="$(curl -sS -o "$HERE/web.out" "$S/$1" -w '%{http_code}')"; RES="$(head -c 600 "$HERE/web.out")"
}
GONE() { ls "$SHELF"/retired/gone_"$1"_*.php 2>/dev/null | head -1; }
post "$(doc dpub1 'Test egg' 5)" "timeline" "$JN";      want "A visitor cannot put a drawing on show" 401 '"error":"signed-out"'
post "$(doc dpub1 'Test egg' 5)" "timeline" "$JL";      want "A sketchbook login cannot put a drawing on show" 401 '"error":"signed-out"'
post "$(doc dpub1 'Test egg' 5)" "timeline" "$JA" "X-Nothing: 1"; want "A drawing posted without the site's own header is refused" 403 'forbidden'
out="$(curl -sS -X POST "$B?a=post-put&on=timeline" -H 'Content-Type: application/json' -H 'X-QriousArt: 1' -H 'Origin: https://elsewhere.example' -b "$JA" --data "$(doc dpub1 'Test egg' 5)" -w '\n%{http_code}')"
CODE="${out##*$'\n'}"; RES="${out%$'\n'*}";            want "A drawing posted from another website is refused" 403 'forbidden'
get post-list "$JN";                                    want "A visitor is not given AJ's list of what is public" 401 '"error":"signed-out"'
get post-list "$JL";                                    want "A sketchbook login is not given it either" 401 '"error":"signed-out"'
ask post-mark '{"id":"dpub1","timeline":true,"feed":true}' "$JN"; want "A visitor cannot change where a drawing shows" 401 '"error":"signed-out"'
ask post-mark '{"id":"dpub1","timeline":true,"feed":true}' "$JL"; want "A sketchbook login cannot change where a drawing shows" 401 '"error":"signed-out"'
ask post-take '{"id":"dpub1"}' "$JN";                   want "A visitor cannot take a drawing down" 401 '"error":"signed-out"'
ask post-take '{"id":"dpub1"}' "$JL";                   want "A sketchbook login cannot take a drawing down" 401 '"error":"signed-out"'
ask post-take '{"id":"dpub1"}' "$JA" "X-Nothing: 1";    want "A take-down without the site's own header is refused" 403 'forbidden'

echo "== AJ chooses what is public: what is refused even from AJ"
post '{"app":"qriousart","kind":"paper","v":1,"id":"ppub1","w":4,"h":3,"frames":["data:image/jpeg;base64,AAAA"],"log":[{"k":"s"}]}' "timeline" "$JA"; want "A paper piece is refused" 400 '"error":"drawing"'
post 'not a drawing at all' "timeline" "$JA";           want "Something that is not a drawing file is refused" 400 '"error":"drawing"'
post '{"app":"qriousart","id":"dpub2","w":1600,"h":1200,"log":[]}' "timeline" "$JA"; want "An empty drawing is refused" 400 '"error":"drawing"'
post "$(doc '../../x' 'Bad id' 5)" "timeline" "$JA";    want "A drawing whose id is shaped like a path is refused" 400 '"error":"drawing"'
post "$(doc dpub3 "$(head -c 3000 /dev/zero | tr '\0' 'A')" 5)" "timeline" "$JA"; want "A drawing with a very long piece of text in it is refused (a photo would be one)" 400 '"error":"drawing"'
out="$(curl -sS -X POST "$B?a=post-put&on=timeline" -H 'Content-Type: application/json' -H 'X-QriousArt: 1' -b "$JA" --data-binary "@$HERE/big.json" -w '\n%{http_code}')"
CODE="${out##*$'\n'}"; RES="${out%$'\n'*}";            want "A drawing over 10 MB is refused" 413 '"error":"big"'
post "$(doc dpub1 'Test egg' 5)" "everywhere" "$JA";    want "A place that is not the timeline or the feed is refused" 400 '"error":"on"'
post "$(doc dpub1 'Test egg' 5)" "timeline,wall" "$JA"; want "A real place and a made-up one together are refused" 400 '"error":"on"'
post "$(doc dpub1 'Test egg' 5)" "" "$JA";              want "No place at all is refused" 400 '"error":"on"'
check "Nothing was put on the shelf by any of those" '[ ! -e "$SHELF/index.json" ] && [ ! -d "$SHELF/art" ] && [ ! -d "$SHELF/retired" ]'

echo "== AJ chooses what is public: a drawing goes up"
post "$(doc dpub1 'Test egg' 5)" "timeline&day=2026-12-01" "$JA"; want "AJ, signed in, puts a studio drawing on her timeline" 200 '"id":"dpub1","file":"shelf_dpub1.json","title":"Test egg","day":"2026-12-01","on":{"timeline":true,"feed":false}'
cp "$HERE/post.json" "$HERE/pub1.json"
check "The answer is the card only, never the drawing" '! echo "$RES" | grep -q "\"log\""'
check "The answer names the limits: 10 MB a drawing, 200 drawings" 'echo "$RES" | grep -qF "\"max\":{\"one\":10485760,\"count\":200,\"unpacked\":"'
check "No cookie came with it" '! grep -qi "^set-cookie:" "$HERE/post-hdr.txt"'
check "The public copy is exactly as it was sent, under a name the server chose" 'cmp -s "$SHELF/art/shelf_dpub1.json" "$HERE/pub1.json"'
check "The shelf holds the list, that one drawing and nothing else" '[ "$(find "$SHELF" -type f ! -name .htaccess | wc -l | tr -d " ")" = "2" ]'
web index.json;                                         want "Any browser can read the shelf's list" 200 '"file": "shelf_dpub1.json"'
check "The list keeps only the timelines, and for each drawing the file name, the title, the date, where it shows, its timeline, the strokes and size" 'php -r "\$j=json_decode(file_get_contents(\$argv[1]),true); \$k=array_keys(\$j[\"art\"][0]); sort(\$k); exit(array_keys(\$j)===[\"lines\",\"art\"] && \$k===[\"day\",\"file\",\"h\",\"line\",\"on\",\"strokes\",\"title\",\"w\"] && array_keys(\$j[\"art\"][0][\"on\"])===[\"timeline\",\"feed\"] ? 0 : 1);" "$SHELF/index.json"'
web art/shelf_dpub1.json;                               want "Any browser can read the public drawing" 200 '"title":"Test egg"'
check "It reads exactly as it was sent" 'cmp -s "$HERE/web.out" "$HERE/pub1.json"'
get post-list "$JA";                                    want "AJ's list of what is public shows it, and which copy it is" 200 '"on":{"timeline":true,"feed":false},"updated":5'

echo "== AJ chooses what is public: changing where it shows"
ask post-mark '{"id":"dpub1","timeline":true,"feed":true}' "$JA"; want "The feed is switched on too" 200 '"on":{"timeline":true,"feed":true}'
check "Only the list changed: the drawing was not sent or written again" 'cmp -s "$SHELF/art/shelf_dpub1.json" "$HERE/pub1.json" && [ "$(find "$SHELF" -type f ! -name .htaccess | wc -l | tr -d " ")" = "2" ]'
web index.json;                                         want "The public list says so" 200 '"feed": true'
ask post-mark '{"id":"dpub1","timeline":false,"feed":true}' "$JA"; want "The timeline is switched off, the feed stays" 200 '"on":{"timeline":false,"feed":true}'
ask post-mark '{"id":"../x","timeline":true,"feed":true}' "$JA"; want "A badly shaped id is refused" 400 '"error":"drawing"'
ask post-mark '{"id":"dnever","timeline":true,"feed":true}' "$JA"; want "A drawing that is not public cannot be marked" 404 '"error":"gone"'
ask post-mark '{"id":"dpub1","timeline":"yes","feed":1}' "$JA"; want "A mark that is not a plain yes or no is refused" 400 '"error":"on"'
ask post-mark '{"id":"dpub1","wall":true}' "$JA";       want "A mark for a made-up place is refused" 400 '"error":"on"'
post "$(doc dpub1 'Test egg' 9)" "feed&day=2026-12-01" "$JA"; want "Show the newer one: a newer copy replaces the public one" 200 '"updated":9'
cp "$HERE/post.json" "$HERE/pub1.json"
check "There is still one public drawing" '[ "$(echo "$RES" | grep -o "\"file\"" | grep -c .)" = "1" ]'
ask hide '{"kind":"art","file":"shelf_dpub1.json"}' "$JA"; want "Hide works on a public drawing from the shelf" 200 '"art":["shelf_dpub1.json"]'
ask show '{"kind":"art","file":"shelf_dpub1.json"}' "$JA"; want "Show again works on it too" 200 '"art":[]'

echo "== AJ chooses what is public: the limit of 200"
cp "$SHELF/index.json" "$HERE/index-keep.json" 2>/dev/null
php -r '$f=$argv[1]; $j=is_file($f) ? json_decode(file_get_contents($f),true) : ["art"=>[]]; for($i=1;$i<200;$i++){ $j["art"][]=["file"=>"shelf_dfake$i.json","title"=>"Fake $i","day"=>"2026-12-01","on"=>["timeline"=>true,"feed"=>false]]; } file_put_contents($f, json_encode($j));' "$SHELF/index.json"
post "$(doc dpub4 'One too many' 5)" "timeline" "$JA";  want "With 200 public drawings (the test fakes the list), a 201st is refused" 409 '"error":"full"'
check "The 201st was not kept" '[ ! -e "$SHELF/art/shelf_dpub4.json" ]'
post "$(doc dpub1 'Test egg' 10)" "feed&day=2026-12-01" "$JA"; want "A full shelf still takes a newer copy of one it has" 200 '"updated":10'
cp "$HERE/post.json" "$HERE/pub1.json"
if [ -f "$HERE/index-keep.json" ]; then cp "$HERE/index-keep.json" "$SHELF/index.json"; else rm -f "$SHELF/index.json"; fi

echo "== packed drawings (15 Dec 2026, Clive: Both): gzip, unpacked by the server with a hard stop"
pk() { # $1 action (and what follows it), $2 the file to send, $3 cookie jar, [$4 the type]
  local out
  out="$(curl -sS -X POST "$B?a=$1" -H "Content-Type: ${4:-application/octet-stream}" -H 'X-QriousArt: 1' -H 'X-QA-Pack: gzip' -b "$3" -c "$3" --data-binary "@$2" -w '\n%{http_code}')"
  CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"
}
doc dzip1 'Packed test' 7 > "$HERE/z1.json"; gzip -9 -n -c "$HERE/z1.json" > "$HERE/z1.gz"
pk "post-put&on=timeline&day=2026-12-03&took=61000&levels=1&steps=0&created=1" "$HERE/z1.gz" "$JN"; want "A visitor cannot send a packed drawing either" 401 '"error":"signed-out"'
pk "post-put&on=timeline&day=2026-12-03&took=61000&levels=1&steps=0&created=1" "$HERE/z1.gz" "$JA"; want "AJ puts a packed drawing on show" 200 '"id":"dzip1"'
check "It is kept unpacked, exactly as it was before packing" 'cmp -s "$SHELF/art/shelf_dzip1.json" "$HERE/z1.json"'
check "The list carries the facts the page sent, as whole numbers" 'grep -q "\"took\": 61000" "$SHELF/index.json" && grep -q "\"levels\": 1" "$SHELF/index.json"'
gzip -9 -n -c "$HERE/big.json" > "$HERE/big.gz"
# Since 15 Dec 2026 the limit counts what is sent: 10 MB packed, unpacking to 40 MB at most where the server has the
# memory (512 MB or more), otherwise 10 MB. Start the test server with -d memory_limit=1024M to try the 40 MB stop.
get locker-list "$JL"; TOPU="$(echo "$RES" | grep -oE '"unpacked":[0-9]+' | head -1 | cut -d: -f2)"
check "The answer names the unpacked limit, 40 MB or 10 MB by the server's memory ($TOPU)" '[ "$TOPU" = "41943040" ] || [ "$TOPU" = "10485760" ]'
if [ "$TOPU" = "41943040" ]; then
  pk "post-put&on=timeline" "$HERE/big.gz" "$JA";       want "A drawing of over 10 MB unpacked but small packed now goes on show" 200 '"id":"dbig"'
  ask post-take '{"id":"dbig"}' "$JA";                  want "and comes down again" 200 '"ok":true'
  php -r '$n=str_repeat("10,10,128,0,0,", 3100000); echo "{\"app\":\"qriousart\",\"id\":\"dhuge\",\"w\":1600,\"h\":1200,\"log\":[{\"k\":\"s\",\"p\":[".$n."1]}]}";' | gzip -c > "$HERE/huge.gz"
  pk locker-put "$HERE/huge.gz" "$JL";                  want "A packed drawing that unpacks to over 40 MB is refused" 413 '"error":"big"'
else
  pk "post-put&on=timeline" "$HERE/big.gz" "$JA";       want "On a server with little memory, a packed drawing over 10 MB unpacked is refused" 413 '"error":"big"'
fi
head -c 11000000 /dev/urandom | gzip -c > "$HERE/fat.gz"
pk locker-put "$HERE/fat.gz" "$JL";                    want "A packed file over 10 MB is refused before it is unpacked" 413 '"error":"big"'
php -r 'mt_srand(7); $s=[]; for($i=0;$i<7400;$i++){$p=[]; for($j=0;$j<60;$j++){array_push($p,round(400+mt_rand(0,8000)/10,1),round(300+mt_rand(0,6000)/10,1),0.53,$j*16);} $s[]=["k"=>"s","t"=>"pencil","c"=>"#2b2b33","s"=>4,"p"=>$p];} echo json_encode(["app"=>"qriousart","v"=>1,"id"=>"dnear","title"=>"Nearly ten","w"=>1600,"h"=>1200,"created"=>1,"updated"=>1,"log"=>$s]);' > "$HERE/near.json"
gzip -c "$HERE/near.json" > "$HERE/near.gz"
check "(The nearly-10 MB test drawing is between 9 and 10 MB)" '[ "$(wc -c < "$HERE/near.json")" -gt 9437184 ] && [ "$(wc -c < "$HERE/near.json")" -lt 10485760 ]'
pk locker-put "$HERE/near.gz" "$JL";                  want "A drawing of nearly 10 MB, packed, goes into the locker" 200 '"id":"dnear"'
check "and is kept exactly as it was" 'tail -n +2 "$(BOOK)/dnear.php" | cmp -s - "$HERE/near.json"'
ask locker-take '{"id":"dnear"}' "$JL";                 want "And is taken out again" 200 '"ok":true'
head -c 300000000 /dev/zero | gzip -9 -n -c > "$HERE/bomb.gz"
pk "post-put&on=timeline" "$HERE/bomb.gz" "$JA";        want "A tiny packed file that would unpack to 300 MB is stopped at the unpacked limit" 413 '"error":"big"'
printf 'this is not gzip' > "$HERE/junk.gz"
pk "post-put&on=timeline" "$HERE/junk.gz" "$JA";        want "A file that is not really packed is refused" 400 '"error":"pack"'
head -c 2000 "$HERE/z1.gz" | head -c 40 > "$HERE/cut.gz"
pk "post-put&on=timeline" "$HERE/cut.gz" "$JA";         want "A packed file cut short is refused" 400 '"error":"pack"'
printf '%s' '{"app":"qriousart","kind":"paper","v":1,"id":"ppub9","w":4,"h":3,"frames":["x"],"log":[{"k":"s"}]}' | gzip -c > "$HERE/paper.gz"
pk "post-put&on=timeline" "$HERE/paper.gz" "$JA";       want "A packed paper piece is still refused" 400 '"error":"drawing"'
doc dzipL 'Packed locker test' 3 > "$HERE/zl.json"; gzip -c "$HERE/zl.json" > "$HERE/zl.gz"
pk locker-put "$HERE/zl.gz" "$JL";                    want "A sketchbook keeps a packed drawing in its locker" 200 '"id":"dzipL"'
check "The locker keeps it unpacked, exactly as it was" 'tail -n +2 "$(BOOK)/dzipL.php" | cmp -s - "$HERE/zl.json"'
back '{"id":"dzipL"}' "$JL";                            want "It comes back down as it was" 200 '"title":"Packed locker test"'
ask locker-take '{"id":"dzipL"}' "$JL";                 want "And is taken out again" 200 '"ok":true'

echo "== the quick pictures of a public drawing (15 Dec 2026): real JPEGs only"
pic() { # $1 id, $2 size, $3 file, $4 cookie jar
  local out
  out="$(curl -sS -X POST "$B?a=post-pic&id=$1&size=$2" -H 'Content-Type: image/jpeg' -H 'X-QriousArt: 1' -b "$4" -c "$4" --data-binary "@$3" -w '\n%{http_code}')"
  CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"
}
mkjpg() { php -r '$i=imagecreatetruecolor((int)$argv[2],(int)$argv[3]); imagefill($i,0,0,imagecolorallocate($i,240,230,220)); for($k=0;$k<(int)$argv[4];$k++){imagesetpixel($i,mt_rand(0,(int)$argv[2]-1),mt_rand(0,(int)$argv[3]-1),imagecolorallocate($i,mt_rand(0,255),mt_rand(0,255),mt_rand(0,255)));} imagejpeg($i,$argv[1],(int)$argv[5]);' "$1" "$2" "$3" "${4:-50}" "${5:-85}"; }
mkjpg "$HERE/big.jpg" 800 600; mkjpg "$HERE/small.jpg" 360 270; mkjpg "$HERE/huge.jpg" 1600 1200; mkjpg "$HERE/heavy.jpg" 1100 1100 900000 100
php -r '$i=imagecreatetruecolor(360,270); imagepng($i,$argv[1]);' "$HERE/real.png"
{ printf '\377\330\377\340'; printf '<script>alert(1)</script>'; printf '\377\331'; } > "$HERE/fake.jpg"
pic dzip1 big "$HERE/big.jpg" "$JN";                    want "A visitor cannot send a picture" 401 '"error":"signed-out"'
pic dzip1 big "$HERE/big.jpg" "$JL";                    want "A sketchbook login cannot send a picture" 401 '"error":"signed-out"'
pic dnever big "$HERE/big.jpg" "$JA";                   want "A picture for a drawing that is not public is refused" 404 '"error":"gone"'
pic dzip1 middle "$HERE/big.jpg" "$JA";                 want "A size that is not big or small is refused" 400 '"error":"pic"'
pic '../x' big "$HERE/big.jpg" "$JA";                    want "A badly shaped id is refused" 400 '"error":"pic"'
pic dzip1 small "$HERE/real.png" "$JA";                 want "A PNG is refused: JPEGs only" 400 '"error":"pic"'
pic dzip1 small "$HERE/fake.jpg" "$JA";                 want "Something dressed up as a JPEG is refused" 400 '"error":"pic"'
pic dzip1 big "$HERE/huge.jpg" "$JA";                   want "A picture bigger than 1200 across is refused" 400 '"error":"pic"'
pic dzip1 small "$HERE/big.jpg" "$JA";                  want "A small picture that is not small is refused" 400 '"error":"pic"'
pic dzip1 big "$HERE/heavy.jpg" "$JA";                  want "A picture over 512 KB is refused" 413 '"error":"big"'
check "None of those left a file on the shelf" '[ -z "$(ls "$SHELF"/art/*.jpg 2>/dev/null)" ]'
pic dzip1 big "$HERE/big.jpg" "$JA";                    want "AJ's finished picture goes up" 200 '"ok":true'
pic dzip1 small "$HERE/small.jpg" "$JA";                want "And its small picture" 200 '"ok":true'
P1="$(php -r '$j=json_decode(file_get_contents($argv[1]),true); foreach($j["art"] as $p) if($p["file"]==="shelf_dzip1.json") echo $p["pic"]," ",$p["thumb"];' "$SHELF/index.json")"
check "The list names both, by names the server made" 'echo "$P1" | grep -qE "^shelf_dzip1_[a-z0-9]+\.jpg shelf_dzip1_[a-z0-9]+_s\.jpg$"'
check "They are kept exactly as sent" 'cmp -s "$SHELF/art/${P1%% *}" "$HERE/big.jpg" && cmp -s "$SHELF/art/${P1##* }" "$HERE/small.jpg"'
web "art/${P1##* }"; check "Any browser can read the small picture, as it was sent" '[ "$CODE" = "200" ] && cmp -s "$HERE/web.out" "$HERE/small.jpg"'
pic dzip1 small "$HERE/small.jpg" "$JA";                want "A new small picture replaces the old one" 200 '"ok":true'
check "The old small picture is gone, the new one listed" '[ ! -e "$SHELF/art/${P1##* }" ] && [ "$(ls "$SHELF"/art/*_s.jpg | wc -l | tr -d " ")" = "1" ]'
# The sharp picture for the lightbox (20 Dec 2026, Clive: "Now do the timeline lightbox and sharper pictures"):
# 1600 across at most, 1.5 MB at most, AJ's sign-in only, a real JPEG, named by the server and listed as full.
mkjpg "$HERE/full.jpg" 1600 1200; mkjpg "$HERE/wide.jpg" 2000 1500; mkjpg "$HERE/fullheavy.jpg" 1600 1600 2600000 100
pic dzip1 full "$HERE/full.jpg" "$JN";                  want "A visitor cannot send a sharp picture" 401 '"error":"signed-out"'
pic dzip1 full "$HERE/full.jpg" "$JL";                  want "A sketchbook login cannot send a sharp picture" 401 '"error":"signed-out"'
pic dnever full "$HERE/full.jpg" "$JA";                 want "A sharp picture for a drawing that is not public is refused" 404 '"error":"gone"'
pic dzip1 full "$HERE/wide.jpg" "$JA";                  want "A sharp picture wider than 1600 is refused" 400 '"error":"pic"'
pic dzip1 full "$HERE/fake.jpg" "$JA";                  want "Something dressed up as a JPEG is refused as a sharp picture" 400 '"error":"pic"'
check "The heavy test picture really is over 1.5 MB" '[ "$(wc -c < "$HERE/fullheavy.jpg")" -gt 1572864 ]'
pic dzip1 full "$HERE/fullheavy.jpg" "$JA";             want "A sharp picture over 1.5 MB is refused" 413 '"error":"big"'
pic dzip1 big "$HERE/full.jpg" "$JA";                   want "The 800 picture is still held to 1200 across" 400 '"error":"pic"'
pic dzip1 full "$HERE/full.jpg" "$JA";                  want "AJ's sharp picture goes up" 200 '"ok":true'
PF="$(php -r '$j=json_decode(file_get_contents($argv[1]),true); foreach($j["art"] as $p) if($p["file"]==="shelf_dzip1.json") echo $p["full"] ?? "";' "$SHELF/index.json")"
check "The list names it as full, by a name the server made" 'echo "$PF" | grep -qE "^shelf_dzip1_[a-z0-9]+_f\.jpg$"'
check "It is kept exactly as sent" 'cmp -s "$SHELF/art/$PF" "$HERE/full.jpg"'
web "art/$PF"; check "Any browser can read it" '[ "$CODE" = "200" ] && cmp -s "$HERE/web.out" "$HERE/full.jpg"'
pic dzip1 full "$HERE/full.jpg" "$JA";                  want "A new sharp picture replaces the old one" 200 '"ok":true'
check "The old sharp picture is gone, one is listed" '[ ! -e "$SHELF/art/$PF" ] && [ "$(ls "$SHELF"/art/*_f.jpg | wc -l | tr -d " ")" = "1" ]'
pk "post-put&on=timeline" "$HERE/z1.gz" "$JA";          want "A newer copy of the drawing goes up" 200 '"id":"dzip1"'
check "Its old pictures went with it: the page sends new ones" '[ -z "$(ls "$SHELF"/art/*.jpg 2>/dev/null)" ] && ! grep -q "\"pic\"" "$SHELF/index.json"'
pic dzip1 big "$HERE/big.jpg" "$JA";                    want "The new finished picture goes up" 200 '"ok":true'
ask post-take '{"id":"dzip1"}' "$JA";                   want "Taking the drawing down" 200 '"ok":true'
check "takes its pictures away too" '[ -z "$(ls "$SHELF"/art/*.jpg 2>/dev/null)" ]'

echo "== AJ chooses what is public: taking a drawing down"
post "$(doc dpub2 'Second test' 5)" "timeline,feed&day=2026-12-02" "$JA"; want "A second drawing goes on the timeline and the feed at once" 200 '"id":"dpub2","file":"shelf_dpub2.json","title":"Second test","day":"2026-12-02","on":{"timeline":true,"feed":true}'
cp "$HERE/post.json" "$HERE/pub2.json"
ask post-mark '{"id":"dpub2","timeline":false,"feed":false}' "$JA"; want "Both marks off is a take-down" 200 '"ok":true'
check "It is gone from AJ's list" '! echo "$RES" | grep -q "\"id\":\"dpub2\""'
check "Its public copy is gone and a retired copy is kept" '[ ! -e "$SHELF/art/shelf_dpub2.json" ] && [ -n "$(GONE dpub2)" ] && tail -n +2 "$(GONE dpub2)" | cmp -s - "$HERE/pub2.json"'
ask post-take '{"id":"../x"}' "$JA";                    want "A badly shaped id cannot be taken down" 400 '"error":"drawing"'
ask post-take '{"id":"dpub1"}' "$JA";                   want "AJ takes the first drawing down" 200 '"items":[]'
check "The copy was moved to the retired folder, not wiped" '[ ! -e "$SHELF/art/shelf_dpub1.json" ] && [ -n "$(GONE dpub1)" ] && tail -n +2 "$(GONE dpub1)" | cmp -s - "$HERE/pub1.json"'
web art/shelf_dpub1.json;                               want "The public address of a drawing taken down answers: not found" 404 ''
web index.json;                                         want "The public list is empty again" 200 '"art": []'
web "retired/$(basename "$(GONE dpub1)" 2>/dev/null)"
check "A retired copy cannot be opened from a browser (403 on the real server, 404 on this computer's)" '[ -n "$(GONE dpub1)" ] && { [ "$CODE" = "403" ] || [ "$CODE" = "404" ]; } && ! grep -q "qriousart" "$HERE/web.out"'
check "A retired copy can never run: its first line stops the server reading any further" '[ -n "$(GONE dpub1)" ] && head -1 "$(GONE dpub1)" | grep -q "http_response_code(404); exit; __halt_compiler();"'
ask post-take '{"id":"dpub1"}' "$JA";                   want "Taking down what is not up changes nothing" 200 '"items":[]'
get locker-list "$JL";                                  want "The sketchbook's locker was not touched by any of it" 200 '"name":"Robin Red"'
check "A visitor still has no cookie after all of that" '! grep -q qa_ "$JN" 2>/dev/null'

echo "== her friends ask AJ to show a drawing (15 Dec 2026): AJ decides"
KEYOF() { echo "$RES" | grep -oE '"key":"w[a-f0-9]{20}"' | head -1 | cut -d'"' -f4; }
ask locker-in "{\"name\":\"Wren\",\"password\":\"$PW\"}" "$JW";  want "The friend, Wren, signs in to their sketchbook" 200 '"name":"Wren"'
doc dfr1 'Wren asks' 9 > "$HERE/fr1.json"; gzip -c "$HERE/fr1.json" > "$HERE/fr1.gz"
get friend-list "$JN";                                  want "A visitor is told nothing about friends" 401 '"error":"signed-out"'
pk friend-ask "$HERE/fr1.gz" "$JN";                     want "A visitor cannot ask" 401 '"error":"signed-out"'
pk "friend-ask&took=5000&levels=1&steps=0&created=1" "$HERE/fr1.gz" "$JW"; want "A friend asks AJ to show one drawing" 200 '"wait":["dfr1"]'
check "It waits in the private folder, not on the shelf" '[ -n "$(ls "$PRIV"/friend-wait/w*.php 2>/dev/null)" ] && ! grep -q dfr1 "$SHELF/index.json" 2>/dev/null'
check "A waiting drawing can never run: its first line stops the server" 'head -1 "$(ls "$PRIV"/friend-wait/w*.php | head -1)" | grep -q "http_response_code(404); exit; __halt_compiler();"'
get friend-list "$JW";                                  want "The friend sees it waiting" 200 '"wait":["dfr1"]'
check "A friend is not told what AJ has waiting" '! echo "$RES" | grep -q "\"key\""'
get friend-list "$JL";                                  want "Another sketchbook does not see it" 200 '"wait":[]'
get friend-list "$JA";                                  want "AJ sees it waiting, with the friend's sketchbook name" 200 '"name":"Wren","title":"Wren asks"'
KEY="$(KEYOF)"
check "AJ is not told which folder it came from" '! echo "$RES" | grep -q "locker-book" && [ -n "$KEY" ]'
ask friend-get "{\"key\":\"$KEY\"}" "$JW";              want "A friend cannot fetch a waiting drawing" 401 '"error":"signed-out"'
ask friend-yes "{\"key\":\"$KEY\"}" "$JW";              want "A friend cannot say yes" 401 '"error":"signed-out"'
ask friend-yes "{\"key\":\"$KEY\"}" "$JN";              want "A visitor cannot say yes" 401 '"error":"signed-out"'
ask friend-get '{"key":"../lockers"}' "$JA";            want "A made-up key is refused" 404 '"error":"gone"'
ask friend-get "{\"key\":\"$KEY\"}" "$JA";              want "AJ looks at it" 200 '"title":"Wren asks"'
ask friend-yes "{\"key\":\"$KEY\"}" "$JA";              want "AJ shows it" 200 '"id":"dfr1"'
check "On the main gallery only, never AJ's own timeline, by Wren" 'grep -A12 "\"file\": \"shelf_dfr1.json\"" "$SHELF/index.json" | tr -d " \n" | grep -q "\"on\":{\"timeline\":false,\"feed\":true}" && grep -A12 "\"file\": \"shelf_dfr1.json\"" "$SHELF/index.json" | grep -q "\"by\": \"Wren\""'
check "It is public exactly as the friend sent it, and no longer waiting" 'cmp -s "$SHELF/art/shelf_dfr1.json" "$HERE/fr1.json" && [ -z "$(ls "$PRIV"/friend-wait/w*.php 2>/dev/null)" ]'
get friend-list "$JW";                                  want "The friend sees it on the gallery" 200 '"shown":["dfr1"]'
ask friend-take '{"id":"dfr1"}' "$JL";                  want "Another sketchbook cannot take it down" 200 '"shown":[]'
check "It is still up" 'grep -q shelf_dfr1 "$SHELF/index.json"'
ask friend-take '{"id":"dfr1"}' "$JW";                  want "The friend takes their own down" 200 '"shown":[]'
check "Taken down, and moved to the retired folder, not wiped" '! grep -q shelf_dfr1 "$SHELF/index.json" && [ -n "$(GONE dfr1)" ]'
doc dfr2 'Wren two' 9 | gzip -c > "$HERE/fr2.gz"
pk friend-ask "$HERE/fr2.gz" "$JW";                     want "The friend asks about a second one" 200 '"wait":["dfr2"]'
get friend-list "$JA"; KEY="$(KEYOF)"
ask friend-no "{\"key\":\"$KEY\"}" "$JW";               want "A friend cannot say no either" 401 '"error":"signed-out"'
ask friend-no "{\"key\":\"$KEY\"}" "$JA";               want "AJ says no thanks" 200 '"wait":[]'
get friend-list "$JW";                                  want "The friend is told AJ chose not to show it" 200 '"no":["dfr2"]'
check "Not shown, and kept aside in friend-retired, not wiped" '! grep -q dfr2 "$SHELF/index.json" && [ -n "$(ls "$PRIV"/friend-retired/w*.php 2>/dev/null)" ]'
doc dfr3 'Wren three' 9 | gzip -c > "$HERE/fr3.gz"
pk friend-ask "$HERE/fr3.gz" "$JW";                     want "A third one is asked about" 200 '"wait":["dfr3"]'
ask friend-take '{"id":"dfr3"}' "$JW";                  want "and the friend stops asking" 200 '"wait":[]'
post "$(doc dpub9 'AJ nine' 5)" "timeline" "$JA";       want "AJ puts her own drawing on show" 200 '"id":"dpub9"'
doc dpub9 'Not mine' 9 | gzip -c > "$HERE/fr9.gz"
pk friend-ask "$HERE/fr9.gz" "$JW";                     want "A friend cannot ask over AJ's own drawing" 409 '"error":"taken"'
ask post-take '{"id":"dpub9"}' "$JA";                   want "AJ takes hers down again" 200 '"ok":true'
doc dfr4 'Wren four' 9 | gzip -c > "$HERE/fr4.gz"
pk friend-ask "$HERE/fr4.gz" "$JW"; get friend-list "$JA"; KEY="$(KEYOF)"
ask friend-yes "{\"key\":\"$KEY\"}" "$JA";              want "AJ shows another" 200 '"by":"Wren"'
ask post-take '{"id":"dfr4"}' "$JA";                    want "AJ can take a friend's drawing down herself" 200 '"ok":true'
get friend-list "$JW";                                  want "and the friend sees it is down" 200 '"shown":[]'
for i in $(seq 1 20); do doc "dmany$i" "Many $i" 9 | gzip -c > "$HERE/m.gz"; pk friend-ask "$HERE/m.gz" "$JW"; done
want "A friend can have 20 waiting" 200 '"dmany20"'
doc dmany21 'Many 21' 9 | gzip -c > "$HERE/m.gz"
pk friend-ask "$HERE/m.gz" "$JW";                       want "but not 21" 409 '"error":"full"'
for i in $(seq 1 20); do ask friend-take "{\"id\":\"dmany$i\"}" "$JW"; done
want "and can stop asking about them all" 200 '"wait":[]'
web index.json;                                         want "The public list is empty again after the friends' tests" 200 '"art": []'

echo "== AJ's invite words: several open at once, each with a note (made-up notes and names)"
JS="$HERE/jar-sam.txt"; INV4="word $(openssl rand -hex 5)"; INV5="word $(openssl rand -hex 5)"
WRD() { echo "$RES" | sed -nE 's/.*"word":"([^"]*)".*/\1/p'; }
WID() { echo "$RES" | sed -nE 's/.*"word":"[^"]*","id":"(w[a-f0-9]{12})".*/\1/p'; }
quiet() { # as want, but never prints the answer, because it holds a made-up invite word
  if [ "$CODE" = "$2" ] && echo "$RES" | grep -qF -- "$3"; then echo "PASS  $1  ($CODE)"; pass=$((pass+1));
  else echo "FAIL  $1  wanted $2 with $3, got $CODE"; fail=$((fail+1)); fi
}
get invite-list "$JN";                                  want "A visitor cannot see AJ's invite words" 401 '"error":"signed-out"'
ask invite-make '{"note":"for Sam"}' "$JN";             want "A visitor cannot make one" 401 '"error":"signed-out"'
get invite-list "$JW";                                  want "A friend (a sketchbook login) cannot see them" 401 '"error":"signed-out"'
ask invite-make '{"note":"for Sam"}' "$JW";             want "A friend cannot make one" 401 '"error":"signed-out"'
ask invite-make '{"note":"  "}' "$JA";                  want "A word with no note is refused" 400 '"error":"note"'
ask invite-make "{\"note\":\"$(head -c 41 /dev/zero | tr '\0' 'a')\"}" "$JA"; want "A note over 40 letters is refused" 400 '"error":"note","max":40'
ask invite-make '{"note":"  for   Sam "}' "$JA";        quiet "AJ makes an invite word for Sam, and is told the word this once" 200 '"word":"'
WSAM="$(WRD)"; ISAM="$(WID)"
check "The word is three easy words and a number" 'echo "$WSAM" | grep -qE "^[a-z]+ [a-z]+ [a-z]+ [0-9]{2}$"'
check "The note is tidied" 'echo "$RES" | grep -qF "\"note\":\"for Sam\""'
ask invite-make '{"note":"for Kit"}' "$JA";             quiet "A second word, for Kit, while Sam's is still open" 200 '"open":2'
WKIT="$(WRD)"; IKIT="$(WID)"
check "The two words and their ids are different" '[ -n "$WSAM" ] && [ "$WSAM" != "$WKIT" ] && [ -n "$ISAM" ] && [ "$ISAM" != "$IKIT" ]'
check "Neither word is kept as it is, only scrambled" '! grep -rqiF -- "$WSAM" "$PRIV" && ! grep -rqiF -- "$WKIT" "$PRIV" && [ "$(grep -o "\"hash\":\"\\$" "$PRIV/invites.php" | grep -c .)" = "2" ]'
get invite-list "$JA";                                  want "AJ's list shows each note and the day it was made" 200 "\"id\":\"$ISAM\",\"note\":\"for Sam\",\"made\":"
check "Both are open, and not claimed" 'echo "$RES" | grep -qE "\"note\":\"for Kit\",\"made\":[0-9]+,\"state\":\"open\"}" && echo "$RES" | grep -qE "\"note\":\"for Sam\",\"made\":[0-9]+,\"state\":\"open\"}"'
check "The list never shows a word or its scrambled copy" '! echo "$RES" | grep -qiF -- "$WSAM" && ! echo "$RES" | grep -qiF -- "$WKIT" && ! echo "$RES" | grep -q hash'
get locker "$JN";                                       want "A visitor is told only that sign-up is open" 200 '"signedIn":false,"name":null,"open":true}'
ask invite-cancel "{\"id\":\"$IKIT\"}" "$JN";           want "A visitor cannot cancel a word" 401 '"error":"signed-out"'
ask invite-cancel "{\"id\":\"$IKIT\"}" "$JW";           want "A friend cannot cancel a word, even knowing its id" 401 '"error":"signed-out"'
ask invite-cancel '{"id":"w000000000000"}' "$JA";       want "A word that does not exist cannot be cancelled" 404 '"error":"unknown"'
ask invite-cancel "{\"id\":\"$IKIT\"}" "$JA";           want "AJ cancels Kit's word" 200 '"open":1'
check "It stays in the list, marked cancelled, with the day" 'echo "$RES" | grep -qE "\"id\":\"$IKIT\",\"note\":\"for Kit\",\"made\":[0-9]+,\"state\":\"cancelled\",\"at\":[0-9]+"'
ask locker-join "{\"invite\":\"$WKIT\",\"name\":\"Kit\",\"password\":\"$PW\"}" "$JS"; want "A cancelled word cannot sign up" 401 '"error":"invite"'
check "and no login was made with it" '! grep -qi "\"kit\"" "$PRIV/lockers.php"'
UPS="$(echo "$WSAM" | tr 'a-z' 'A-Z')"
ask locker-join "{\"invite\":\" $UPS \",\"name\":\"Sam Sketch\",\"password\":\"$PW\"}" "$JS"; want "Sam's word makes Sam's login (capitals forgiven)" 200 '"signedIn":true,"name":"Sam Sketch"'
get invite-list "$JA"
check "A claimed word shows the sketchbook name that claimed it, and when" 'echo "$RES" | grep -qE "\"id\":\"$ISAM\",\"note\":\"for Sam\",\"made\":[0-9]+,\"state\":\"used\",\"by\":\"Sam Sketch\",\"at\":[0-9]+"'
ask invite-cancel "{\"id\":\"$ISAM\"}" "$JA";           want "A claimed word cannot be cancelled" 409 '"error":"used"'
ask locker-join "{\"invite\":\"$WSAM\",\"name\":\"Sam Two\",\"password\":\"$PW\"}" "$JN"; want "A claimed word cannot sign up again" 403 '"error":"shut"'
check "No scrambled copy is left of a used or a cancelled word" '! grep -q "\"hash\"" "$PRIV/invites.php"'
for i in $(seq 1 10); do ask invite-make "{\"note\":\"for test $i\"}" "$JA"; done
quiet "Ten words can be open at once" 200 '"open":10'
ask invite-make '{"note":"for test 11"}' "$JA";         want "but not eleven" 409 '"error":"open-full","max":10'
ask locker-join "{\"invite\":\"$BAD\",\"name\":\"Lee\",\"password\":\"$PW\"}" "$JN"; want "The wrong-word limit is as it was: 4 tries left after one" 401 '"error":"invite","left":4'
echo "-- the old one-word question, for the page with the switch invites off"
ask invite "{\"word\":\"$INV4\"}" "$JA";               want "Typing one word still works, and opens sign-up" 200 '"open":true'
get invite-list "$JA"
check "It cancelled the ten open words and kept them, and its own word is the one open" 'echo "$RES" | grep -qF "\"open\":1," && [ "$(echo "$RES" | grep -oE "\"note\":\"for test [0-9]+\",\"made\":[0-9]+,\"state\":\"cancelled\"" | grep -c .)" = "10" ] && echo "$RES" | grep -qE "\"note\":\"\",\"made\":[0-9]+,\"state\":\"open\"}"'
ask invite '{"word":""}' "$JA";                         want "Shut sign-up still works" 200 '"open":false'
echo "-- a word set before the list (invite.php on the live server) still works and moves into the list"
php -r 'file_put_contents($argv[1], "<?php http_response_code(404); exit; ?>\n" . json_encode(["hash" => password_hash($argv[2], PASSWORD_DEFAULT), "set" => time() - 86400]));' "$PRIV/invite.php" "$INV5"
get invite-list "$JA";                                  want "It is listed as an open word" 200 '"note":"Made before this list"'
ask locker-join "{\"invite\":\"$INV5\",\"name\":\"Old Word\",\"password\":\"$PW\"}" "$JN"; want "and it signs up" 200 '"name":"Old Word"'
get invite-list "$JA"
check "and it is in the list as used, and the old file is gone" 'echo "$RES" | grep -qE "\"note\":\"Made before this list\",\"made\":[0-9]+,\"state\":\"used\",\"by\":\"Old Word\"" && [ ! -e "$PRIV/invite.php" ]'
ask locker-out '{}' "$JN"; ask locker-out '{}' "$JS"

echo "== one login (16 Dec 2026): AJ's sign-in is her sketchbook; the scrapbook and the bin; public timelines; names and a new password"
JP="$HERE/jar-pat.txt"; JX="$HERE/jar-nobody.txt"; NEWPW="t-$(openssl rand -hex 9)"
postl() { # $1 the drawing (text), $2 the public timeline, $3 cookie jar
  local out; printf '%s' "$1" > "$HERE/post.json"
  out="$(curl -sS -X POST "$B?a=post-put&line=$2&day=2026-12-01" -H 'Content-Type: application/json' -H 'X-QriousArt: 1' -b "$3" -c "$3" --data-binary "@$HERE/post.json" -w '\n%{http_code}')"
  CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"
}
lpic() { # $1 id, $2 file, $3 cookie jar
  local out
  out="$(curl -sS -X POST "$B?a=locker-pic&id=$1" -H 'Content-Type: image/jpeg' -H 'X-QriousArt: 1' -b "$3" -c "$3" --data-binary "@$2" -w '\n%{http_code}')"
  CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"
}
thumb() { # $1 id, $2 cookie jar: the small picture, as a page's <img> would ask for it
  CODE="$(curl -sS -o "$HERE/thumb.out" "$B?a=locker-thumb&id=$1" -b "$2" -c "$2" -w '%{http_code}')"; RES="$(head -c 200 "$HERE/thumb.out" | tr -d '\0')"
}
LINEOF() { echo "$RES" | grep -oE '"id":"l[a-f0-9]{8}","name":"'"$1"'"' | head -1 | cut -d'"' -f4; }
ONOF() { php -r '$j=json_decode(file_get_contents($argv[1]),true); foreach($j["art"] as $p) if($p["file"]==="shelf_".$argv[2].".json") echo $p["line"].":".json_encode($p["on"]).":".($p["by"]??"");' "$SHELF/index.json" "$1"; }

echo "-- AJ's sign-in is her sketchbook, and the name is hers alone"
ask invite-make '{"note":"for Pat"}' "$JA"; W1="$(WRD)"
ask locker-join "{\"invite\":\"$W1\",\"name\":\"aj\",\"password\":\"$PW\"}" "$JX";       want "Nobody else can take the name AJ" 409 '"error":"taken"'
ask locker-join "{\"invite\":\"$W1\",\"name\":\"Pat Pen\",\"password\":\"$PW\"}" "$JP";  want "A friend, Pat Pen, signs up" 200 '"name":"Pat Pen"'
get locker "$JA";                                       want "AJ's sign-in is told it is a sketchbook, named AJ" 200 '"signedIn":true,"name":"AJ"'
check "and still how many logins exist" 'echo "$RES" | grep -q "\"count\":"'
get locker-list "$JA";                                  want "AJ's sign-in is told what is in her own sketchbook" 200 '"id":"daj1"'
check "and nothing from anybody else's" '! echo "$RES" | grep -q "dtest1"'

echo "-- an old sketchbook login called AJ (made by hand here, as one made before 16 Dec 2026 would be) is AJ's sketchbook, and opens with AJ's sign-in only"
OLDPW="t-$(openssl rand -hex 9)"; JO="$HERE/jar-old.txt"
php -r '$f=$argv[1]; $raw=file_get_contents($f); $at=strpos($raw,"\n"); $j=json_decode(substr($raw,$at+1),true); $j["aj"]=["name"=>"Aj","hash"=>password_hash($argv[2],PASSWORD_DEFAULT),"made"=>1700000000]; file_put_contents($f, substr($raw,0,$at+1).json_encode($j));' "$PRIV/lockers.php" "$OLDPW"
mkdir -p "$PRIV/locker-book-aj-1700000000"
ask locker-in "{\"name\":\"AJ\",\"password\":\"$OLDPW\"}" "$JO";        want "The old sketchbook password for the name AJ no longer signs in" 401 '"error":"wrong"'
get locker "$JA";                                       want "AJ's sign-in is that sketchbook now, under its own name" 200 '"signedIn":true,"name":"Aj"'
put "$(doc dold1 'Old book' 5)" "$JA"
check "AJ's drawings now go to the old sketchbook's own folder" '[ -f "$PRIV/locker-book-aj-1700000000/dold1.php" ]'
ask locker-reset "{\"name\":\"AJ\",\"password\":\"$OLDPW\"}" "$JA";     want "AJ's own password cannot be set through the friends' reset" 404 '"error":"gone"'
php -r '$f=$argv[1]; $raw=file_get_contents($f); $at=strpos($raw,"\n"); $j=json_decode(substr($raw,$at+1),true); unset($j["aj"]); file_put_contents($f, substr($raw,0,$at+1).json_encode($j));' "$PRIV/lockers.php"
get locker "$JA";                                       want "(the made-by-hand login is taken away again for the tests that follow)" 200 '"signedIn":true,"name":"AJ"'

echo "-- the scrapbook and the bin"
put "$(doc done1 'One' 5)" "$JA";                       want "A new drawing starts on its owner's timeline" 200 '"id":"done1"'
check "its place is the timeline" 'echo "$RES" | grep -qE "\"id\":\"done1\"[^}]*\"where\":\"\""'
put "$(doc dpat1 'Pat one' 5)" "$JP";                   want "Pat keeps a drawing" 200 '"name":"Pat Pen"'
ask locker-mark '{"id":"done1","where":"scrap"}' "$JX"; want "A visitor cannot move a drawing" 401 '"error":"signed-out"'
ask locker-mark '{"id":"done1","where":"scrap"}' "$JP"; want "A friend cannot move a drawing in AJ's sketchbook" 404 '"error":"gone"'
ask locker-mark '{"id":"dpat1","where":"scrap"}' "$JA"; want "AJ cannot move a drawing in a friend's sketchbook" 404 '"error":"gone"'
ask locker-mark '{"id":"done1","where":"wall"}' "$JA";  want "A made-up place is refused" 400 '"error":"where"'
ask locker-mark '{"id":"done1","where":"scrap"}' "$JA"; want "AJ moves her drawing to her scrapbook" 200 '"ok":true'
check "the list says so" 'echo "$RES" | grep -qE "\"id\":\"done1\"[^}]*\"where\":\"scrap\""'
put "$(doc done1 'One' 6)" "$JA"
check "A newer copy of it stays in the scrapbook" 'echo "$RES" | grep -qE "\"id\":\"done1\"[^}]*\"updated\":6[^}]*\"where\":\"scrap\""'
ask locker-mark '{"id":"done1","where":"bin"}' "$JA";   want "AJ moves it to the bin" 200 '"ok":true'
check "In the bin it is still kept, not wiped" '[ -f "$PRIV/locker-book-aj-0/done1.php" ] && echo "$RES" | grep -qE "\"id\":\"done1\"[^}]*\"where\":\"bin\""'
ask locker-mark '{"id":"done1","where":""}' "$JA";      want "and back onto her timeline" 200 '"ok":true'
check "the list says so" 'echo "$RES" | grep -qE "\"id\":\"done1\"[^}]*\"where\":\"\""'

echo "-- the small picture kept with a drawing"
lpic done1 "$HERE/small.jpg" "$JX";                     want "A visitor cannot send a small picture" 401 '"error":"signed-out"'
lpic done1 "$HERE/small.jpg" "$JP";                     want "A friend cannot send one for AJ's drawing" 404 '"error":"gone"'
lpic done1 "$HERE/fake.jpg" "$JA";                      want "A file that only says it is a JPEG is refused" 400 '"error":"pic"'
lpic done1 "$HERE/real.png" "$JA";                      want "A PNG is refused" 400 '"error":"pic"'
lpic done1 "$HERE/big.jpg" "$JA";                       want "A picture wider than 480 is refused" 400 '"error":"pic"'
lpic done1 "$HERE/heavy.jpg" "$JA";                     want "A picture over 128 KB is refused" 413 '"error":"big"'
lpic done1 "$HERE/small.jpg" "$JA";                     want "AJ's drawing gets its small picture" 200 '"ok":true'
check "the list says it has one" 'echo "$RES" | grep -qE "\"id\":\"done1\"[^}]*\"pic\":[1-9]"'
check "It is kept in the private folder, behind a first line that stops the server, and nowhere in public/" 'head -1 "$PRIV/locker-book-aj-0/done1.pic.php" | grep -q "http_response_code(404); exit; __halt_compiler();" && [ -z "$(find "$PROJ/public" -name "*.pic.php")" ]'
thumb done1 "$JA";                                      check "AJ's own sign-in is handed the very picture" '[ "$CODE" = "200" ] && cmp -s "$HERE/thumb.out" "$HERE/small.jpg"'
thumb done1 "$JP";                                      want "A friend is not handed AJ's small picture" 404 '"error":"gone"'
thumb done1 "$JX";                                      want "A visitor is handed no small picture" 401 '"error":"signed-out"'
thumb "../done1" "$JA";                                 want "A made-up name is handed nothing" 404 '"error":"gone"'
put "$(doc done1 'One' 7)" "$JA"
check "A newer copy keeps its small picture until a new one comes" 'echo "$RES" | grep -qE "\"id\":\"done1\"[^}]*\"pic\":[1-9]"'

echo "-- public timelines: Main, Community, and ones AJ makes"
postl "$(doc done2 'Two' 5)" "main" "$JX";              want "A visitor cannot show a drawing on a timeline" 401 '"error":"signed-out"'
postl "$(doc done2 'Two' 5)" "main" "$JP";              want "A friend cannot show a drawing themselves" 401 '"error":"signed-out"'
postl "$(doc done2 'Two' 5)" "nowhere" "$JA";           want "A timeline that does not exist is refused" 400 '"error":"line"'
postl "$(doc done2 'Two' 5)" "main" "$JA";              want "AJ shows a drawing on the Main timeline" 200 '"line":"main"'
check "Main is the old timeline and the front page, for a page with the switch off" '[ "$(ONOF done2)" = "main:{\"timeline\":true,\"feed\":true}:" ]'
ask line-make '{"name":"Animals"}' "$JX";               want "A visitor cannot make a timeline" 401 '"error":"signed-out"'
ask line-make '{"name":"Animals"}' "$JP";               want "A friend cannot make a timeline" 401 '"error":"signed-out"'
ask line-make '{"name":"x"}' "$JA";                     want "A one-letter name is refused" 400 '"error":"name"'
ask line-make '{"name":"Animals"}' "$JA";               want "AJ makes a timeline" 200 '"name":"Animals"'
LID="$(LINEOF Animals)"
web index.json;                                         want "Any browser can read the timelines" 200 '"name": "Animals"'
ask post-line "{\"id\":\"done2\",\"line\":\"$LID\"}" "$JP"; want "A friend cannot move a public drawing" 401 '"error":"signed-out"'
ask post-line '{"id":"done2","line":"nowhere"}' "$JA";  want "Moving to a timeline that does not exist is refused" 400 '"error":"line"'
ask post-line "{\"id\":\"done2\",\"line\":\"$LID\"}" "$JA"; want "AJ moves it to her new timeline" 200 "\"line\":\"$LID\""
check "A timeline of her own is neither of the old places" '[ "$(ONOF done2)" = "'"$LID"':{\"timeline\":false,\"feed\":false}:" ]'
ask line-drop "{\"id\":\"$LID\"}" "$JA";                want "A timeline with a drawing on it cannot be dropped" 409 '"error":"used"'
ask line-drop '{"id":"main"}' "$JA";                    want "Main cannot be dropped" 400 '"error":"kept"'
ask line-drop '{"id":"community"}' "$JA";               want "Community cannot be dropped" 400 '"error":"kept"'
ask line-name "{\"id\":\"$LID\",\"name\":\"Creatures\"}" "$JP"; want "A friend cannot name a timeline" 401 '"error":"signed-out"'
ask line-name "{\"id\":\"$LID\",\"name\":\"Creatures\"}" "$JA"; want "AJ names it again" 200 '"name":"Creatures"'
for n in 4 5 6 7 8 9 10; do ask line-make "{\"name\":\"Line $n\"}" "$JA"; done
want "Ten timelines can exist" 200 '"name":"Line 10"'
ask line-make '{"name":"Line 11"}' "$JA";               want "but not eleven" 409 '"error":"full"'

echo "-- a public piece's name and day"
ask post-facts '{"id":"done2","title":"Two cats","day":"2026-11-30"}' "$JP"; want "A friend cannot change a public piece's name" 401 '"error":"signed-out"'
ask post-facts '{"id":"done2","title":"","day":"2026-11-30"}' "$JA";         want "An empty name is refused" 400 '"error":"facts"'
ask post-facts '{"id":"done2","title":"Two cats","day":"30 Nov"}' "$JA";     want "A day that is not a day is refused" 400 '"error":"facts"'
ask post-facts '{"id":"dnever","title":"Two cats","day":"2026-11-30"}' "$JA"; want "A drawing that is not public cannot be named" 404 '"error":"gone"'
ask post-facts '{"id":"done2","title":"Two cats","day":"2026-11-30"}' "$JA"; want "AJ changes its name and day" 200 '"title":"Two cats","day":"2026-11-30"'
check "The public drawing itself is exactly as it was sent" 'cmp -s "$SHELF/art/shelf_done2.json" "$HERE/post.json"'

echo "-- off the private timeline means off every public one"
put "$(doc done2 'Two' 5)" "$JA"
ask locker-mark '{"id":"done2","where":"scrap"}' "$JA"; want "AJ moves a public drawing of hers to her scrapbook" 200 '"ok":true'
check "It is public no more, and a copy was moved aside, not wiped" '! grep -q done2 "$SHELF/index.json" && [ ! -e "$SHELF/art/shelf_done2.json" ] && [ -n "$(GONE done2)" ]'
check "AJ's list of what is public no longer has it" '! echo "$RES" | grep -q "shelf_done2.json"'
postl "$(doc done2 'Two' 5)" "main" "$JA";              want "Shown again while it sits in her scrapbook" 200 '"line":"main"'
get locker-list "$JA";                                  check "Going on show brings it back onto her own timeline" 'echo "$RES" | grep -qE "\"id\":\"done2\"[^}]*\"where\":\"\""'
ask post-take '{"id":"done2"}' "$JA"
get locker "$JA";                                       want "AJ's sketchbook says it is AJ's own sign-in" 200 '"aj":true'
get locker "$JL";                                       check "A friend's sketchbook does not" '! echo "$RES" | grep -q "\"aj\""'
ask line-drop "{\"id\":\"$LID\"}" "$JA";                want "Her timeline is empty now and can be dropped" 200 '"ok":true'
check "and it is gone from the list any browser reads" '! grep -q Creatures "$SHELF/index.json"'

echo "-- a friend's drawing: AJ chooses the timeline, and the friend can still take it back"
doc dpat1 'Pat one' 5 > "$HERE/pat1.json"; gzip -c "$HERE/pat1.json" > "$HERE/pat1.gz"
doc dpat2 'Pat two' 5 > "$HERE/pat2.json"; gzip -c "$HERE/pat2.json" > "$HERE/pat2.gz"
doc dpat3 'Pat three' 5 > "$HERE/pat3.json"; gzip -c "$HERE/pat3.json" > "$HERE/pat3.gz"
pk friend-ask "$HERE/pat1.gz" "$JP";                    want "Pat asks AJ to show a drawing" 200 '"wait":["dpat1"]'
get friend-list "$JA"; KEY="$(echo "$RES" | grep -oE '"key":"w[a-f0-9]{20}","name":"Pat Pen","title":"Pat one"' | cut -d'"' -f4)"
ask friend-yes "{\"key\":\"$KEY\",\"line\":\"nowhere\"}" "$JA"; want "Yes onto a timeline that does not exist is refused" 400 '"error":"line"'
ask friend-yes "{\"key\":\"$KEY\",\"line\":\"main\"}" "$JP";    want "A friend cannot say yes for AJ" 401 '"error":"signed-out"'
ask friend-yes "{\"key\":\"$KEY\",\"line\":\"main\"}" "$JA";    want "AJ says yes and chooses the Main timeline" 200 '"id":"dpat1"'
check "It is on Main, with the friend's sketchbook name" '[ "$(ONOF dpat1)" = "main:{\"timeline\":true,\"feed\":true}:Pat Pen" ]'
pk friend-ask "$HERE/pat2.gz" "$JP"
get friend-list "$JA"; KEY="$(echo "$RES" | grep -oE '"key":"w[a-f0-9]{20}","name":"Pat Pen","title":"Pat two"' | cut -d'"' -f4)"
ask friend-yes "{\"key\":\"$KEY\"}" "$JA";              want "With no timeline named, yes means the Community timeline" 200 '"id":"dpat2"'
check "It is on Community, with the friend's sketchbook name" '[ "$(ONOF dpat2)" = "community:{\"timeline\":false,\"feed\":true}:Pat Pen" ]'
put "$(doc done9 'Nine' 5)" "$JA"; put "$(doc dpat1 'AJ copy' 5)" "$JA"
ask locker-mark '{"id":"dpat1","where":"bin"}' "$JA";   want "AJ bins a drawing of her own that has the same id as a friend's public one" 200 '"ok":true'
check "The friend's public drawing is not taken down by that" 'grep -q "shelf_dpat1.json" "$SHELF/index.json"'
ask locker-mark '{"id":"dpat1","where":"bin"}' "$JP";   want "Pat moves the shown drawing to the bin" 200 '"shown":["dpat2"]'
check "It is off the public timeline, moved aside and not wiped" '! grep -q "shelf_dpat1.json" "$SHELF/index.json" && [ -n "$(GONE dpat1)" ]'
put "$(doc dpat3 'Pat three' 5)" "$JP"; pk friend-ask "$HERE/pat3.gz" "$JP"
ask locker-mark '{"id":"dpat3","where":"scrap"}' "$JP"; want "Pat moves a drawing that is still waiting for AJ to the scrapbook" 200 '"wait":[]'
pk friend-ask "$HERE/pat3.gz" "$JP";                    want "Pat asks again from the scrapbook" 200 '"wait":["dpat3"]'
get locker-list "$JP";                                  check "Asking AJ brings it back onto Pat's own timeline" 'echo "$RES" | grep -qE "\"id\":\"dpat3\"[^}]*\"where\":\"\""'
ask friend-take '{"id":"dpat3"}' "$JP"
get friend-list "$JA";                                  check "AJ no longer has it waiting" '! echo "$RES" | grep -q "Pat three"'

echo "-- a friend suggests a timeline (24 Dec 2026, the switch suggest): a wish only, and AJ's yes makes it"
# Nine timelines exist here (Main, Community, Line 4 to Line 10), so one more can be made and then no more.
LINEBY() { php -r '$j=json_decode(file_get_contents($argv[1]),true); foreach($j["lines"] as $l) if($l["name"]===$argv[2]) echo $l["id"].":".($l["by"]??"");' "$SHELF/index.json" "$1"; }
LINES() { php -r '$j=json_decode(file_get_contents($argv[1]),true); echo count($j["lines"]);' "$SHELF/index.json"; }
for n in 5 6 7; do doc "dpat$n" "Pat $n" 5 | gzip -c > "$HERE/pat$n.gz"; done
ask friend-wish '{"id":"dpat5","name":"Portrait Gallery"}' "$JX"; want "A visitor cannot wish" 401 '"error":"signed-out"'
ask friend-wish '{"id":"dpat5","name":"Portrait Gallery"}' "$JP"; want "A wish for a drawing that is not waiting is refused" 404 '"error":"gone"'
ask friend-wish '{"id":"../x","name":"Portrait Gallery"}' "$JP";  want "A wish must name a drawing" 400 '"error":"drawing"'
pk friend-ask "$HERE/pat5.gz" "$JP";                    want "Pat asks AJ to show a drawing" 200 '"wait":["dpat5"]'
check "With no wish made, none is told" 'echo "$RES" | grep -q "\"wishes\":{}"'
ask friend-wish '{"id":"dpat5","name":"x"}' "$JP";      want "A one-letter name is refused" 400 '"error":"name"'
ask friend-wish '{"id":"dpat5","name":"A name that is far too long for any timeline"}' "$JP"; want "A name over 30 letters is refused" 400 '"error":"name"'
ask friend-wish '{"id":"dpat5","name":["Portrait"]}' "$JP"; want "A name that is not words is refused" 400 '"error":"name"'
ask friend-wish '{"id":"dpat5","line":"main"}' "$JP";   want "The Main timeline cannot be asked for: it is AJ's own work" 400 '"error":"line"'
ask friend-wish '{"id":"dpat5","line":"nowhere"}' "$JP"; want "A timeline that does not exist cannot be asked for" 400 '"error":"line"'
ask friend-wish '{"id":"dpat5","line":"community"}' "$JP"; want "Pat would like it on the Community timeline" 200 '"wishes":{"dpat5":{"line":"community"}}'
get friend-list "$JA";                                  want "AJ is told the wish" 200 '"wish":{"line":"community"}'
ask friend-wish '{"id":"dpat5","name":"  Portrait   Gallery "}' "$JP"; want "Pat suggests a new timeline instead, and the name is tidied" 200 '"wishes":{"dpat5":{"name":"Portrait Gallery"}}'
get friend-list "$JA";                                  want "AJ is told the suggestion" 200 '"wish":{"name":"Portrait Gallery"}'
KEY="$(echo "$RES" | grep -oE '"key":"w[a-f0-9]{20}","name":"Pat Pen","title":"Pat 5"' | cut -d'"' -f4)"
get friend-list "$JL";                                  check "Another friend is told nothing of it" '! echo "$RES" | grep -q "Portrait"'
get friend-list "$JX";                                  want "A visitor is told nothing at all" 401 '"error":"signed-out"'
check "A wish shows nothing to anyone and makes no timeline" '! grep -q "Portrait" "$SHELF/index.json" && [ "$(LINES)" = "9" ] && ! grep -q dpat5 "$SHELF/index.json"'
ask friend-yes "{\"key\":\"$KEY\",\"make\":\"Portraits\"}" "$JP"; want "A friend cannot make the timeline themselves" 401 '"error":"signed-out"'
ask friend-yes "{\"key\":\"$KEY\",\"make\":\"Portraits\"}" "$JX"; want "A visitor cannot either" 401 '"error":"signed-out"'
ask line-make '{"name":"Portrait Gallery"}' "$JP";      want "and a friend still cannot make one the plain way" 401 '"error":"signed-out"'
ask friend-yes "{\"key\":\"$KEY\",\"make\":\"x\"}" "$JA"; want "A one-letter name is refused even from AJ" 400 '"error":"name"'
check "and nothing was made or shown by that" '[ "$(LINES)" = "9" ] && ! grep -q dpat5 "$SHELF/index.json"'
ask friend-yes "{\"key\":\"$KEY\",\"make\":\"Portraits\"}" "$JA"; want "AJ makes it, under the name as she corrected it" 200 '"name":"Portraits","by":"Pat Pen"'
PL="$(LINEBY Portraits)"; PLID="${PL%%:*}"
check "The new timeline says who suggested it, in the list any browser reads" '[ "${PL#*:}" = "Pat Pen" ] && [ "$(LINES)" = "10" ]'
check "The drawing is on it, with the friend's sketchbook name" '[ "$(ONOF dpat5)" = "'"$PLID"':{\"timeline\":false,\"feed\":false}:Pat Pen" ]'
get friend-list "$JP";                                  want "Pat is told which timeline it is on" 200 "\"dpat5\":\"$PLID\""
get friend-list "$JA";                                  check "It no longer waits" '! echo "$RES" | grep -q "Pat 5"'
pk friend-ask "$HERE/pat6.gz" "$JP"; ask friend-wish '{"id":"dpat6","name":"Landscapes"}' "$JP"
get friend-list "$JA"; KEY="$(echo "$RES" | grep -oE '"key":"w[a-f0-9]{20}","name":"Pat Pen","title":"Pat 6"' | cut -d'"' -f4)"
ask friend-yes "{\"key\":\"$KEY\",\"make\":\"Landscapes\"}" "$JA"; want "With ten timelines an eleventh cannot be made this way either" 409 '"error":"lines-full"'
check "and nothing was made or shown by that" '[ "$(LINES)" = "10" ] && ! grep -q dpat6 "$SHELF/index.json" && ! grep -q Landscapes "$SHELF/index.json"'
ask friend-yes "{\"key\":\"$KEY\",\"line\":\"$PLID\"}" "$JA"; want "AJ puts it on a timeline that exists instead" 200 '"id":"dpat6"'
pk friend-ask "$HERE/pat7.gz" "$JP"; ask friend-wish '{"id":"dpat7","line":"community"}' "$JP"
get friend-list "$JA"; KEY="$(echo "$RES" | grep -oE '"key":"w[a-f0-9]{20}","name":"Pat Pen","title":"Pat 7"' | cut -d'"' -f4)"
ask line-drop '{"id":"'"$(LINEBY 'Line 10' | cut -d: -f1)"'"}' "$JA"
ask friend-yes "{\"key\":\"$KEY\",\"make\":\"Sneaky\"}" "$JA"; want "No timeline is made where the friend suggested none" 400 '"error":"wish"'
ask friend-wish '{"id":"dpat7"}' "$JP";                 want "Pat takes the wish off" 200 '"wishes":{}'
ask friend-yes "{\"key\":\"$KEY\",\"make\":\"Sneaky\"}" "$JA"; want "and still none is made" 400 '"error":"wish"'
ask friend-no "{\"key\":\"$KEY\"}" "$JA"
ask line-name "{\"id\":\"$PLID\",\"name\":\"Faces\"}" "$JA"; want "AJ names the suggested timeline again" 200 '"name":"Faces","by":"Pat Pen"'
check "and it still says who suggested it" '[ "$(LINEBY Faces)" = "'"$PLID"':Pat Pen" ]'
ask line-name "{\"id\":\"$PLID\",\"name\":\"Faces\",\"by\":\"\"}" "$JP"; want "A friend cannot take the note off" 401 '"error":"signed-out"'
L4="$(LINEBY 'Line 4' | cut -d: -f1)"
ask line-name "{\"id\":\"$L4\",\"name\":\"Line 4\",\"by\":\"Pat Pen\"}" "$JA"; want "Nothing but a yes to a suggestion can put a name on a timeline" 200 '"ok":true'
check "so that one has none" '[ "$(LINEBY "Line 4")" = "'"$L4"':" ]'
ask line-name "{\"id\":\"$PLID\",\"name\":\"Faces\",\"by\":\"\"}" "$JA"; want "AJ takes the note off" 200 '"ok":true'
check "and it is off, with the timeline and its drawings as they were" '[ "$(LINEBY Faces)" = "'"$PLID"':" ] && [ "$(ONOF dpat5)" = "'"$PLID"':{\"timeline\":false,\"feed\":false}:Pat Pen" ]'
ask friend-take '{"id":"dpat5"}' "$JP"; ask friend-take '{"id":"dpat6"}' "$JP"
want "Pat takes both down again" 200 '"shown":["dpat2"]'
ask line-drop "{\"id\":\"$PLID\"}" "$JA";               want "Empty now, the timeline can be dropped like any AJ made" 200 '"ok":true'
ask line-make '{"name":"Line 10"}' "$JA"

echo "-- AJ sees the sketchbook login names, and can set a new password for one"
get locker-names "$JX";                                 want "A visitor is told no names" 401 '"error":"signed-out"'
get locker-names "$JP";                                 want "A friend is told no names" 401 '"error":"signed-out"'
get locker-names "$JA";                                 want "AJ is told the names" 200 '"name":"Pat Pen"'
check "with how many drawings each has, and never a password, scrambled or not" 'echo "$RES" | grep -qE "\"name\":\"Pat Pen\",\"made\":[0-9]+,\"drawings\":2" && ! echo "$RES" | grep -qiE "hash|\\\$2y|password"'
ask locker-reset "{\"name\":\"Pat Pen\",\"password\":\"$NEWPW\"}" "$JX"; want "A visitor cannot set a new password" 401 '"error":"signed-out"'
ask locker-reset "{\"name\":\"Pat Pen\",\"password\":\"$NEWPW\"}" "$JP"; want "A friend cannot set a new password, even their own, this way" 401 '"error":"signed-out"'
ask locker-reset "{\"name\":\"Nobody Here\",\"password\":\"$NEWPW\"}" "$JA"; want "A name that does not exist is refused" 404 '"error":"gone"'
ask locker-reset '{"name":"Pat Pen","password":"short"}' "$JA";            want "A short password is refused" 400 '"error":"length"'
ask locker-reset '{"name":"Robin Red","password":"robin red"}' "$JA";      want "The name as the password is refused" 400 '"error":"same"'
ask locker-reset "{\"name\":\"Pat Pen\",\"password\":\"$NEWPW\"}" "$JA";   want "AJ sets a new password for Pat" 200 '"name":"Pat Pen"'
check "AJ's list marks it" 'echo "$RES" | grep -qE "\"name\":\"Pat Pen\"[^}]*\"reset\":[1-9]"'
check "The new password is kept scrambled, not as typed" '! grep -rqF -- "$NEWPW" "$PRIV"'
get locker "$JP";                                       want "Pat's devices are signed out" 200 '"signedIn":false'
ask locker-in "{\"name\":\"Pat Pen\",\"password\":\"$PW\"}" "$JP";         want "The old password no longer works" 401 '"error":"wrong"'
ask locker-in "{\"name\":\"Pat Pen\",\"password\":\"$NEWPW\"}" "$JP";      want "The new one does, and Pat is told AJ set it" 200 '"reset":'
get locker "$JP";                                       want "The note stays until Pat has seen it" 200 '"reset":'
get locker-list "$JP";                                  want "Pat's drawings are all still there" 200 '"id":"dpat3"'
ask locker-seen '{}' "$JX";                             want "A visitor has nothing to see" 401 '"error":"signed-out"'
ask locker-seen '{}' "$JP";                             want "Pat says: seen" 200 '"signedIn":true'
check "and the note is gone" '! echo "$RES" | grep -q "\"reset\""'
get locker "$JA";                                       check "AJ's own sign-in never carries such a note" '! echo "$RES" | grep -q "\"reset\""'
ask locker-take '{"id":"done1"}' "$JA"
check "Taking a drawing out for good takes its small picture too" '[ ! -e "$PRIV/locker-book-aj-0/done1.pic.php" ] && [ ! -e "$PRIV/locker-book-aj-0/done1.php" ]'
ask locker-out '{}' "$JP"

echo "== a step at a time: the new steps of a drawing (locker-add, the switch stepsend; made-up test drawings)"
# AJ's own sign-in is her sketchbook (aj). Pat signs in again to be "somebody else".
ask locker-in "{\"name\":\"Pat Pen\",\"password\":\"$NEWPW\"}" "$JP"
AJB="$PRIV/locker-book-aj-0"
sdoc='{"app":"qriousart","v":1,"id":"dstep1","title":"Steps","w":800,"h":600,"paper":"white","created":1,"updated":1000,"nextLayer":2,"names":{},"log":[{"k":"s","tool":"pencil","t":10,"p":[1,2,3,0,0]},{"k":"s","tool":"pencil","t":20,"p":[4,5,6,0,0]}]}'
add() { # $1 the piece (text), $2 cookie jar, [$3 extra header]
  local out; printf '%s' "$1" > "$HERE/add.json"
  out="$(curl -sS -X POST "$B?a=locker-add" -H 'Content-Type: application/json' -H "${3:-X-QriousArt: 1}" -b "$2" -c "$2" --data-binary "@$HERE/add.json" -w '\n%{http_code}')"
  CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"
}
P1='{"id":"dstep1","updated":2000,"parts":[{"lv":0,"from":2,"prev":20,"ops":[{"k":"s","tool":"ink","t":30,"p":[7,8,9,0,0]},{"k":"undo","t":40}]}]}'
get locker-add "$JA";                                   want "New steps are never taken at a plain address" 404 '"error":"unknown"'
add "$P1" "$JN";                                        want "A visitor cannot add steps" 401 '"error":"signed-out"'
add "$P1" "$JA";                                        want "Steps for a drawing that is not in the locker are refused" 404 '"error":"gone"'
put "$sdoc" "$JA";                                      want "The drawing goes up whole the first time" 200 '"id":"dstep1"'
add '{"id":"dstep1","parts":[]}' "$JA";                 want "Asked with no steps, the server says where its copy ends" 200 '"ok":true,"n":[2],"last":[20],"extra":0'
check "and nothing was written for that" '[ ! -e "$AJB/dstep1.steps.php" ]'
add "$P1" "$JA" "X-Nothing: 1";                         want "Steps sent without the site's own header are refused" 403 'forbidden'
out="$(curl -sS -X POST "$B?a=locker-add" -H 'Content-Type: application/json' -H 'X-QriousArt: 1' -H 'Origin: https://elsewhere.example' -b "$JA" --data "$P1" -w '\n%{http_code}')"
CODE="${out##*$'\n'}"; RES="${out%$'\n'*}";            want "Steps sent from another website are refused" 403 'forbidden'
add "$P1" "$JP";                                        want "Somebody else's sign-in cannot add to AJ's drawing (it is found from the sign-in)" 404 '"error":"gone"'
check "Nothing was kept by any of those" '[ ! -e "$AJB/dstep1.steps.php" ] && [ -z "$(find "$PRIV" -name "dstep1.steps.php")" ]'
add '{"id":"dstep1","updated":2000,"parts":[{"lv":0,"from":3,"prev":20,"ops":[{"k":"s","t":30,"p":[]}]}]}' "$JA";  want "Steps that start in the wrong place are not taken" 409 '"error":"whole","n":[2],"last":[20]'
add '{"id":"dstep1","updated":2000,"parts":[{"lv":0,"from":2,"prev":19,"ops":[{"k":"s","t":30,"p":[]}]}]}' "$JA";  want "Steps made after a different step are not taken" 409 '"error":"whole"'
add '{"id":"dstep1","updated":2000,"parts":[{"lv":1,"from":0,"prev":0,"ops":[{"k":"s","t":30,"p":[]}]}]}' "$JA";   want "Steps for a level the drawing does not have are not taken" 409 '"error":"whole"'
add '{"id":"dstep1","updated":2000,"parts":[{"lv":0,"from":2,"prev":20,"ops":["x"]}]}' "$JA";                       want "A step that is not a step is refused" 400 '"error":"steps"'
add '{"id":"dstep1","updated":2000,"parts":[{"lv":0,"from":2,"prev":20,"ops":[{"t":30}]}]}' "$JA";                  want "A step with no kind is refused" 400 '"error":"steps"'
add '{"id":"dstep1","updated":2000,"parts":[{"lv":0,"from":2,"prev":20,"ops":[],"log":[]}]}' "$JA";                 want "A piece with anything else in it is refused" 400 '"error":"steps"'
add '{"id":"dstep1","updated":2000,"voice":"x","parts":[]}' "$JA";                                                  want "A piece carrying anything but steps is refused" 400 '"error":"steps"'
add '{"id":"dstep1","updated":2000,"parts":[{"lv":0,"from":2,"prev":20,"ops":[]}]}' "$JA";                          want "A piece with nothing in it is refused" 400 '"error":"steps"'
long="$(head -c 2100 /dev/zero | tr '\0' 'a')"
add "{\"id\":\"dstep1\",\"updated\":2000,\"parts\":[{\"lv\":0,\"from\":2,\"prev\":20,\"ops\":[{\"k\":\"s\",\"t\":30,\"note\":\"$long\"}]}]}" "$JA"; want "A step with long text tucked in (a photo or sound would be one) is refused" 400 '"error":"steps"'
add '{"id":"dstep1","updated":2000,"parts":[{"lv":0,"from":2,"prev":20,"ops":[],"head":{"app":"qriousart","id":"dstep1","w":800,"h":600,"frames":[1]}}]}' "$JA"; want "A head that would turn it into something else is refused" 400 '"error":"steps"'
add '{"id":"dstep1","updated":2000,"parts":[{"lv":0,"from":2,"prev":20,"ops":[],"head":{"app":"qriousart","id":"other","w":800,"h":600}}]}' "$JA";   want "A head for another drawing is refused" 400 '"error":"steps"'
add '{"id":"dstep1","updated":2000,"parts":[{"lv":0,"from":2,"prev":20,"ops":[],"head":{"app":"qriousart","id":"dstep1","w":800,"h":600,"log":[]}}]}' "$JA"; want "A head that carries steps is refused" 400 '"error":"steps"'
add '{"id":"dstep1","updated":2000,"parts":[{"lv":0,"from":2,"prev":20,"ops":[],"head":{"app":"qriousart","id":"dstep1","w":800,"h":600,"deeper":{"box":[1,2,3]}}}]}' "$JA"; want "A head that adds a level is not taken (the whole drawing must come)" 409 '"error":"whole"'
printf '{"id":"dstep1","updated":2000,\n"parts":[{"lv":0,"from":2,"prev":20,"ops":[{"k":"s","t":30,"p":[]}]}]}' > "$HERE/add.json"
out="$(curl -sS -X POST "$B?a=locker-add" -H 'Content-Type: application/json' -H 'X-QriousArt: 1' -b "$JA" --data-binary "@$HERE/add.json" -w '\n%{http_code}')"
CODE="${out##*$'\n'}"; RES="${out%$'\n'*}";            want "A piece on more than one line is refused" 400 '"error":"steps"'
head -c 2200000 /dev/zero | tr '\0' ' ' > "$HERE/add.json"
out="$(curl -sS -X POST "$B?a=locker-add" -H 'Content-Type: application/json' -H 'X-QriousArt: 1' -b "$JA" --data-binary "@$HERE/add.json" -w '\n%{http_code}')"
CODE="${out##*$'\n'}"; RES="${out%$'\n'*}";            want "A piece over 2 MB is refused" 413 '"error":"big","max":2097152'
check "After every refusal the drawing is as it was, and no steps are kept" '[ ! -e "$AJB/dstep1.steps.php" ] && tail -n +2 "$AJB/dstep1.php" | cmp -s - "$HERE/put.json"'
add "$P1" "$JA";                                        want "Steps that join on exactly are taken" 200 '"ok":true,"n":[4],"last":[40],"extra":'
check "They are added to a file beside the drawing, one piece to a line, as sent" '[ "$(tail -n +2 "$AJB/dstep1.steps.php")" = "$P1" ]'
check "That file shows nothing if it is ever asked for" 'head -1 "$AJB/dstep1.steps.php" | grep -q "http_response_code(404); exit; __halt_compiler();"'
check "The whole copy was not rewritten" 'tail -n +2 "$AJB/dstep1.php" | cmp -s - "$HERE/put.json"'
add "$P1" "$JA";                                        want "The same steps sent twice are not taken twice" 409 '"error":"whole","n":[4],"last":[40]'
get locker-list "$JA";                                  want "The list shows the new count and time" 200 '"id":"dstep1","title":"Steps","updated":2000,"strokes":3'
P2='{"id":"dstep1","updated":3000,"parts":[{"lv":0,"from":4,"prev":40,"ops":[{"k":"s","tool":"pencil","t":50,"p":[1.5,-2,0.25,0,0]}],"head":{"app":"qriousart","v":1,"id":"dstep1","title":"Steps, renamed","w":800,"h":600,"paper":"white","created":1,"nextLayer":3,"names":{"2":"Sky"}}}]}'
add "$P2" "$JA";                                        want "More steps, with a new name and layer names, are taken" 200 '"ok":true,"n":[5],"last":[50]'
get locker-list "$JA";                                  want "The list shows the new name" 200 '"title":"Steps, renamed","updated":3000,"strokes":4'
back '{"id":"dstep1"}' "$JA";                           want "Handed back, the drawing is whole" 200 '"ok":true,"doc":{"app":"qriousart"'
wantdoc='{"app":"qriousart","v":1,"id":"dstep1","title":"Steps, renamed","w":800,"h":600,"paper":"white","created":1,"updated":3000,"nextLayer":3,"names":{"2":"Sky"},"log":[{"k":"s","tool":"pencil","t":10,"p":[1,2,3,0,0]},{"k":"s","tool":"pencil","t":20,"p":[4,5,6,0,0]},{"k":"s","tool":"ink","t":30,"p":[7,8,9,0,0]},{"k":"undo","t":40},{"k":"s","tool":"pencil","t":50,"p":[1.5,-2,0.25,0,0]}]}'
check "with every step in order and the new name, exactly" '[ "$(cat "$HERE/back.json")" = "{\"ok\":true,\"doc\":$wantdoc}" ]'
back '{"id":"dstep1"}' "$JP";                           want "Somebody else is still handed nothing" 404 '"error":"gone"'
# An empty {} must stay {} and an empty [] stay [].
put '{"app":"qriousart","v":1,"id":"dstep2","title":"Braces","w":800,"h":600,"created":1,"updated":10,"names":{},"locks":[],"log":[{"k":"s","t":1,"p":[]}]}' "$JA"
add '{"id":"dstep2","updated":20,"parts":[{"lv":0,"from":1,"prev":1,"ops":[{"k":"s","t":2,"p":[],"o":{}}]}]}' "$JA"
back '{"id":"dstep2"}' "$JA"
check "An empty {} stays {} and an empty [] stays [] when steps are joined" '[ "$(cat "$HERE/back.json")" = "{\"ok\":true,\"doc\":{\"app\":\"qriousart\",\"v\":1,\"id\":\"dstep2\",\"title\":\"Braces\",\"w\":800,\"h\":600,\"created\":1,\"updated\":20,\"names\":{},\"locks\":[],\"log\":[{\"k\":\"s\",\"t\":1,\"p\":[]},{\"k\":\"s\",\"t\":2,\"p\":[],\"o\":{}}]}}" ]'
# Zoom levels: steps on a deeper level, and its own head.
put '{"app":"qriousart","v":1,"id":"dstep3","title":"Deep","w":800,"h":600,"paper":"white","created":1,"updated":10,"log":[{"k":"s","t":1,"p":[]}],"deeper":{"box":[100,100,200],"doc":{"app":"qriousart","v":1,"id":"dstep3","w":800,"h":600,"paper":"white","log":[]}}}' "$JA"
add '{"id":"dstep3","parts":[]}' "$JA";                 want "A drawing with a zoom level: the server says where each level ends" 200 '"n":[1,0],"last":[1,0]'
add '{"id":"dstep3","updated":30,"parts":[{"lv":0,"from":1,"prev":1,"ops":[{"k":"s","t":5,"p":[]}]},{"lv":1,"from":0,"prev":0,"ops":[{"k":"s","t":7,"p":[]},{"k":"s","t":9,"p":[]}]}]}' "$JA"; want "Steps for two levels at once are taken" 200 '"n":[2,2],"last":[5,9]'
add '{"id":"dstep3","updated":40,"parts":[{"lv":0,"from":2,"prev":5,"ops":[],"head":{"app":"qriousart","v":1,"id":"dstep3","title":"Deep","w":800,"h":600,"paper":"white","created":1,"deeper":{"box":[120,100,200]}}}]}' "$JA"; want "A zoom box that moved is taken" 200 '"n":[2,2]'
back '{"id":"dstep3"}' "$JA"
check "Handed back: both levels whole, the box moved, the deeper level still in its place" '[ "$(cat "$HERE/back.json")" = "{\"ok\":true,\"doc\":{\"app\":\"qriousart\",\"v\":1,\"id\":\"dstep3\",\"title\":\"Deep\",\"w\":800,\"h\":600,\"paper\":\"white\",\"created\":1,\"updated\":40,\"log\":[{\"k\":\"s\",\"t\":1,\"p\":[]},{\"k\":\"s\",\"t\":5,\"p\":[]}],\"deeper\":{\"box\":[120,100,200],\"doc\":{\"app\":\"qriousart\",\"v\":1,\"id\":\"dstep3\",\"w\":800,\"h\":600,\"paper\":\"white\",\"log\":[{\"k\":\"s\",\"t\":7,\"p\":[]},{\"k\":\"s\",\"t\":9,\"p\":[]}],\"updated\":30}}}}" ]'
# A whole copy lets go of the steps added before it, and new steps join on to it.
put "$wantdoc" "$JA";                                   want "A whole copy still goes up as before" 200 '"id":"dstep1"'
check "and the steps added before it are let go" '[ ! -e "$AJB/dstep1.steps.php" ]'
add '{"id":"dstep1","parts":[]}' "$JA";                 want "New steps now join on to the whole copy" 200 '"n":[5],"last":[50],"extra":0'
add "$P1" "$JA";                                        want "Old steps sent late are not taken" 409 '"error":"whole"'
# A drawing kept before this was built has no ends noted: only a whole copy is taken for it.
php -r '$f = $argv[1]; $t = file_get_contents($f); $at = strpos($t, "\n"); $d = json_decode(substr($t, $at + 1), true); unset($d["dstep2"]["n"], $d["dstep2"]["last"]); file_put_contents($f, substr($t, 0, $at + 1) . json_encode($d));' "$AJB/index.php"
add '{"id":"dstep2","updated":30,"parts":[{"lv":0,"from":2,"prev":2,"ops":[{"k":"s","t":3,"p":[]}]}]}' "$JA"; want "A drawing kept before this was built takes a whole copy first" 409 '"error":"whole"'
# Taking a drawing out for good takes its added steps too.
add '{"id":"dstep3","updated":50,"parts":[{"lv":0,"from":2,"prev":5,"ops":[{"k":"s","t":11,"p":[]}]}]}' "$JA"
check "(steps are waiting beside dstep3)" '[ -f "$AJB/dstep3.steps.php" ]'
ask locker-take '{"id":"dstep3"}' "$JA"
check "Taking a drawing out for good takes its added steps too" '[ ! -e "$AJB/dstep3.steps.php" ] && [ ! -e "$AJB/dstep3.php" ]'
add '{"id":"dstep3","updated":60,"parts":[{"lv":0,"from":3,"prev":11,"ops":[{"k":"s","t":12,"p":[]}]}]}' "$JA"; want "and steps for it are then refused" 404 '"error":"gone"'
# The drawing, steps and all, stays inside the limit it always had.
php -r '$f = $argv[1]; $t = file_get_contents($f); $at = strpos($t, "\n"); $d = json_decode(substr($t, $at + 1), true); $d["dstep1"]["bytes"] = 41943040 - 50; file_put_contents($f, substr($t, 0, $at + 1) . json_encode($d));' "$AJB/index.php"
add '{"id":"dstep1","updated":4000,"parts":[{"lv":0,"from":5,"prev":50,"ops":[{"k":"s","t":60,"p":[1,2,3,4,5,6,7,8,9,10]}]}]}' "$JA"; want "Steps that would take a drawing past its limit are refused" 413 '"error":"big"'
check "and nothing was added" '[ ! -e "$AJB/dstep1.steps.php" ]'
# Thirty pieces sent at the same moment: every one is answered, none is lost, none is doubled.
put "$sdoc" "$JA"
for i in $(seq 1 30); do
  ( curl -sS -o "$HERE/par-$i.txt" -X POST "$B?a=locker-add" -H 'Content-Type: application/json' -H 'X-QriousArt: 1' -b "$JA" --data-binary '{"id":"dstep1","updated":5000,"parts":[{"lv":0,"from":2,"prev":20,"ops":[{"k":"s","t":'"$((100 + i))"',"p":[]}]}]}' ) &
done
wait
okn="$(grep -l '"ok":true' "$HERE"/par-*.txt | wc -l | tr -d ' ')"; wh="$(grep -l '"error":"whole"' "$HERE"/par-*.txt | wc -l | tr -d ' ')"
check "Thirty pieces for the same place at the same moment: exactly one is taken, the rest are told to look again ($okn taken, $wh told)" '[ "$okn" = "1" ] && [ "$wh" = "29" ]'
check "and exactly one line was added" '[ "$(tail -n +2 "$AJB/dstep1.steps.php" | wc -l | tr -d " ")" = "1" ]'
ask locker-take '{"id":"dstep1"}' "$JA"; ask locker-take '{"id":"dstep2"}' "$JA"
ask locker-out '{}' "$JP"

echo "== AJ's own sign-in still works as before"
get state "$JA";                                        want "AJ's sign-in is still signed in" 200 '"ready":true,"signedIn":true'
ask hide '{"kind":"art","file":"test-piece.json"}' "$JA"; want "Hide still works for AJ" 200 '"art":["test-piece.json"]'
ask show '{"kind":"art","file":"test-piece.json"}' "$JA"; want "Show again still works for AJ" 200 '"art":[]'
echo "== share this replay (26 Dec 2026, the switch share): one drawing on show, to anyone, and nothing else"
shr() { local out; out="$(curl -sS "$B?a=share$1" -w '\n%{http_code}')"; CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"; }
shno() { shr "$1"; want "$2" 404 'This drawing is no longer on show'; check "  and nothing of it is told" '! echo "$RES" | grep -qE "shelf_|location.replace|Secret|Sam"'; }
SHQ='Fox "<script>x</script>" & owl'
post "$(doc dshare 'Secret old name' 5)" "timeline" "$JA"; want "AJ puts a drawing on show to share" 200 '"id":"dshare"'
shr '&d=dshare';                                          want "Anyone may open its share page, with no sign-in" 200 'og:title" content="Secret old name, by AJ"'
SITE_AT="$(node tools/address.js --print)"   # the one setting, tools/site.json
check "Before it has a picture, the site's own picture stands in" 'echo "$RES" | grep -qF "$SITE_AT/img/share.jpg"'
pic dshare big "$HERE/big.jpg" "$JA";                     want "Its picture goes up" 200 '"ok":true'
shr '&d=dshare';                                          want "The share page then names the drawing's own picture" 200 "og:image\" content=\"$SITE_AT/shelf/art/shelf_dshare_"
check "  with its true size" 'echo "$RES" | grep -qF "image:width\" content=\"800\"" && echo "$RES" | grep -qF "image:height\" content=\"600\""'
check "  and goes on to the replay" 'echo "$RES" | grep -qF "href=\"/replay.html?art=shelf_dshare.json&amp;quick=1\""'
check "  as a page, and it sets no cookie" 'curl -sSD - -o /dev/null "$B?a=share&d=dshare" | tee "$HERE/shr.txt" | grep -qi "^content-type: text/html" && ! grep -qi "^set-cookie" "$HERE/shr.txt"'
check "  the site address is never taken from the question" '! curl -sS -H "Host: evil.example" "$B?a=share&d=dshare" | grep -q "evil.example"'
php -r '$f=$argv[1]; $j=json_decode(file_get_contents($f),true); foreach($j["art"] as &$p) if($p["file"]==="shelf_dshare.json"){$p["title"]=$argv[2];$p["by"]="Sam Sketch";} file_put_contents($f,json_encode($j));' "$SHELF/index.json" "$SHQ"
shr '&d=dshare';                                          want "A name with code in it is shown as plain letters" 200 'Fox &quot;&lt;script&gt;x&lt;/script&gt;&quot; &amp; owl, by Sam Sketch'
ask hide '{"kind":"art","file":"shelf_dshare.json"}' "$JA"; want "AJ hides it" 200 'shelf_dshare.json'
shno '&d=dshare' "A hidden drawing has no share page"
ask show '{"kind":"art","file":"shelf_dshare.json"}' "$JA"; want "AJ shows it again" 200 '"ok":true'
shr '&d=dshare';                                          want "Its share page is back" 200 'by Sam Sketch'
ask post-take '{"id":"dshare"}' "$JA";                    want "AJ takes it down" 200 '"ok":true'
shno '&d=dshare' "A drawing taken down has no share page"
shno '&d=dnever' "A drawing that was never on show has none"
shno '' "No name at all"
shno '&d=../index' "A badly shaped name"
shno '&d%5B%5D=dshare' "A list instead of a name"
mkdir -p "$PRIV/locker-book-x"; echo '{}' > "$PRIV/locker-book-x/dpriv.php"
shno '&d=dpriv' "A drawing only in a sketchbook"

ask signout '{}' "$JA";                                 want "AJ's sign-out still works" 200 '"signedIn":false'
ask signin "{\"password\":\"$AJPW\"}" "$JA";           want "AJ's sign-in still works" 200 '"signedIn":true'
get locker "$JV";                                       want "Signing in as AJ did not touch the sketchbook sign-in" 200 '"signedIn":true,"name":"Robin Red"'
ask setup "{\"password\":\"$AJPW\"}" "$JV";            want "AJ's password still cannot be chosen twice" 409 '"error":"ready"'

echo
echo "$pass passed, $fail failed."
rm -rf "$HERE" "$PRIV" "$SHELF/art" "$SHELF/retired"
rm -f "$PROJ/public/api/hidden.json" "$SHELF/index.json"
[ "$fail" -eq 0 ]
