$ErrorActionPreference = 'Stop'

function Invoke-DBAlignerStage([string]$Name, [scriptblock]$Action) {
  $taskClock = [Diagnostics.Stopwatch]::StartNew()
  Write-Output "::group::$Name"
  $global:LASTEXITCODE = 0
  try {
    & $Action
    if ($LASTEXITCODE -ne 0) { throw "$Name failed: $LASTEXITCODE" }
  } finally {
    $taskClock.Stop()
    Write-Output "::endgroup::"
    $taskLine = "| $Name | $([math]::Round($taskClock.Elapsed.TotalSeconds, 1)) s |"
    Write-Output $taskLine
    if ($env:GITHUB_STEP_SUMMARY) { Add-Content -LiteralPath $env:GITHUB_STEP_SUMMARY -Value $taskLine -Encoding UTF8 }
  }
}
