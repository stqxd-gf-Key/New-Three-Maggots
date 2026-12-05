# Build a thin shell exe: Deflate-compressed launcher payload.
# Requires dist\ThreeGrubs.exe.
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$exe = Join-Path $root 'dist\ThreeGrubs.exe'
if (-not (Test-Path $exe)) { throw 'Missing dist\ThreeGrubs.exe. Run build-exe.ps1 first.' }

$payload = Join-Path $PSScriptRoot 'shell-payload.bin'
$bytes = [IO.File]::ReadAllBytes($exe)
$ms = New-Object IO.MemoryStream
$ds = New-Object IO.Compression.DeflateStream($ms, [IO.Compression.CompressionMode]::Compress)
$ds.Write($bytes, 0, $bytes.Length)
$ds.Close()
[IO.File]::WriteAllBytes($payload, $ms.ToArray())

$csc = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$out = Join-Path $root 'dist\ThreeGrubs-Shell.exe'
& $csc /nologo /target:winexe /optimize+ `
    /r:System.Windows.Forms.dll /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll `
    "/win32icon:$root\build\app.ico" `
    "/resource:$payload,Game.payload" `
    "/out:$out" `
    "$root\build\shell.cs"
if ($LASTEXITCODE -ne 0) { throw 'csc failed' }

"Payload: {0:N0} KB -> Shell: {1:N0} KB" -f ($bytes.Length / 1KB), ((Get-Item $out).Length / 1KB)
"SHA256: " + (Get-FileHash $out -Algorithm SHA256).Hash
