$ErrorActionPreference = 'Stop'
# =====================================================================
# Chay 5 service MEMS (gateway 9080, identity 9081, people 9082, schedule 9083,
# facility 9084) o che do native, cau truc DB mems_e2e_*.
# PowerShell port of docs/phase-1/e2e/run-services.sh.
#
#   powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/start-all-in-one.ps1
# =====================================================================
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

$dbUser           = Get-EnvVar 'DB_USERNAME'
$dbPass           = Get-EnvVar 'DB_PASSWORD'
$jwtSecretBase64 = Get-EnvVar 'JWT_SECRET_BASE64'
$internalKey      = Get-EnvVar 'INTERNAL_API_KEY'
if (-not $dbUser -or -not $dbPass -or -not $jwtSecretBase64 -or -not $internalKey) {
  throw 'missing DB/JWT/internal key in .env'
}

$runtime = 'C:\Users\night\AppData\Local\Temp\opencode\be-runtime'
$java    = Join-Path $runtime 'jdk-21.0.13.1+2\bin\java.exe'
if (-not (Test-Path -LiteralPath $java)) { throw "java.exe not found: $java" }
$logDir  = Join-Path $runtime 'service-logs'
$pidDir  = Join-Path $runtime 'service-pids'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
New-Item -ItemType Directory -Force -Path $pidDir | Out-Null

$BASE_PORT     = 9080
$SCHEMA_PREFIX = 'mems_e2e_'
$GW_PORT       = $BASE_PORT
$ID_PORT       = $BASE_PORT + 1
$PEOPLE_PORT   = $BASE_PORT + 2
$SCHEDULE_PORT = $BASE_PORT + 3
$FACILITY_PORT = $BASE_PORT + 4

$env:DB_USERNAME                  = $dbUser
$env:DB_PASSWORD                  = $dbPass
$env:JWT_SECRET_BASE64            = $jwtSecretBase64
$env:INTERNAL_API_KEY             = $internalKey
$env:EUREKA_URL                   = 'http://localhost:8761/eureka/'
$env:EUREKA_CLIENT_ENABLED        = 'false'
$env:OWNER_BOOTSTRAP_ENABLED      = 'false'
$env:SUPER_ADMIN_BOOTSTRAP_ENABLED = 'false'
$env:SCHEDULE_APPROVAL_ENABLED    = 'false'
$env:SCHEDULE_OUTSIDE_BOOKING_ENABLED = 'false'
$env:TEACHER_ASSIGNMENT_MODULE_CODE = 'TEACHER_ASSIGNMENT'
$env:CORS_ALLOWED_ORIGINS         = 'http://localhost:5173,http://127.0.0.1:5173,https://*.vercel.app'
$env:IDENTITY_SERVICE_URL         = "http://127.0.0.1:$ID_PORT"
$env:PEOPLE_SERVICE_URL           = "http://127.0.0.1:$PEOPLE_PORT"
$env:SCHEDULE_SERVICE_URL         = "http://127.0.0.1:$SCHEDULE_PORT"
$env:FACILITY_SERVICE_URL         = "http://127.0.0.1:$FACILITY_PORT"

function Test-PortOpen {
  param([int]$Port)
  try {
    $client = New-Object System.Net.Sockets.TcpClient
    $client.Connect('127.0.0.1', $Port)
    $client.Close()
    return $true
  } catch { return $false }
}

# Never take over a port owned by another process.
foreach ($p in @($GW_PORT, $ID_PORT, $PEOPLE_PORT, $SCHEDULE_PORT, $FACILITY_PORT)) {
  if (Test-PortOpen -Port $p) { throw "port $p already in use" }
}

function Get-ServiceJar {
  param([string]$Name)
  $jar = Get-ChildItem -Path (Join-Path $ROOT "backend/$Name/target") -Filter "$Name-*.jar" -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -notlike '*original*' } |
    Select-Object -First 1
  if (-not $jar) { throw "Missing jar for $Name" }
  return $jar.FullName
}

function Start-MemsService {
  param([string]$Name, [int]$Port, [hashtable]$ExtraEnv)
  $jarFull = Get-ServiceJar -Name $Name
  $out = Join-Path $logDir "$Name.out.log"
  $err = Join-Path $logDir "$Name.err.log"
  $argList = @('-Duser.timezone=Asia/Ho_Chi_Minh', '-jar', $jarFull, "--server.port=$Port",
    '--eureka.client.register-with-eureka=false', '--eureka.client.fetch-registry=false')
  foreach ($k in @($ExtraEnv.Keys)) {
    if ($null -eq $ExtraEnv[$k]) { Remove-Item -Path "Env:$k" -ErrorAction SilentlyContinue }
    else { Set-Item -Path "Env:$k" -Value ([string]$ExtraEnv[$k]) }
  }
  $p = Start-Process -FilePath $java -ArgumentList $argList -WindowStyle Hidden -PassThru `
    -RedirectStandardOutput $out -RedirectStandardError $err
  Set-Content -Path (Join-Path $pidDir "$Name.pid") -Value "$($p.Id)"
  Write-Host "starting $Name on :$Port (pid=$($p.Id))"
  return $p
}

function Get-HttpStatus {
  param([int]$Port, [string]$Path)
  try {
    $resp = Invoke-WebRequest -Uri "http://127.0.0.1:$Port$Path" -Method Get -TimeoutSec 5 `
      -UseBasicParsing -ErrorAction Stop
    return [int]$resp.StatusCode
  } catch {
    if ($null -ne $_.Exception.Response) { return [int]$_.Exception.Response.StatusCode }
    return 0
  }
}

function Wait-ForService {
  param([string]$Name, [int]$Port, [string]$Path, [int]$TimeoutSec = 150)
  $deadline = (Get-Date).AddSeconds($TimeoutSec)
  while ((Get-Date) -lt $deadline) {
    $code = Get-HttpStatus -Port $Port -Path $Path
    if ($code -gt 0) { Write-Host "  ready $Name ($code)"; return $true }
    Start-Sleep -Seconds 2
  }
  Write-Host "ERROR: $Name did not become ready on :$Port"
  foreach ($ext in @('err.log', 'out.log')) {
    $log = Join-Path $logDir "$Name.$ext"
    if (Test-Path -LiteralPath $log) { Get-Content -LiteralPath $log -Tail 40 }
  }
  return $false
}

function Get-JdbcUrl {
  param([string]$Schema)
  # connectionTimeZone offset số + forceConnectionTimeZoneToSession: driver đặt time_zone phiên MySQL
  # về +07 nên cột app ghi và cột DEFAULT CURRENT_TIMESTAMP không lệch 7 giờ. Không dùng tên vùng.
  return 'jdbc:mysql://127.0.0.1:3306/' + $SCHEMA_PREFIX + $Schema + '?useSSL=false&allowPublicKeyRetrieval=true&characterEncoding=utf8&connectionTimeZone=%2B07:00&forceConnectionTimeZoneToSession=true'
}

# 1) Identity
$identityEnv = @{
  DB_URL = (Get-JdbcUrl 'identity_db')
  PEOPLE_SERVICE_URL = "http://127.0.0.1:$PEOPLE_PORT"
  OWNER_BOOTSTRAP_ENABLED = 'false'
  SUPER_ADMIN_BOOTSTRAP_ENABLED = 'false'
}
Start-MemsService -Name 'IdentityService' -Port $ID_PORT -ExtraEnv $identityEnv | Out-Null
if (-not (Wait-ForService -Name 'IdentityService' -Port $ID_PORT -Path '/api/v1/auth/login')) { throw 'IdentityService failed to start' }

# 2) People
$peopleEnv = @{
  DB_URL = (Get-JdbcUrl 'people_db')
  IDENTITY_SERVICE_URL = "http://127.0.0.1:$ID_PORT"
  TEACHER_ASSIGNMENT_MODULE_CODE = 'TEACHER_ASSIGNMENT'
}
Start-MemsService -Name 'PeopleService' -Port $PEOPLE_PORT -ExtraEnv $peopleEnv | Out-Null
if (-not (Wait-ForService -Name 'PeopleService' -Port $PEOPLE_PORT -Path '/internal/classes/x?orgId=x')) { throw 'PeopleService failed to start' }

# 3) Facility
$facilityEnv = @{
  DB_URL = (Get-JdbcUrl 'facility_db')
  IDENTITY_SERVICE_URL = "http://127.0.0.1:$ID_PORT"
}
Start-MemsService -Name 'FacilityService' -Port $FACILITY_PORT -ExtraEnv $facilityEnv | Out-Null
if (-not (Wait-ForService -Name 'FacilityService' -Port $FACILITY_PORT -Path '/internal/rooms?orgId=x')) { throw 'FacilityService failed to start' }

# 4) Schedule
$scheduleEnv = @{
  DB_URL = (Get-JdbcUrl 'schedule_db')
  IDENTITY_SERVICE_URL = "http://127.0.0.1:$ID_PORT"
  PEOPLE_SERVICE_URL = "http://127.0.0.1:$PEOPLE_PORT"
  FACILITY_SERVICE_URL = "http://127.0.0.1:$FACILITY_PORT"
  SCHEDULE_APPROVAL_ENABLED = 'false'
  SCHEDULE_OUTSIDE_BOOKING_ENABLED = 'false'
}
Start-MemsService -Name 'ScheduleService' -Port $SCHEDULE_PORT -ExtraEnv $scheduleEnv | Out-Null
if (-not (Wait-ForService -Name 'ScheduleService' -Port $SCHEDULE_PORT -Path '/schedules/me')) { throw 'ScheduleService failed to start' }

# 5) Gateway (no database of its own)
$gatewayEnv = @{
  IDENTITY_SERVICE_URL = "http://127.0.0.1:$ID_PORT"
  PEOPLE_SERVICE_URL = "http://127.0.0.1:$PEOPLE_PORT"
  SCHEDULE_SERVICE_URL = "http://127.0.0.1:$SCHEDULE_PORT"
  FACILITY_SERVICE_URL = "http://127.0.0.1:$FACILITY_PORT"
  DB_URL = $null
}
Start-MemsService -Name 'APIGateway' -Port $GW_PORT -ExtraEnv $gatewayEnv | Out-Null
if (-not (Wait-ForService -Name 'APIGateway' -Port $GW_PORT -Path '/api/v1/auth/login')) { throw 'APIGateway failed to start' }

foreach ($p in @($GW_PORT, $ID_PORT, $PEOPLE_PORT, $SCHEDULE_PORT, $FACILITY_PORT)) {
  $open = Test-PortOpen -Port $p
  Write-Output "port $p : $open"
}

Write-Output 'All services are up (gateway :9080, schemas mems_e2e_*)'
