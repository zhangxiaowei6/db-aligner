param([string]$ExistingManifest)
$ErrorActionPreference = 'Stop'
$taskRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
if ($ExistingManifest) {
  $taskManifest = Get-Content -Raw -LiteralPath $ExistingManifest | ConvertFrom-Json
} else {
  $taskAsset = @(Invoke-RestMethod 'https://api.adoptium.net/v3/assets/latest/21/hotspot?architecture=x64&image_type=jdk&os=windows&vendor=eclipse')[0]
  $taskMavenUrl = 'https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/3.9.11/apache-maven-3.9.11-bin.zip'
  $taskMavenHash = (Invoke-RestMethod ($taskMavenUrl + '.sha512')).Trim().Split(' ')[0].ToLowerInvariant()
  if ($taskAsset.binary.package.checksum -notmatch '^[a-fA-F0-9]{64}$' -or $taskMavenHash -notmatch '^[a-f0-9]{128}$') { throw 'Invalid official tool checksum' }
  $taskJavaVersion = $taskAsset.release_name -replace '^jdk-', ''
  if ($taskJavaVersion -notmatch '^21\.[0-9.]+\+[0-9]+$') { throw 'Unexpected Java 21 release name' }
  $taskManifest = [ordered]@{
    # The API semver field can encode the fourth version component into its build.
    # release_name matches JAVA_RUNTIME_VERSION after removing the LTS suffix.
    jdk = @{ version = $taskJavaVersion; url = $taskAsset.binary.package.link; sha256 = $taskAsset.binary.package.checksum.ToLowerInvariant() }
    maven = @{ version = '3.9.11'; url = $taskMavenUrl; sha512 = $taskMavenHash }
  }
}
if ($taskManifest.jdk.version -notmatch '^21\.[0-9.]+\+[0-9]+$' -or $taskManifest.maven.version -ne '3.9.11' -or $taskManifest.jdk.sha256 -notmatch '^[a-f0-9]{64}$' -or $taskManifest.maven.sha512 -notmatch '^[a-f0-9]{128}$') { throw 'Invalid frozen toolchain manifest' }
New-Item -ItemType Directory -Force -Path "$taskRoot/.tools/ci" | Out-Null
[IO.File]::WriteAllText("$taskRoot/.tools/ci/toolchain.json", ($taskManifest | ConvertTo-Json -Depth 5), [Text.UTF8Encoding]::new($false))
if ($env:GITHUB_OUTPUT) {
  Add-Content -LiteralPath $env:GITHUB_OUTPUT -Value "jdk-key=$($taskManifest.jdk.version)-$($taskManifest.jdk.sha256)" -Encoding UTF8
  Add-Content -LiteralPath $env:GITHUB_OUTPUT -Value "maven-key=$($taskManifest.maven.version)-$($taskManifest.maven.sha512)" -Encoding UTF8
}
