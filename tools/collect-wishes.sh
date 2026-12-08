#!/usr/bin/env bash
# Collects the wishes waiting on the server and turns each into a to-do card ("issue") in Clive's PRIVATE
# project on GitHub. GitHub runs it every hour (.github/workflows/wishes.yml).
#
# Where the wishes wait: api/private/wishes/ in the site's folder, one file per wish, written by public/api/aj.php.
# It logs in with the upload's own FTP login, so the server holds no GitHub key at all.
# A wish is deleted from the server only once its card is made, so nothing is lost if GitHub is down.
#
# THIS PROJECT IS PUBLIC, AND SO ARE ITS LOGS ON GITHUB. This script never prints a wish, only how many.
#
# Needs: FTP_SERVER, FTP_USERNAME, FTP_PASSWORD, FTP_FOLDER (as for the upload), WISHES_REPO (owner/name of the
# private project) and GH_TOKEN (the WISHES_TOKEN key, allowed to write issues in that one project only).
# For a try on this computer: FTP_PLAIN=1 (no encryption, for a test server) and DRY_RUN=1 (print the cards
# instead of making them).
set -u
: "${FTP_SERVER:?}" "${FTP_USERNAME:?}" "${FTP_PASSWORD:?}" "${WISHES_REPO:?}"
folder="${FTP_FOLDER:-public_html/}"
folder="${folder#./}"
dir="${folder}api/private/wishes"

common=( -sS --ftp-pasv --connect-timeout 20 --max-time 90 -u "${FTP_USERNAME}:${FTP_PASSWORD}" )
# --insecure: the host's FTP certificate is self-signed, as for the upload (.github/scripts/ftp-seed-state.sh says more).
[ -z "${FTP_PLAIN:-}" ] && common+=( --ssl-reqd --insecure )
base="ftp://${FTP_SERVER}/${dir}/"

names="$(curl "${common[@]}" --list-only "$base" 2>/tmp/wish-err)"; rc=$?
if [ $rc -ne 0 ]; then
  case $rc in
    9|19|78) echo "No wishes waiting (the wish folder is not there yet)."; exit 0 ;;
    67) echo "::error::FTP login refused: check the upload's login settings."; exit 1 ;;
    *)  echo "::error::Could not read the wish folder (curl $rc)."; exit 1 ;;
  esac
fi

made=0; left=0; skipped=0
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
while IFS= read -r name; do
  name="${name##*/}"; name="${name%$'\r'}"
  # Only the wish files the sign-in writes. Its half-written spares end in .tmp.php and are left alone.
  [[ "$name" =~ ^[0-9]{8}-[0-9]{6}-[0-9a-f]{8}\.php$ ]] || continue
  [ $made -ge 50 ] && { left=$((left + 1)); continue; }
  if ! curl "${common[@]}" -o "$tmp/w.php" "$base$name" 2>/tmp/wish-err; then left=$((left + 1)); continue; fi
  # The first line stops the server showing the file in a browser; the wish is the line after it.
  if ! tail -n +2 "$tmp/w.php" | jq -e '(.text | type == "string" and length > 0) and (.at | type == "number")' >/dev/null 2>&1; then
    skipped=$((skipped + 1)); continue
  fi
  text="$(tail -n +2 "$tmp/w.php" | jq -r '.text')"
  at="$(tail -n +2 "$tmp/w.php" | jq -r '.at')"
  when="$(date -u -d "@$at" '+%-d %B %Y, %H:%M UTC' 2>/dev/null || echo "an unknown time")"
  # The card: words only. Backticks are swapped so the wish cannot break out of its box, and an @ cannot call anyone.
  safe="$(printf '%s' "$text" | tr '`' "'")"
  first="$(printf '%s' "$text" | head -n 1 | tr -s ' ' | sed 's/@/(at)/g' | cut -c1-60)"
  [ "${#first}" -ge 60 ] && first="${first}..."
  title="Wish: ${first}"
  {
    printf 'A wish sent on qriousart.com, %s.\n\n```text\n%s\n```\n\n' "$when" "$safe"
    printf 'Collected by .github/workflows/wishes.yml in qrious-art. Nothing about who sent it was asked or kept.\n'
  } > "$tmp/card.md"
  if [ -n "${DRY_RUN:-}" ]; then
    echo "----- would make a card in $WISHES_REPO: $title"; cat "$tmp/card.md"
  elif ! gh issue create --repo "$WISHES_REPO" --title "$title" --body-file "$tmp/card.md" >/dev/null 2>/tmp/wish-err; then
    echo "::warning title=A card could not be made::GitHub refused a card in $WISHES_REPO, so that wish stays on the server for the next run. Check the WISHES_TOKEN key: it must be allowed to write issues in that project."
    left=$((left + 1)); continue
  fi
  # The card is made: take the wish off the server.
  curl "${common[@]}" -o /dev/null -Q "DELE ${dir}/${name}" "$base" --list-only 2>/tmp/wish-err \
    || echo "::warning title=A wish was not deleted::A card was made but the wish file could not be deleted, so it may come through twice next time."
  made=$((made + 1))
done <<< "$names"

echo "Wishes turned into cards: $made. Left for next time: $left. Not readable, left alone: $skipped."
