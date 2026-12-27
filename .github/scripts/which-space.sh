#!/usr/bin/env bash
# WHICH SPACE DOES THIS LOGIN OPEN? (the run newhome, leg 3, 27 Dec 2026; docs/ideas/newhome.md)
# Runs before any upload in .github/workflows/publish.yml, once for each login.
#
# Why: while the site is moving there are two spaces and two logins. One gets the site itself, the other gets a copy
# that says "paused" or "moved". If the two were ever the wrong way round, the new address would say it has moved and
# the old one would take drawings again. So before anything is uploaded this reads ONE page (the front page) from the
# space the login opens, and prints the address that page says it lives at. The upload then sends each space only
# what is meant for the address it serves, and stops if that cannot be told.
#
# It only reads. It changes nothing on the server.
#
# Usage: FTP_SERVER=... FTP_USERNAME=... FTP_PASSWORD=... which-space.sh <the web folder on the server, ending in a slash, or nothing>
# Prints the address, and nothing else, on its one line of output. What it has to say goes to the error stream.
# The login comes in through the environment and is never printed.
set -u
folder="${1-}"
: "${FTP_SERVER:?}" "${FTP_USERNAME:?}" "${FTP_PASSWORD:?}"
url="ftp://${FTP_SERVER}/${folder}index.html"
# (--insecure: as in ftp-seed-state.sh, which says why.)
common=( -sS --ssl-reqd --insecure --ftp-pasv --connect-timeout 20 --max-time 90 -u "${FTP_USERNAME}:${FTP_PASSWORD}" )
page="$(mktemp)"
rc=1
for try in 1 2 3; do
  set +e
  curl "${common[@]}" -o "$page" "$url" 2>/dev/null
  rc=$?
  set -e
  [ $rc -eq 0 ] && break
  sleep 5
done
if [ $rc -ne 0 ]; then
  echo "::error title=Could not read the space::The front page could not be read from the space a login opens (curl $rc), so it is not known which address it serves. Nothing was uploaded." >&2
  rm -f "$page"; exit 1
fi
says="$(grep -oE '<meta property="og:url" content="https://[a-z0-9.-]+/?"' "$page" | head -1 | sed -E 's/.*content="([^"]*)"/\1/')"
rm -f "$page"
says="${says%/}"
if [ -z "$says" ]; then
  echo "::error title=Could not read the space::The front page in the space a login opens does not say which address it lives at. Nothing was uploaded." >&2
  exit 1
fi
echo "$says"
