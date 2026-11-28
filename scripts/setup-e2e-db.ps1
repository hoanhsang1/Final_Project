# =====================================================================
# PowerShell port of docs/phase-1/e2e/setup-e2e-db.sh (Cach A in TEST-DATA.md).
# Clones structure of the 4 live mems_* schemas into mems_e2e_*, applies
# e2e-schema-patch.sql, cleans leftover test rows and loads seed-e2e.sql.
# Never reads/writes live data: only --no-data dumps are taken from mems_*.
#
# Run:  powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/setup-e2e-db.ps1
#       powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/setup-e2e-db.ps1 -Reset
# =====================================================================
param([switch]$Reset)

$ErrorActionPreference = 'Stop'

$ROOT = Split-Path -Parent $PSScriptRoot
Set-Location -Path $ROOT
if (-not (Test-Path (Join-Path $ROOT '.env'))) { throw '.env not found' }

function Get-EnvVar {
  param([string]$Key)
  $path = Join-Path $ROOT '.env'
  foreach ($line in (Get-Content -Path $path -Encoding UTF8)) {
    if ($line -match ('^\s*' + [regex]::Escape($Key) + '\s*=\s*(.*)$')) { return $Matches[1].Trim() }
  }
  return $null
}

$dbUser = Get-EnvVar 'DB_USERNAME'
$dbPass = Get-EnvVar 'DB_PASSWORD'
if (-not $dbUser -or -not $dbPass) { throw 'missing DB_USERNAME/DB_PASSWORD in .env' }

$runtimeBin = 'C:\Users\night\AppData\Local\Temp\opencode\be-runtime\mysql\mysql-8.0.46-winx64\bin'
$mysql     = Join-Path $runtimeBin 'mysql.exe'
$mysqldump = Join-Path $runtimeBin 'mysqldump.exe'
if (-not (Test-Path -LiteralPath $mysql))     { throw "mysql.exe not found: $mysql" }
if (-not (Test-Path -LiteralPath $mysqldump)) { throw "mysqldump.exe not found: $mysqldump" }

# MYSQL_PWD keeps the password off the command line.
$env:MYSQL_PWD = $dbPass
$bt = [char]96

function Invoke-MySql {
  param([string[]]$ExtraArgs, [string]$Query, [switch]$CountOutput)
  $argList = @('-h', '127.0.0.1', '-P', '3306', '-u', $dbUser, '--default-character-set=utf8mb4')
  foreach ($a in @($ExtraArgs)) { $argList += [string]$a }
  if ($CountOutput) { $argList += @('-N', '-B') }
  if ($null -ne $Query -and $Query -ne '') { $argList += @('-e', $Query) }
  & $mysql @argList
  if ($LASTEXITCODE -ne 0) { throw "mysql.exe failed ($LASTEXITCODE) for query: $Query" }
}

function Invoke-MySqlFile {
  param([string[]]$ArgList, [string]$FilePath)
  $outF = [System.IO.Path]::GetTempFileName()
  $errF = [System.IO.Path]::GetTempFileName()
  try {
    $p = Start-Process -FilePath $mysql -ArgumentList $ArgList -Wait -PassThru `
      -RedirectStandardInput $FilePath -RedirectStandardOutput $outF -RedirectStandardError $errF
    $errText = (Get-Content -Raw -LiteralPath $errF -Encoding UTF8)
    if ($p.ExitCode -ne 0) { throw "mysql failed ($($p.ExitCode)): $errText" }
  }
  finally {
    Remove-Item -LiteralPath $outF -Force -ErrorAction SilentlyContinue
    Remove-Item -LiteralPath $errF -Force -ErrorAction SilentlyContinue
  }
}

function Write-Utf8Temp {
  param([string]$Name, [string]$Content)
  $path = Join-Path ([System.IO.Path]::GetTempPath()) $Name
  [System.IO.File]::WriteAllText($path, $Content, (New-Object System.Text.UTF8Encoding($false)))
  return $path
}

function Get-TableCount {
  param([string]$Schema)
  $q = "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='$Schema'"
  $out = @(Invoke-MySql -Query $q -CountOutput)
  $n = ($out | Where-Object { $_ -ne $null }) -join ''
  return [int]$n
}

function Ensure-Column {
  param([string]$Schema, [string]$Table, [string]$Column, [string]$Definition)
  $q = "SELECT COUNT(*) FROM information_schema.columns WHERE table_schema='$Schema' AND table_name='$Table' AND column_name='$Column'"
  if ([int](@(Invoke-MySql -Query $q -CountOutput) | Where-Object { $_ -ne $null }) -eq 0) {
    Write-Host "add column $Schema.$Table.$Column"
    Invoke-MySql -Query "ALTER TABLE $bt$Schema$bt.$bt$Table$bt ADD COLUMN $bt$Column$bt $Definition"
  }
}

$SOURCES = @('mems_identity_db', 'mems_people_db', 'mems_schedule_db', 'mems_facility_db')

foreach ($src in $SOURCES) {
  $dst = 'mems_e2e_' + $src.Substring(5)
  if ((Get-TableCount -Schema $src) -eq 0) {
    throw "source schema '$src' khong ton tai hoac rong - can DB live local co du 4 schema"
  }

  if ($Reset) {
    Write-Host "reset $dst"
    Invoke-MySql -Query "DROP DATABASE IF EXISTS $bt$dst$bt"
  }

  Invoke-MySql -Query "CREATE DATABASE IF NOT EXISTS $bt$dst$bt CHARACTER SET utf8mb4"

  $existing = Get-TableCount -Schema $dst
  if ($existing -gt 0) {
    Write-Host "skip clone $dst ($existing tables already present)"
  } else {
    Write-Host "clone structure $src -> $dst"
    $dumpArgList = @('-h', '127.0.0.1', '-P', '3306', '-u', $dbUser, '--default-character-set=utf8mb4',
      '--no-data', '--routines=false', '--triggers=false', '--events=false', '--skip-comments',
      '--skip-add-drop-table', '--no-tablespaces', '--single-transaction', '--set-gtid-purged=OFF')
    $content = ((& $mysqldump @dumpArgList $src) -join [Environment]::NewLine)
    if ($LASTEXITCODE -ne 0) { throw "mysqldump failed ($LASTEXITCODE) for $src" }
    $content = $content.Replace($bt + $src + $bt, $bt + $dst + $bt)
    $dumpTmp = Write-Utf8Temp -Name "mems_e2e_clone_$dst.sql" -Content $content
    Invoke-MySqlFile -ArgList @('-h', '127.0.0.1', '-P', '3306', '-u', $dbUser, '--default-character-set=utf8mb4', $dst) -FilePath $dumpTmp
  }
}

$patchTmp = Write-Utf8Temp -Name 'mems_e2e_patch.sql' -Content (Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $ROOT 'docs/phase-1/e2e/e2e-schema-patch.sql'))
Write-Host 'apply e2e-schema-patch.sql'
Invoke-MySqlFile -ArgList @('-h', '127.0.0.1', '-P', '3306', '-u', $dbUser, '--default-character-set=utf8mb4', 'mems_e2e_identity_db') -FilePath $patchTmp

# e2e-schema-patch.sql creates session_impact with MySQL 8's default
# utf8mb4_0900_ai_ci while the cloned session/class tables use the live
# schema's collation. The impacts JOIN then fails with error 1267.
# Align only this e2e table to the cloned session table's collation.
function Get-TableCollation {
  param([string]$Table)
  $q = "SELECT TABLE_COLLATION FROM information_schema.tables WHERE table_schema='mems_e2e_schedule_db' AND table_name='$Table'"
  return (@(Invoke-MySql -Query $q -CountOutput) | Where-Object { $_ -ne $null }) -join ''
}
$sessionCollation = Get-TableCollation -Table 'session'
$impactCollation  = Get-TableCollation -Table 'session_impact'
if ($sessionCollation -and $impactCollation -and $impactCollation -ne $sessionCollation) {
  $charset = ($sessionCollation -split '_')[0]
  Write-Host "align mems_e2e_schedule_db.session_impact: $impactCollation -> $sessionCollation"
  Invoke-MySql -Query "ALTER TABLE mems_e2e_schedule_db.session_impact CONVERT TO CHARACTER SET $charset COLLATE $sessionCollation"
}

# Migrations 54/52 are not present in the cloned local schema; seed-e2e.sql needs
# these columns. Types match PeopleService/src/test/resources/people-test-schema.sql.
Ensure-Column -Schema 'mems_e2e_people_db'   -Table 'subject'      -Column 'category_id'      -Definition 'VARCHAR(36) NULL'
Ensure-Column -Schema 'mems_e2e_people_db'   -Table 'subject'      -Column 'room_requirement' -Definition "VARCHAR(20) NOT NULL DEFAULT 'ANY'"
Ensure-Column -Schema 'mems_e2e_people_db'   -Table 'specialty'    -Column 'category_id'      -Definition 'VARCHAR(36) NULL'
Ensure-Column -Schema 'mems_e2e_people_db'   -Table 'class_subject' -Column 'sessions_per_week' -Definition 'SMALLINT NULL'
Ensure-Column -Schema 'mems_e2e_people_db'   -Table 'class_subject' -Column 'stage_no'         -Definition 'SMALLINT NULL'
Ensure-Column -Schema 'mems_e2e_schedule_db' -Table 'session'      -Column 'subject_id'        -Definition 'VARCHAR(36) NULL'

# The local live DB predates migrations 43-59; time_slot/subject_category are missing.
# Create them only in e2e schemas so HEAD code and seed-e2e.sql can run.
Invoke-MySql -Query "CREATE TABLE IF NOT EXISTS mems_e2e_people_db.subject_category (id VARCHAR(36) NOT NULL, org_id VARCHAR(36) NOT NULL, name VARCHAR(200) NOT NULL, name_unaccented VARCHAR(200) NOT NULL, is_active TINYINT(1) NOT NULL DEFAULT 1, created_by VARCHAR(36) NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_by VARCHAR(36) NULL, updated_at TIMESTAMP NULL DEFAULT NULL, PRIMARY KEY (id, org_id), UNIQUE KEY uq_subject_category_org_name (org_id, name_unaccented)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
Invoke-MySql -Query "CREATE TABLE IF NOT EXISTS mems_e2e_schedule_db.time_slot (id VARCHAR(36) NOT NULL PRIMARY KEY, org_id VARCHAR(36) NOT NULL, period_no INT NOT NULL, name VARCHAR(50) NULL, start_time TIME NOT NULL, end_time TIME NOT NULL, joins_next TINYINT(1) NOT NULL DEFAULT 0, is_active TINYINT(1) NOT NULL DEFAULT 1, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP NULL DEFAULT NULL, UNIQUE KEY uq_time_slot_org_period (org_id, period_no)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"

# Draft tables are also absent from the old local schema; ScheduleDraftRepository
# needs them for the auto-scheduling smoke test. Definitions mirror
# backend/ScheduleService/src/test/resources/schedule-test-schema.sql.
Invoke-MySql -Query "CREATE TABLE IF NOT EXISTS mems_e2e_schedule_db.schedule_draft (id VARCHAR(36) NOT NULL PRIMARY KEY, org_id VARCHAR(36) NOT NULL, department_id VARCHAR(36) NOT NULL, status VARCHAR(16) NOT NULL DEFAULT 'DRAFT', params LONGTEXT NOT NULL, summary LONGTEXT NULL, created_by VARCHAR(36) NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, confirmed_at TIMESTAMP NULL DEFAULT NULL, updated_at TIMESTAMP NULL DEFAULT NULL, CHECK (status IN ('DRAFT','CONFIRMED','DISCARDED'))) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
Invoke-MySql -Query "CREATE TABLE IF NOT EXISTS mems_e2e_schedule_db.schedule_draft_item (id VARCHAR(36) NOT NULL PRIMARY KEY, draft_id VARCHAR(36) NOT NULL, class_id VARCHAR(36) NOT NULL, subject_id VARCHAR(36) NULL, teacher_id VARCHAR(36) NULL, teacher_name VARCHAR(200) NULL, room_id VARCHAR(36) NULL, room_code VARCHAR(50) NULL, subject_name VARCHAR(200) NULL, start_time TIMESTAMP NOT NULL, end_time TIMESTAMP NOT NULL, week_no INT NOT NULL, is_exception TINYINT(1) NOT NULL DEFAULT 0, exception_type VARCHAR(20) NULL, exception_reason VARCHAR(500) NULL, is_manual_edit TINYINT(1) NOT NULL DEFAULT 0, CHECK (end_time > start_time), CHECK (week_no >= 1), CHECK (exception_type IS NULL OR exception_type IN ('ROOM_CHANGED','PERIOD_CHANGED','DAY_CHANGED'))) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
Invoke-MySql -Query "CREATE TABLE IF NOT EXISTS mems_e2e_schedule_db.schedule_draft_unscheduled (id VARCHAR(36) NOT NULL PRIMARY KEY, draft_id VARCHAR(36) NOT NULL, class_id VARCHAR(36) NOT NULL, subject_id VARCHAR(36) NULL, session_no INT NULL, reason VARCHAR(500) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"

# Clean rows created by earlier test runs (e2e schemas only).
Write-Host 'clean old test rows (mems_e2e_schedule_db only)'
$cleanupTargets = @(
  @{ Schema = 'mems_e2e_schedule_db'; Table = 'schedule_draft_unscheduled'; Query = 'DELETE FROM mems_e2e_schedule_db.schedule_draft_unscheduled' },
  @{ Schema = 'mems_e2e_schedule_db'; Table = 'schedule_draft_item'; Query = 'DELETE FROM mems_e2e_schedule_db.schedule_draft_item' },
  @{ Schema = 'mems_e2e_schedule_db'; Table = 'schedule_draft'; Query = 'DELETE FROM mems_e2e_schedule_db.schedule_draft' },
  @{ Schema = 'mems_e2e_schedule_db'; Table = 'session_impact'; Query = 'DELETE FROM mems_e2e_schedule_db.session_impact' },
  @{ Schema = 'mems_e2e_schedule_db'; Table = 'session'; Query = "DELETE FROM mems_e2e_schedule_db.session WHERE id NOT LIKE 'eeeeeeee-1234-4abc-9def-0000000000%'" },
  @{ Schema = 'mems_e2e_schedule_db'; Table = 'class'; Query = "DELETE FROM mems_e2e_schedule_db.class WHERE id NOT IN ('eeeeeeee-bbbb-4bbb-8bbb-000000000004', 'eeeeeeee-bbbb-4bbb-8bbb-000000000010')" }
)
foreach ($t in $cleanupTargets) {
  $existsQ = "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='$($t.Schema)' AND table_name='$($t.Table)'"
  if ([int](@(Invoke-MySql -Query $existsQ -CountOutput) | Where-Object { $_ -ne $null }) -gt 0) {
    Invoke-MySql -Query $t.Query
  } else {
    Write-Host "skip cleanup (table not found): $($t.Table)"
  }
}

$seedTmp = Write-Utf8Temp -Name 'mems_e2e_seed.sql' -Content (Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $ROOT 'docs/phase-1/e2e/seed-e2e.sql'))
Write-Host 'load seed-e2e.sql'
Invoke-MySqlFile -ArgList @('-h', '127.0.0.1', '-P', '3306', '-u', $dbUser, '--default-character-set=utf8mb4', 'mems_e2e_identity_db') -FilePath $seedTmp

Write-Host ''
Write-Host '== Tom tat =='
$summaryQuery = @(
  "SELECT 'organization' AS bang, COUNT(*) AS so_dong FROM mems_e2e_identity_db.organization",
  "UNION ALL SELECT 'account', COUNT(*) FROM mems_e2e_identity_db.account",
  "UNION ALL SELECT 'school_class', COUNT(*) FROM mems_e2e_people_db.school_class",
  "UNION ALL SELECT 'class_subject', COUNT(*) FROM mems_e2e_people_db.class_subject",
  "UNION ALL SELECT 'classroom', COUNT(*) FROM mems_e2e_facility_db.classroom",
  "UNION ALL SELECT 'time_slot', COUNT(*) FROM mems_e2e_schedule_db.time_slot",
  "UNION ALL SELECT 'session', COUNT(*) FROM mems_e2e_schedule_db.session"
) -join "`n"
Invoke-MySql -Query $summaryQuery

Write-Output 'Xong. Tiep theo: powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/start-all-in-one.ps1'
