# 打包静态站点（Netlify 部署用）：dist\ThreeGrubs-Pages\ + dist\ThreeGrubs-Pages.zip
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$dist = Join-Path $root 'dist'
$stage = Join-Path $dist 'ThreeGrubs-Pages'
$zip = Join-Path $dist 'ThreeGrubs-Pages.zip'

# 先把源码降级成 ES5，保证 Windows 7 / IE11 也能跑
$node = 'C:\Users\22516\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe'
if (-not (Test-Path $node)) {
  $node = (Get-Command node -ErrorAction SilentlyContinue).Source
}
if (-not $node) { throw '找不到 node.exe，无法生成 ES5 版本' }
Write-Host '正在生成 ES5（Win7 兼容）版本...'
& $node (Join-Path $PSScriptRoot 'transpile-es5.js')
if ($LASTEXITCODE -ne 0) { throw 'ES5 转译失败' }

if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
if (Test-Path $zip) { Remove-Item $zip -Force }
New-Item -ItemType Directory -Force (Join-Path $stage 'js') | Out-Null
New-Item -ItemType Directory -Force (Join-Path $stage 'css') | Out-Null

Copy-Item (Join-Path $root 'index.html') $stage
Copy-Item (Join-Path $root 'favicon.ico') $stage
Copy-Item (Join-Path $root 'favicon.svg') $stage
Copy-Item (Join-Path $root 'css\*.css') (Join-Path $stage 'css')
# 用 ES5 产物替换原始脚本
Copy-Item (Join-Path $PSScriptRoot 'es5\js\*.js') (Join-Path $stage 'js')
Set-Content -Path (Join-Path $stage '.nojekyll') -Value '' -NoNewline
Set-Content -Path (Join-Path $stage 'CNAME') -Value 'stqxd.dpdns.org' -NoNewline

Compress-Archive -Path (Join-Path $stage '*') -DestinationPath $zip -CompressionLevel Optimal

Add-Type -AssemblyName System.IO.Compression.FileSystem
$z = [IO.Compression.ZipFile]::OpenRead($zip)
$n = 0
foreach ($e in $z.Entries) { if ($e.Length -gt 0 -or $e.Name -eq '.nojekyll') { $n++; "{0,-40} {1,9:N0} B" -f $e.FullName, $e.Length } }
$z.Dispose()
"文件数：$n（Netlify 拖拽 zip 本身，应显示 $n 个文件）"
"ZIP: $zip"
"Size: {0:N0} KB" -f ((Get-Item $zip).Length / 1KB)
