# Retired

What was replaced is kept here, not deleted.

- `upload.ps1` (7 Dec 2026): the hand-upload script from the first build. It asked for the FTP details and sent the site folder itself. GitHub now uploads the site on every save to `main`, so this is no longer used. It expects to sit inside the site folder; to use it again, copy it into `public/` first and never save its `upload-settings.json`.
- `publish-second.yml` (27 Dec 2026, the run `newhome`): the upload recipe of leg 2, which sent a stamped copy of the site from the side line `claude/festive-lovelace-4j2oss` to the second address while it was being tried. Leg 3 put both spaces into the one recipe, `.github/workflows/publish.yml`, so this is no longer used. It sat in `.github/workflows/`. Do not save to that side line again: its own copy of this recipe is still on it and would upload its older code to the new address.
