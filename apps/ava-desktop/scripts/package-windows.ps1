# Build the one-file Windows installer (.exe) with NSIS.
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$Version = "0.1.0"
$Res = Join-Path $Root "stage\resources"
$Bin = Join-Path $Root "target\release\ava-desktop.exe"
if (-not (Test-Path $Bin)) { throw "package-windows: build the release binary first ($Bin)" }
if (-not (Test-Path "$Res\bundle.manifest.json")) { throw "package-windows: stage resources first ($Res)" }
$Dist = Join-Path $Root "dist"
New-Item -ItemType Directory -Force -Path $Dist | Out-Null
$Out = Join-Path $Dist "ava-desktop-windows-setup.exe"
$Icon = Join-Path $Res "icons\icon.ico"
$Nsi = Join-Path $Root "packaging\windows\installer.nsi"
$makensis = (Get-Command makensis -ErrorAction SilentlyContinue)
if (-not $makensis) {
  # NSIS default install path on Windows runners
  $candidate = Join-Path ${env:ProgramFiles(x86)} "NSIS\makensis.exe"
  if (Test-Path $candidate) { $makensis = Get-Item $candidate } else { throw "makensis not found; install NSIS (choco install nsis -y)" }
} else { $makensis = Get-Item $makensis.Source }
& $makensis.Source "/DVERSION=$Version" "/DSTAGE=$Res" "/DAPPEXE=$Bin" "/DICON=$Icon" "/DOUTFILE=$Out" $Nsi
if ($LASTEXITCODE -ne 0) { throw "makensis failed with exit code $LASTEXITCODE" }
$bytes = (Get-Item $Out).Length
Write-Host "packaged: $Out ($bytes bytes)"
Set-Content -Path (Join-Path $Dist "windows-size.txt") -Value "installer_bytes=$bytes" -Encoding ascii
