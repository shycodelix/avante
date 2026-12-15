# Stage every runtime dependency inside apps\ava-desktop\stage\resources.
# Windows PowerShell. Linux/macOS uses stage.sh.
$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$Repo = Split-Path -Parent (Split-Path -Parent $Root)
$Work = Join-Path $env:RUNNER_TEMP "ava-desktop-stage"
if (-not $env:RUNNER_TEMP) { $Work = Join-Path $env:TEMP "ava-desktop-stage" }
$Stage = Join-Path $Root "stage"
$Res = Join-Path $Stage "resources"
if (Test-Path $Stage) { Remove-Item -Recurse -Force $Stage }
New-Item -ItemType Directory -Force -Path $Res, "$Res\bin", "$Res\fcc\src", "$Res\certs", "$Res\fonts", "$Res\icons", "$Res\licenses", "$Work\llama", "$Work\dl" | Out-Null

function Say($m) { Write-Host "stage[windows]: $m" }
function Sha256Of($p) { (Get-FileHash -Algorithm SHA256 -Path $p).Hash.ToLower() }
function FetchChecked($url, $sha, $dest) {
  Say "download $(Split-Path -Leaf $dest)"
  Invoke-WebRequest -Uri $url -OutFile $dest -UseBasicParsing
  $got = Sha256Of $dest
  if ($got -ne $sha) { throw "sha256 mismatch for $dest`: got $got want $sha" }
}

# assets
Copy-Item "$Root\assets\fonts\dm-sans-variable.ttf" "$Res\fonts\"
Copy-Item "$Root\assets\fonts\silkscreen.ttf" "$Res\fonts\"
Copy-Item "$Root\assets\fonts\dm-sans-OFL.txt" "$Res\fonts\"
Copy-Item "$Root\assets\fonts\silkscreen-OFL.txt" "$Res\fonts\"
Copy-Item "$Root\assets\cacert.pem" "$Res\certs\cacert.pem"
Copy-Item "$Root\assets\ffmpeg.LICENSE" "$Res\licenses\ffmpeg.LICENSE"
Copy-Item "$Root\assets\llama.cpp.LICENSE" "$Res\licenses\llama.cpp.LICENSE"
Copy-Item "$Root\assets\PYTHON_LICENSE.txt" "$Res\licenses\PYTHON_LICENSE.txt"
Copy-Item "$Root\assets\cacert.LICENSE.txt" "$Res\licenses\cacert.LICENSE.txt"
Copy-Item "$Repo\vendor\free-claude-code\LICENSE" "$Res\licenses\free-claude-code.LICENSE"
Copy-Item "$Root\THIRD_PARTY_NOTICES.md" "$Res\THIRD_PARTY_NOTICES.md"
python "$Root\packaging\make_icons.py" --out "$Res\icons"

# Rust binaries
Say "cargo build --release (ava-desktop with wgpu, ava-engine-sidecar)"
cargo build --release --manifest-path "$Root\Cargo.toml" -p ava-desktop --features wgpu-render
if ($LASTEXITCODE -ne 0) { throw "cargo build failed" }
cargo build --release --manifest-path "$Root\Cargo.toml" -p ava-engine-sidecar
if ($LASTEXITCODE -ne 0) { throw "cargo build failed" }
Copy-Item "$Root\target\release\ava-engine-sidecar.exe" "$Res\bin\ava-engine-sidecar.exe"

# ffmpeg (static) and llama.cpp CPU
FetchChecked "https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1/ffmpeg-win32-x64.gz" `
  "8883a3dffbd0a16cf4ef95206ea05283f78908dbfb118f73c83f4951dcc06d77" "$Work\dl\ffmpeg.gz"
Add-Type -AssemblyName System.IO.Compression.FileSystem
$in = [System.IO.File]::OpenRead("$Work\dl\ffmpeg.gz")
$gz = New-Object System.IO.Compression.GZipStream($in, [System.IO.Compression.CompressionMode]::Decompress)
$out = [System.IO.File]::Create("$Res\bin\ffmpeg.exe")
$gz.CopyTo($out)
$out.Close(); $gz.Close(); $in.Close()

FetchChecked "https://github.com/ggml-org/llama.cpp/releases/download/b12977/llama-b12977-bin-win-cpu-x64.zip" `
  "1c61e1b217253870cd32b1f8b066c8d9873776b30a3f26720f33468361dd78f8" "$Work\dl\llama.zip"
Expand-Archive -Path "$Work\dl\llama.zip" -DestinationPath "$Work\llama" -Force
$llamaBin = Get-ChildItem -Path "$Work\llama" -Recurse -Filter "llama-server.exe" | Select-Object -First 1
if (-not $llamaBin) { throw "llama-server.exe not found in the archive" }
Copy-Item $llamaBin.FullName "$Res\bin\llama-server.exe"
Get-ChildItem -Path "$Work\llama" -Recurse -File -Filter "*.dll" | ForEach-Object { Copy-Item $_.FullName "$Res\bin\" -Force }

# FCC with its own CPython and site-packages
if (-not (Get-Command uv -ErrorAction SilentlyContinue)) {
  Say "installing uv (build tool only; not shipped)"
  Invoke-RestMethod https://astral.sh/uv/install.ps1 | Invoke-Expression
  $env:Path = "$env:USERPROFILE\.local\bin;$env:Path"
}
Say "uv python install 3.12"
uv python install 3.12
if ($LASTEXITCODE -ne 0) { throw "uv python install failed" }
Say "uv sync vendor/free-claude-code"
$env:UV_PROJECT_ENVIRONMENT = "$Work\fcc-venv"
$env:UV_PYTHON_PREFERENCE = "only-managed"
$env:UV_PYTHON = "3.12"
uv sync --frozen --no-dev --no-install-project --project "$Repo\vendor\free-claude-code"
if ($LASTEXITCODE -ne 0) { throw "uv sync failed" }
$basePy = (uv python find 3.12).Trim()
# Windows python-build-standalone puts python.exe at the prefix root.
$pyPrefix = Split-Path -Parent $basePy
Say "bundling CPython from $pyPrefix"
New-Item -ItemType Directory -Force -Path "$Res\fcc\python" | Out-Null
Copy-Item -Recurse -Force "$pyPrefix\*" "$Res\fcc\python\"
New-Item -ItemType Directory -Force -Path "$Res\fcc\site-packages" | Out-Null
$sp = Get-ChildItem -Path "$Work\fcc-venv" -Recurse -Directory -Filter "site-packages" | Select-Object -First 1
if (-not $sp) { throw "FCC site-packages not found" }
Copy-Item -Recurse -Force "$($sp.FullName)\*" "$Res\fcc\site-packages\"
New-Item -ItemType Directory -Force -Path "$Res\fcc\src\free_claude_code" | Out-Null
Copy-Item -Recurse -Force "$Repo\vendor\free-claude-code\src\free_claude_code\*" "$Res\fcc\src\free_claude_code\"
Copy-Item "$Root\packaging\fcc\run_fcc.py" "$Res\fcc\run_fcc.py"
python "$Root\scripts\sanitize_python.py" "$Res\fcc"
if ($LASTEXITCODE -ne 0) { throw "sanitize_python failed" }
Get-ChildItem -Path "$Res\fcc" -Recurse -Include *.a,*.pyc,*.pyo | Remove-Item -Force -ErrorAction SilentlyContinue
if (Test-Path "$Res\fcc\python\Lib\site-packages") { Remove-Item -Recurse -Force "$Res\fcc\python\Lib\site-packages" }
if (-not (Test-Path "$Res\fcc\python\python.exe")) {
  $alt = Get-ChildItem -Path "$Res\fcc\python" -Filter "python3*.exe" | Select-Object -First 1
  if ($alt) { Copy-Item $alt.FullName "$Res\fcc\python\python.exe" } else { throw "bundled python.exe not found" }
}

# symlink guard: Windows python may contain symlinks; make sure none leave the stage
Get-ChildItem -Path $Stage -Recurse -Force | Where-Object { $_.Attributes -band [IO.FileAttributes]::ReparsePoint } | ForEach-Object {
  $target = $_.Target
  if ($target -and ($target -notlike "$Stage*")) { throw "stage: reparse point escapes the stage: $($_.FullName) -> $target" }
}

python "$Root\scripts\write_manifest.py" "$Res" "windows"
if ($LASTEXITCODE -ne 0) { throw "write_manifest failed" }
$size = (Get-ChildItem -Recurse $Res | Measure-Object -Property Length -Sum).Sum
Say "staged $([math]::Round($size/1MB,1)) MB at $Res"
