# Fetch the WebView2 SDK NuGet package into build\webview2sdk (build-time only).
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$nupkg = Join-Path $PSScriptRoot 'webview2.nupkg'
$dir = Join-Path $PSScriptRoot 'webview2sdk'
$url = 'https://www.nuget.org/api/v2/package/Microsoft.Web.WebView2/1.0.2903.40'
if (-not (Test-Path $nupkg)) {
    Invoke-WebRequest -Uri $url -OutFile $nupkg -UseBasicParsing -TimeoutSec 120
}
if (Test-Path $dir) { Remove-Item $dir -Recurse -Force }
Add-Type -AssemblyName System.IO.Compression.FileSystem
[IO.Compression.ZipFile]::ExtractToDirectory((Resolve-Path $nupkg), $dir)
"WebView2 SDK: $dir"
