# SPDX-License-Identifier: AGPL-3.0-or-later
# Copyright (C) 2026 Isha Maruff and Esan Maruff
# One command to run nivaqi: the DEMO (database, demo company, API, front end) or a PRODUCTION installation.
#
#   powershell -File tODakku.ps1                start the demo (loads the demo company the first time)
#   powershell -File tODakku.ps1 -Reset         throw the demo database away and load it again
#   powershell -File tODakku.ps1 -Stop          stop the API and the web server this script started
#
#   powershell -File tODakku.ps1 -Production    start a real installation (see urY/DEPLOY.md)
#   powershell -File tODakku.ps1 -Production -Init   first time only: apply the migrations and create the first administrator
#   powershell -File tODakku.ps1 -Backup  D:\backups\nivaqi.dump     write a backup of the database named by NIVAQI_DB
#   powershell -File tODakku.ps1 -Restore D:\backups\nivaqi.dump     replace that database with a backup (asks first)
#
# DEMO: the passwords and the JWT secret below are for the local demo only, and PostgreSQL is started on a trust-auth port.
# PRODUCTION never uses them: it refuses to start unless NIVAQI_DB and ETAMIL_JWT_SECRET are set to real values, never creates demo
# data, and never starts PostgreSQL itself. TLS is not done here: put a reverse proxy with a certificate in front of the web port.
# Where things are is read from the environment, with this machine's defaults:
#   NIVAQI_PG_BIN    PostgreSQL bin folder       (D:\src\_tools\postgres-16.16\pgsql\bin)
#   NIVAQI_PG_PORT   its port, demo only         (54329)
#   ETAMIL_EXE       the eTamil 2.0.1 binary     (D:\src\_tools\etamil-2.0.1\etamil-windows-x64\etamil.exe)
#   NIVAQI_LIBS      the nUlakam libraries       (D:\src\eTamil-nivaqi-libs)  [it is handed to eTamil as ETAMIL_PATH]
#   NIVAQI_WEB_PORT  the web port                (3000)
param([switch]$Reset, [switch]$Stop, [switch]$Production, [switch]$Init, [string]$Backup, [string]$Restore)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$pgBin = if ($env:NIVAQI_PG_BIN) { $env:NIVAQI_PG_BIN } else { "D:\src\_tools\postgres-16.16\pgsql\bin" }
$pgPort = if ($env:NIVAQI_PG_PORT) { $env:NIVAQI_PG_PORT } else { "54329" }
$etamil = if ($env:ETAMIL_EXE) { $env:ETAMIL_EXE } else { "D:\src\_tools\etamil-2.0.1\etamil-windows-x64\etamil.exe" }
$libs = if ($env:NIVAQI_LIBS) { $env:NIVAQI_LIBS } else { "D:\src\eTamil-nivaqi-libs" }
$db = "nivaqi_demo"
$apiPort = 8100; $webPort = if ($env:NIVAQI_WEB_PORT) { [int]$env:NIVAQI_WEB_PORT } else { 3000 }
$logs = Join-Path $env:TEMP "nivaqi-logs"; New-Item -ItemType Directory -Force $logs | Out-Null

function Stop-Mine { Get-CimInstance Win32_Process | Where-Object { ($_.Name -eq "etamil.exe" -and $_.CommandLine -like "*--port $apiPort*") -or ($_.Name -eq "node.exe" -and $_.CommandLine -like "*parimARRam.mjs*") } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force; "stopped $($_.Name) $($_.ProcessId)" } }
if ($Stop) { Stop-Mine; return }

# --- the pieces of a PostgreSQL connection string ("host=.. port=.. dbname=.. user=.. password=..") ---
function Get-Conn([string]$cs) {
  $h = @{}; foreach ($m in [regex]::Matches($cs, "(\w+)=('([^']*)'|\S+)")) { $v = $m.Groups[2].Value.Trim("'"); $h[$m.Groups[1].Value] = $v }
  $h
}
function Use-Conn([string]$cs) {
  $c = Get-Conn $cs
  if (-not $c.dbname -or -not $c.user) { throw "NIVAQI_DB must name dbname and user." }
  $env:PGHOST = if ($c.host) { $c.host } else { "127.0.0.1" }; $env:PGPORT = if ($c.port) { $c.port } else { "5432" }
  $env:PGDATABASE = $c.dbname; $env:PGUSER = $c.user; $env:PGPASSWORD = $c.password
  $c
}
function Assert-Real([string]$cs) {
  $env:ETAMIL_PATH = $libs
  if (-not $cs) { throw "NIVAQI_DB is not set. It is the connection string of the real database." }
  if ($cs -match "dev-only|CHANGE-ME") { throw "NIVAQI_DB still holds a demo password. Set a real one." }
  $sec = $env:ETAMIL_JWT_SECRET
  if (-not $sec -or $sec.Length -lt 32 -or $sec -match "dev-only") { throw "ETAMIL_JWT_SECRET must be set to a random secret of at least 32 characters (not the demo one)." }
}

if ($Backup -or $Restore) {
  $cs = $env:NIVAQI_DB; if (-not $cs) { throw "NIVAQI_DB is not set." }
  $c = Use-Conn $cs
  if ($Backup) {
    & "$pgBin\pg_dump.exe" --format=custom --no-owner --file $Backup
    if ($LASTEXITCODE -ne 0) { throw "pg_dump failed." }
    "Backup written: $Backup ($([math]::Round((Get-Item $Backup).Length / 1KB)) KB)"; return
  }
  if (-not (Test-Path $Restore)) { throw "No such file: $Restore" }
  $ans = Read-Host "This REPLACES everything in database '$($c.dbname)' with the backup. Type the database name to continue"
  if ($ans -ne $c.dbname) { "Not restored."; return }
  Stop-Mine | Out-Null
  & "$pgBin\pg_restore.exe" --clean --if-exists --no-owner --dbname $c.dbname $Restore
  if ($LASTEXITCODE -ne 0) { throw "pg_restore reported errors; check the database before using it." }
  "Restored $Restore into $($c.dbname)."; return
}

if ($Production) {
  Assert-Real $env:NIVAQI_DB
  $c = Use-Conn $env:NIVAQI_DB
  $env:PYTHONIOENCODING = "utf-8"
  $q = Join-Path $logs "users.sql"
  Set-Content -Path $q -Encoding ascii -Value "SELECT count(*) FROM information_schema.tables WHERE table_name = 'payaZpAttup_payaZar';"
  $has = ((& "$pgBin\psql.exe" -tA -v ON_ERROR_STOP=1 -f $q 2>&1) -join "").Trim()
  if ($has -eq "0") { $users = "-1" } else {
    Set-Content -Path $q -Encoding ascii -Value 'SELECT count(*) FROM "payaZpAttup_payaZar";'
    $users = ((& "$pgBin\psql.exe" -tA -v ON_ERROR_STOP=1 -f $q 2>&1) -join "").Trim()
  }
  if ($Init) {
    if ($users.Trim() -ne "-1") { throw "The database is already set up ($($users.Trim()) users). -Init runs only on an empty database." }
    foreach ($f in (Get-ChildItem (Join-Path $root "itam") -Filter "0*.sql" | Sort-Object Name) + (Get-Item (Join-Path $root "payiRci\0001_mAqiri.sql"))) { & "$pgBin\psql.exe" -q -v ON_ERROR_STOP=1 -f $f.FullName; if ($LASTEXITCODE -ne 0) { throw "$($f.Name) failed." } }
    & $etamil --vm (Join-Path $root "payiRci\mutal_amaippu.qmz"); if ($LASTEXITCODE -ne 0) { throw "First-run set-up failed." }
    "Set-up done. Start with: tODakku.ps1 -Production"; return
  }
  if ($users.Trim() -eq "-1" -or $users.Trim() -eq "0") { throw "The database is not set up. Run once: tODakku.ps1 -Production -Init (see urY/DEPLOY.md)." }
  Stop-Mine | Out-Null
  Start-Process -FilePath $etamil -ArgumentList @("--server", "--port", $apiPort, "vaNikam_cEvY.qmz") -WorkingDirectory (Join-Path $root "vaNikam") -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logs "api.log") -RedirectStandardError (Join-Path $logs "api.err")
  $web = Join-Path $root "mukappu"
  if (-not (Test-Path (Join-Path $web "out\index.html"))) { Push-Location $web; if (-not (Test-Path "node_modules")) { npm ci }; npm run build; Pop-Location }
  $env:NIVAQI_PRODUCTION = "1"
  Start-Process -FilePath "node" -ArgumentList @("parimARRam.mjs", $webPort, $apiPort) -WorkingDirectory $web -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logs "web.log") -RedirectStandardError (Join-Path $logs "web.err")
  for ($i = 0; $i -lt 30; $i++) { Start-Sleep 1; try { if ((Invoke-RestMethod "http://127.0.0.1:$webPort/healthz").PSObject.Properties.Count) { break } } catch {} }
  "nivaqi (production) is listening on http://127.0.0.1:$webPort/ . Put a TLS reverse proxy in front of it. Logs: $logs"
  return
}

function Psql([string[]]$a) { & "$pgBin\psql.exe" -h 127.0.0.1 -p $pgPort -U postgres -v ON_ERROR_STOP=1 -q @a }
$env:PYTHONIOENCODING = "utf-8"; $env:ETAMIL_PATH = $libs
$env:NIVAQI_DB = "host=127.0.0.1 port=$pgPort dbname=$db user=nivaqi password=dev-only"
$env:ETAMIL_JWT_SECRET = "dev-only-secret-for-local-test-0123456789"

# 1. PostgreSQL
$up = (Test-NetConnection 127.0.0.1 -Port $pgPort -WarningAction SilentlyContinue).TcpTestSucceeded
if (-not $up) {
  $data = Join-Path (Split-Path -Parent (Split-Path -Parent $pgBin)) "data"
  if (-not (Test-Path $data)) { throw "No PostgreSQL on port $pgPort and no data folder at $data. Set NIVAQI_PG_BIN / NIVAQI_PG_PORT." }
  & "$pgBin\pg_ctl.exe" -D $data -l (Join-Path $logs "pg.log") -o "-p $pgPort -c listen_addresses=127.0.0.1" -w start | Out-Null
}
"PostgreSQL ready on $pgPort"

# 2. the demo database
if ($Reset) { Stop-Mine | Out-Null; Psql @("-d", "postgres", "-c", "DROP DATABASE IF EXISTS $db") }
$have = (Psql @("-d", "postgres", "-tA", "-c", "SELECT 1 FROM pg_database WHERE datname='$db'")) -join ""
if (-not $have.Trim()) {
  "Creating the demo database…"
  Psql @("-d", "postgres", "-c", "DO `$`$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='nivaqi') THEN CREATE ROLE nivaqi LOGIN PASSWORD 'dev-only'; END IF; END `$`$")
  Psql @("-d", "postgres", "-c", "CREATE DATABASE $db OWNER nivaqi")
  foreach ($f in (Get-ChildItem (Join-Path $root "itam") -Filter "0*.sql" | Sort-Object Name) + (Get-Item (Join-Path $root "payiRci\0001_mAqiri.sql"))) { Psql @("-d", $db, "-f", $f.FullName) }
  Psql @("-d", $db, "-c", "GRANT ALL ON ALL TABLES IN SCHEMA public TO nivaqi; GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO nivaqi")
  "Loading the demo company (about a minute)…"
  & $etamil --vm (Join-Path $root "payiRci\mAqiri_ERRu.qmz")
  if ($LASTEXITCODE -ne 0) { throw "The demo loader failed." }
}

# 3. the API
Stop-Mine | Out-Null
Start-Process -FilePath $etamil -ArgumentList @("--server", "--port", $apiPort, "vaNikam_cEvY.qmz") -WorkingDirectory (Join-Path $root "vaNikam") -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logs "api.log") -RedirectStandardError (Join-Path $logs "api.err")
# 4. the front end
$web = Join-Path $root "mukappu"
if (-not (Test-Path (Join-Path $web "out\index.html"))) {
  Push-Location $web
  if (-not (Test-Path "node_modules")) { npm install }
  npm run build
  Pop-Location
}
$env:NIVAQI_DEMO = "1"; $env:NIVAQI_RATE_AUTH = "60"
Start-Process -FilePath "node" -ArgumentList @("parimARRam.mjs", $webPort, $apiPort) -WorkingDirectory $web -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logs "web.log") -RedirectStandardError (Join-Path $logs "web.err")
for ($i = 0; $i -lt 30; $i++) { Start-Sleep 1; try { if ((Invoke-RestMethod "http://127.0.0.1:$webPort/healthz").PSObject.Properties.Count) { break } } catch {} }
""
"nivaqi is running:  http://127.0.0.1:$webPort/"
"  admin / admin123        everything"
"  pharmacist / pharma123  sales, pharmacy"
"  accountant / books123   books, reports"
"  storekeeper / store123  purchases, stock"
"Logs: $logs     Stop with:  powershell -File tODakku.ps1 -Stop"
