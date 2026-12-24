param(
    [Parameter(Mandatory = $true)]
    [string]$InputDirectory,
    [string]$TargetHost = $env:TARGET_DB_HOST,
    [int]$TargetPort = $(if ($env:TARGET_DB_PORT) { [int]$env:TARGET_DB_PORT } else { 5432 }),
    [string]$TargetDatabase = $env:TARGET_DB_NAME,
    [string]$TargetUser = $env:TARGET_DB_USERNAME,
    [string]$TargetPassword = $env:TARGET_DB_PASSWORD
)

$ErrorActionPreference = "Stop"

if (-not (Get-Command psql -ErrorAction SilentlyContinue)) {
    throw "psql CLI is required."
}

$env:PGPASSWORD = $TargetPassword
$targetUsers = Join-Path $InputDirectory "target-users.tsv"
$targetScans = Join-Path $InputDirectory "target-scans.tsv"

& psql `
    --host=$TargetHost `
    --port=$TargetPort `
    --username=$TargetUser `
    --dbname=$TargetDatabase `
    --tuples-only `
    --no-align `
    --field-separator=`t `
    --command="SELECT id, full_name, LOWER(email), password_hash, role, to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS') FROM users ORDER BY id" |
    Set-Content -LiteralPath $targetUsers -Encoding utf8

& psql `
    --host=$TargetHost `
    --port=$TargetPort `
    --username=$TargetUser `
    --dbname=$TargetDatabase `
    --tuples-only `
    --no-align `
    --field-separator=`t `
    --command="SELECT id, item_name, category, timestamp FROM scans ORDER BY id" |
    Set-Content -LiteralPath $targetScans -Encoding utf8

$sourceUsers = Join-Path $InputDirectory "users.tsv"
$sourceScans = Join-Path $InputDirectory "scans.tsv"

if (-not (Test-Path $sourceUsers) -or -not (Test-Path $sourceScans)) {
    throw "Run export-mysql-tidb.ps1 before validation."
}

function Compare-Hash {
    param([string]$Source, [string]$Target, [string]$Label)
    function Normalize-Content {
        param([string]$Path)
        $content = [IO.File]::ReadAllText($Path)
        $content = $content.TrimStart([char]0xFEFF)
        $content = $content.Replace("`r`n", "`n").TrimEnd([char[]]"`r`n")
        return [Text.Encoding]::UTF8.GetBytes($content)
    }
    $sourceHash = (Get-FileHash -InputStream ([IO.MemoryStream]::new(
        (Normalize-Content $Source))) -Algorithm SHA256).Hash
    $targetHash = (Get-FileHash -InputStream ([IO.MemoryStream]::new(
        (Normalize-Content $Target))) -Algorithm SHA256).Hash
    if ($sourceHash -ne $targetHash) {
        throw "$Label content hash mismatch."
    }
    Write-Host "$Label content hash matched: $sourceHash"
}

Compare-Hash $sourceUsers $targetUsers "users"
Compare-Hash $sourceScans $targetScans "scans"

Remove-Item Env:PGPASSWORD
