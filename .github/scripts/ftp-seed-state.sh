#!/usr/bin/env bash
# Runs before the upload in .github/workflows/publish.yml. Copied on 7 Dec 2026 from qrious-wish-machine, which copied the script that keeps the
# upload of qriouscoding.com working (by way of coding-for-humanity), unchanged below this line.
#
# Why: the uploader reads its own list of what it uploaded (the "state file") from the server first. On a FIRST upload
# into a folder that has no such file, that read comes back "no file", and the very next data connection dies with
# "Client is closed because read ECONNRESET (data socket)". It happened on this site's first upload too. A folder that
# already carries the state file has never failed this way. So this script makes sure the file is there before the
# uploader starts: it asks for the file's size (no data connection needed), and if the server says it is missing it
# uploads an empty one, which the uploader reads as "nothing on the server yet".
#
# It also turns one other error into words: if the login works but the data connection fails here too, the server
# entry is almost certainly the site's own name and not the host's FTP address.
#
# Usage: FTP_SERVER=... FTP_USERNAME=... FTP_PASSWORD=... ftp-seed-state.sh <path of the state file on the server>
# The login comes in through the environment and is never printed.
set -u
remote="${1:?remote path of the state file}"
: "${FTP_SERVER:?}" "${FTP_USERNAME:?}" "${FTP_PASSWORD:?}"
url="ftp://${FTP_SERVER}/${remote}"
# --insecure: the host's FTP certificate is self-signed (curl 60, "unable to get local issuer certificate", on the first
# run), and FTP-Deploy-Action itself runs with certificate checking off (its default security "loose"), so this only
# matches what the upload after it already accepts. The connection is still encrypted; the server is just not vouched for.
common=( -sS --ssl-reqd --insecure --ftp-pasv --connect-timeout 20 --max-time 90 -u "${FTP_USERNAME}:${FTP_PASSWORD}" )

# 1. Is the state file there? --head on FTP sends SIZE and MDTM over the control channel: no data connection involved.
set +e
curl "${common[@]}" --head -o /dev/null "$url" 2>/tmp/ftp-seed-err
rc=$?
set -e
case $rc in
  0)  echo "Sync state file present: $remote"; exit 0 ;;
  19|78|9)
      echo "No sync state file at $remote (a first publish into this folder): seeding an empty one so the uploader starts clean." ;;
  67) echo "::error::FTP login refused by $FTP_SERVER: check the username and password secrets."; exit 1 ;;
  6)  echo "::error::Could not resolve the FTP host in the server secret."; exit 1 ;;
  7|28|35)
      echo "::error::Could not open an FTPS connection to the host in the server secret (curl $rc). Use the FTP address the host shows for the package, not the site's own name."; cat /tmp/ftp-seed-err; exit 1 ;;
  *)  echo "::error::curl failed with code $rc while checking $remote"; cat /tmp/ftp-seed-err; exit 1 ;;
esac

# 2. Seed it. The shape is the uploader's own (version 1.0.0, an empty data list); it rewrites the file after the sync.
seed="$(mktemp)"
printf '{"description":"DO NOT DELETE THIS FILE. This file is used to keep track of which files have been synced in the most recent deployment. If you delete this file a resync will need to be done (which can take a while) - read more: https://github.com/SamKirkland/FTP-Deploy-Action","version":"1.0.0","generatedTime":%s,"data":[]}\n' "$(date +%s)000" > "$seed"
set +e
curl "${common[@]}" --ftp-create-dirs -T "$seed" "$url" 2>/tmp/ftp-seed-err
rc=$?
set -e
rm -f "$seed"
if [ $rc -eq 0 ]; then
  echo "Seeded $remote"
  exit 0
fi
case $rc in
  56|55|35|7|28)
    echo "::error::Logged in, but the FTPS DATA connection failed (curl $rc). This is what happens when the server secret is the site's own domain: its edge accepts the login and resets the data connection. Set the server entry to the FTP address the host shows for the package." ;;
  *)
    echo "::error::curl failed with code $rc while seeding $remote" ;;
esac
cat /tmp/ftp-seed-err
exit 1
