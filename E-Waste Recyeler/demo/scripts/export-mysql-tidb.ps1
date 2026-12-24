param(
    [Parameter(Mandatory = $true)]
    [string]$OutputDirectory,
    [string]$SourceHost = $env:SOURCE_DB_HOST,
    [int]$SourcePort = $(if ($env:SOURCE_DB_PORT) { [int]$env:SOURCE_DB_PORT } else { 3306 }),
    [string]$SourceDatabase = $env:SOURCE_DB_NAME,
    [string]$SourceUser = $env:SOURCE_DB_USERNAME,
    [string]$SourcePassword = $env:SOURCE_DB_PASSWORD
)

$ErrorActionPreference = "Stop"

if (-not (Get-Command mysql -ErrorAction SilentlyContinue)) {
    throw "mysql CLI is required."
}
if (-not $SourceHost -or -not $SourceDatabase -or -not $SourceUser -or -not $SourcePassword) {
    throw "SOURCE_DB_HOST, SOURCE_DB_NAME, SOURCE_DB_USERNAME, and SOURCE_DB_PASSWORD are required."
}

New-Item -ItemType Directory -Path $OutputDirectory -Force | Out-Null
$env:MYSQL_PWD = $SourcePassword

function Export-Table {
    param([string]$Table, [string]$Query)
    $outputPath = Join-Path $OutputDirectory "$Table.tsv"
    $mysqlArguments = @(
        "--host=$SourceHost"
        "--port=$SourcePort"
        "--user=$SourceUser"
        "--database=$SourceDatabase"
        "--batch"
        "--raw"
        "--skip-column-names"
        "--execute=$Query"
    )
    $rows = & mysql @mysqlArguments
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to export $Table."
    }
    [System.IO.File]::WriteAllLines(
        $outputPath,
        [string[]]$rows,
        [System.Text.UTF8Encoding]::new($false)
    )
    Get-FileHash -LiteralPath $outputPath -Algorithm SHA256
}

Export-Table "users" "SELECT id, full_name, LOWER(email), password_hash, role, DATE_FORMAT(CONVERT_TZ(created_at, @@session.time_zone, '+00:00'), '%Y-%m-%d %H:%i:%s') FROM users ORDER BY id"
Export-Table "scans" "SELECT id, item_name, category, timestamp FROM scans ORDER BY id"

Remove-Item Env:MYSQL_PWD
