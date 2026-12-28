#!/usr/bin/env bash
# THE MAIN SITE'S FREE ACCOUNTS (the run accounts, the main site's leg 3; docs/ideas/mainsite.md, THE CONTRACT):
# every door and every refusal, asked straight of the server's program. WRITTEN BEFORE THE SERVER ANSWERED THEM.
# ON THIS COMPUTER ONLY. It never touches a live site. It needs nothing started first: it makes three copies of
# public/ in a scratch folder and starts PHP's own server for each:
#   FRONT (port 8785)  the copy the upload makes for the first address when the setting says "front" AND the switch
#                      `accounts` is on: the main site, where accounts live.
#   HOME  (port 8786)  the site where it lives (AJ's address): every acct question must be refused there.
#   OFF   (port 8787)  the first address's copy with the switch `accounts` OFF: as it is live today, "moved".
# MADE-UP PEOPLE ONLY: the addresses end .example (a name nobody can own), the passwords are made by chance on each
# run, held in memory and never printed or kept. NO LETTER IS EVER SENT: on PHP's own server the program writes each
# one into a folder (qriousart-main-private/acct-post/), and this test reads the codes from there.
# Each line it prints is PASS or FAIL.   Run:  bash tools/accounts-test.sh
set -u
cd "$(dirname "$0")/.."
PROJ="$(pwd)"
W="$(mktemp -d)"
PF=8785; PH=8786; PO=8787
F="http://127.0.0.1:$PF/api/aj.php"; H="http://127.0.0.1:$PH/api/aj.php"; O="http://127.0.0.1:$PO/api/aj.php"
MP="$W/front/qriousart-main-private"; OLDP="$W/front/qriousart-private"
pids=""
tidy() { for p in $pids; do kill "$p" 2>/dev/null; done; rm -rf "$W"; }
trap tidy EXIT

copy() { # $1 name: a copy of public/ with nothing a test left behind in it
  mkdir -p "$W/$1" && cp -a public "$W/$1/public" && rm -rf "$W/$1/public/api/private" "$W/$1/public/api/main-private" "$W/$1/public/api/hidden.json" "$W/$1/public/shelf/art" "$W/$1/public/shelf/retired" "$W/$1/public/shelf/index.json"
}
copy front; copy home; copy off
# The switch `accounts`, on, in the FRONT copy only: tools/address.js gives the program the state "front" only then.
sed -i -E 's/^    accounts: (true|false),/    accounts: true,/' "$W/front/public/js/core.js"
# QA_PAYING=1 bash tools/accounts-test.sh: the same round with the switch `paying` on in the main site's copy (the run
# paying). Every answer a free account gets must be the same with memberships switched on as with them off. No key
# file is made, so paying itself is shut.
[ -n "${QA_PAYING:-}" ] && sed -i -E 's/^    paying: (true|false),/    paying: true,/' "$W/front/public/js/core.js"
node tools/address.js --stamp "$W/front/public" --as "http://127.0.0.1:$PF" --mode front --to "http://127.0.0.1:$PH" >/dev/null || { echo "The front copy could not be stamped."; exit 1; }
node tools/address.js --stamp "$W/home/public" --as "http://127.0.0.1:$PH" --main "http://127.0.0.1:$PF" >/dev/null || { echo "The home copy could not be stamped."; exit 1; }
sed -i -E 's/^    accounts: (true|false),/    accounts: false,/' "$W/off/public/js/core.js"
node tools/address.js --stamp "$W/off/public" --as "http://127.0.0.1:$PF" --mode front --to "http://127.0.0.1:$PH" >/dev/null || { echo "The off copy could not be stamped."; exit 1; }

# THE OLD PRIVATE FOLDER at the first address, as the pause left it: a made-up AJ and a made-up friend, Robin, with
# passwords this test knows. The main site must never open it: not to sign anyone in, not to read, not to change.
OLDAJ="t-$(openssl rand -hex 9)"; OLDPW="t-$(openssl rand -hex 9)"
mkdir -p "$OLDP/locker-book-robin-1700000000"
php -r '$g="<?php http_response_code(404); exit; ?>\n"; $d=$argv[1];
  file_put_contents("$d/password.php", $g.json_encode(["hash"=>password_hash($argv[2], PASSWORD_DEFAULT),"set"=>1700000000]));
  file_put_contents("$d/lockers.php", $g.json_encode(["robin"=>["name"=>"Robin","hash"=>password_hash($argv[3], PASSWORD_DEFAULT),"made"=>1700000000]]));
  file_put_contents("$d/locker-book-robin-1700000000/index.php", $g.json_encode(["dold1"=>["title"=>"Old","bytes"=>200,"sent"=>1,"updated"=>1,"strokes"=>1]]));
  file_put_contents("$d/locker-book-robin-1700000000/dold1.php", "<?php http_response_code(404); exit; __halt_compiler(); ?>\n".json_encode(["app"=>"qriousart","v"=>1,"id"=>"dold1","title"=>"Old","w"=>1600,"h"=>1200,"log"=>[["k"=>"s","t"=>0,"p"=>[]]]]));' "$OLDP" "$OLDAJ" "$OLDPW"
oldsum() { (cd "$OLDP" && find . -type f -exec sha256sum {} + | sort | sha256sum | cut -c1-64; find . | sort | sha256sum | cut -c1-64) | tr '\n' ' '; }
OLD0="$(oldsum)"

serve() { php -d memory_limit=1024M -S "127.0.0.1:$1" -t "$W/$2/public" >/dev/null 2>&1 & pids="$pids $!"; }
serve $PF front; serve $PH home; serve $PO off
for i in $(seq 1 60); do curl -sS --max-time 2 "$O?a=ping" 2>/dev/null | grep -q qriousart && curl -sS --max-time 2 "$H?a=ping" 2>/dev/null | grep -q qriousart && curl -sS --max-time 2 "$F?a=ping" 2>/dev/null | grep -q qriousart && break; sleep 0.2; done

pass=0; fail=0; RES=""; CODE=""; B="$F"
ask() { # $1 action, $2 json body, $3 cookie jar, [$4 extra header]
  local out
  out="$(curl -sS -X POST "$B?a=$1" -H 'Content-Type: application/json' -H "${4:-X-QriousArt: 1}" -b "$3" -c "$3" --data "$2" -w '\n%{http_code}')"
  CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"
}
get() { local out; out="$(curl -sS "$B?a=$1" -b "$2" -c "$2" -w '\n%{http_code}')"; CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"; }
want() { # $1 what, $2 code wanted, $3 text the answer must hold
  if [ "$CODE" = "$2" ] && echo "$RES" | grep -qF -- "$3"; then echo "PASS  $1  ($CODE ${RES:0:300})"; pass=$((pass+1));
  else echo "FAIL  $1  wanted $2 with $3, got $CODE ${RES:0:400}"; fail=$((fail+1)); fi
}
check() { if eval "$2"; then echo "PASS  $1"; pass=$((pass+1)); else echo "FAIL  $1"; fail=$((fail+1)); fi; }
# What a private file holds, as JSON (its first line shows nothing and is skipped).
held() { [ -f "$MP/$1.php" ] && tail -n +2 "$MP/$1.php" || echo 'null'; }
# The newest letter written for an address, and the code of six numbers in it.
letter() { grep -lx "To: $1" "$MP"/acct-post/*.txt 2>/dev/null | sort | tail -1; }
letters() { grep -lx "To: $1" "$MP"/acct-post/*.txt 2>/dev/null | wc -l | tr -d ' '; }
code_of() { local f; f="$(letter "$1")"; [ -n "$f" ] && grep -oE '^ +[0-9]{6}$' "$f" | tr -d ' ' | tail -1; }
subject() { local f; f="$(letter "$1")"; [ -n "$f" ] && sed -n 's/^Subject: //p' "$f" | head -1; }
rest() { rm -f "$MP/acct-tries.php" "$MP/acct-sent.php"; }   # the limits start again (the test's own doing, between parts)
wrongcode() { [ "$1" = "000000" ] && echo 111111 || echo 000000; }
join() { # $1 address, $2 password, $3 jar, [$4 more json fields]
  ask acct-join "{\"email\":\"$1\",\"password\":\"$2\",\"adult\":true,\"terms\":true${4:+,$4}}" "$3"
}
doc() { # $1 id, $2 title, $3 updated
  printf '{"app":"qriousart","v":1,"id":"%s","title":"%s","w":1600,"h":1200,"created":1,"updated":%s,"log":[{"k":"s","tool":"pencil","t":0,"p":[10,10,128,0,0]},{"k":"undo","t":5}],"stamps":{}}' "$1" "$2" "$3"
}
put() { # $1 the drawing (text), $2 cookie jar
  local out; printf '%s' "$1" > "$W/put.json"
  out="$(curl -sS -X POST "$B?a=locker-put" -H 'Content-Type: application/json' -H 'X-QriousArt: 1' -b "$2" -c "$2" --data-binary "@$W/put.json" -w '\n%{http_code}')"
  CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"
}
add() { # $1 the steps (one line), $2 cookie jar
  local out; printf '%s' "$1" > "$W/add.json"
  out="$(curl -sS -X POST "$B?a=locker-add" -H 'Content-Type: application/json' -H 'X-QriousArt: 1' -b "$2" -c "$2" --data-binary "@$W/add.json" -w '\n%{http_code}')"
  CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"
}

R="$(openssl rand -hex 4)"
PAT="pat-$R@qa-test.example"; SAM="Sam.$R+art@Qa-Test.Example"; SAMK="Sam.$R+art@qa-test.example"; LEE="lee-$R@qa-test.example"; NEW="pat-new-$R@qa-test.example"
PW1="t-$(openssl rand -hex 9)"; PW2="t-$(openssl rand -hex 9)"; PW3="t-$(openssl rand -hex 9)"; PWS="t-$(openssl rand -hex 9)"; BAD="nope-$(openssl rand -hex 5)"; PWX="t-$(openssl rand -hex 9)"
J1="$W/jar-pat.txt"; J2="$W/jar-pat-second.txt"; JS="$W/jar-sam.txt"; JV="$W/jar-visitor.txt"; JR="$W/jar-robot.txt"; JL="$W/jar-lee.txt"; JX="$W/jar-stranger.txt"

echo "== the three copies"
get ping "$JV";                                         want "The main site's program says the state front" 200 '"front":true'
B="$O"; get ping "$JV";                                 want "With the switch accounts off, the first address's program says moved, as today" 200 '"moved":"http://127.0.0.1:8786"'
check "And it does not say front" '! echo "$RES" | grep -q front'
get acct "$JV";                                         want "With the switch off, an account question is refused as moved" 410 '"error":"moved"'
ask acct-join "{\"email\":\"$PAT\",\"password\":\"$PW1\",\"adult\":true,\"terms\":true}" "$JV"; want "With the switch off, a sign-up is refused as moved" 410 '"error":"moved"'
check "With the switch off, no private folder of the main site is made" '[ ! -e "$W/off/qriousart-main-private" ] && [ ! -e "$W/off/public/api/main-private" ]'
B="$H"; get acct "$JV";                                 want "Where the site lives, an account question is refused" 404 '"error":"unknown"'
ask acct-join "{\"email\":\"$PAT\",\"password\":\"$PW1\",\"adult\":true,\"terms\":true}" "$JV"; want "Where the site lives, a sign-up is refused" 404 '"error":"unknown"'
ask acct-in "{\"email\":\"$PAT\",\"password\":\"$PW1\"}" "$JV"; want "Where the site lives, an account's sign-in is refused" 404 '"error":"unknown"'
ask acct-forgot "{\"email\":\"$PAT\"}" "$JV";           want "Where the site lives, getting back in is refused" 404 '"error":"unknown"'
get state "$JV";                                        want "Where the site lives, AJ's own questions still answer" 200 '"signedIn":false'
check "Where the site lives, no private folder of the main site is made, and no letter folder" '[ ! -e "$W/home/qriousart-main-private" ] && [ ! -e "$W/home/public/api/main-private" ] && ! find "$W/home" -name acct-post | grep -q .'
B="$F"

echo "== a visitor at the main site"
get acct "$JV";                                         want "A visitor is told: not signed in, sign-up open" 200 '"acct":{"signedIn":false,"open":true}'
check "A visitor is given no cookie" '! grep -q qa_ "$JV" 2>/dev/null'
check "A visitor is told nothing else (no count, no name, no address)" '[ "$RES" = "{\"ok\":true,\"acct\":{\"signedIn\":false,\"open\":true}}" ]'
get locker-list "$JV";                                  want "A visitor has no sketchbook to list" 401 '"error":"signed-out"'
put "$(doc dv1 Visitor 1000)" "$JV";                   want "A visitor cannot keep a drawing" 401 '"error":"signed-out"'
ask locker-get '{"id":"dold1"}' "$JV";                 want "A visitor cannot fetch a drawing" 401 '"error":"signed-out"'
for q in acct-out acct-name acct-pass acct-mail acct-mail-code acct-tell acct-close; do
  ask $q '{"name":"Blue Fox","password":"x","next":"y","email":"a@b.example","code":"123456","tell":true,"sure":"close"}' "$JV"
  [ "$q" = "acct-out" ] && want "A visitor signing out is told: not signed in" 200 '"signedIn":false' || want "A visitor cannot ask $q" 401 '"error":"signed-out"'
done
check "After all that, a visitor still has no cookie" '! grep -q qa_ "$JV" 2>/dev/null'

echo "== everything of AJ's is refused at the main site, and the old folder is never opened"
get state "$JV";                                        want "AJ's state is refused" 410 '"error":"moved"'
get locker "$JV";                                       want "The sketchbook login's state is refused" 410 '"error":"moved"'
get post-list "$JV";                                    want "What is on show is refused" 410 '"error":"moved"'
get friend-list "$JV";                                  want "The friends' list is refused" 410 '"error":"moved"'
get invite-list "$JV";                                  want "The invite words are refused" 410 '"error":"moved"'
get locker-names "$JV";                                 want "The sketchbook names are refused" 410 '"error":"moved"'
ask signin "{\"password\":\"$OLDAJ\"}" "$JV";          want "AJ's old password, the right one, opens nothing here" 410 '"error":"moved"'
ask setup "{\"password\":\"$OLDAJ\"}" "$JV";           want "AJ's password cannot be chosen here" 410 '"error":"moved"'
ask locker-in "{\"name\":\"Robin\",\"password\":\"$OLDPW\"}" "$JV"; want "An old friend's login, with the right password, opens nothing here" 410 '"error":"moved"'
ask locker-join "{\"invite\":\"maple otter brush 47\",\"name\":\"Wren\",\"password\":\"$PW1\"}" "$JV"; want "Nobody joins by an invite word here" 410 '"error":"moved"'
for q in signout hide show invite invite-make invite-cancel locker-out locker-seen locker-reset post-put post-pic post-mark post-line post-facts post-take line-make line-name line-drop friend-ask friend-wish friend-get friend-yes friend-no friend-take; do
  ask $q '{}' "$JV"; [ "$CODE" = "410" ] || { echo "FAIL  $q is not refused as moved ($CODE $RES)"; fail=$((fail+1)); }
done
check "Every other question of AJ's site is refused as moved (24 of them)" 'true'
out="$(curl -sS -o /dev/null -w '%{http_code} %{redirect_url}' "$F?a=share&d=dabc123")"
check "A share link is still forwarded to AJ's address" '[ "$out" = "302 http://127.0.0.1:8786/api/aj.php?a=share&d=dabc123" ]'
check "No cookie came of any of it" '! grep -q qa_ "$JV" 2>/dev/null'
check "The old private folder is as it was, byte for byte" '[ "$(oldsum)" = "$OLD0" ]'

echo "== only the site's own pages may ask"
ask acct-join "{\"email\":\"$PAT\",\"password\":\"$PW1\",\"adult\":true,\"terms\":true}" "$JV" "X-Nothing: 1"; want "A sign-up without the site's own header is refused" 403 'forbidden'
out="$(curl -sS -X POST "$F?a=acct-in" -H 'Content-Type: application/json' -H 'X-QriousArt: 1' -H 'Origin: https://elsewhere.example' --data '{}' -w '\n%{http_code}')"
CODE="${out##*$'\n'}"; RES="${out%$'\n'*}";            want "A question from another website is refused" 403 'forbidden'
out="$(curl -sS "$F?a=acct-join" -w '\n%{http_code}')"; CODE="${out##*$'\n'}"; RES="${out%$'\n'*}"; want "A sign-up is never taken at a plain address" 404 '"error":"unknown"'

echo "== signing up: what is refused before anything is kept or sent"
join "not-an-address" "$PW1" "$J1";                    want "An address with no @ is refused" 400 '"error":"email"'
join "a@b" "$PW1" "$J1";                               want "An address with no ending is refused" 400 '"error":"email"'
join "pat $R@qa-test.example" "$PW1" "$J1";            want "An address with a space in it is refused" 400 '"error":"email"'
ask acct-join "{\"email\":\"$PAT\\nBcc: other@qa-test.example\",\"password\":\"$PW1\",\"adult\":true,\"terms\":true}" "$J1"; want "An address with a line break in it is refused" 400 '"error":"email"'
ask acct-join "{\"email\":\"$PAT\\r\\nSubject: hello\",\"password\":\"$PW1\",\"adult\":true,\"terms\":true}" "$J1"; want "An address that tries to write its own subject is refused" 400 '"error":"email"'
join "$PAT,other@qa-test.example" "$PW1" "$J1";        want "Two addresses in one are refused" 400 '"error":"email"'
join "<$PAT>" "$PW1" "$J1";                            want "An address in brackets is refused" 400 '"error":"email"'
join "$(printf 'a%.0s' $(seq 1 200))@qa-test.example" "$PW1" "$J1"; want "A very long address is refused" 400 '"error":"email"'
ask acct-join "{\"email\":[\"$PAT\"],\"password\":\"$PW1\",\"adult\":true,\"terms\":true}" "$J1"; want "An address that is not words is refused" 400 '"error":"email"'
join "$PAT" "short" "$J1";                             want "A password under eight letters is refused" 400 '"error":"length"'
join "$PAT" "$PAT" "$J1";                              want "A password that is the address is refused" 400 '"error":"same"'
ask acct-join "{\"email\":\"$PAT\",\"password\":\"$PW1\",\"terms\":true}" "$J1"; want "Without the tick for 18 or over, it is refused" 400 '"error":"ticks"'
ask acct-join "{\"email\":\"$PAT\",\"password\":\"$PW1\",\"adult\":true}" "$J1"; want "Without the tick for the small print, it is refused" 400 '"error":"ticks"'
ask acct-join "{\"email\":\"$PAT\",\"password\":\"$PW1\",\"adult\":\"yes\",\"terms\":1}" "$J1"; want "A tick must be a real tick" 400 '"error":"ticks"'
join "$PAT" "$PW1" "$J1" '"name":"X"';                 want "A one-letter sketchbook name is refused" 400 '"error":"name"'
join "$PAT" "$PW1" "$J1" "\"name\":\"$(printf 'n%.0s' $(seq 1 31))\""; want "A sketchbook name over 30 letters is refused" 400 '"error":"name"'
check "Nothing was kept and no letter was made by any of those" '[ "$(held accts)" = "null" ] && [ "$(held acct-waiting)" = "null" ] && [ "$(letters "$PAT")" = "0" ] && [ ! -d "$MP/acct-post" ]'

echo "== signing up: the code"
t0=$(date +%s%N); join "$PAT" "$PW1" "$J1" '"name":"Blue Fox"'; t1=$(date +%s%N); JOIN_NEW="$RES"; MS_NEW=$(( (t1 - t0) / 1000000 ))
want "A sign-up is taken, and a code is on its way" 200 '{"ok":true,"sent":true,"mins":30}'
check "No cookie yet" '! grep -q qa_ "$J1" 2>/dev/null'
check "No account exists until the code is right" '[ "$(held accts)" = "null" ] || [ "$(held accts)" = "[]" ] || [ "$(held accts)" = "{}" ]'
ask acct-in "{\"email\":\"$PAT\",\"password\":\"$PW1\"}" "$J1"; want "So signing in does not work yet" 401 '"error":"wrong"'
rest
check "One letter was written for that address, into the folder, not sent" '[ "$(letters "$PAT")" = "1" ]'
C1="$(code_of "$PAT")"
check "The letter holds a code of six numbers" 'echo "$C1" | grep -qE "^[0-9]{6}$"'
check "The letter comes from the info address at the site, made from the site's address" 'grep -qx "From: QriousArt <info@127.0.0.1>" "$(letter "$PAT")" && grep -qx "Reply-To: info@127.0.0.1" "$(letter "$PAT")"'
check "The letter is plain words (no page, no picture, nothing that follows the reader)" 'grep -qx "Content-Type: text/plain; charset=utf-8" "$(letter "$PAT")" && ! sed "1,/^\$/d" "$(letter "$PAT")" | grep -qiE "<[a-z]|img|href|utm_|track"'
check "The waiting sign-up keeps the password and the code scrambled, never as typed" '! grep -rqF -- "$PW1" "$MP" && ! grep -qF -- "$C1" "$MP/acct-waiting.php" && grep -q "\"hash\":\"\\$" "$MP/acct-waiting.php"'
ask acct-code "{\"email\":\"$PAT\",\"code\":\"$(wrongcode "$C1")\",\"password\":\"$PW1\"}" "$J1"; want "A wrong code is refused" 401 '"error":"code","left":4'
check "A wrong code gives no cookie" '! grep -q qa_ "$J1" 2>/dev/null'
ask acct-code "{\"email\":\"$LEE\",\"code\":\"$C1\",\"password\":\"$PW1\"}" "$J1"; want "The right code for another address is refused the same way" 401 '"error":"code","left":4'
ask acct-code "{\"email\":\"$PAT\",\"code\":\"$C1\"}" "$J1"; want "The right code without the sign-up's password is refused like a wrong code" 401 '"error":"code","left":3'
ask acct-code "{\"email\":\"$PAT\",\"code\":\"$C1\",\"password\":\"$BAD\"}" "$J1"; want "And with another password" 401 '"error":"code","left":2'
check "Neither gave a cookie or made an account" '! grep -q qa_ "$J1" 2>/dev/null && { [ "$(held accts)" = "null" ] || [ "$(held accts)" = "[]" ]; }'
# A STRANGER who knows Pat's address asks for a sign-up for it, with a password of their own, after Pat did.
join "$PAT" "$PWX" "$JX"; want "A stranger's sign-up for the same address gets the same answer" 200 '{"ok":true,"sent":true,"mins":30}'
CX="$(code_of "$PAT")"
check "A second letter went to Pat's address, with another code" '[ "$(letters "$PAT")" = "2" ] && [ "$CX" != "$C1" ]'
rm -f "$MP/acct-tries.php"
ask acct-code "{\"email\":\"$PAT\",\"code\":\"$CX\",\"password\":\"$PW1\"}" "$J1"; want "The newest code, typed by Pat with Pat's password, makes nothing: it belongs to the stranger's sign-up" 401 '"error":"code"'
ask acct-code "{\"email\":\"$PAT\",\"code\":\"$C1\",\"password\":\"$PWX\"}" "$JX"; want "Pat's code is no use with the stranger's password" 401 '"error":"code"'
rm -f "$MP/acct-tries.php"
ask acct-code "{\"email\":\"$PAT\",\"code\":\"$C1\",\"password\":\"$PW1\"}" "$J1"; want "The right code makes the account, and signs in" 200 '"signedIn":true'
check "The answer says the sketchbook's made-up name, and the address back to its owner" 'echo "$RES" | grep -qF "\"name\":\"Blue Fox\"" && echo "$RES" | grep -qF "\"email\":\"$PAT\""'
check "A sign-in sets the one cookie, kept to api/, out of reach of scripts" 'grep -q qa_acct "$J1" && grep qa_acct "$J1" | grep -q "#HttpOnly_" && grep qa_acct "$J1" | grep -qE "[[:space:]]/api/?[[:space:]]"'   # (the path column, whole: a newer curl writes it without the last stroke)
check "And no other cookie" '[ "$(grep -c "qa_" "$J1")" = "1" ]'
ask acct-code "{\"email\":\"$PAT\",\"code\":\"$C1\",\"password\":\"$PW1\"}" "$JV"; want "A code works once" 401 '"error":"code"'
ask acct-in "{\"email\":\"$PAT\",\"password\":\"$PWX\"}" "$JX"; want "The stranger's password does not open Pat's account" 401 '"error":"wrong"'
ask acct-code "{\"email\":\"$PAT\",\"code\":\"$CX\",\"password\":\"$PWX\"}" "$JX"; want "The stranger, who cannot read Pat's letters, could only ever be told: that address has an account" 409 '"error":"have"'
check "The stranger has no cookie" '! grep -q qa_ "$JX" 2>/dev/null'
rest
get acct "$J1";                                         want "The device is signed in" 200 '"signedIn":true'
check "The waiting sign-up is gone once the account is made" '! grep -qF -- "$PAT" "$MP/acct-waiting.php" 2>/dev/null'
KEYS="$(held accts | php -r '$j=json_decode(stream_get_contents(STDIN),true); $a=array_values($j)[0]; $k=array_keys($a); sort($k); echo implode(",",$k);')"
check "KEPT, AND NO MORE: the address, the password scrambled, the name, three days, the date of the small print, the tick (got: $KEYS)" '[ "$KEYS" = "hash,last,made,mail,name,print,tell,ticks" ]'
check "The password is kept scrambled" 'held accts | grep -qF "\"hash\":\"\$2y\$" && ! grep -rqF -- "$PW1" "$MP"'
check "The days are days, not times of day" 'held accts | grep -qE "\"made\":\"[0-9]{4}-[0-9]{2}-[0-9]{2}\"" && held accts | grep -qE "\"ticks\":\"[0-9]{4}-[0-9]{2}-[0-9]{2}\"" && held accts | grep -qE "\"last\":\"[0-9]{4}-[0-9]{2}-[0-9]{2}\""'
check "The sign-in is kept scrambled, with the address it was made at" 'held acct-signins | grep -q "\"at\":\"http://127.0.0.1:8785\"" && ! grep -qF -- "$(grep qa_acct "$J1" | awk "{print \$NF}")" "$MP/acct-signins.php"'
check "The internet address a sign-up came from is kept only as a scrambled fingerprint" '! grep -rqF "127.0.0.1" "$MP/acct-sent.php" "$MP/accts.php" "$MP/acct-waiting.php" "$MP/acct-tries.php" 2>/dev/null'

echo "== the same answer whether or not an address has an account"
t0=$(date +%s%N); join "$PAT" "$PW2" "$JV" '"name":"Red Hen"'; t1=$(date +%s%N); MS_HAVE=$(( (t1 - t0) / 1000000 ))
want "A sign-up for an address that has an account gets the very same answer" 200 '{"ok":true,"sent":true,"mins":30}'
check "Word for word the same" '[ "$RES" = "$JOIN_NEW" ]'
check "And about as slow (new: ${MS_NEW} ms, has an account: ${MS_HAVE} ms; both rest a second)" '[ "$MS_NEW" -ge 1000 ] && [ "$MS_HAVE" -ge 1000 ] && [ $(( MS_NEW > MS_HAVE ? MS_NEW - MS_HAVE : MS_HAVE - MS_NEW )) -lt 700 ]'
check "A letter with a code goes either way" '[ "$(letters "$PAT")" = "3" ]'
C2="$(code_of "$PAT")"
ask acct-code "{\"email\":\"$PAT\",\"code\":\"$C2\",\"password\":\"$PW2\"}" "$JV"; want "Only someone who holds the code is told the address has an account already" 409 '"error":"have"'
check "No second account was made, and no cookie given" '[ "$(held accts | php -r "echo count(json_decode(stream_get_contents(STDIN),true));")" = "1" ] && ! grep -q qa_ "$JV" 2>/dev/null'
ask acct-in "{\"email\":\"$PAT\",\"password\":\"$PW2\"}" "$JV"; want "The password it tried to set does not open the account" 401 '"error":"wrong","left":4'
WRONG_HAVE="$RES"
ask acct-in "{\"email\":\"$LEE\",\"password\":\"$PW2\"}" "$JV"; want "An address with no account is answered like a wrong password" 401 '"error":"wrong","left":4'
check "Word for word the same" '[ "$RES" = "$WRONG_HAVE" ]'
rest
t0=$(date +%s%N); ask acct-forgot "{\"email\":\"$LEE\"}" "$JV"; t1=$(date +%s%N); FG_NONE="$RES"; MS_NONE=$(( (t1 - t0) / 1000000 ))
want "Getting back in, for an address with no account: the same kind answer" 200 '{"ok":true,"sent":true,"mins":30}'
check "No letter is written to an address that has no account" '[ "$(letters "$LEE")" = "0" ]'
t0=$(date +%s%N); ask acct-forgot "{\"email\":\"$PAT\"}" "$JV"; t1=$(date +%s%N); MS_SOME=$(( (t1 - t0) / 1000000 ))
want "Getting back in, for an address that has one" 200 '{"ok":true,"sent":true,"mins":30}'
check "Word for word the same" '[ "$RES" = "$FG_NONE" ]'
check "And about as slow (none: ${MS_NONE} ms, has one: ${MS_SOME} ms)" '[ "$MS_NONE" -ge 1000 ] && [ "$MS_SOME" -ge 1000 ] && [ $(( MS_NONE > MS_SOME ? MS_NONE - MS_SOME : MS_SOME - MS_NONE )) -lt 700 ]'
rest

echo "== getting back in"
check "A letter of its own kind went to the address that has an account" '[ "$(letters "$PAT")" = "4" ] && [ "$(subject "$PAT")" != "" ]'
SUB_BACK="$(subject "$PAT")"; C3="$(code_of "$PAT")"
ask acct-in "{\"email\":\"$PAT\",\"password\":\"$PW1\"}" "$J2"; want "A second device signs in with the password" 200 '"signedIn":true'
ask acct-new "{\"email\":\"$PAT\",\"code\":\"$C3\",\"password\":\"short\"}" "$JV"; want "A new password under eight letters is refused, and the code is not used up" 400 '"error":"length"'
ask acct-new "{\"email\":\"$PAT\",\"code\":\"$(wrongcode "$C3")\",\"password\":\"$PW2\"}" "$JV"; want "A wrong code sets no password" 401 '"error":"code","left":4'
ask acct-new "{\"email\":\"$LEE\",\"code\":\"$C3\",\"password\":\"$PW2\"}" "$JV"; want "A code for an address with no account is refused the same way" 401 '"error":"code","left":4'
ask acct-new "{\"email\":\"$PAT\",\"code\":\"$C2\",\"password\":\"$PW2\"}" "$JV"; want "A sign-up's code cannot set a password" 401 '"error":"code"'
rest
ask acct-new "{\"email\":\"$PAT\",\"code\":\"$C3\",\"password\":\"$PW2\"}" "$JV"; want "The right code sets the new password and signs this device in" 200 '"signedIn":true'
get acct "$J1";                                         want "The first device is signed out" 200 '"signedIn":false'
get acct "$J2";                                         want "And the second" 200 '"signedIn":false'
ask acct-in "{\"email\":\"$PAT\",\"password\":\"$PW1\"}" "$J1"; want "The old password no longer works" 401 '"error":"wrong"'
ask acct-in "{\"email\":\"$PAT\",\"password\":\"$PW2\"}" "$J1"; want "The new one does" 200 '"signedIn":true'
ask acct-new "{\"email\":\"$PAT\",\"code\":\"$C3\",\"password\":\"$PW3\"}" "$J2"; want "That code works once" 401 '"error":"code"'
rest
check "A letter says the password was changed" '[ "$(letters "$PAT")" = "5" ] && subject "$PAT" | grep -qi "password"'
SUB_PASS="$(subject "$PAT")"
check "The new password is kept scrambled, the old one gone" '! grep -rqF -- "$PW2" "$MP" && ! grep -rqF -- "$PW1" "$MP"'
ask acct-out '{}' "$JV";                               want "Signing out on one device" 200 '"signedIn":false'
get acct "$JV";                                         want "It is signed out" 200 '"signedIn":false'
get acct "$J1";                                         want "The other device is still signed in" 200 '"signedIn":true'

echo "== five wrong tries rest that address, and only that address"
for i in 1 2 3 4; do ask acct-in "{\"email\":\"$PAT\",\"password\":\"$BAD\"}" "$JV"; done
want "The fourth wrong password" 401 '"error":"wrong","left":1'
ask acct-in "{\"email\":\"$PAT\",\"password\":\"$BAD\"}" "$JV"; want "The fifth rests that address" 429 '"error":"paused"'
ask acct-in "{\"email\":\"$PAT\",\"password\":\"$PW2\"}" "$JV"; want "While it rests, the right password is not looked at" 429 '"error":"paused"'
ask acct-forgot "{\"email\":\"$PAT\"}" "$JV";           want "Getting back in still answers the same" 200 '"sent":true'
C4="$(code_of "$PAT")"
ask acct-new "{\"email\":\"$PAT\",\"code\":\"$C4\",\"password\":\"$PW3\"}" "$JV"; want "While it rests, a code is not looked at either" 429 '"error":"paused"'
get acct "$J1";                                         want "A device already signed in stays signed in" 200 '"signedIn":true'
join "$SAM" "$PWS" "$JS";                              want "Another address is not held up" 200 '"sent":true'
rest
ask acct-code "{\"email\":\"$SAMK\",\"code\":\"$(code_of "$SAMK")\",\"password\":\"$PWS\"}" "$JS"; want "A second made-up person makes an account (capitals after the @ do not matter)" 200 '"signedIn":true'
check "With no name sent, the server suggests a made-up one of two plain words" 'echo "$RES" | grep -qE "\"name\":\"[A-Z][a-z]+ [A-Z][a-z]+\""'
for i in 1 2 3 4 5; do ask acct-code "{\"email\":\"$LEE\",\"code\":\"123456\",\"password\":\"$PW1\"}" "$JL"; done
want "Five wrong codes rest an address too" 429 '"error":"paused"'
rest

echo "== changing the password, signed in"
ask acct-in "{\"email\":\"$PAT\",\"password\":\"$PW2\"}" "$J2"; want "The second device signs in again" 200 '"signedIn":true'
ask acct-pass "{\"password\":\"$BAD\",\"next\":\"$PW3\"}" "$J1"; want "The wrong present password changes nothing" 401 '"error":"wrong"'
ask acct-pass "{\"password\":\"$PW2\",\"next\":\"short\"}" "$J1"; want "A new password under eight letters is refused" 400 '"error":"length"'
ask acct-pass "{\"password\":\"$PW2\",\"next\":\"$PW3\"}" "$J1"; want "With the present password, it is changed" 200 '"signedIn":true'
get acct "$J1";                                         want "This device stays signed in" 200 '"signedIn":true'
get acct "$J2";                                         want "Every other device is signed out" 200 '"signedIn":false'
check "A letter says so, the same words as before" '[ "$(letters "$PAT")" = "7" ] && [ "$(subject "$PAT")" = "$SUB_PASS" ]'
rest

echo "== the sketchbook's name, and the tick"
ask acct-name '{"name":"Q"}' "$J1";                    want "A one-letter name is refused" 400 '"error":"name"'
ask acct-name '{"name":"Green\nHeron"}' "$J1";         want "A name is kept on one line" 200 '"name":"Green Heron"'
ask acct-name '{"name":"../../x"}' "$J1";              want "A name is only ever a name: it is shown back, and names no file" 200 '"name":"../../x"'
ask acct-name '{"name":"Green Heron"}' "$J1";          want "The name is changed" 200 '"name":"Green Heron"'
get acct "$J1";                                         want "The tick for news of memberships starts unticked" 200 '"tell":false'
ask acct-tell '{"tell":true}' "$J1";                   want "It can be ticked" 200 '"tell":true'
check "Its day is kept with it" 'held accts | grep -qE "\"told\":\"[0-9]{4}-[0-9]{2}-[0-9]{2}\""'
ask acct-tell '{"tell":false}' "$J1";                  want "And unticked" 200 '"tell":false'
check "Unticked, its day is gone too" '! held accts | grep -q "\"told\""'
join "$LEE" "$PW1" "$JL" '"tell":true';                want "A sign-up may come with the box ticked" 200 '"sent":true'
ask acct-code "{\"email\":\"$LEE\",\"code\":\"$(code_of "$LEE")\",\"password\":\"$PW1\"}" "$JL"; want "Then the account starts with it ticked" 200 '"tell":true'
rest

echo "== three drawings kept, three more in the bin, in the account's own sketchbook and no other"
get locker-list "$J1";                                  want "A new account's sketchbook is empty, and says its numbers" 200 '"keep":3,"bin":3'
check "The locker's own numbers did not change" 'echo "$RES" | grep -qF "\"one\":10485760,\"count\":5000,\"total\":10737418240"'
put "$(doc d1 One 1000)" "$J1";                        want "A studio drawing is kept" 200 '"id":"d1"'
put '{"app":"qriousart","kind":"paper","v":1,"id":"ptest1","w":4,"h":3,"frames":["data:image/jpeg;base64,AAAA"],"log":[{"k":"s"}]}' "$J1"; want "A paper piece is refused" 400 '"error":"drawing"'
put "$(doc d2 Two 1000)" "$J1";                        want "A second" 200 '"id":"d2"'
put "$(doc d3 Three 1000)" "$J1";                      want "A third" 200 '"id":"d3"'
put "$(doc d4 Four 1000)" "$J1";                       want "A fourth is not kept: three at a time" 409 '"error":"full","max":3'
put "$(doc d1 One-again 2000)" "$J1";                  want "A newer copy of one of the three is taken" 200 '"title":"One-again"'
ask locker-mark '{"id":"d2","where":"scrap"}' "$J1";   want "One moves to the scrapbook" 200 '"where":"scrap"'
put "$(doc d4 Four 1000)" "$J1";                       want "The scrapbook counts with My timeline: still three" 409 '"error":"full","max":3'
ask locker-mark '{"id":"d3","where":"bin"}' "$J1";     want "One moves to the bin" 200 '"where":"bin"'
put "$(doc d4 Four 1000)" "$J1";                       want "Now a fourth is kept" 200 '"id":"d4"'
ask locker-mark '{"id":"d3","where":""}' "$J1";        want "The binned one cannot come back while three are kept" 409 '"error":"full","max":3'
ask locker-mark '{"id":"d4","where":"bin"}' "$J1";     want "A second goes to the bin" 200 '"ok":true'
put "$(doc d5 Five 1000)" "$J1";                       want "And a new one takes its place" 200 '"id":"d5"'
ask locker-mark '{"id":"d5","where":"bin"}' "$J1";     want "A third goes to the bin" 200 '"ok":true'
put "$(doc d6 Six 1000)" "$J1";                        want "And another new one" 200 '"id":"d6"'
ask locker-mark '{"id":"d6","where":"bin"}' "$J1";     want "A fourth does not fit in the bin: three there" 409 '"error":"bin-full","max":3'
ask locker-take '{"id":"d5"}' "$J1";                   want "One is taken out of the bin for good" 200 '"ok":true'
check "It is gone from the server" '! find "$MP" -name "d5.php" | grep -q .'
ask locker-mark '{"id":"d6","where":"bin"}' "$J1";     want "Then the bin has room" 200 '"ok":true'
ask locker-get '{"id":"d1"}' "$J1";                    want "A drawing comes back down, whole" 200 '"title":"One-again"'
add '{"id":"d1","updated":5000,"parts":[{"lv":0,"from":2,"prev":5,"ops":[{"k":"s","t":100,"p":[]}]}]}' "$J1"; want "New steps join on to it" 200 '"n":[3]'
add '{"id":"d1","updated":6000,"parts":[{"lv":0,"from":2,"prev":5,"ops":[{"k":"s","t":200,"p":[]}]}]}' "$J1"; want "Steps that do not join on are not taken" 409 '"error":"whole"'
ask locker-get '{"id":"d1"}' "$J1";                    want "And it comes down with them" 200 '"t":100'
php -r '$i=imagecreatetruecolor(480,360); imagefill($i,0,0,imagecolorallocate($i,240,230,220)); imagejpeg($i,$argv[1],80);' "$W/small.jpg"
out="$(curl -sS -X POST "$F?a=locker-pic&id=d1" -H 'Content-Type: image/jpeg' -H 'X-QriousArt: 1' -b "$J1" -c "$J1" --data-binary "@$W/small.jpg" -w '\n%{http_code}')"
CODE="${out##*$'\n'}"; RES="${out%$'\n'*}";            want "Its small picture is kept beside it" 200 '"ok":true'
out="$(curl -sS -o "$W/back.jpg" -w '%{http_code} %{content_type}' "$F?a=locker-thumb&id=d1" -b "$J1")"
check "And handed back to its owner as a picture" '[ "$out" = "200 image/jpeg" ] && cmp -s "$W/small.jpg" "$W/back.jpg"'
out="$(curl -sS -o /dev/null -w '%{http_code}' "$F?a=locker-thumb&id=d1" -b "$JS")"
check "Another account is not handed that picture" '[ "$out" = "404" ]'
get locker-list "$JS";                                  want "Another account's sketchbook is its own, and empty" 200 '"items":[]'
ask locker-get '{"id":"d1"}' "$JS";                    want "Another account cannot fetch the first one's drawing" 404 '"error":"gone"'
add '{"id":"d1","updated":7000,"parts":[{"lv":0,"from":3,"prev":100,"ops":[{"k":"s","t":300,"p":[]}]}]}' "$JS"; want "Nor add steps to it" 404 '"error":"gone"'
ask locker-take '{"id":"d1"}' "$JS";                   want "Nor take it out (the answer is its own empty list)" 200 '"items":[]'
ask locker-mark '{"id":"d1","where":"bin"}' "$JS";     want "Nor move it" 404 '"error":"gone"'
ask locker-get '{"id":"dold1"}' "$J1";                 want "A drawing in the old folder's locker cannot be fetched by anyone here" 404 '"error":"gone"'
ask locker-get '{"id":"d1","book":"locker-book-robin-1700000000","name":"Robin"}' "$J1"; want "A sketchbook named in the question is not listened to" 200 '"id":"d1"'
put "$(doc d1 Sams 1000)" "$JS";                       want "The same id in another account is another drawing" 200 '"title":"Sams"'
ask locker-get '{"id":"d1"}' "$J1";                    want "The first one's is untouched" 200 '"title":"One-again"'
check "Each account's folder is named by the server, from nothing anyone typed" '[ "$(ls "$MP" | grep -c "^acct-book-a[0-9a-f]\{16\}$")" = "2" ] && ! ls "$MP" | grep -qiE "pat|sam|lee|heron|fox|qa-test|\.\."'

echo "== changing the email address"
ask acct-mail "{\"password\":\"$BAD\",\"email\":\"$NEW\"}" "$J1"; want "Without the right password, nothing happens" 401 '"error":"wrong"'
ask acct-mail "{\"password\":\"$PW3\",\"email\":\"new address\"}" "$J1"; want "A new address that is not one is refused" 400 '"error":"email"'
ask acct-mail "{\"password\":\"$PW3\",\"email\":\"$PAT\"}" "$J1"; want "The address it already has is refused" 400 '"error":"same"'
rest
ask acct-mail "{\"password\":\"$PW3\",\"email\":\"$NEW\"}" "$J1"; want "A code goes to the new address" 200 '"sent":true'
check "The letter went to the new address, not the old" '[ "$(letters "$NEW")" = "1" ] && [ "$(letters "$PAT")" = "7" ]'
get acct "$J1";                                         want "Until the code is typed, the address is the old one" 200 "\"email\":\"$PAT\""
CN="$(code_of "$NEW")"
ask acct-mail-code "{\"code\":\"$(wrongcode "$CN")\"}" "$J1"; want "A wrong code changes nothing" 401 '"error":"code"'
ask acct-mail-code "{\"code\":\"$CN\"}" "$JS";         want "The code is no use to another account" 401 '"error":"code"'
rest
ask acct-mail-code "{\"code\":\"$CN\"}" "$J1";         want "The right code changes the address" 200 "\"email\":\"$NEW\""
check "A note went to the OLD address" '[ "$(letters "$PAT")" = "8" ] && subject "$PAT" | grep -qi "address"'
check "The note does not say the new address" '! grep -qF -- "$NEW" "$(letter "$PAT")"'
ask acct-in "{\"email\":\"$PAT\",\"password\":\"$PW3\"}" "$JV"; want "The old address no longer signs in" 401 '"error":"wrong"'
ask acct-in "{\"email\":\"$NEW\",\"password\":\"$PW3\"}" "$JV"; want "The new one does" 200 '"signedIn":true'
ask locker-get '{"id":"d1"}' "$JV";                    want "And the drawings came with it" 200 '"title":"One-again"'
rest
ask acct-mail "{\"password\":\"$PW3\",\"email\":\"$SAMK\"}" "$J1"; want "Asking for an address another account holds gets the same answer" 200 '"sent":true'
ask acct-mail-code "{\"code\":\"$(code_of "$SAMK")\"}" "$J1"; want "Only with the code is it told: that address has an account" 409 '"error":"have"'
get acct "$J1";                                         want "And nothing changed" 200 "\"email\":\"$NEW\""
rest

echo "== against robots and misuse"
ask acct-join "{\"email\":\"robot-$R@qa-test.example\",\"password\":\"$PW1\",\"adult\":true,\"terms\":true,\"web\":\"https://spam.example\"}" "$JR"; want "A robot that fills in the hidden box gets the kind answer" 200 '{"ok":true,"sent":true,"mins":30}'
check "But nothing is kept for it and no letter is made" '! grep -rqF "robot-$R" "$MP" && [ "$(letters "robot-$R@qa-test.example")" = "0" ]'
ask acct-forgot "{\"email\":\"$NEW\",\"web\":\"x\"}" "$JR"; want "The same for getting back in" 200 '"sent":true'
check "No letter for the robot's asking" '[ "$(letters "$NEW")" = "1" ]'
rest
TIM="tim-$R@qa-test.example"
join "$TIM" "$PW1" "$JR"; join "$TIM" "$PW1" "$JR"; join "$TIM" "$PW1" "$JR"
want "Three codes to one address in an hour" 200 '"sent":true'
join "$TIM" "$PW1" "$JR";                              want "A fourth is held back" 429 '"error":"slow"'
check "And only three letters were written" '[ "$(letters "$TIM")" = "3" ]'
ask acct-forgot "{\"email\":\"$TIM\"}" "$JR";          want "Getting back in counts with them" 429 '"error":"slow"'
join "ann-$R@qa-test.example" "$PW1" "$JR";            want "Another address is not held back" 200 '"sent":true'
php -r '$f=$argv[1]; $raw=file_get_contents($f); $at=strpos($raw,"\n"); $v=json_decode(substr($raw,$at+1),true); for($i=0;$i<70;$i++) $v[]=["t"=>time()-60,"k"=>substr(hash("sha256","x".$i),0,16)]; file_put_contents($f, substr($raw,0,$at+1).json_encode($v));' "$MP/acct-sent.php"
join "bea-$R@qa-test.example" "$PW1" "$JR";            want "With sixty codes sent across the site in an hour, sign-up waits" 429 '"error":"slow"'
ask acct-forgot "{\"email\":\"$NEW\"}" "$JR";          want "And so does getting back in" 429 '"error":"slow"'
rest
join "cal-$R@qa-test.example" "$PW1" "$JR";            want "A sign-up to try the code's half hour" 200 '"sent":true'
CC="$(code_of "cal-$R@qa-test.example")"
php -r '$f=$argv[1]; $raw=file_get_contents($f); $at=strpos($raw,"\n"); $v=json_decode(substr($raw,$at+1),true); foreach($v as &$w){$w["made"]-=1801;} file_put_contents($f, substr($raw,0,$at+1).json_encode($v));' "$MP/acct-waiting.php"
ask acct-code "{\"email\":\"cal-$R@qa-test.example\",\"code\":\"$CC\",\"password\":\"$PW1\"}" "$JR"; want "After 30 minutes the right code is no use" 401 '"error":"code"'
check "And the waiting sign-up is dropped" '! grep -qF "cal-$R" "$MP/acct-waiting.php"'
rm -f "$MP/acct-tries.php"   # (the codes sent stay noted: the next lines read them)
FP="$(held acct-sent | php -r '$j=json_decode(stream_get_contents(STDIN),true); foreach($j as $e) if(isset($e["ip"])) {echo $e["ip"]; break;}')"
check "A sign-up notes a scrambled fingerprint of where it came from" 'echo "$FP" | grep -qE "^[0-9a-f]{16}$"'
php -r '$f=$argv[1]; $raw=file_get_contents($f); $at=strpos($raw,"\n"); $v=json_decode(substr($raw,$at+1),true); for($i=0;$i<20;$i++) $v[]=["t"=>time()-7200,"k"=>substr(hash("sha256","y".$i),0,16),"ip"=>$argv[2]]; file_put_contents($f, substr($raw,0,$at+1).json_encode($v));' "$MP/acct-sent.php" "$FP"
join "dee-$R@qa-test.example" "$PW1" "$JR";            want "Twenty sign-ups from one internet address in a day, and the next waits" 429 '"error":"slow"'
ask acct-in "{\"email\":\"$NEW\",\"password\":\"$PW3\"}" "$JR"; want "Signing in is not held up by that" 200 '"signedIn":true'
rest

echo "== the ceiling: 300 free accounts"
cp "$MP/accts.php" "$W/accts-keep.php"
php -r '$f=$argv[1]; $raw=file_get_contents($f); $at=strpos($raw,"\n"); $v=json_decode(substr($raw,$at+1),true); $n=count($v); for($i=$n;$i<300;$i++) $v["a".substr(hash("sha256","fill".$i),0,16)]=["mail"=>"fill$i@qa-fill.example","hash"=>"x","name"=>"Fill","made"=>"2026-12-28","ticks"=>"2026-12-28","print"=>"x","last"=>"2026-12-28","tell"=>false]; file_put_contents($f, substr($raw,0,$at+1).json_encode($v));' "$MP/accts.php"
get acct "$JR";                                         want "At 300 accounts a visitor is told sign-up is shut" 200 '"open":false'
join "eve-$R@qa-test.example" "$PW1" "$JR";            want "And a sign-up gets a kind refusal, with no letter" 403 '"error":"full"'
check "No letter was written" '[ "$(letters "eve-$R@qa-test.example")" = "0" ]'
ask acct-in "{\"email\":\"$NEW\",\"password\":\"$PW3\"}" "$JV"; want "Those who have an account still sign in" 200 '"signedIn":true'
put "$(doc d1 One-more 9000)" "$JV";                   want "And still save" 200 '"title":"One-more"'
php -r '$f=$argv[1]; $raw=file_get_contents($f); $at=strpos($raw,"\n"); $v=json_decode(substr($raw,$at+1),true); array_pop($v); file_put_contents($f, substr($raw,0,$at+1).json_encode($v));' "$MP/accts.php"
join "fay-$R@qa-test.example" "$PW1" "$JR";            want "With one place free, a sign-up is taken" 200 '"sent":true'
CF="$(code_of "fay-$R@qa-test.example")"
php -r '$f=$argv[1]; $raw=file_get_contents($f); $at=strpos($raw,"\n"); $v=json_decode(substr($raw,$at+1),true); $v["a".substr(hash("sha256","late"),0,16)]=["mail"=>"late@qa-fill.example","hash"=>"x","name"=>"Fill","made"=>"2026-12-28","ticks"=>"2026-12-28","print"=>"x","last"=>"2026-12-28","tell"=>false]; file_put_contents($f, substr($raw,0,$at+1).json_encode($v));' "$MP/accts.php"
ask acct-code "{\"email\":\"fay-$R@qa-test.example\",\"code\":\"$CF\",\"password\":\"$PW1\"}" "$JR"; want "If the last place went meanwhile, the code makes no 301st account" 403 '"error":"full"'
cp "$W/accts-keep.php" "$MP/accts.php"
rest

echo "== closing an account"
ask acct-close "{\"password\":\"$BAD\",\"sure\":\"close\"}" "$J1"; want "Without the right password, it is not closed" 401 '"error":"wrong"'
ask acct-close "{\"password\":\"$PW3\"}" "$J1";        want "Without being sure, it is not closed" 400 '"error":"sure"'
BOOKS0="$(ls "$MP" | grep -c '^acct-book-a[0-9a-f]\{16\}$')"
ask acct-close "{\"password\":\"$PW3\",\"sure\":\"close\"}" "$J1"; want "With the password, asked twice, it is closed" 200 '"closed":true'
get acct "$J1";                                         want "The device is signed out" 200 '"signedIn":false'
get acct "$JV";                                         want "So is every other device of that account" 200 '"signedIn":false'
check "Everything in it is removed: the address, the drawings, the sign-ins" '! grep -rqF -- "$NEW" "$MP"/*.php && [ "$(ls "$MP" | grep -c "^acct-book-a[0-9a-f]\{16\}$")" = "$((BOOKS0 - 1))" ] && ! find "$MP" -name "d6.php" | grep -q .'
check "A letter says the account is closed" '[ "$(letters "$NEW")" = "2" ] && subject "$NEW" | grep -qi "closed"'
ask acct-in "{\"email\":\"$NEW\",\"password\":\"$PW3\"}" "$J1"; want "It no longer signs in" 401 '"error":"wrong"'
get locker-list "$JS";                                  want "Another account is untouched" 200 '"title":"Sams"'
rest
join "$NEW" "$PW1" "$J1";                              want "The address is free to make a new account" 200 '"sent":true'
ask acct-code "{\"email\":\"$NEW\",\"code\":\"$(code_of "$NEW")\",\"password\":\"$PW1\"}" "$J1"; want "Which starts empty" 200 '"signedIn":true'
get locker-list "$J1";                                  want "With none of the old drawings" 200 '"items":[]'
rest

echo "== the letters, all of them"
SUBS="$(sed -n 's/^Subject: //p' "$MP"/acct-post/*.txt | sort -u | wc -l | tr -d ' ')"
check "Five kinds of letter were written in all, and no more (got $SUBS)" '[ "$SUBS" = "5" ]'
check "The get-back-in letter is its own kind" '[ "$SUB_BACK" != "$SUB_PASS" ] && [ -n "$SUB_BACK" ]'
check "No letter holds a password, a made-up name, or anything else that was typed" '! grep -rqF -e "$PW1" -e "$PW2" -e "$PW3" -e "$PWS" -e "Blue Fox" -e "Green Heron" -e "Red Hen" "$MP/acct-post"'
check "The only address in a letter is the one it goes to, and the site's own" '! grep -rhoE "[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+" "$MP/acct-post" | grep -v "^info@127\.0\.0\.1$" | sort -u | while read -r a; do grep -rlF -- "$a" "$MP/acct-post" | while read -r f; do grep -qx "To: $a" "$f" || echo other; done; done | grep -q other'
check "The only link in a letter is the site's own address" '! grep -rhoE "https?://[^ ]+" "$MP/acct-post" | grep -vx "http://127.0.0.1:8785" | grep -q .'
check "Every letter says who it is from and how to answer" '[ "$(grep -Lx "From: QriousArt <info@127.0.0.1>" "$MP"/acct-post/*.txt | wc -l | tr -d " ")" = "0" ]'
check "The five kinds are these, word for word" '[ "$(sed -n "s/^Subject: //p" "$MP"/acct-post/*.txt | sort -u | tr "\n" "|")" = "Getting back in to QriousArt|Your QriousArt account is closed|Your QriousArt code|Your QriousArt email address was changed|Your QriousArt password was changed|" ]'
check "Every letter ends the same way: the site's name, its address, and how to answer" '[ "$(for f in "$MP"/acct-post/*.txt; do grep -A2 -x "QriousArt" "$f" | tr "\n" "|" | grep -qxF "QriousArt|    http://127.0.0.1:8785||" && tail -2 "$f" | grep -q "answer it" || echo bad; done | wc -l | tr -d " ")" = "0" ]'
check "No line of a letter is longer than 78 characters" '! grep -rqE "^.{79,}$" "$MP/acct-post"'
check "Only a letter with a code has a line of six numbers, and it has one such line" '[ "$(for f in "$MP"/acct-post/*.txt; do n="$(grep -cE "^ +[0-9]{6}$" "$f")"; if grep -qE "^Subject: (Your QriousArt code|Getting back in to QriousArt)$" "$f"; then [ "$n" = "1" ] || echo bad; else [ "$n" = "0" ] || echo bad; fi; done | wc -l | tr -d " ")" = "0" ]'
check "Every letter says it was sent by a machine, so no out-of-office answers come back in a loop" '[ "$(grep -Lx "Auto-Submitted: auto-generated" "$MP"/acct-post/*.txt | wc -l | tr -d " ")" = "0" ]'
check "No letter was written anywhere but that one folder" '[ "$(find "$W" -name "*.txt" -path "*acct-post*" | grep -vc "^$MP/acct-post/")" = "0" ]'
EMD="$(printf '\xe2\x80\x94')"
check "No letter has the long dash the house rules forbid" '! grep -rq "$EMD" "$MP/acct-post"'

echo "== what the main site's private folder holds, and the old one"
NAMES="$(ls -A "$MP" | grep -vE '^(accts|acct-signins|acct-waiting|acct-tries|acct-sent|acct-salt)\.php$|^lock$|^acct-book-a[0-9a-f]{16}(\.lock)?$|^acct-post$' | tr '\n' ' ')"
check "Every name in it is one the server made (anything else: ${NAMES:-none})" '[ -z "$NAMES" ]'
INNER="$(find "$MP"/acct-book-*/ -type f 2>/dev/null | sed 's#.*/##' | grep -vE '^(index|[A-Za-z][A-Za-z0-9_-]{0,63}(\.steps|\.pic)?)\.php$' | tr '\n' ' ')"
check "And inside each sketchbook (anything else: ${INNER:-none})" '[ -z "$INNER" ]'
check "Every private file starts with the line that shows nothing" '[ "$(find "$MP" -name "*.php" -type f | while read -r f; do head -c 5 "$f" | grep -q "<?php" || echo bad; done | wc -l | tr -d " ")" = "0" ]'
out="$(curl -sS -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PF/api/main-private/accts.php")"
check "Nothing of it can be asked for by its address" '[ "$out" = "404" ]'
check "THE OLD PRIVATE FOLDER IS AS IT WAS, BYTE FOR BYTE, after everything" '[ "$(oldsum)" = "$OLD0" ]'
check "Nothing of the main site's was written into it, or beside the site's pages" '! find "$OLDP" -name "acct*" | grep -q . && [ ! -e "$W/front/public/api/private" ] && [ ! -e "$W/front/public/api/main-private" ]'
check "The site where it lives made no account folder through all of this" '[ ! -e "$W/home/qriousart-main-private" ]'

# QA_LETTERS=<a folder>: one letter of each kind is copied there to be read (made-up addresses only), for Clive.
if [ -n "${QA_LETTERS:-}" ]; then
  mkdir -p "$QA_LETTERS" && for sub in "Your QriousArt code" "Getting back in to QriousArt" "Your QriousArt password was changed" "Your QriousArt email address was changed" "Your QriousArt account is closed"; do
    f="$(grep -lx "Subject: $sub" "$MP"/acct-post/*.txt | head -1)"; [ -n "$f" ] && cp "$f" "$QA_LETTERS/$(echo "$sub" | tr 'A-Z ' 'a-z-').txt"
  done
fi
echo
echo "$pass passed, $fail failed."
[ "$fail" -eq 0 ]
