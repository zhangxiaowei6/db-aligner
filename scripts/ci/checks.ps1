param([ValidateSet('frontend', 'java', 'all')][string]$Lane = 'all')
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot/common.ps1"
$taskRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
Push-Location $taskRoot
try {
  New-Item -ItemType Directory -Force -Path '.tools/ci' | Out-Null
  if ($env:GITHUB_STEP_SUMMARY) { Add-Content -LiteralPath $env:GITHUB_STEP_SUMMARY -Value "`n| Check stage | Duration |`n| --- | --- |" -Encoding UTF8 }
  if ($Lane -ne 'java') {
    Invoke-DBAlignerStage 'CI policy tests' { & npm.cmd run ci:test }
    Invoke-DBAlignerStage 'TypeScript' { & npm.cmd run typecheck }
    Invoke-DBAlignerStage 'Frontend tests' { & npm.cmd run test -w desktop -- --reporter=default --reporter=json --outputFile=../.tools/ci/frontend-tests.json }
    Invoke-DBAlignerStage 'Frontend production build' { & npm.cmd run build }
    Invoke-DBAlignerStage 'Release consistency' { & npm.cmd run release:check }
    & node "$PSScriptRoot/evidence.mjs" record frontend
    if ($LASTEXITCODE -ne 0) { throw 'Frontend evidence invalid' }
  }
  if ($Lane -ne 'frontend') {
    # Delete only the owned report files so stale suites cannot prove a fresh test run.
    if (Test-Path -LiteralPath 'engine/target/surefire-reports') {
      Get-ChildItem -LiteralPath 'engine/target/surefire-reports' -File | Remove-Item -Force
    }
    Invoke-DBAlignerStage 'Java default tests' { & "$taskRoot/scripts/mvn.ps1" test }
    & node "$PSScriptRoot/evidence.mjs" record java
    if ($LASTEXITCODE -ne 0) { throw 'Java evidence invalid' }
  }
} finally { Pop-Location }
