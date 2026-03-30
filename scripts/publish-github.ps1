# Publishes this repo to GitHub: auth (if needed) + gh repo create --push
$ErrorActionPreference = "Stop"
# scripts/ -> repo root
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
Set-Location $RepoRoot

$Git = "${env:ProgramFiles}\Git\bin\git.exe"
$Gh = "${env:ProgramFiles}\GitHub CLI\gh.exe"

if (-not (Test-Path $Git)) { throw "Git not found at $Git" }
if (-not (Test-Path $Gh)) { throw "GitHub CLI not found at $Gh" }

$RepoName = if ($args.Count -ge 1 -and $args[0]) { $args[0] } else { "kerek" }

Write-Host "=== KEREK GitHub publish ===" -ForegroundColor Cyan
Write-Host "Repo root: $RepoRoot"
Write-Host "Remote name: $RepoName (change: .\scripts\publish-github.ps1 YourRepoName)"

& $Gh auth status 2>$null
if ($LASTEXITCODE -ne 0) {
  Write-Host "`nNot logged in. Starting GitHub authentication (browser or device)..." -ForegroundColor Yellow
  & $Gh auth login --hostname github.com --git-protocol https
}

Write-Host "`nCreating GitHub repo and pushing (branch: main)..." -ForegroundColor Cyan
& $git branch --show-current

# Remove stale origin if present without valid URL
$hasOrigin = (& $git remote) -contains "origin"
if ($hasOrigin) {
  Write-Host "Remote 'origin' already exists. Pushing to origin..."
  & $git push -u origin main
}

if (-not $hasOrigin) {
  & $Gh repo create $RepoName --public --source=. --remote origin --push
}

Write-Host "`nDone. Verify: gh repo view --web" -ForegroundColor Green
