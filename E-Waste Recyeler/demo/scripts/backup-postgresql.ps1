param(
    [Parameter(Mandatory = $true)]
    [string]$OutputDirectory,
    [string]$TargetHost = $env:TARGET_DB_HOST,
    [int]$TargetPort = $(if ($env:TARGET_DB_PORT) { [int]$env:TARGET_DB_PORT } else { 5432 }),
    [string]$TargetDatabase = $env:TARGET_DB_NAME,
    [string]$TargetUser = $env:TARGET_DB_USERNAME,
    [string]$TargetPassword = $env:TARGET_DB_PASSWORD
)

$ErrorActionPreference = "Stop"
if (-not (Get-Command pg_dump -ErrorAction SilentlyContinue)) {
    throw "pg_dump CLI is required."
}

New-Item -ItemType Directory -Path $OutputDirectory -Force | Out-Null
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$outputPath = Join-Path $OutputDirectory "ewaste-$timestamp.dump"
$env:PGPASSWORD = $TargetPassword
& pg_dump `
    --host=$TargetHost `
    --port=$TargetPort `
    --username=$TargetUser `
    --dbname=$TargetDatabase `
    --format=custom `
    --file=$outputPath
if ($LASTEXITCODE -ne 0) {
    throw "PostgreSQL backup failed."
}
Get-FileHash -LiteralPath $outputPath -Algorithm SHA256
Remove-Item Env:PGPASSWORD
