#Requires -RunAsAdministrator
<#
.SYNOPSIS
  OpenCode2API native Windows deployment script (Scheduled Task service).

.DESCRIPTION
  Installs the Proxy, the TLS Relay, or both together on one port as a Windows
  Scheduled Task that starts at boot under SYSTEM. Mirrors deploy/linux/install.sh.

.EXAMPLE
  .\deploy\windows\install.ps1 -Mode both -Port 8080

.EXAMPLE
  .\deploy\windows\install.ps1 -Mode relay -RelayPort 8090 -Token my-secret
#>
param(
  [ValidateSet("proxy", "relay", "both")]
  [string]$Mode = "both",
  [string]$InstallDir = "C:\ProgramData\OpenCode2API",
  [string]$NodePath = "",
  [string]$BindHost = "0.0.0.0",
  [int]$Port = 8080,
  [int]$RelayPort = 8090,
  [string]$Token = "",
  [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"

$principalCheck = New-Object Security.Principal.WindowsPrincipal(
  [Security.Principal.WindowsIdentity]::GetCurrent()
)
if (-not $principalCheck.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  throw "Run this script from an elevated PowerShell (Administrator)."
}

function Resolve-Executable([string]$name) {
  $cmd = Get-Command $name -ErrorAction SilentlyContinue
  if ($null -eq $cmd) {
    throw "Required executable '$name' was not found on PATH."
  }
  return $cmd.Source
}

$nodeExe = if ($NodePath -ne "") { (Resolve-Path $NodePath).Path } else { Resolve-Executable "node" }
$npmExe = Resolve-Executable "npm"

$nodeVersion = (& $nodeExe -p "process.versions.node") -join ""
$nodeMajor = [int]($nodeVersion.Split(".")[0])
if ($nodeMajor -lt 20) {
  throw "Node.js 20 or newer is required (found v$nodeVersion)."
}

$scriptDir = $PSScriptRoot
$repoDir = (Resolve-Path (Join-Path $scriptDir "..\..")).Path

if (-not $SkipBuild) {
  Write-Host "[install] Building CLI bundle..."
  Push-Location $repoDir
  try {
    & $npmExe ci
    if ($LASTEXITCODE -ne 0) { throw "npm ci failed" }
    & $npmExe run build
    if ($LASTEXITCODE -ne 0) { throw "npm run build failed" }
  } finally {
    Pop-Location
  }
}

$cliSource = Join-Path $repoDir "dist\cli.js"
if (-not (Test-Path $cliSource)) {
  throw "Missing $cliSource. Run without -SkipBuild or run 'npm run build' first."
}

function New-Secret {
  $bytes = New-Object byte[] 24
  $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
  try {
    $rng.GetBytes($bytes)
  } finally {
    $rng.Dispose()
  }
  return ([BitConverter]::ToString($bytes) -replace "-", "").ToLowerInvariant()
}

if ($Token -eq "") {
  $Token = New-Secret
}

function Write-EnvIfMissing([string]$path, [string[]]$lines) {
  if (Test-Path $path) {
    Write-Host "[install] Keeping existing $path"
    return
  }
  $content = ($lines -join "`r`n") + "`r`n"
  Set-Content -Path $path -Value $content -Encoding ASCII
  try {
    & icacls $path /inheritance:r /grant:r "SYSTEM:(F)" "BUILTIN\Administrators:(F)" | Out-Null
  } catch {
    # Best-effort ACL hardening.
  }
  Write-Host "[install] Wrote $path"
}

New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null
Copy-Item -Path $cliSource -Destination (Join-Path $InstallDir "opencode2api-proxy.js") -Force

$relayLines = @(
  "HOST=$BindHost",
  "PORT=$RelayPort",
  "RELAY_AUTH_TOKEN=$Token",
  "RELAY_MAX_CONCURRENCY=64",
  "RELAY_MAX_QUEUE=512",
  "RELAY_MAX_SOCKETS=64"
)
$proxyLines = @(
  "HOST=$BindHost",
  "PORT=$Port",
  "ANONYMOUS=true",
  "API_KEY=$(New-Secret)",
  "OPENCODE_ZEN_KEYS=",
  "OPENCODE_GO_KEYS=",
  "WEBUI_ENABLED=false"
)

$envFileName = switch ($Mode) {
  "proxy" { "proxy.env" }
  "relay" { "relay.env" }
  "both" { "all.env" }
}
$envFile = Join-Path $InstallDir $envFileName
switch ($Mode) {
  "proxy" {
    Write-EnvIfMissing $envFile $proxyLines
  }
  "relay" {
    Write-EnvIfMissing $envFile $relayLines
  }
  "both" {
    $bothLines = $proxyLines + @("ENABLE_RELAY=true", "RELAY_AUTH_TOKEN=$Token") + $relayLines[3..5]
    Write-EnvIfMissing $envFile $bothLines
  }
}

$runScript = Join-Path $InstallDir "run.ps1"
$escapedNode = $nodeExe.Replace("'", "''")
$runContent = @"
param([ValidateSet("proxy","relay","both")][string]`$Mode = "both")
`$ErrorActionPreference = "Stop"
`$here = `$PSScriptRoot
`$envFile = switch (`$Mode) {
  "proxy" { Join-Path `$here "proxy.env" }
  "relay" { Join-Path `$here "relay.env" }
  "both" { Join-Path `$here "all.env" }
}
if (Test-Path `$envFile) {
  Get-Content -Path `$envFile | ForEach-Object {
    `$line = `$_.Trim()
    if (`$line -eq "" -or `$line.StartsWith("#")) { return }
    `$idx = `$line.IndexOf("=")
    if (`$idx -le 0) { return }
    `$name = `$line.Substring(0, `$idx).Trim()
    `$value = `$line.Substring(`$idx + 1).Trim()
    [Environment]::SetEnvironmentVariable(`$name, `$value, "Process")
  }
}
`$command = switch (`$Mode) {
  "proxy" { "start" }
  "relay" { "relay" }
  "both" { "both" }
}
`$node = '$escapedNode'
`$log = Join-Path `$here (`$Mode + ".log")
Set-Location `$here
& `$node (Join-Path `$here "opencode2api-proxy.js") `$command *>> `$log
"@
Set-Content -Path $runScript -Value $runContent -Encoding UTF8

$taskName = "OpenCode2API-$Mode"
Stop-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue

$powershellExe = Join-Path $env:SystemRoot "System32\WindowsPowerShell\v1.0\powershell.exe"
$action = New-ScheduledTaskAction -Execute $powershellExe -Argument "-NoProfile -NonInteractive -ExecutionPolicy Bypass -File `"$runScript`" -Mode $Mode" -WorkingDirectory $InstallDir
$trigger = New-ScheduledTaskTrigger -AtStartup
$taskPrincipal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit ([TimeSpan]::Zero)

Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Principal $taskPrincipal -Settings $settings -Force | Out-Null
Start-ScheduledTask -TaskName $taskName

Write-Host ""
Write-Host "OpenCode2API $Mode installed."
Write-Host "  Task:      $taskName"
Write-Host "  Env file:  $envFile  (edit API_KEY / OPENCODE_ZEN_KEYS / RELAY_AUTH_TOKEN there)"
Write-Host "  Binary:    $(Join-Path $InstallDir 'opencode2api-proxy.js')"
Write-Host "  Log:       $(Join-Path $InstallDir ($Mode + '.log'))"
switch ($Mode) {
  "proxy" {
    Write-Host "  API:       http://${BindHost}:$Port/v1"
    Write-Host "  Health:    Invoke-WebRequest http://127.0.0.1:$Port/healthz -UseBasicParsing"
  }
  "relay" {
    Write-Host "  Relay URL: http://${BindHost}:$RelayPort/relay/opencode"
    Write-Host "  Health:    Invoke-WebRequest http://127.0.0.1:$RelayPort/relay/health -UseBasicParsing"
    Write-Host "  Token:     stored in $envFile as RELAY_AUTH_TOKEN"
  }
  "both" {
    Write-Host "  API:       http://${BindHost}:$Port/v1"
    Write-Host "  Relay URL: http://${BindHost}:$Port/relay/opencode"
    Write-Host "  Health:    Invoke-WebRequest http://127.0.0.1:$Port/healthz -UseBasicParsing"
    Write-Host "  Token:     stored in $envFile as RELAY_AUTH_TOKEN"
  }
}
Write-Host "  Status:    Get-ScheduledTask -TaskName $taskName"
Write-Host "  Stop:      Stop-ScheduledTask -TaskName $taskName"
Write-Host "  Start:     Start-ScheduledTask -TaskName $taskName"
