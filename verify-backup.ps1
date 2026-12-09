param(
    [Parameter(Mandatory = $true)]
    [string]$BackupPath
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath $BackupPath).Path
$metadata = Join-Path $root '_backup-metadata'
$checksumPath = Join-Path $metadata 'SHA256SUMS.tsv'
$bundlePath = Join-Path $metadata 'git-history.bundle'

if (!(Test-Path -LiteralPath $checksumPath -PathType Leaf)) {
    throw 'Checksum manifest not found.'
}
if (!(Test-Path -LiteralPath $bundlePath -PathType Leaf)) {
    throw 'Git bundle not found.'
}

$lines = Get-Content -LiteralPath $checksumPath
$failures = [System.Collections.Generic.List[string]]::new()
$listed = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::OrdinalIgnoreCase)

foreach ($line in $lines) {
    $parts = $line -split "`t", 2
    if ($parts.Count -ne 2 -or $parts[0] -notmatch '^[0-9A-Fa-f]{64}$') {
        $failures.Add('Malformed checksum entry')
        continue
    }
    $relativePath = $parts[1]
    $null = $listed.Add($relativePath)
    $filePath = Join-Path $root $relativePath
    if (!(Test-Path -LiteralPath $filePath -PathType Leaf)) {
        $failures.Add("Missing: $relativePath")
        continue
    }
    $actualHash = (Get-FileHash -LiteralPath $filePath -Algorithm SHA256).Hash
    if ($actualHash -ne $parts[0].ToUpperInvariant()) {
        $failures.Add("Checksum mismatch: $relativePath")
    }
}

$files = Get-ChildItem -LiteralPath $root -File -Recurse -Force | Where-Object {
    $_.FullName -notlike "$metadata\*" -and $_.FullName -ne (Join-Path $root 'BACKUP_MANIFEST.md')
}
foreach ($file in $files) {
    $relativePath = $file.FullName.Substring($root.Length + 1)
    if (!$listed.Contains($relativePath)) {
        $failures.Add("Unlisted: $relativePath")
    }
}

$ErrorActionPreference = 'Continue'
& git -C $root bundle verify $bundlePath 2>&1 | Out-Null
$bundleExit = $LASTEXITCODE
& git -C $root fsck --full --no-reflogs 2>&1 | Out-Null
$fsckExit = $LASTEXITCODE
$head = (& git -C $root rev-parse HEAD).Trim()
$ErrorActionPreference = 'Stop'

Write-Output "Backup: $root"
Write-Output "Listed files: $($lines.Count); actual files: $($files.Count); failures: $($failures.Count)"
Write-Output "Git HEAD: $head; bundle exit: $bundleExit; fsck exit: $fsckExit"
$failures | Select-Object -First 20 | ForEach-Object { Write-Output $_ }

if ($failures.Count -gt 0 -or $bundleExit -ne 0 -or $fsckExit -ne 0) {
    exit 1
}



