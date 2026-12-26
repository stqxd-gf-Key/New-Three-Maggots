/* =========================================================
   updater-ui.js — GitHub 更新工具弹窗与入口绑定
   ========================================================= */
(function (global) {
  'use strict';

  function $(s) { return document.querySelector(s); }
  function U() { return global.TGUpdater; }

  var AUTO_KEY = 'three_grubs_update_auto_check';

  function badgeDot() {
    var b = $('#btn-update-badge');
    var b2 = $('#btn-title-update-badge');
    var u = U();
    var show = !!(u && u.state.release && u.state.stage === 'available');
    var skip = '';
    try { skip = localStorage.getItem('three_grubs_update_skip_tag') || ''; } catch (e) {}
    if (show && u.state.release.tag === skip) show = false;
    if (b) b.hidden = !show;
    if (b2) b2.hidden = !show;
  }

  function assetOptions(cur) {
    var u = U();
    if (!u || !u.state.release) return '';
    var assets = u.state.release.assets || [];
    if (!assets.length) return '<div class="up-muted">该 Release 没有上传附件，请到 Release 页面下载或查看说明。</div>';
    var html = '<label class="up-label">选择要下载的安装包（已按当前平台自动推荐）</label><select id="up-asset-select" class="up-input">';
    for (var i = 0; i < assets.length; i++) {
      var a = assets[i];
      var sel = (cur && cur.name === a.name) ? ' selected' : '';
      html += '<option value="' + i + '"' + sel + '>' + u.esc(a.name) + '（' + u.esc(u.fmtBytes(a.size)) + '）</option>';
    }
    html += '</select>';
    return html;
  }

  function notesHtml(body) {
    var u = U();
    var t = (body || '').trim();
    if (!t) return '';
    if (t.length > 900) t = t.slice(0, 900) + '…';
    return '<details class="up-notes" open><summary>更新日志（来自 Release）</summary><pre>' + u.esc(t) + '</pre></details>';
  }

  function statusClass() {
    var s = U().state.stage;
    if (s === 'error') return 'err';
    if (s === 'available') return 'warn';
    if (s === 'latest' || s === 'downloaded' || s === 'local-ready') return 'ok';
    return 'info';
  }

  function renderPanel() {
    var u = U();
    if (!u) return;
    var st = u.state;
    var box = $('#updater-panel');
    if (!box) return;
    var h = u.esc;
    var repo = u.getRepo();
    var plat = u.detectPlatform();
    var platLabel = plat === 'windows' ? 'Windows' : plat === 'linux' ? 'Linux' : plat === 'mac' ? 'macOS' : '网页';
    if (st.viaNative) platLabel += ' · 原生 EXE';
    var autoOn = true;
    try { autoOn = localStorage.getItem(AUTO_KEY) !== '0'; } catch (e) {}

    var html = '';
    html += '<div class="up-hero">';
    html += '<div class="up-hero-row"><span>当前版本</span><b>' + h(u.getBuildVersion()) + (global.THREEGRUBS_BUILD && global.THREEGRUBS_BUILD.build ? ' <small style="opacity:.65;font-weight:400">(构建 ' + h(global.THREEGRUBS_BUILD.build) + ')</small>' : '') + '</b></div>';
    html += '<div class="up-hero-row"><span>运行平台</span><b>' + h(platLabel) + '</b></div>';
    html += '<div class="up-hero-row"><span>更新通道</span><b>GitHub Releases（稳定版）</b></div>';
    html += '</div>';

    html += '<div class="up-sec"><label class="up-label" for="up-repo-input">GitHub 仓库（格式：用户名/仓库名，或完整 https 仓库地址）</label>';
    html += '<div class="up-inline">';
    html += '<input id="up-repo-input" class="up-input" type="text" spellcheck="false" placeholder="例如 yourname/three-grubs" value="' + h(st.repo || repo) + '">';
    html += '<button type="button" class="btn btn-ghost" id="up-save-repo">保存</button>';
    html += '</div>';
    if (!repo) {
      html += '<p class="up-tip warn-text">尚未配置 GitHub 仓库。本地仓库当前没有 origin，请在上方填写你的 GitHub 仓库并点「保存」，保存后即可检查更新。</p>';
    } else {
      html += '<p class="up-tip">仓库地址：<span class="up-mono">github.com/' + h(repo) + '</span> · <button type="button" class="up-link" id="up-open-repo">打开仓库主页</button></p>';
    }
    html += '</div>';

    html += '<div class="up-status ' + statusClass() + '">';
    html += '<div class="up-status-line"><span class="up-dot"></span><span>' + h(st.message || '点击「检查更新」获取 GitHub 最新发布版本。') + '</span></div>';
    if (st.checking) {
      html += '<div class="up-progress indeterminate"><div class="up-bar"></div></div>';
    } else if (st.stage === 'downloading') {
      var pct = st.total > 0 ? Math.min(100, Math.round(st.received * 100 / st.total)) : st.progress;
      html += '<div class="up-progress"><div class="up-bar" style="width:' + pct + '%"></div></div>';
      html += '<div class="up-sub">' + (st.total > 0 ? (pct + '% · ' + h(u.fmtBytes(st.received)) + ' / ' + h(u.fmtBytes(st.total))) : (h(u.fmtBytes(st.received)) + '（服务端未返回总大小）')) + '</div>';
    }
    html += '</div>';

    if (!st.viaNative && st.message && st.message.indexOf('CORS') >= 0) {
      html += '<div class="up-help-box"><b>为什么浏览器不能直接抓取附件内容？</b><br>GitHub 的 Release 文件服务器没有开放跨域（CORS）响应头，网页脚本无法直接读取文件内容，但浏览器自带下载器不受影响。<br>1. 点下方「用浏览器下载」打开直链 → 浏览器直接开始下载；<br>2. 下载完成后点「选择已下载的安装包」→ 工具会自动核对 SHA-256 并指导安装。</div>';
    }

    if (st.release && st.stage !== 'checking' && st.stage !== 'error') {
      var r = st.release;
      var isNew = u.isNewerTag(r.tag);
      html += '<div class="up-release-card' + (isNew ? ' has-new' : '') + '">';
      html += '<div class="up-rel-head"><b>' + h(r.tag) + '</b><span>' + (isNew ? '可更新' : '当前最新') + '</span></div>';
      html += notesHtml(r.body);
      html += '</div>';
      html += '<div class="up-sec">' + assetOptions(st.asset) + '</div>';
    }

    html += '<div class="up-actions">';
    html += '<button type="button" class="btn btn-primary" id="up-check-btn"' + (st.checking ? ' disabled' : '') + '>' + (st.checking ? '检查中…' : '检查更新') + '</button>';
    if (st.release && st.asset && st.stage !== 'downloading') {
      html += '<button type="button" class="btn btn-primary" id="up-dl-btn">下载选中包</button>';
    }
    if (st.downloading && st.viaNative) {
      html += '<button type="button" class="btn btn-ghost" id="up-cancel-dl">取消下载</button>';
    }
    if (st.viaNative && st.stage === 'downloaded' && st.downloadedPath && /\.exe$/i.test(st.downloadedPath) && st.shaVerified !== false) {
      html += '<button type="button" class="btn btn-primary" id="up-apply-btn">一键替换并重启游戏</button>';
    }
    if (st.viaNative && (st.downloadedPath || st.stage === 'downloaded' || st.stage === 'local-ready')) {
      html += '<button type="button" class="btn btn-ghost" id="up-open-folder">打开更新文件夹</button>';
    }
    html += '</div>';

    if (st.release || st.asset) {
      html += '<div class="up-actions secondary">';
      if (st.asset) {
        html += '<button type="button" class="btn btn-ghost" id="up-open-dl">用浏览器下载</button>';
        html += '<button type="button" class="btn btn-ghost" id="up-copy-url">复制直链</button>';
        html += '<button type="button" class="btn btn-ghost" id="up-copy-cmd">复制下载命令</button>';
      }
      html += '<button type="button" class="btn btn-ghost" id="up-open-rel">Release 页面</button>';
      if (st.release && u.isNewerTag(st.release.tag)) {
        html += '<button type="button" class="btn btn-ghost" id="up-skip-ver">跳过此版本</button>';
      }
      html += '</div>';
    }

    html += '<div class="up-actions secondary">';
    html += '<label class="btn btn-ghost up-file-label" for="up-local-file">选择已下载的安装包</label>';
    html += '<input type="file" id="up-local-file" accept=".exe,.zip,.tar.gz,.tgz,.AppImage,.deb" style="display:none">';
    html += '</div>';

    html += '<div class="up-sec up-guide">';
    html += '<h4>安装与存档说明</h4>';
    if (st.viaNative) {
      html += '<ul><li>下载位置：<span class="up-mono">ThreeGrubs-data\\updates</span>（不影响存档）。</li>';
      html += '<li>若下载的是 <b>ThreeGrubs.exe</b> 单文件：下载校验后点「<b>一键替换并重启游戏</b>」，程序会自动退出、备份原 exe 为 <span class="up-mono">.bak</span>、替换新版并重新打开，<b>存档完整保留</b>。</li>';
      html += '<li>若下载的是 <b>ZIP</b> 压缩包：点「打开更新文件夹」，解压后把新 exe 覆盖旧 exe（<b>不要删 ThreeGrubs-data</b>）即可。</li></ul>';
    } else if (u.detectPlatform() === 'linux') {
      html += '<ul><li>下载 <span class="up-mono">ThreeGrubs-linux-x64.tar.gz</span> 后，解压覆盖原目录。</li>';
      html += '<li>命令行更新：<span class="up-mono">tar -xzf ThreeGrubs-linux-x64.tar.gz</span> 后运行 <span class="up-mono">./ThreeGrubs</span>。</li>';
      html += '<li>游戏存档位于 <span class="up-mono">~/.local/share/ThreeGrubs/profile</span>，覆盖程序文件不会清除存档。</li></ul>';
    } else {
      html += '<ul><li>当前运行方式不是原生 EXE：下载安装包后，Windows 推荐用新的 <span class="up-mono">ThreeGrubs.exe</span> 覆盖旧的（<b>保留 ThreeGrubs-data</b> 存档目录），或解压完整 ZIP。</li>';
      html += '<li>网页在线版若已部署到最新站点，直接刷新页面即可；也可下载离线包本地打开。</li>';
      html += '<li>安全建议：下载后点「选择已下载的安装包」可比对 GitHub 官方 SHA-256 摘要。</li></ul>';
    }
    html += '</div>';

    html += '<div class="up-foot">';
    html += '<label class="up-check"><input type="checkbox" id="up-auto-cb"' + (autoOn ? ' checked' : '') + '> 启动时每天静默检查一次更新（仅在大厅/标题界面弹提示）</label>';
    html += '</div>';

    box.innerHTML = html;
    wireEvents();
  }

  function wireEvents() {
    var u = U();
    var repoInp = $('#up-repo-input');
    var saveRepo = $('#up-save-repo');
    function commitRepo() {
      var v = repoInp ? repoInp.value : '';
      if (!v.trim()) {
        u.setRepo('', true);
        renderPanel();
        return true;
      }
      var ok = u.setRepo(v, true);
      if (!ok) {
        u.state.message = '仓库格式不正确，请填写「用户名/仓库名」或完整 github.com 地址。';
        renderPanel();
        return false;
      }
      renderPanel();
      return true;
    }
    if (saveRepo) saveRepo.onclick = function () { commitRepo(); };
    if (repoInp) repoInp.onkeydown = function (e) {
      if (e.key === 'Enter') { e.preventDefault(); commitRepo(); }
    };

    var checkBtn = $('#up-check-btn');
    if (checkBtn) checkBtn.onclick = function () {
      if (!commitRepo()) return;
      if (!u.getRepo()) return;
      u.fetchLatest(u.getRepo(), {}).catch(function () {});
    };

    var sel = $('#up-asset-select');
    if (sel) sel.onchange = function () {
      var r = u.state.release;
      if (r && r.assets && r.assets[Number(sel.value)]) {
        u.state.asset = r.assets[Number(sel.value)];
        u.state.shaVerified = null;
        renderPanel();
      }
    };

    var dlBtn = $('#up-dl-btn');
    if (dlBtn) dlBtn.onclick = function () {
      var p = u.download();
      if (p && typeof p.catch === 'function') p.catch(function () {});
    };

    var cancelBtn = $('#up-cancel-dl');
    if (cancelBtn) cancelBtn.onclick = function () { u.cancelDownload(); };

    var applyBtn = $('#up-apply-btn');
    if (applyBtn) applyBtn.onclick = function () { u.applyDownloaded(); };

    var openFolderBtn = $('#up-open-folder');
    if (openFolderBtn) openFolderBtn.onclick = function () { u.openNativeFolder(); };

    var openDl = $('#up-open-dl');
    if (openDl) openDl.onclick = function () {
      if (u.state.asset && u.state.asset.url) global.open(u.state.asset.url, '_blank', 'noopener,noreferrer');
    };

    var copyUrl = $('#up-copy-url');
    if (copyUrl) copyUrl.onclick = function () {
      if (!u.state.asset) return;
      u.copyText(u.state.asset.url).then(function (ok) {
        toast(ok ? '已复制下载直链，粘贴到浏览器或下载器即可。' : '复制失败，请手动选中链接复制。');
      });
    };

    var copyCmd = $('#up-copy-cmd');
    if (copyCmd) copyCmd.onclick = function () {
      var cmd = u.commandForAsset(u.state.asset);
      u.copyText(cmd).then(function (ok) {
        toast(ok ? '已复制下载命令（可直接粘贴到 PowerShell / 终端执行）。' : '复制失败。');
      });
    };

    var openRel = $('#up-open-rel');
    if (openRel) openRel.onclick = function () { u.openReleasePage(); };

    var openRepo = $('#up-open-repo');
    if (openRepo) openRepo.onclick = function () {
      var r = u.getRepo();
      if (r) global.open('https://github.com/' + r, '_blank', 'noopener,noreferrer');
    };

    var skipBtn = $('#up-skip-ver');
    if (skipBtn) skipBtn.onclick = function () {
      if (u.state.release) {
        u.skipTag(u.state.release.tag);
        u.state.message = '已跳过 ' + u.state.release.tag + '，不会再为它弹提醒（仍可手动检查）。';
        badgeDot();
        renderPanel();
      }
    };

    var localInput = $('#up-local-file');
    if (localInput) localInput.onchange = function () {
      var f = localInput.files && localInput.files[0];
      if (!f) return;
      u.handleLocalFile(f).then(function (res) {
        if (res && res.sha && res.ok !== false && global.console) {
          console.info('[TGUpdater] 本地文件 SHA-256:', res.sha);
        }
      }).catch(function (e) {
        toast('读取失败：' + (e && e.message ? e.message : e));
      });
    };

    var autoCb = $('#up-auto-cb');
    if (autoCb) autoCb.onchange = function () {
      try { localStorage.setItem(AUTO_KEY, autoCb.checked ? '1' : '0'); } catch (e) {}
    };
  }

  function toast(msg) {
    var panel = $('#updater-panel');
    if (panel && $('#modal') && $('#modal').classList.contains('show')) {
      U().state.message = msg;
      renderPanel();
      return;
    }
    if (global.UI && typeof global.UI.toastModal === 'function') {
      global.UI.toastModal('版本更新', msg);
    }
  }

  function openPanel(autoCheck) {
    if (global.UI && typeof global.UI.showModalHtml === 'function') {
      global.UI.showModalHtml('GitHub 更新中心 · 版本与下载', '<div id="updater-panel" class="updater-panel"></div>');
    } else {
      $('#modal-title').textContent = 'GitHub 更新中心 · 版本与下载';
      $('#modal-body').innerHTML = '<div id="updater-panel" class="updater-panel"></div>';
      $('#modal').classList.add('show');
    }
    renderPanel();
    if (autoCheck !== false) {
      var u = U();
      if (u.getRepo() && !u.state.checking) {
        u.fetchLatest(u.getRepo(), {}).catch(function () {});
      }
    }
  }

  function init() {
    var u = U();
    if (!u) return;
    var tv = document.getElementById('title-version-text');
    if (tv) tv.textContent = 'v' + u.getBuildVersion() + ' · 致敬《三角洲行动》';
    u.onChange(function (st) {
      badgeDot();
      var box = $('#updater-panel');
      if (!box) return;
      // 输入仓库地址或切换下拉框时，避免状态变化重绘导致输入中断
      var active = document.activeElement;
      if (active && (active.id === 'up-repo-input' || active.id === 'up-asset-select') && !st.checking && st.stage !== 'downloading' && st.stage !== 'downloaded' && st.stage !== 'error') {
        return;
      }
      renderPanel();
    });

    u.onEvent('update-found', function (res) {
      badgeDot();
      var tag = res.release.tag;
      var body = '<div class="up-alert">GitHub 上发布了新版本 <b>' + u.esc(tag) + '</b>（你当前是 <b>' + u.esc(u.getBuildVersion()) + '</b>）。</div>' +
        (res.release.body ? '<p style="max-height:140px;overflow:auto;white-space:pre-wrap;color:#a7b09f;font-size:12px">' + u.esc(res.release.body.slice(0, 500)) + '</p>' : '') +
        '<p style="color:#8c9687;font-size:12px">更新不会清除本地存档（ThreeGrubs-data）。</p>';
      if (global.UI && typeof global.UI.toastModal === 'function') {
        global.UI.toastModal('发现新版本 ' + tag, body, {
          text: '立即查看更新',
          onClick: function () {
            setTimeout(function () { openPanel(false); }, 60);
          }
        });
      }
    });

    u.onEvent('download-done', function () {
      if (global.Audio2 && typeof global.Audio2.play === 'function') {
        try { global.Audio2.play('ui'); } catch (e) {}
      }
    });

    bindEntry('btn-title-update', function () { openPanel(true); });
    bindEntry('btn-hangar-update', function () { openPanel(true); });

    if (global.UI && typeof global.UI.showHelp === 'function' && !global.UI.__updaterHelpWrapped) {
      var origShowHelp = global.UI.showHelp.bind(global.UI);
      global.UI.showHelp = function () {
        origShowHelp();
        var saveActions = $('#modal-body .save-actions');
        if (saveActions && !$('#help-open-updater')) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'btn btn-ghost';
          btn.id = 'help-open-updater';
          btn.textContent = '版本更新 / GitHub 下载';
          btn.onclick = function () { openPanel(true); };
          saveActions.appendChild(btn);
        }
      };
      global.UI.__updaterHelpWrapped = true;
    }

    u.autoCheckOnBoot();
  }

  function bindEntry(id, fn) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('click', function (e) { e.preventDefault(); fn(); });
  }

  global.TGUpdaterUI = { openPanel: openPanel, renderPanel: renderPanel, init: init };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 0); });
  } else {
    setTimeout(init, 0);
  }
})(window);
