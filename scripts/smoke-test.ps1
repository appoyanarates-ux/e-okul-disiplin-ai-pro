# Kurulum dosyasını gerçek Windows'ta kurar, programı açar, sayfanın yüklendiğini doğrular ve kaldırır.
$ErrorActionPreference = 'Stop'
$dir = Join-Path $env:RUNNER_TEMP 'DisiplinTest'
$p = Start-Process 'release/E-Okul-Disiplin-AI-Pro-Setup.exe' -ArgumentList '/S', "/D=$dir" -PassThru -Wait
if ($p.ExitCode -ne 0) { throw "Kurulum hata kodu: $($p.ExitCode)" }
$exe = Join-Path $dir 'E-Okul Disiplin AI Pro.exe'
if (-not (Test-Path $exe)) { throw 'Program kurulmadi' }
Get-Process 'E-Okul Disiplin AI Pro' -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Process $exe -ArgumentList '--remote-debugging-port=9333'
$ok = $false
for ($i = 0; $i -lt 30 -and -not $ok; $i++) {
  Start-Sleep 2
  try {
    $env:SMOKE_VERSION = (Get-Content package.json -Raw | ConvertFrom-Json).version
    node scripts/smoke-check.mjs
    $ok = ($LASTEXITCODE -eq 0)
  } catch { }
}
Get-Process 'E-Okul Disiplin AI Pro' -ErrorAction SilentlyContinue | Stop-Process -Force
if (-not $ok) { throw 'Program acildi ama sayfa yuklenmedi' }
Start-Sleep 2
$un = Get-ChildItem $dir -Filter 'Uninstall*.exe' | Select-Object -First 1
if (-not $un) { throw 'Kaldirma programi yok' }
Start-Process $un.FullName -ArgumentList '/S', "_?=$dir" -Wait
if (Test-Path $exe) { throw 'Program kaldirilamadi' }
Write-Host 'Kurulum, acilis ve kaldirma testi basarili'
