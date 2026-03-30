# Publishes this repo to GitHub: auth (if needed) + gh repo create --push
# Note: Works in Windows PowerShell 5.1 and PowerShell 7+. stderr from `gh` is merged so Stop doesn't abort.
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

# gh writes to stderr when not logged in; merge streams so no NativeCommandError / Stop interaction.
$prev = $ErrorActionPreference
$ErrorActionPreference = "SilentlyContinue"
$null = & $Gh auth status 2>&1
$loggedIn = ($LASTEXITCODE -eq 0)
$ErrorActionPreference = $prev

if (-not $loggedIn) {
  Write-Host "`nNot logged in. Starting GitHub authentication (browser or device)..." -ForegroundColor Yellow
  & $Gh auth login --hostname github.com --git-protocol https
  if ($LASTEXITCODE -ne 0) {
    throw "gh auth login failed (exit $LASTEXITCODE)."
  }
}

Write-Host "`nCreating GitHub repo and pushing (branch: main)..." -ForegroundColor Cyan
& $Git branch --show-current

$hasOrigin = (& $Git remote) -contains "origin"
if ($hasOrigin) {
  Write-Host "Remote 'origin' already exists. Pushing to origin..."
  & $Git push -u origin main
  if ($LASTEXITCODE -ne 0) { throw "git push failed (exit $LASTEXITCODE)." }
} else {
  & $Gh repo create $RepoName --public --source=. --remote origin --push
  if ($LASTEXITCODE -ne 0) { throw "gh repo create failed (exit $LASTEXITCODE)." }
}

Write-Host "`nDone. Verify: gh repo view --web" -ForegroundColor Green
