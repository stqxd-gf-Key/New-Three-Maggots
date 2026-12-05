============================================================
 三个蛆行动 · OPERATION THREE GRUBS
 Windows 版（x64）
============================================================

【怎么启动】
1. 把整个压缩包解压到一个文件夹（建议 D 盘，例如 D:\Games\ThreeGrubs）。
2. 双击 ThreeGrubs.exe。它会开自己的原生窗口，不再弹 Edge/Chrome 应用窗口；
   需要系统里的 WebView2 Runtime（Win10/11 一般自带）。
   全屏：F11 或 Alt+Enter，或点游戏里的「全屏」按钮。
   也可以双击 ThreeGrubs-Shell.exe（套壳版，数据同样落在 ThreeGrubs-data）。
3. 首次启动会在 exe 旁边创建 ThreeGrubs-data\（游戏文件 + 加密存档），
   不会往 C 盘写东西。以后换新 exe，存档保留。
   首次进大厅会自动弹出 4 步新手引导，可跳过，之后在「操作」里能重看。

【数据 / 存档位置】
ThreeGrubs-data\
  app\          解压出来的游戏文件
  profile\      WebView2 存档（XOR+Base64 加密，不是明文 JSON）
  save.bridge   存档加密镜像（备份/迁移）
  bin\          套壳版解出来的内层 exe

- 换电脑 / 换盘：把 ThreeGrubs.exe 和 ThreeGrubs-data 一起拷走。
- 自定义位置：ThreeGrubs.exe --data-dir="D:\Games\ThreeGrubs"
- 完全卸载：删除 exe 和 ThreeGrubs-data 文件夹即可。

【操作】
WASD 移动 · 鼠标瞄准 · 左键开火 · R 换弹 · Shift 疾行
Q 技能 · G 手雷 · E 搜刮 / 交互 · F 撤离 · Tab 物资清单
Alt+Enter 全屏 / 退出全屏（行动界面右侧也有「全屏」按钮）
启动即全屏：ThreeGrubs.exe --fullscreen
改键：游戏内「操作 → 快捷键」，逐项点按设置；HUD 提示会同步。

【医疗舱】
复苏费用每次 ×1.7：350 → 595 → 1,012 → …

【模式】
- 常规行动：按战备准入，装备越好吃得越饱。
- 跑刀模式：战备按 0 计，无视准入；只带一把蛆刀，
  无护甲 / 消耗品，带出物资价值 +25%。适合没钱时翻本。

【Windows 提示】
- 首次运行可能出现「Windows 已保护你的电脑」（未签名程序）。
  点「更多信息」→「仍要运行」。
- 需要系统里有 Edge 或 Chrome（Win10/11 自带 Edge）；
  都没有时会退回默认浏览器打开。

【Linux】
同名仓库提供 ThreeGrubs-linux-x64.tar.gz，用法见 docs/LINUX.md。

祝你活着出来。
