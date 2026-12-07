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
found="$(scan -il 'document\.cookie|setcookie\(|session_start\(' public 2>/dev/null | tr '\n' ' ')"
[ -z "$found" ] && ok "No cookies." || say "A cookie is set or read in: $found"
found="$(scan -il 'api\.anthropic\.com|api\.openai\.com|generativelanguage\.googleapis|api\.mistral\.ai|openrouter\.ai|api\.replicate\.com|api-inference\.huggingface' public tools .github 2>/dev/null | grep -v '^tools/check.sh$' | tr '\n' ' ')"
[ -z "$found" ] && ok "No AI is called." || say "An AI service is called in: $found"
found="$(scan -il 'checkout|stripe|paypal|pay now|add to (cart|basket)|card number' public 2>/dev/null | tr '\n' ' ')"
[ -z "$found" ] && ok "Nothing is sold." || say "A payment word is in: $found"

# Nobody but AJ and Clive puts words or pictures in front of other people yet: no server code, no forms that send.
found="$(find public -name '*.php' -o -name '*.cgi' -o -name '*.py' | tr '\n' ' ')"
[ -z "$found" ] && ok "No server code: the site is plain pages." || say "Server code is in public/: $found That needs Clive's yes and the SAFE rules first."
found="$(scan -il '<form[^>]*action=|method="post"|XMLHttpRequest|sendBeacon|new WebSocket|fetch\([^)]*(POST|PUT)' public 2>/dev/null | tr '\n' ' ')"
[ -z "$found" ] && ok "Nothing a visitor makes leaves their device." || say "Something sends data away from the device in: $found That needs Clive's yes first."

# ---------------------------------------------------------------- 4. the weight
bytes="$(find public -type f ! -path 'public/art/*' ! -path 'public/paper/*' ! -path 'public/doodles/*' -exec cat {} + | wc -c | tr -d ' ')"
kb=$(( (bytes + 1023) / 1024 ))
[ "$bytes" -le 512000 ] && ok "The site's own files are ${kb} KB (the limit is 500, not counting public/art/ and public/paper/)." || say "The site's own files are ${kb} KB. The limit is 500 KB, not counting public/art/ and public/paper/."
big="$(find public/art public/paper -type f -size +12M 2>/dev/null | tr '\n' ' ')"
[ -z "$big" ] && ok "No published piece is over 12 MB." || say "Over 12 MB: $big"

echo
[ "$fail" -eq 0 ] && echo "The quick round passed." || { echo "The quick round FAILED."; exit 1; }
