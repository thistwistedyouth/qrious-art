# Retired

What was replaced is kept here, not deleted.

- `upload.ps1` (7 Dec 2026): the hand-upload script from the first build. It asked for the FTP details and sent the site folder itself. GitHub now uploads the site on every save to `main`, so this is no longer used. It expects to sit inside the site folder; to use it again, copy it into `public/` first and never save its `upload-settings.json`.
