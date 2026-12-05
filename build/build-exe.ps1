# =========================================================
#  构建原生 C++ 启动器：dist\ThreeGrubs.exe
#  依赖：Visual Studio 2022 Build Tools（cl.exe / rc.exe）
#  用法：powershell -ExecutionPolicy Bypass -File build\build-exe.ps1
# =========================================================
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$build = $PSScriptRoot
$dist = Join-Path $root 'dist'

$vcvars = 'D:\VS2022BuildTools\VC\Auxiliary\Build\vcvars64.bat'
if (-not (Test-Path $vcvars)) { throw '找不到 vcvars64.bat（需要 VS2022 Build Tools）' }

# WebView2 SDK 不入库（43 MB），缺失时自动下载
if (-not (Test-Path (Join-Path $build 'webview2sdk\build\native\include\WebView2.h'))) {
  Write-Host '未找到 WebView2 SDK，正在下载…'
  & powershell -ExecutionPolicy Bypass -File (Join-Path $build 'fetch-webview2.ps1')
  if ($LASTEXITCODE -ne 0) { throw 'WebView2 SDK 下载失败' }
  if (-not (Test-Path (Join-Path $build 'webview2sdk\build\native\include\WebView2.h'))) {
    throw 'WebView2 SDK 下载后仍缺失，请手动运行 build\fetch-webview2.ps1'
  }
}

# 参与打包的游戏文件（相对项目根目录）
# 注意：js/ 用 build\es5\js\ 的降级产物，保证 Windows 7 内置 IE 内核也能打开
$es5 = Join-Path $build 'es5\js'
$node = 'C:\Users\22516\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe'
if (-not (Test-Path $node)) { $node = (Get-Command node -ErrorAction SilentlyContinue).Source }
if (-not $node) { throw '找不到 node.exe，无法生成 ES5 版本' }
Write-Host '正在生成 ES5（Win7 兼容）版本...'
& $node (Join-Path $build 'transpile-es5.js')
if ($LASTEXITCODE -ne 0) { throw 'ES5 转译失败' }
$files = @('index.html', 'favicon.svg', 'favicon.ico')
$files += Get-ChildItem (Join-Path $root 'css') -File | ForEach-Object { 'css/' + $_.Name }
$files += Get-ChildItem $es5 -File | ForEach-Object { 'js/' + $_.Name }

# 版本号 = 全部文件内容的 SHA256 前 12 位
$sb = New-Object System.Text.StringBuilder
foreach ($f in $files) {
  if ($f -like 'js/*') { $p = Join-Path $es5 ($f.Substring(3)) }
  else { $p = Join-Path $root ($f -replace '/', '\') }
  $h = (Get-FileHash $p -Algorithm SHA256).Hash
  [void]$sb.Append($f).Append(':').Append($h).Append("`n")
}
$sha = [System.Security.Cryptography.SHA256]::Create()
$version = ([BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($sb.ToString())))).Replace('-', '').Substring(0, 12)
Write-Host "打包版本：$version"

# 生成 cpp_files.h
$header = New-Object System.Text.StringBuilder
[void]$header.AppendLine('#pragma once')
[void]$header.AppendLine('struct EmbeddedFile { int id; const wchar_t* path; };')
[void]$header.AppendLine('static const EmbeddedFile kFiles[] = {')
$id = 1001
foreach ($f in $files) {
  [void]$header.AppendLine("    { $id, L`"$f`" },")
  $id++
}
[void]$header.AppendLine('};')
[void]$header.AppendLine("static const int kFileCount = $($files.Count);")
[void]$header.AppendLine("static const wchar_t* kVersion = L`"$version`";")
[IO.File]::WriteAllText((Join-Path $build 'cpp_files.h'), $header.ToString(), (New-Object Text.UTF8Encoding $false))

# 生成 resources.rc
$rc = New-Object System.Text.StringBuilder
[void]$rc.AppendLine('#include <windows.h>')
$icon = Join-Path $build 'app.ico'
[void]$rc.AppendLine('1 ICON "' + ($icon -replace '\\', '\\\\') + '"')
$id = 1001
foreach ($f in $files) {
  if ($f -like 'js/*') { $abs = Join-Path $es5 ($f.Substring(3)) }
  else { $abs = Join-Path $root ($f -replace '/', '\') }
  [void]$rc.AppendLine("$id RCDATA `"" + ($abs -replace '\\', '\\\\') + "`"")
  $id++
}
$rcPath = Join-Path $build 'cpp_resources.rc'
[IO.File]::WriteAllText($rcPath, $rc.ToString(), (New-Object Text.UTF8Encoding $false))

New-Item -ItemType Directory -Force -Path $dist | Out-Null
$res = Join-Path $build 'cpp_resources.res'
$obj = Join-Path $build 'launcher.obj'
$out = Join-Path $dist 'ThreeGrubs.exe'
$cpp = Join-Path $build 'launcher.cpp'

$cmd = @(
  "call `"$vcvars`" >nul",
  "rc /nologo /fo `"$res`" `"$rcPath`"",
  "cl /nologo /O2 /EHsc /MT /std:c++17 /utf-8 /DUNICODE /D_UNICODE /I`"$build`" /I`"$build\webview2sdk\build\native\include`" /Fo`"$obj`" `"$cpp`" `"$res`" /Fe`"$out`" /link /SUBSYSTEM:WINDOWS /LIBPATH:`"$build\webview2sdk\build\native\x64`" /OPT:REF /OPT:ICF WebView2LoaderStatic.lib user32.lib gdi32.lib shell32.lib ole32.lib oleaut32.lib advapi32.lib shlwapi.lib"
) -join " && "

Write-Host "编译中…"
cmd.exe /c $cmd
if ($LASTEXITCODE -ne 0) { throw "编译失败（退出码 $LASTEXITCODE）" }
if (-not (Test-Path $out)) { throw '未生成 exe' }

$size = [math]::Round((Get-Item $out).Length / 1KB, 0)
Write-Host "完成：$out（$size KB）"
