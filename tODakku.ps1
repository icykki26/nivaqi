# SPDX-License-Identifier: AGPL-3.0-or-later
# Copyright (C) 2026 Isha Maruff and Esan Maruff
# One command to run the demo: database, demo company, API and front end.
#   powershell -File tODakku.ps1            start everything (loads the demo company the first time)
#   powershell -File tODakku.ps1 -Reset     throw the demo database away and load it again
#   powershell -File tODakku.ps1 -Stop      stop the API and the web server this script started
# Where things are is read from the environment, with this machine's defaults:
#   NIVAQI_PG_BIN    PostgreSQL bin folder       (D:\src\_tools\postgres-16.16\pgsql\bin)
#   NIVAQI_PG_PORT   its port                    (54329)
#   ETAMIL_EXE       the eTamil 2.0.1 binary     (D:\src\_tools\etamil-2.0.1\etamil-windows-x64\etamil.exe)
#   NIVAQI_LIBS      the nUlakam libraries       (D:\src\eTamil-nivaqi-libs)  [it is handed to eTamil as ETAMIL_PATH]
# The passwords in this file are for the local demo only.
param([switch]$Reset, [switch]$Stop)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$pgBin = if ($env:NIVAQI_PG_BIN) { $env:NIVAQI_PG_BIN } else { "D:\src\_tools\postgres-16.16\pgsql\bin" }
$pgPort = if ($env:NIVAQI_PG_PORT) { $env:NIVAQI_PG_PORT } else { "54329" }
$etamil = if ($env:ETAMIL_EXE) { $env:ETAMIL_EXE } else { "D:\src\_tools\etamil-2.0.1\etamil-windows-x64\etamil.exe" }
$libs = if ($env:NIVAQI_LIBS) { $env:NIVAQI_LIBS } else { "D:\src\eTamil-nivaqi-libs" }
$db = "nivaqi_demo"
$apiPort = 8100; $webPort = 3000
$logs = Join-Path $env:TEMP "nivaqi-logs"; New-Item -ItemType Directory -Force $logs | Out-Null

function Stop-Mine { Get-CimInstance Win32_Process | Where-Object { ($_.Name -eq "etamil.exe" -and $_.CommandLine -like "*--port $apiPort*") -or ($_.Name -eq "node.exe" -and $_.CommandLine -like "*parimARRam.mjs*") } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force; "stopped $($_.Name) $($_.ProcessId)" } }
if ($Stop) { Stop-Mine; return }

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
Start-Process -FilePath "node" -ArgumentList @("parimARRam.mjs", $webPort, $apiPort) -WorkingDirectory $web -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logs "web.log") -RedirectStandardError (Join-Path $logs "web.err")
for ($i = 0; $i -lt 30; $i++) { Start-Sleep 1; try { if ((Invoke-RestMethod "http://127.0.0.1:$webPort/healthz").PSObject.Properties.Count) { break } } catch {} }
""
"nivaqi is running:  http://127.0.0.1:$webPort/"
"  admin / admin123        everything"
"  pharmacist / pharma123  sales, pharmacy"
"  accountant / books123   books, reports"
"  storekeeper / store123  purchases, stock"
"Logs: $logs     Stop with:  powershell -File tODakku.ps1 -Stop"
