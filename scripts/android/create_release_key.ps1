<#
.SYNOPSIS
  Creates the key that signs ChessForge's Android releases (P14-S06).

.DESCRIPTION
  Run it on your own computer:

    powershell -ExecutionPolicy Bypass -File scripts\android\create_release_key.ps1

  It makes a folder "ChessForge-signing" in your user folder with the key and a
  text file for GitHub, and prints what to do next. It sends nothing anywhere.
  It never replaces a key that is already there: run again, it asks for that
  key's password and writes the text file and the fingerprint once more.

  LOSING THIS KEY MEANS NO MORE UPDATES: phones that have the app would refuse
  every later version. Keep two copies, and the password with them.
#>
[CmdletBinding()]
param(
  [string]$Folder = (Join-Path $HOME "ChessForge-signing"),
  # Asked for when it is left out.
  [securestring]$Password
)
$ErrorActionPreference = "Stop"

function Get-Plain([securestring]$Secret) {
  (New-Object System.Net.NetworkCredential("", $Secret)).Password
}

# .NET does not know PowerShell's current folder.
$Folder = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Folder)

$found = Get-Command keytool -ErrorAction SilentlyContinue
$keytool = if ($found) { $found.Source } else {
  $places = @($env:JAVA_HOME, "$env:ProgramFiles\Android\Android Studio\jbr") |
    Where-Object { $_ }
  $places | ForEach-Object { Join-Path $_ "bin\keytool.exe" } |
    Where-Object { Test-Path $_ } | Select-Object -First 1
}
if (-not $keytool) {
  throw "keytool was not found. It comes with Java: install Java 17 or newer, open a new window and run this again."
}

$keystore = Join-Path $Folder "chessforge-release.keystore"
$isNew = -not (Test-Path $keystore)
if (-not $isNew) {
  Write-Host "There is already a key at $keystore. It stays as it is."
}

if (-not $Password) {
  if ($isNew) {
    Write-Host "Choose a password for the key: at least 12 letters, digits or signs of an English keyboard."
    Write-Host "Nothing shows while you type. To paste, click the right mouse button."
  }
  $Password = Read-Host "Password" -AsSecureString
  if ($isNew) {
    $again = Read-Host "The same password again" -AsSecureString
    if ((Get-Plain $Password) -cne (Get-Plain $again)) { throw "The two passwords differ. Run this again." }
  }
}
$plain = Get-Plain $Password
if ($isNew) {
  if ($plain.Length -lt 12) { throw "The password is shorter than 12 characters. Run this again." }
  # keytool takes no others, and a pasted control character would be lost.
  if ($plain -cnotmatch '^[\x21-\x7E]+$') {
    throw "The password has a space or a character that is not on an English keyboard. Run this again with another."
  }
}

New-Item -ItemType Directory -Force -Path $Folder | Out-Null
# Through the environment, so that the password is in no command line.
$env:CHESSFORGE_KEY_PASSWORD = $plain
try {
  # keytool writes to the error stream also when all is well.
  $ErrorActionPreference = "Continue"
  if ($isNew) {
    $answer = & $keytool -genkeypair -keystore $keystore -storetype PKCS12 -alias chessforge `
      -keyalg RSA -keysize 4096 -validity 36500 -dname "CN=ChessForge" `
      -storepass:env CHESSFORGE_KEY_PASSWORD 2>&1 | Out-String
    if ($LASTEXITCODE -ne 0) { throw "keytool could not make the key. It says: $answer" }
  }
  $listing = & $keytool -list -v -keystore $keystore -alias chessforge `
    -storepass:env CHESSFORGE_KEY_PASSWORD 2>&1 | Out-String
  if ($LASTEXITCODE -ne 0) { throw "The key could not be opened. Is the password right? keytool says: $listing" }
} finally {
  $ErrorActionPreference = "Stop"
  Remove-Item Env:CHESSFORGE_KEY_PASSWORD
}
if ($listing -notmatch "SHA256:\s*([0-9A-Fa-f:]{95})") { throw "The key's fingerprint could not be read. The key is made; run this again." }
$fingerprint = $Matches[1].Replace(":", "").ToLowerInvariant()

$secretFile = Join-Path $Folder "ANDROID_KEYSTORE_BASE64.txt"
[System.IO.File]::WriteAllText($secretFile, [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($keystore)))

Write-Host ""
Write-Host "The key is ready: $keystore"
Write-Host ""
Write-Host "1. Copy that file to two safe places, such as a password manager and a USB stick,"
Write-Host "   and keep the password with it. Without them the app can never be updated."
Write-Host "2. On GitHub open the repository, Settings, Environments, and make the environment"
Write-Host "   android-release as the guide says. Add two environment secrets:"
Write-Host "     ANDROID_KEYSTORE_BASE64    everything in $secretFile"
Write-Host "     ANDROID_KEYSTORE_PASSWORD  the password"
Write-Host "3. Delete $secretFile"
Write-Host "4. Send Claude this line. It is public, and lets the release check that it has the right key:"
Write-Host ""
Write-Host "   $fingerprint"
Write-Host ""
Write-Host "The guide: docs\release\android_packaging_guide.md, section 5."
