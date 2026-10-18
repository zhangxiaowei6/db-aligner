param([switch]$Unsigned, [switch]$SeparateTests)
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot/ci/common.ps1"
if ($SeparateTests -and $env:GITHUB_ACTIONS -ne 'true') {
  throw 'SeparateTests is restricted to CI; local distribution builds must run the default Java tests'
}
$taskRoot = Split-Path -Parent $PSScriptRoot
Push-Location $taskRoot
try {
  if ($env:GITHUB_STEP_SUMMARY) { Add-Content -LiteralPath $env:GITHUB_STEP_SUMMARY -Value "`n| Build stage | Duration |`n| --- | --- |" -Encoding UTF8 }
  Invoke-DBAlignerStage 'Java package' {
    if ($SeparateTests) { & "$PSScriptRoot/mvn.ps1" package '-DskipTests' }
    else { & "$PSScriptRoot/mvn.ps1" package }
  }
  Invoke-DBAlignerStage 'React build' { & npm.cmd run build }
  Invoke-DBAlignerStage 'Bundled Java runtime' { & "$PSScriptRoot/runtime.ps1" }
  Invoke-DBAlignerStage 'Licenses' { & "$PSScriptRoot/licenses.ps1" }
  Invoke-DBAlignerStage 'Clean distribution staging' { & "$PSScriptRoot/clean-release.ps1" }
  Invoke-DBAlignerStage 'Rust and NSIS' {
    if ($Unsigned) { & "$PSScriptRoot/tauri.ps1" build-unsigned }
    else { & "$PSScriptRoot/tauri.ps1" build }
  }
  Invoke-DBAlignerStage 'Portable ZIP and checksums' {
    & "$PSScriptRoot/release-files.ps1" -Unsigned:$Unsigned
  }
} finally { Pop-Location }
