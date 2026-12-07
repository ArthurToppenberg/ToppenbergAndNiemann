# Installs the DMX helper for tn app on this Windows PC: it starts now, and again hidden every time you
# log in. Run it with the command in tn app's DMX dialog. Run it again to update or repair.
# To remove it: delete "TN DMX helper" from the Startup folder (Win+R, shell:startup) and the folder
# "TN DMX helper" in %LOCALAPPDATA%.
# This file is ASCII only, so Windows PowerShell 5.1 reads it correctly however it was fetched.

$ErrorActionPreference = 'Stop'

# The version of the helper that gets installed. Change it together with the command in tn app.
$Tag = 'dmx-helper-v1'
$Source = "https://raw.githubusercontent.com/ArthurToppenberg/ToppenbergAndNiemann/$Tag/apps/dmx-helper/dmx-helper.ps1"
$Port = 5336

if ($env:OS -ne 'Windows_NT') { throw 'This only runs on Windows.' }

Add-Type -Namespace Native -Name Loader -MemberDefinition '[DllImport("kernel32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr LoadLibrary(string name);'
if ([Native.Loader]::LoadLibrary('ftd2xx.dll') -eq [IntPtr]::Zero) {
  Write-Host 'The FTDI driver is not installed, and the helper needs it to use the DMX dongle.'
  Write-Host 'Download it from https://ftdichip.com/drivers/vcp-drivers/ (Windows: the "setup executable"), install it, and run this again.'
  return
}

$dir = Join-Path $env:LOCALAPPDATA 'TN DMX helper'
$script = Join-Path $dir 'dmx-helper.ps1'
# Always Windows PowerShell 5.1: it is on every Windows, whatever ran this.
$powershell = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$script`" -Version $Tag"

New-Item -ItemType Directory -Force -Path $dir | Out-Null
# Download first: if it fails, whatever is installed keeps working.
$download = "$script.download"
Invoke-WebRequest -UseBasicParsing -Uri $Source -OutFile $download

# An older copy would hold the port.
Get-CimInstance Win32_Process -Filter "Name = 'powershell.exe' OR Name = 'pwsh.exe'" |
  Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -like '*dmx-helper.ps1*' } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
Move-Item -Force -Path $download -Destination $script

$link = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path ([Environment]::GetFolderPath('Startup')) 'TN DMX helper.lnk'))
$link.TargetPath = $powershell
$link.Arguments = $arguments
$link.WorkingDirectory = $dir
$link.WindowStyle = 7 # Minimized, so no window stays.
$link.Save()

Start-Process -FilePath $powershell -ArgumentList $arguments -WindowStyle Hidden

# Check that it is listening.
$up = $false
for ($i = 0; $i -lt 10 -and -not $up; $i++) {
  Start-Sleep -Milliseconds 500
  $client = New-Object System.Net.Sockets.TcpClient
  try { $client.Connect('127.0.0.1', $Port); $up = $true } catch { } finally { $client.Close() }
}
if ($up) { Write-Host 'The DMX helper is installed and running. It starts by itself when you log in.' }
else { Write-Host "The helper was installed but is not answering on port $Port. Run `"$script`" in PowerShell to see why." }
