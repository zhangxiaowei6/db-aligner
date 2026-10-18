param([string]$Manifest)
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot/common.ps1"
$taskRoot = Split-Path -Parent $PSScriptRoot
$taskTools = Join-Path $taskRoot '.tools'
New-Item -ItemType Directory -Force -Path $taskTools | Out-Null
if ($Manifest) {
  $taskPinned = Get-Content -Raw -LiteralPath $Manifest | ConvertFrom-Json
  $taskJdkZip = Get-DBAlignerVerifiedArchive (Join-Path $taskTools 'jdk.zip') $taskPinned.jdk.url $taskPinned.jdk.sha256
  $taskMavenZip = Get-DBAlignerVerifiedArchive (Join-Path $taskTools 'maven.zip') $taskPinned.maven.url $taskPinned.maven.sha512 SHA512
  $taskInstalledRelease = Join-Path $taskTools 'jdk/release'
  $taskInstalledVersion = if (Test-Path -LiteralPath $taskInstalledRelease) { [regex]::Match([IO.File]::ReadAllText($taskInstalledRelease), 'JAVA_RUNTIME_VERSION="([^"]+)"').Groups[1].Value.Replace('-LTS', '') } else { '' }
  foreach ($taskToolName in @('jdk', 'maven')) {
    $taskToolDirectory = Join-Path $taskTools $taskToolName
    $taskToolValid = if ($taskToolName -eq 'jdk') { $taskInstalledVersion -eq $taskPinned.jdk.version -and (Test-Path "$taskToolDirectory/bin/java.exe") } else { (Test-Path "$taskToolDirectory/bin/mvn.cmd") -and (Test-Path "$taskToolDirectory/lib/maven-core-$($taskPinned.maven.version).jar") }
    if ((Test-Path -LiteralPath $taskToolDirectory) -and !$taskToolValid) {
      Assert-DBAlignerToolPath $taskToolDirectory $taskTools
      if ((Get-Item -LiteralPath $taskToolDirectory).LinkType) { throw 'Refusing to replace a linked tool directory' }
      Remove-Item -LiteralPath $taskToolDirectory -Recurse -Force
    }
  }
}
if (!(Test-Path (Join-Path $taskTools 'jdk/bin/java.exe'))) {
  $taskZip = Join-Path $taskTools 'jdk.zip'
  if (!$Manifest) {
    $taskAsset = (Invoke-RestMethod 'https://api.adoptium.net/v3/assets/latest/21/hotspot?architecture=x64&image_type=jdk&os=windows')[0]
    $taskZip = Get-DBAlignerVerifiedArchive $taskZip $taskAsset.binary.package.link $taskAsset.binary.package.checksum
  }
  $taskExtract = Join-Path $taskTools 'jdk-extract'
  Expand-Archive -LiteralPath $taskZip -DestinationPath $taskExtract -Force
  $taskJdk = Get-ChildItem -LiteralPath $taskExtract -Directory | Select-Object -First 1
  Assert-DBAlignerToolPath $taskJdk.FullName $taskTools
  Assert-DBAlignerToolPath (Join-Path $taskTools 'jdk') $taskTools
  Move-Item -LiteralPath $taskJdk.FullName -Destination (Join-Path $taskTools 'jdk')
}
if (!(Test-Path (Join-Path $taskTools 'maven/bin/mvn.cmd'))) {
  $taskUrl = 'https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/3.9.11/apache-maven-3.9.11-bin.zip'
  $taskZip = Join-Path $taskTools 'maven.zip'
  if (!$Manifest) {
    $taskHash = (Invoke-RestMethod ($taskUrl + '.sha512')).Trim().Split(' ')[0]
    $taskZip = Get-DBAlignerVerifiedArchive $taskZip $taskUrl $taskHash SHA512
  }
  Expand-Archive -LiteralPath $taskZip -DestinationPath $taskTools -Force
  Assert-DBAlignerToolPath (Join-Path $taskTools 'apache-maven-3.9.11') $taskTools
  Assert-DBAlignerToolPath (Join-Path $taskTools 'maven') $taskTools
  Move-Item -LiteralPath (Join-Path $taskTools 'apache-maven-3.9.11') -Destination (Join-Path $taskTools 'maven')
}
if ($Manifest) {
  $taskActualVersion = [regex]::Match([IO.File]::ReadAllText((Join-Path $taskTools 'jdk/release')), 'JAVA_RUNTIME_VERSION="([^"]+)"').Groups[1].Value.Replace('-LTS', '')
  if ($taskActualVersion -ne $taskPinned.jdk.version -or !(Test-Path -LiteralPath (Join-Path $taskTools "maven/lib/maven-core-$($taskPinned.maven.version).jar"))) { throw 'Prepared tool versions do not match official metadata' }
}
Write-Output 'Project-local Java 21 and Maven are ready.'
