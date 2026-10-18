function Get-DBAlignerHash([string]$LiteralPath,[ValidateSet('SHA256','SHA512')][string]$Algorithm='SHA256') {
 $taskHasher=if ($Algorithm -eq 'SHA256') { [Security.Cryptography.SHA256]::Create() } else { [Security.Cryptography.SHA512]::Create() }
 $taskStream=[IO.File]::OpenRead($LiteralPath)
 try { return [BitConverter]::ToString($taskHasher.ComputeHash($taskStream)).Replace('-','').ToLowerInvariant() } finally { $taskStream.Dispose();$taskHasher.Dispose() }
}
function Assert-DBAlignerToolPath([string]$Path,[string]$Root) {
 $taskResolved=[IO.Path]::GetFullPath($Path)
 $taskOwnedRoot=[IO.Path]::GetFullPath($Root).TrimEnd('\','/')
 $taskBoundary=$taskOwnedRoot+[IO.Path]::DirectorySeparatorChar
 if (!$taskResolved.StartsWith($taskBoundary,[StringComparison]::OrdinalIgnoreCase)) { throw 'Tool path leaves the intended project tools directory' }
 $taskAncestor=$taskResolved
 while ($taskAncestor -and ($taskAncestor.StartsWith($taskBoundary,[StringComparison]::OrdinalIgnoreCase) -or [string]::Equals($taskAncestor,$taskOwnedRoot,[StringComparison]::OrdinalIgnoreCase))) {
  $taskItem=Get-Item -LiteralPath $taskAncestor -Force -ErrorAction SilentlyContinue
  if ($taskItem -and $taskItem.LinkType) { throw 'Tool path contains a symbolic link or junction' }
  if ([string]::Equals($taskAncestor,$taskOwnedRoot,[StringComparison]::OrdinalIgnoreCase)) { break }
  $taskAncestor=Split-Path -Parent $taskAncestor
 }
}

function Get-DBAlignerVerifiedArchive([string]$Path, [string]$Url, [string]$ExpectedHash, [ValidateSet('SHA256','SHA512')][string]$Algorithm='SHA256') {
 $taskToolsRoot = Join-Path (Split-Path -Parent $PSScriptRoot) '.tools'
 Assert-DBAlignerToolPath $Path $taskToolsRoot
 if ((Test-Path -LiteralPath $Path) -and (Get-DBAlignerHash $Path $Algorithm) -ne $ExpectedHash.ToLowerInvariant()) {
  Remove-Item -LiteralPath $Path -Force
 }
 if (!(Test-Path -LiteralPath $Path)) {
  $taskPartial = "$Path.part"
  Invoke-WebRequest $Url -OutFile $taskPartial
  if ((Get-DBAlignerHash $taskPartial $Algorithm) -ne $ExpectedHash.ToLowerInvariant()) {
   Remove-Item -LiteralPath $taskPartial -Force
   throw 'Downloaded tool archive checksum mismatch'
  }
  Move-Item -LiteralPath $taskPartial -Destination $Path -Force
 }
 return $Path
}
