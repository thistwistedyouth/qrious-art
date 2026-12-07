<#
Uploads the QriousArt site to your web space by FTP.

Run it from this folder:
    powershell -ExecutionPolicy Bypass -File .\upload.ps1

It asks for the server, the user name, the folder on the server and the password.
The password is never shown and never kept. While uploading it sits in a private temporary
file in your own temp folder, which is deleted as soon as the upload ends. The other three answers are remembered
in upload-settings.json (which is not uploaded) so next time you can just press Enter.

Options:
    -Only art     upload just one folder, for example after adding a new drawing
    -DryRun       list what would be uploaded, without connecting
    -PlainFtp     use old, unencrypted FTP. Only if your host has no secure FTP:
                  the password then travels across the internet unprotected.
#>
param(
  [string]$FtpHost,
  [string]$User,
  [string]$RemoteDir,
  [string]$Only,
  [switch]$DryRun,
  [switch]$PlainFtp
)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$settingsPath = Join-Path $root 'upload-settings.json'

if (-not (Get-Command curl.exe -ErrorAction SilentlyContinue)) {
  Write-Host 'curl.exe was not found. It comes with Windows 10 and 11, so check Windows is up to date.' -ForegroundColor Red
  exit 1
}

# ---- answers from last time (never the password) ----
$saved = $null
if (Test-Path $settingsPath) {
  try { $saved = Get-Content $settingsPath -Raw | ConvertFrom-Json } catch { $saved = $null }
}
function Get-Saved([string]$name) {
  if ($null -ne $saved -and $null -ne $saved.$name) { return [string]$saved.$name }
  return ''
}
function Read-Answer([string]$label, [string]$current) {
  if ($current) { $typed = Read-Host "$label [$current]" } else { $typed = Read-Host $label }
  if ([string]::IsNullOrWhiteSpace($typed)) { return $current }
  return $typed.Trim()
}

$askedDir = $PSBoundParameters.ContainsKey('RemoteDir')
if (-not $FtpHost) { if ($DryRun) { $FtpHost = Get-Saved 'host' } else { $FtpHost = Read-Answer 'FTP server (for example ftp.qriousart.com)' (Get-Saved 'host') } }
if (-not $User) { if ($DryRun) { $User = Get-Saved 'user' } else { $User = Read-Answer 'FTP user name' (Get-Saved 'user') } }
if (-not $askedDir) {
  if ($DryRun) { $RemoteDir = Get-Saved 'remoteDir' }
  else { $RemoteDir = Read-Answer 'Folder on the server for the site (for example public_html; type / if FTP already opens in the site folder)' (Get-Saved 'remoteDir') }
}

$FtpHost = ($FtpHost -replace '^[a-zA-Z]+://', '').Trim().TrimEnd('/')
$RemoteDir = ([string]$RemoteDir).Replace('\', '/').Trim().Trim('/')
if ($DryRun -and -not $FtpHost) { $FtpHost = 'your-ftp-server' }
if (-not $FtpHost -or (-not $DryRun -and -not $User)) {
  Write-Host 'The server and the user name are both needed.' -ForegroundColor Red
  exit 1
}

# ---- which files go up ----
$skipNames = @('upload-settings.json', 'README.md')
$files = Get-ChildItem -Path $root -Recurse -File | Where-Object {
  $rel = $_.FullName.Substring($root.Length).TrimStart('\')
  ($skipNames -notcontains $_.Name) -and ($_.Extension -ne '.ps1') -and ($rel -notmatch '^(\.git|\.claude)(\\|$)')
}
if ($Only) {
  $onlyClean = $Only.Replace('/', '\').Trim('\')
  if (-not (Test-Path (Join-Path $root $onlyClean) -PathType Container)) {
    Write-Host "There is no folder called '$Only' here." -ForegroundColor Red
    exit 1
  }
  $prefix = (Join-Path $root $onlyClean) + '\'
  $files = $files | Where-Object { $_.FullName.StartsWith($prefix, [System.StringComparison]::OrdinalIgnoreCase) }
}
$files = @($files)
if ($files.Count -eq 0) { Write-Host 'Nothing to upload.' -ForegroundColor Yellow; exit 0 }

function Get-RemoteUrl([System.IO.FileInfo]$file) {
  $rel = $file.FullName.Substring($root.Length).TrimStart('\').Replace('\', '/')
  $parts = @()
  if ($RemoteDir) { $parts += $RemoteDir.Split('/') }
  $parts += $rel.Split('/')
  $encoded = $parts | Where-Object { $_ -ne '' } | ForEach-Object { [uri]::EscapeDataString($_) }
  return 'ftp://' + $FtpHost + '/' + ($encoded -join '/')
}

if ($RemoteDir) { $where = "$FtpHost/$RemoteDir" } else { $where = "$FtpHost (the folder FTP opens in)" }
if ($PlainFtp) { $mode = 'plain FTP (not encrypted)' } else { $mode = 'secure FTP (encrypted)' }
Write-Host ''
Write-Host "Uploading $($files.Count) files to $where using $mode."

if ($DryRun) {
  foreach ($f in $files) { Write-Host ('  ' + (Get-RemoteUrl $f)) }
  Write-Host ''
  Write-Host 'Dry run only. Nothing was sent.' -ForegroundColor Yellow
  exit 0
}

# ---- the password: typed hidden, held in memory only for this run ----
$secure = Read-Host 'FTP password (it will not show as you type)' -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try { $plain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr) }
finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
if (-not $plain) { Write-Host 'No password typed, so nothing was sent.' -ForegroundColor Red; exit 1 }

function Format-CurlValue([string]$text) { return $text.Replace('\', '\\').Replace('"', '\"') }

# curl reads the login from a private temporary file, so the password never appears on a command line.
# The file lives in your own temp folder for the length of the upload and is deleted at the end, even on failure.
$cfg = @(
  ('user = "' + (Format-CurlValue ($User + ':' + $plain)) + '"'),
  'silent',
  'show-error',
  'ftp-create-dirs',
  'connect-timeout = 25'
)
if (-not $PlainFtp) { $cfg += 'ssl-reqd' }
$cfgPath = Join-Path ([System.IO.Path]::GetTempPath()) ('qa-upload-' + [guid]::NewGuid().ToString('N') + '.cfg')
$done = 0
$failed = $false
try {
  [System.IO.File]::WriteAllText($cfgPath, ($cfg -join "`n") + "`n", (New-Object System.Text.UTF8Encoding($false)))
  foreach ($f in $files) {
    $rel = $f.FullName.Substring($root.Length).TrimStart('\').Replace('\', '/')
    & curl.exe -K $cfgPath -T $f.FullName (Get-RemoteUrl $f)
    $code = $LASTEXITCODE
    if ($code -ne 0) {
      $failed = $true
      Write-Host ''
      Write-Host "Stopped at $rel (curl error $code)." -ForegroundColor Red
      switch ($code) {
        6  { Write-Host 'The server name could not be found. Check the FTP server address.' }
        7  { Write-Host 'The server did not answer. Check the address, and that FTP is switched on for the account.' }
        28 { Write-Host 'The server took too long to answer. Try again in a minute.' }
        67 { Write-Host 'The server refused the user name or password.' }
        9  { Write-Host 'The server would not open that folder. Check the folder name.' }
        25 { Write-Host 'The server refused the file. The account may not be allowed to write to that folder.' }
        { $_ -in 35, 64 } { Write-Host 'Secure FTP could not be started. If your host only offers plain FTP, run again with -PlainFtp.' }
        60 { Write-Host "The server's security certificate could not be checked. Use the exact FTP server name your host gives for secure FTP." }
        default { Write-Host 'See the curl message above for the reason.' }
      }
      break
    }
    $done++
    Write-Host ("  sent  " + $rel)
  }
}
finally {
  if (Test-Path $cfgPath) { Remove-Item $cfgPath -Force -ErrorAction SilentlyContinue }
}
$plain = $null

if (-not $failed) {
  # Remember everything except the password.
  try {
    [pscustomobject]@{ host = $FtpHost; user = $User; remoteDir = $RemoteDir } | ConvertTo-Json | Set-Content -Path $settingsPath -Encoding UTF8
  } catch {}
  Write-Host ''
  Write-Host "Done. $done files uploaded." -ForegroundColor Green
  exit 0
}
Write-Host "$done of $($files.Count) files were sent before it stopped." -ForegroundColor Yellow
exit 1
