# Build the Windows ZIP release package.
# Requires dist\ThreeGrubs.exe (run build-exe.ps1 first).
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$dist = Join-Path $root 'dist'
$exe = Join-Path $dist 'ThreeGrubs.exe'
if (-not (Test-Path $exe)) {
    throw 'Missing dist\ThreeGrubs.exe. Run build\build-exe.ps1 first.'
}

$stage = Join-Path $dist 'ThreeGrubs-Windows-x64'
$zip = Join-Path $dist 'ThreeGrubs-Windows-x64.zip'
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
if (Test-Path $zip) { Remove-Item $zip -Force }
New-Item -ItemType Directory -Force $stage | Out-Null

Copy-Item $exe (Join-Path $stage 'ThreeGrubs.exe')
$shell = Join-Path $dist 'ThreeGrubs-Shell.exe'
if (Test-Path $shell) { Copy-Item $shell (Join-Path $stage 'ThreeGrubs-Shell.exe') }
Copy-Item (Join-Path $root 'LICENSE') (Join-Path $stage 'LICENSE')

# UTF-8 with BOM so Windows Notepad shows Chinese correctly.
$readmeSrc = Join-Path $PSScriptRoot 'README-windows.txt'
$text = [IO.File]::ReadAllText($readmeSrc, [Text.Encoding]::UTF8)
[IO.File]::WriteAllText((Join-Path $stage 'README.txt'), $text, (New-Object Text.UTF8Encoding $true))

Compress-Archive -Path $stage -DestinationPath $zip -CompressionLevel Optimal

Add-Type -AssemblyName System.IO.Compression.FileSystem
$z = [IO.Compression.ZipFile]::OpenRead($zip)
foreach ($e in $z.Entries) {
    "{0,-46} {1,9:N0} B" -f $e.FullName, $e.Length
}
$z.Dispose()

"ZIP: $zip"
"Size: {0:N0} KB" -f ((Get-Item $zip).Length / 1KB)
"SHA256: " + (Get-FileHash $zip -Algorithm SHA256).Hash
