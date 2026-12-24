param(
    [Parameter(Mandatory = $true)]
    [string]$BackupFile,
    [string]$TargetHost = $env:TARGET_DB_HOST,
    [int]$TargetPort = $(if ($env:TARGET_DB_PORT) { [int]$env:TARGET_DB_PORT } else { 5432 }),
    [string]$TargetDatabase = $env:TARGET_DB_NAME,
    [string]$TargetUser = $env:TARGET_DB_USERNAME,
    [string]$TargetPassword = $env:TARGET_DB_PASSWORD
)

$ErrorActionPreference = "Stop"
if (-not (Get-Command pg_restore -ErrorAction SilentlyContinue)) {
    throw "pg_restore CLI is required."
}
if (-not (Test-Path $BackupFile)) {
    throw "Backup file not found."
}

$env:PGPASSWORD = $TargetPassword
& pg_restore `
    --host=$TargetHost `
    --port=$TargetPort `
    --username=$TargetUser `
    --dbname=$TargetDatabase `
    --clean `
    --if-exists `
    --exit-on-error `
    $BackupFile
if ($LASTEXITCODE -ne 0) {
    throw "PostgreSQL restore failed."
}
Remove-Item Env:PGPASSWORD
