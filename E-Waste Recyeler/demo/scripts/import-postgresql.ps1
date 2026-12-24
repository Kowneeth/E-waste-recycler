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
if (-not $TargetHost -or -not $TargetDatabase -or -not $TargetUser -or -not $TargetPassword) {
    throw "TARGET_DB_HOST, TARGET_DB_NAME, TARGET_DB_USERNAME, and TARGET_DB_PASSWORD are required."
}

$usersPath = Join-Path $InputDirectory "users.tsv"
$scansPath = Join-Path $InputDirectory "scans.tsv"
if (-not (Test-Path $usersPath) -or -not (Test-Path $scansPath)) {
    throw "Expected users.tsv and scans.tsv in the input directory."
}

$env:PGPASSWORD = $TargetPassword
$sql = @"
BEGIN;
SET LOCAL TIME ZONE 'UTC';
CREATE TEMP TABLE legacy_users (
    id BIGINT,
    full_name VARCHAR(100),
    email VARCHAR(254),
    password_hash VARCHAR(72),
    role VARCHAR(20),
    created_at TIMESTAMPTZ
);
CREATE TEMP TABLE legacy_scans (
    id BIGINT,
    item_name VARCHAR(255),
    category VARCHAR(50),
    timestamp VARCHAR(255)
);
\copy legacy_users FROM '$usersPath' WITH (FORMAT text, DELIMITER E'\t', NULL '\N')
\copy legacy_scans FROM '$scansPath' WITH (FORMAT text, DELIMITER E'\t', NULL '\N')
INSERT INTO users (id, full_name, email, password_hash, role, created_at)
SELECT id, full_name, LOWER(email), password_hash, role, created_at
FROM legacy_users
ON CONFLICT DO NOTHING;
INSERT INTO scans (id, item_name, category, "timestamp", scanned_at)
SELECT id, item_name, category, timestamp,
       to_timestamp(timestamp, 'YYYY-MM-DD HH24:MI') AT TIME ZONE 'UTC'
FROM legacy_scans
ON CONFLICT DO NOTHING;
SELECT setval(
    pg_get_serial_sequence('users', 'id'),
    COALESCE((SELECT MAX(id) FROM users), 1),
    EXISTS (SELECT 1 FROM users));
SELECT setval(
    pg_get_serial_sequence('scans', 'id'),
    COALESCE((SELECT MAX(id) FROM scans), 1),
    EXISTS (SELECT 1 FROM scans));
COMMIT;
"@

$sqlPath = Join-Path $InputDirectory "import.sql"
Set-Content -LiteralPath $sqlPath -Value $sql -Encoding utf8
& psql `
    --host=$TargetHost `
    --port=$TargetPort `
    --username=$TargetUser `
    --dbname=$TargetDatabase `
    --file=$sqlPath
if ($LASTEXITCODE -ne 0) {
    throw "PostgreSQL import failed."
}

Remove-Item Env:PGPASSWORD
