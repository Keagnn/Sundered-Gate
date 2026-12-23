$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
function Sync-Game {
    $branch = git branch --show-current
    if ($LASTEXITCODE -ne 0 -or $branch -ne 'main') { Write-Warning 'Switch to main to enable sync.'; return }
    $dirty = git status --porcelain
    if ($LASTEXITCODE -ne 0 -or $dirty) { Write-Warning 'Local changes detected; skipping sync.'; return }
    git fetch origin main --quiet
    if ($LASTEXITCODE -ne 0) { Write-Warning 'Fetch failed; retrying later.'; return }
    $before = git rev-parse HEAD
    $remote = git rev-parse origin/main
    if ($before -eq $remote) { return }
    git merge --ff-only origin/main
    if ($LASTEXITCODE -ne 0) { Write-Warning 'Cannot fast-forward; local commits preserved.'; return }
    Write-Host 'Updated game from GitHub.'
}
Sync-Game
$env:SG_AUTO_SYNC = '1'
$env:PORT = '3000'
node scripts/assemble-audio.mjs
if ($LASTEXITCODE -ne 0) { throw 'Audio assembly failed.' }
$server = Start-Process node -ArgumentList 'server/dev.mjs' -NoNewWindow -PassThru
try {
    Start-Sleep -Seconds 2
    if ($server.HasExited) { throw 'Local server failed to start. Check port 3000.' }
    Start-Process 'http://localhost:3000'
    Write-Host 'Auto-sync enabled. Keep this window open. Gameplay will not auto-refresh.'
    while (-not $server.HasExited) {
        Start-Sleep -Seconds 10
        Sync-Game
    }
} finally {
    if (-not $server.HasExited) { Stop-Process -Id $server.Id }
}
