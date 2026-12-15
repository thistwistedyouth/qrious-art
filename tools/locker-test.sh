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
ask invite "{\"word\":\"$INV1\"}" "$JA";               want "Signed in as AJ, the invite word is set" 200 '"open":true,"count":0'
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
check "The list keeps only the file name, the title, the date, where it shows, and since 15 Dec the strokes and size" 'php -r "\$j=json_decode(file_get_contents(\$argv[1]),true); \$k=array_keys(\$j[\"art\"][0]); sort(\$k); exit(array_keys(\$j)===[\"art\"] && \$k===[\"day\",\"file\",\"h\",\"on\",\"strokes\",\"title\",\"w\"] && array_keys(\$j[\"art\"][0][\"on\"])===[\"timeline\",\"feed\"] ? 0 : 1);" "$SHELF/index.json"'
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
check "There is still one public drawing" '[ "$(echo "$RES" | grep -o "\"id\"" | grep -c .)" = "1" ]'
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
rm -rf "$HERE" "$PRIV" "$SHELF/art" "$SHELF/retired"
rm -f "$PROJ/public/api/hidden.json" "$SHELF/index.json"
[ "$fail" -eq 0 ]
