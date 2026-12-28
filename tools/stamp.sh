#!/usr/bin/env bash
# Stamps the pages with the number of the save they were built from.
# GitHub runs it on its own copy just before the upload (.github/workflows/publish.yml):
#   bash tools/stamp.sh <the save's number>
#   bash tools/stamp.sh <the save's number> <a copy>   the same for a COPY of public/ (the first address's copy, when
#                                                      the main site's front door has been laid over it)
# It does two things:
#   1. The front page carries the number (meta name=build), so the live read can tell old from new.
#   2. Every page asks for its scripts and its styles with the number on the end (js/core.js?v=9a313546).
#      WHY: the server keeps a speed copy of scripts, styles and pictures and goes on handing out the old one
#      after a save. On 7 Dec 2026 that left new pages running old scripts. A new address is a new file to it.
# Never run it on the project itself and save the result: the pages in the project stay plain.
set -eu
cd "$(dirname "$0")/.."
sha="${1:-}"
case "$sha" in ""|*[!0-9a-f]*) echo "Give the save's number (letters a-f and digits only)."; exit 1 ;; esac
short="${sha:0:8}"
dir="${2:-public}"
[ -f "$dir/index.html" ] || { echo "No front page in $dir."; exit 1; }

sed -i "s/content=\"BUILD_ID\"/content=\"${sha}\"/" "$dir/index.html"
for page in "$dir"/*.html; do
  sed -i -E "s#(src=\"js/[A-Za-z0-9._-]+\\.js|href=\"css/[A-Za-z0-9._-]+\\.css)\"#\\1?v=${short}\"#g" "$page"
done

# Say so, and stop the upload if a page was missed.
left="$(grep -lE '(src="js/[^"?]*\.js"|href="css/[^"?]*\.css")' "$dir"/*.html || true)"
if [ -n "$left" ]; then echo "These pages still ask for a script or a style without the number: $left"; exit 1; fi
grep -q "content=\"${sha}\"" "$dir/index.html" || { echo "The front page did not take the number."; exit 1; }
echo "Stamped $(ls "$dir"/*.html | wc -l) pages in ${dir} with ${short}."
