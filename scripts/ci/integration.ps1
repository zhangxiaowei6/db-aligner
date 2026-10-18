$ErrorActionPreference = 'Stop'
. "$PSScriptRoot/common.ps1"
$taskRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
Push-Location $taskRoot
try {
  Invoke-DBAlignerStage 'MySQL 5.7 prepare' { & './scripts/mysql-test-server.ps1' -Version 5.7.44 -Port 33957 }
  Invoke-DBAlignerStage 'MySQL 8.0 prepare' { & './scripts/mysql-test-server.ps1' -Version 8.0.45 -Port 33980 }
  Invoke-DBAlignerStage 'MySQL 8.4 prepare' { & './scripts/mysql-test-server.ps1' -Version 8.4.8 -Port 33984 }
  Invoke-DBAlignerStage 'PostgreSQL prepare' { & './scripts/postgresql-test-server.ps1' -Port 33917 }
  if (Test-Path -LiteralPath 'engine/target/surefire-reports') {
    Get-ChildItem -LiteralPath 'engine/target/surefire-reports' -File | Remove-Item -Force
  }
  Invoke-DBAlignerStage 'Database and packaged client integration' {
    & './scripts/mvn.ps1' test '-Pci-integration' '-Ddbaligner.mysql.versions=5.7.44,8.0.45,8.4.8' '-Ddbaligner.postgresql.test=true' '-Ddbaligner.native.smoke=true'
  }
  & node "$PSScriptRoot/evidence.mjs" integration
  if ($LASTEXITCODE -ne 0) { throw 'Incomplete integration evidence' }
} finally {
  # Always attempt both cleanup operations, including after partial startup failure.
  try { & './scripts/mysql-test-stop.ps1' }
  finally {
    try { & './scripts/postgresql-test-stop.ps1' }
    finally { Pop-Location }
  }
}
