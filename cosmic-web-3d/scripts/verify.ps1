param(
  [switch]$Shots
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Push-Location $root

try {
  $node = $null
  $candidate = Join-Path $env:USERPROFILE ".dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"
  if (Test-Path $candidate) {
    $node = $candidate
  } else {
    $cmd = Get-Command node -ErrorAction SilentlyContinue
    if ($cmd) { $node = $cmd.Source }
  }
  if (-not $node) { throw "node.exe not found. Add Node to PATH or edit this script." }

  & $node --check "app.js"
  if ($LASTEXITCODE -ne 0) { throw "app.js syntax check failed" }

  & $node --check "detail.js"
  if ($LASTEXITCODE -ne 0) { throw "detail.js syntax check failed" }

  & $node --check "textures.js"
  if ($LASTEXITCODE -ne 0) { throw "textures.js syntax check failed" }

  & $node --check "sun_texture.js"
  if ($LASTEXITCODE -ne 0) { throw "sun_texture.js syntax check failed" }

  & $node --check "gallery.js"
  if ($LASTEXITCODE -ne 0) { throw "gallery.js syntax check failed" }

  $js = "const fs=require('fs'),vm=require('vm');const w={};vm.runInNewContext(fs.readFileSync(process.argv[1],'utf8'),{window:w});const d=w.COSMIC_DATA;console.log('superclusters='+d.superclusters.length+' 2mrs='+d.real2mrs.length+' labels='+d.labels.length+' voids='+d.voids.length);if(d.superclusters.length!==46||d.real2mrs.length<2000)process.exit(2);"
  $dataCheck = & $node -e $js "data.js"
  if ($LASTEXITCODE -ne 0) { throw "data.js check failed" }
  Write-Host "JS_OK"
  Write-Host $dataCheck

  if ($Shots) {
    $edge = @(
      "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
      "C:\Program Files\Microsoft\Edge\Application\msedge.exe",
      "C:\Program Files\Google\Chrome\Application\chrome.exe",
      "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
    ) | Where-Object { Test-Path $_ } | Select-Object -First 1

    if (-not $edge) {
      Write-Warning "Edge/Chrome not found; screenshots skipped."
    } else {
      $outDir = Join-Path $root "verify"
      New-Item -ItemType Directory -Force $outDir | Out-Null
      $shots = @(
        @{ Name = "cosmic"; Query = ""; W = 1440; H = 900 },
        @{ Name = "galaxy"; Query = "?detail=galaxy"; W = 1440; H = 900 },
        @{ Name = "solar"; Query = "?detail=solar"; W = 1440; H = 900 },
        @{ Name = "mobile"; Query = "?detail=galaxy"; W = 500; H = 900 }
      )
      foreach ($s in $shots) {
        $png = Join-Path $outDir ($s.Name + ".png")
        $profile = Join-Path $env:TEMP ("dsh-verify-" + [guid]::NewGuid().ToString("N"))
        $url = "file:///" + ($root -replace "\\", "/") + "/index.html" + $s.Query
        $size = "--window-size=" + $s.W + "," + $s.H
        $shotArg = "--screenshot=" + $png
        $profileArg = "--user-data-dir=" + $profile
        & $edge --headless=new --no-sandbox --disable-gpu-sandbox --disable-crash-reporter --hide-scrollbars --force-device-scale-factor=1 $size $shotArg --virtual-time-budget=12000 --use-angle=swiftshader --enable-unsafe-swiftshader --allow-file-access-from-files $profileArg --no-first-run $url 2>$null | Out-Null
        if (Test-Path $png) {
          Write-Host ("shot: " + $png)
        } else {
          Write-Warning ("screenshot failed: " + $s.Name)
        }
      }
      Write-Host "shots dir: $outDir"
    }
  }
} finally {
  Pop-Location
}
