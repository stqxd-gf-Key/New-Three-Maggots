/* =========================================================
   updater.js — 游戏内 GitHub 更新检查 / 下载工具
   - 原生 EXE（window.__TG_NATIVE_UPDATER__）：走 C++ WinHTTP 桥接下载到
     ThreeGrubs-data/updates，支持进度、SHA-256 校验与一键自动替换重启。
   - 网页 / Linux 启动器：检查 GitHub Releases；优先尝试直接下载，
     遇到 GitHub Release 无 CORS 时自动降级为「复制链接 / 打开下载 / 复制命令」，
     或选择本地已下载的 .exe 触发安装引导。
   - 仓库源优先级：玩家本地设置 > URL ?repo=owner/name > 构建期 git remote > 空。
   ========================================================= */
(function (global) {
  'use strict';

  var STORAGE_REPO = 'three_grubs_update_repo';
  var STORAGE_SKIP = 'three_grubs_update_skip_tag';
  var STORAGE_AUTO = 'three_grubs_update_auto_check';
  var LAST_CHECK_KEY = 'three_grubs_update_last_check';
  var LAST_RESULT_KEY = 'three_grubs_update_last_result';
  var DAY_MS = 24 * 60 * 60 * 1000;

  var B = global.THREEGRUBS_BUILD || {};
  var listeners = [];
  var state = {
    checking: false,
    downloading: false,
    progress: 0,
    received: 0,
    total: 0,
    stage: 'idle',      // idle | checking | available | latest | downloading | downloaded | applying | error
    repo: '',
    currentVersion: B.version || '1.0.0',
    release: null,      // { tag, name, url, body, publishedAt, assets, isPrerelease }
    asset: null,        // 当前平台推荐下载项
    message: '',
    errorCode: '',
    downloadedPath: '',
    downloadedFile: null,
    shaVerified: null,  // true | false | null
    viaNative: !!global.__TG_NATIVE_UPDATER__,
    lastCheckedAt: 0
  };

  function storeGet(k) {
    try { return global.localStorage ? localStorage.getItem(k) : null; } catch (e) { return null; }
  }
  function storeSet(k, v) {
    try { if (global.localStorage) localStorage.setItem(k, v); } catch (e) {}
  }
  function storeDel(k) {
    try { if (global.localStorage) localStorage.removeItem(k); } catch (e) {}
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function nowText() {
    var d = new Date();
    return pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function normalizeRepo(input) {
    var s = String(input || '').trim();
    if (!s) return '';
    s = s.replace(/^https?:\/\/(?:www\.)?github\.com\//i, '');
    s = s.replace(/^git@github\.com:/i, '');
    s = s.replace(/\.git$/i, '').replace(/\/+$/, '');
    var m = s.match(/^([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))\/([A-Za-z0-9._-]{1,100})$/);
    return m ? m[1] + '/' + m[2] : '';
  }

  function repoFromUrl() {
    try {
      var q = global.location && global.location.search ? global.location.search : '';
      var m = q.match(/[?&]repo=([^&]+)/);
      if (m) return normalizeRepo(decodeURIComponent(m[1]));
    } catch (e) {}
    return '';
  }

  function getRepo() {
    return normalizeRepo(storeGet(STORAGE_REPO)) ||
      repoFromUrl() ||
      normalizeRepo(B.repo) || '';
  }
  state.repo = getRepo();

  function getBuildVersion() { return B.version || '1.0.0'; }
  state.currentVersion = getBuildVersion();

  function isNativeBridge() {
    return !!(global.__TG_NATIVE_UPDATER__ && global.chrome && global.chrome.webview &&
      typeof global.chrome.webview.postMessage === 'function');
  }

  function isLinuxDesktop() {
    try {
      return !isNativeBridge() && /linux/i.test(navigator.userAgent || '') &&
        global.location && global.location.protocol === 'file:';
    } catch (e) { return false; }
  }

  function detectPlatform() {
    var ua = '';
    try { ua = (navigator.userAgent || '') + ' ' + (navigator.platform || ''); } catch (e) {}
    if (isNativeBridge() || /win/i.test(ua)) return 'windows';
    if (/linux|x11/i.test(ua)) return 'linux';
    if (/mac|darwin|iphone|ipad/i.test(ua)) return 'mac';
    return 'other';
  }

  function fmtBytes(n) {
    n = Number(n) || 0;
    if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MB';
    if (n >= 1024) return (n / 1024).toFixed(1) + ' KB';
    return n + ' B';
  }

  // 语义版本比较：支持 v1.2.3、1.2.3.4、预发布后缀（1.2.0-beta.1 < 1.2.0）。
  // 返回 -1 (a<b)、0 (相等)、1 (a>b)。
  function compareVersions(a, b) {
    function parse(v) {
      var s = String(v || '').trim().replace(/^v/i, '');
      var m = s.match(/^(\d+(?:\.\d+)*)(.*)$/);
      if (!m) return { core: [0, 0, 0], pre: s };
      var core = m[1].split('.').map(function (x) { return parseInt(x, 10) || 0; });
      var rest = (m[2] || '').replace(/^[\-+_]/, '');
      if (rest.charAt(0) === '+') rest = ''; // SemVer 构建元数据不参与优先级比较
      return { core: core, pre: rest };
    }
    var pa = parse(a), pb = parse(b);
    var n = Math.max(pa.core.length, pb.core.length, 3);
    for (var i = 0; i < n; i++) {
      var x = pa.core[i] || 0, y = pb.core[i] || 0;
      if (x < y) return -1;
      if (x > y) return 1;
    }
    var xa = pa.pre, xb = pb.pre;
    if (!xa && !xb) return 0;
    if (!xa && xb) return 1;   // 正式版 > 预发布版
    if (xa && !xb) return -1;
    if (xa === xb) return 0;
    var ta = xa.split('.'), tb = xb.split('.');
    for (var j = 0; j < Math.max(ta.length, tb.length); j++) {
      var va = ta[j], vb = tb[j];
      if (va === undefined) return -1;
      if (vb === undefined) return 1;
      var na = /^\d+$/.test(va), nb = /^\d+$/.test(vb);
      if (na && nb) {
        if (+va < +vb) return -1;
        if (+va > +vb) return 1;
      } else if (na && !nb) return -1;
      else if (!na && nb) return 1;
      else if (va < vb) return -1;
      else if (va > vb) return 1;
    }
    return 0;
  }

  function setState(patch) {
    for (var k in patch) if (Object.prototype.hasOwnProperty.call(patch, k)) state[k] = patch[k];
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](state); } catch (e) {}
    }
    try {
      global.dispatchEvent(new CustomEvent('tg-updater-state', { detail: state }));
    } catch (e) {}
  }

  function onChange(fn) {
    if (typeof fn === 'function') listeners.push(fn);
    return function () {
      var idx = listeners.indexOf(fn);
      if (idx >= 0) listeners.splice(idx, 1);
    };
  }

  function makeRequest(url, timeoutMs, onProgress, onChunk) {
    // 优先 XMLHttpRequest（能拿进度，且兼容 compat.js 的 IE 环境）
    if (typeof XMLHttpRequest !== 'undefined') {
      return new Promise(function (resolve, reject) {
        var xhr = new XMLHttpRequest();
        var settled = false;
        var chunks = [];
        var timer = setTimeout(function () {
          if (settled) return;
          settled = true;
          try { xhr.abort(); } catch (e) {}
          reject(makeErr('timeout', '网络请求超时，请检查网络或稍后重试'));
        }, timeoutMs || 20000);
        xhr.open('GET', url, true);
        xhr.setRequestHeader('Accept', url.indexOf('api.github.com') >= 0 ? 'application/vnd.github+json' : '*/*');
        xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
        if (onChunk) {
          try { xhr.responseType = 'arraybuffer'; } catch (e) {}
        }
        xhr.onprogress = function (ev) {
          if (ev && ev.lengthComputable && onProgress) onProgress(ev.loaded, ev.total);
        };
        xhr.onreadystatechange = function () {
          if (xhr.readyState === 3 && onProgress && onChunk && xhr.response) {
            try { onProgress(xhr.response.byteLength, xhr.getResponseHeader('Content-Length') || 0); } catch (e) {}
          }
          if (xhr.readyState !== 4 || settled) return;
          settled = true;
          clearTimeout(timer);
          var status = xhr.status;
          if (status >= 200 && status < 300) {
            if (onChunk && xhr.response) resolve({ status: status, buffer: xhr.response });
            else resolve({ status: status, text: xhr.responseText || '' });
          } else if (status === 0) {
            reject(makeErr('cors_or_network', '浏览器跨域限制或网络连接失败'));
          } else if (status === 403 || status === 429) {
            reject(makeErr('rate_limit', 'GitHub API 请求频率已达上限（HTTP ' + status + '），请过几分钟再试'));
          } else if (status === 404) {
            reject(makeErr('not_found', '未找到对应 Release 或仓库（HTTP 404）'));
          } else {
            reject(makeErr('http_' + status, 'GitHub 返回 HTTP ' + status));
          }
        };
        xhr.onerror = function () {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          reject(makeErr('cors_or_network', '网络错误或浏览器拦截了跨域下载'));
        };
        xhr.ontimeout = function () {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          reject(makeErr('timeout', '请求 GitHub 超时'));
        };
        try { xhr.timeout = timeoutMs || 20000; } catch (e) {}
        xhr.send(null);
      });
    }
    return fetch(url).then(function (r) {
      if (!r.ok) throw makeErr(r.status === 404 ? 'not_found' : 'http_' + r.status, 'HTTP ' + r.status);
      return onChunk ? r.arrayBuffer().then(function (b) { return { buffer: b }; }) : r.text().then(function (t) { return { text: t }; });
    });
  }

  function makeErr(code, msg) {
    var e = new Error(msg);
    e.code = code;
    return e;
  }

  function sha256Hex(arrayBuffer) {
    try {
      if (global.crypto && global.crypto.subtle && global.crypto.subtle.digest) {
        return global.crypto.subtle.digest('SHA-256', arrayBuffer).then(function (buf) {
          var arr = new Uint8Array(buf), out = '';
          for (var i = 0; i < arr.length; i++) out += ('0' + arr[i].toString(16)).slice(-2);
          return out;
        });
      }
    } catch (e) {}
    return Promise.resolve('');
  }

  function isNewerTag(tag) {
    if (!tag) return false;
    var t = String(tag).trim();
    var cur = String(getBuildVersion()).trim();
    // 本地开发未设远端版本时：若 tag 不是严格旧版则视为可更新
    return compareVersions(t, cur) > 0;
  }

  // 为当前运行平台挑选最匹配的 Release 附件
  function pickAsset(assets, platform) {
    var list = assets || [];
    function find(fn) {
      for (var i = 0; i < list.length; i++) if (fn(list[i].name || '')) return list[i];
      return null;
    }
    var is64 = /64|x86_64|amd64|win64/i.test((navigator.userAgent || '') + ' ' + (navigator.platform || '')) || isNativeBridge();
    if (platform === 'windows') {
      // 原生 EXE 优先单文件 ThreeGrubs.exe（可直接自动替换）；ZIP 包用于完整目录备份
      if (isNativeBridge()) {
        return find(function (n) { return /^ThreeGrubs\.exe$/i.test(n); }) ||
          find(function (n) { return /windows.*\.exe$/i.test(n); }) ||
          find(function (n) { return /\.exe$/i.test(n) && !/shell/i.test(n); }) ||
          find(function (n) { return /Windows.*\.zip$/i.test(n); });
      }
      return find(function (n) { return /^ThreeGrubs-Windows-x64\.zip$/i.test(n); }) ||
        find(function (n) { return /windows.*\.zip$/i.test(n); }) ||
        find(function (n) { return /^ThreeGrubs\.exe$/i.test(n); }) ||
        find(function (n) { return /\.exe$/i.test(n) && !/shell/i.test(n); });
    }
    if (platform === 'linux') {
      return find(function (n) { return /linux.*x64\.tar\.gz$/i.test(n); }) ||
        find(function (n) { return /linux.*\.tar\.gz$/i.test(n); }) ||
        find(function (n) { return /\.deb$/i.test(n); }) ||
        find(function (n) { return /\.AppImage$/i.test(n); });
    }
    return find(function (n) { return /Pages.*\.zip$/i.test(n); }) ||
      find(function (n) { return /\.zip$/i.test(n); });
  }

  function setRepo(input, save) {
    var r = normalizeRepo(input);
    if (!r && String(input || '').trim()) return false;
    state.repo = r;
    if (save !== false) {
      if (r) storeSet(STORAGE_REPO, r);
      else storeDel(STORAGE_REPO);
    }
    setState({ repo: r });
    return true;
  }

  function fetchLatestRelease(repoInput, opts) {
    opts = opts || {};
    var repo = normalizeRepo(repoInput || getRepo());
    if (!repo) {
      var e = makeErr('no_repo', '尚未设置 GitHub 仓库。请点击「设置仓库」填入 用户名/仓库名（或先配置 git remote 后重新构建）。');
      setState({ stage: 'error', errorCode: 'no_repo', message: e.message, checking: false });
      return Promise.reject(e);
    }
    if (state.checking) return Promise.resolve(state.release);
    setState({ checking: true, stage: 'checking', repo: repo, message: '正在查询 GitHub Releases…', errorCode: '' });

    var apiUrl = 'https://api.github.com/repos/' + repo + '/releases/latest';
    var fallbackListUrl = 'https://api.github.com/repos/' + repo + '/releases?per_page=5';

    return makeRequest(apiUrl, 18000).catch(function (err) {
      if (err && err.code === 'not_found') {
        // latest 只返回非草稿、非预发布；仓库可能只有预发布版本，退一步查 releases 列表
        return makeRequest(fallbackListUrl, 18000).then(function (res) {
          var arr = JSON.parse(res.text || '[]');
          if (!arr || !arr.length) throw makeErr('no_release', '该仓库还没有已发布的 Release（最新版本需要先在 GitHub 发布 Release 并上传安装包）');
          return { text: JSON.stringify(arr[0]) };
        });
      }
      throw err;
    }).then(function (res) {
      var raw = JSON.parse(res.text || '{}');
      var tag = raw.tag_name || raw.name || '';
      var assets = (raw.assets || []).map(function (a) {
        return {
          name: a.name || '',
          size: a.size || 0,
          url: a.browser_download_url || '',
          digest: a.digest || '' // GitHub API 新字段：形如 "sha256:xxxx"
        };
      });
      var rel = {
        tag: tag,
        name: raw.name || tag,
        url: raw.html_url || ('https://github.com/' + repo + '/releases'),
        body: (raw.body || '').slice(0, 4000),
        publishedAt: raw.published_at || '',
        prerelease: !!raw.prerelease,
        draft: !!raw.draft,
        assets: assets,
        repo: repo
      };
      var plat = detectPlatform();
      var asset = pickAsset(assets, plat);
      var newer = isNewerTag(tag);
      var checkedAt = Date.now();
      storeSet(LAST_CHECK_KEY, String(checkedAt));
      try { storeSet(LAST_RESULT_KEY, JSON.stringify({ tag: tag, checkedAt: checkedAt })); } catch (e2) {}

      setState({
        checking: false,
        stage: newer ? 'available' : 'latest',
        release: rel,
        asset: asset,
        currentVersion: getBuildVersion(),
        lastCheckedAt: checkedAt,
        shaVerified: null,
        message: newer
          ? ('发现新版本 ' + tag + '（当前 ' + getBuildVersion() + '）')
          : ('当前已是最新版本（' + tag + '）')
      });
      if (!opts.silent) notify('check', state);
      return state;
    }).catch(function (err) {
      var code = (err && err.code) || 'network';
      var msg = (err && err.message) || '检查更新失败';
      if (code === 'not_found') {
        msg = '找不到仓库「' + repo + '」的 Release：请确认仓库地址正确、仓库为公开，并且已发布至少一个 Release。';
      } else if (code === 'cors_or_network') {
        msg = '无法连接 GitHub（网络受阻、代理未开启或被浏览器拦截）。可尝试打开 Release 页面手动下载。';
      }
      setState({ checking: false, stage: 'error', errorCode: code, message: msg });
      if (!opts.silent) notify('check-fail', state);
      throw err;
    });
  }

  // 通知回调（给 UI 弹窗用的轻量钩子）
  var eventHooks = {};
  function onEvent(name, fn) {
    if (!eventHooks[name]) eventHooks[name] = [];
    eventHooks[name].push(fn);
  }
  function notify(name, payload) {
    var arr = eventHooks[name] || [];
    for (var i = 0; i < arr.length; i++) {
      try { arr[i](payload); } catch (e) {}
    }
  }

  /* ================= 原生桥接消息 ================= */
  function postNative(obj) {
    obj.source = 'tg-updater';
    global.chrome.webview.postMessage(JSON.stringify(obj));
  }

  if (isNativeBridge()) {
    global.addEventListener('tg-updater-message', function (ev) {
      var d = ev && ev.detail;
      if (!d || d.source !== 'tg-updater') return;
      if (d.type === 'progress') {
        var pct = d.total > 0 ? Math.min(99, Math.floor(d.received * 100 / d.total)) : 0;
        setState({ downloading: true, stage: 'downloading', received: d.received || 0, total: d.total || 0, progress: pct });
      } else if (d.type === 'done') {
        var expected = '';
        if (state.asset && state.asset.digest && state.asset.digest.indexOf('sha256:') === 0) {
          expected = state.asset.digest.slice(7).toLowerCase();
        }
        var actual = String(d.sha256 || '').toLowerCase();
        var matched = expected ? (expected === actual) : null;
        if (matched === false) {
          setState({
            downloading: false, stage: 'error', shaVerified: false,
            message: '下载完成但 SHA-256 校验不一致！为防止文件损坏或被篡改，请勿安装。'
          });
          notify('download-fail', state);
          return;
        }
        setState({
          downloading: false,
          stage: 'downloaded',
          progress: 100,
          received: d.size || state.received,
          total: d.size || state.total,
          downloadedPath: d.path || '',
          shaVerified: matched,
          message: matched === true
            ? '下载完成，SHA-256 校验通过。'
            : '下载完成（GitHub 未提供哈希，可打开目录手动核对）。'
        });
        notify('download-done', state);
      } else if (d.type === 'error') {
        if (d.code === 'cancelled') {
          setState({ downloading: false, stage: state.release ? (isNewerTag(state.release.tag) ? 'available' : 'latest') : 'idle', message: '已取消下载' });
        } else {
          setState({ downloading: false, stage: 'error', message: d.message || '原生下载失败' });
          notify('download-fail', state);
        }
      } else if (d.type === 'applying') {
        setState({ downloading: false, stage: 'applying', message: '正在关闭游戏并替换 exe…旧版本会自动备份为 .bak，完成后自动重启。' });
      } else if (d.type === 'apply-error') {
        setState({ stage: 'downloaded', message: d.message || '自动替换失败，请手动覆盖 exe' });
        notify('apply-fail', state);
      }
    });
  }

  function downloadCurrentAsset(opts) {
    opts = opts || {};
    var asset = state.asset;
    if (!asset || !asset.url) {
      var e = makeErr('no_asset', '该 Release 下没有匹配当前平台的安装包附件。请打开 Release 页面手动挑选下载。');
      setState({ stage: 'error', message: e.message });
      return Promise.reject(e);
    }
    // 仅允许 GitHub 官方域名
    if (!/^https:\/\/(?:[\w-]+\.)?(?:github\.com|githubusercontent\.com)\//i.test(asset.url)) {
      var e2 = makeErr('unsafe_url', '下载地址不在 GitHub 官方域名下，已阻止。');
      setState({ stage: 'error', message: e2.message });
      return Promise.reject(e2);
    }

    // 原生 EXE 通道：交给 C++ WinHTTP，支持自动替换重启
    if (isNativeBridge()) {
      if (state.downloading) return Promise.reject(makeErr('busy', '已有下载任务正在进行'));
      var id = 'dl-' + Date.now();
      setState({ downloading: true, stage: 'downloading', progress: 0, received: 0, total: asset.size || 0, message: '正在下载 ' + asset.name + '…' });
      postNative({ action: 'download', url: asset.url, id: id });
      return Promise.resolve();
    }

    // 网页通道：尝试浏览器内下载（GitHub Release 302/CDN 通常无 ACAO，失败时走降级）
    setState({ downloading: true, stage: 'downloading', progress: 0, message: '正在下载 ' + asset.name + '…' });
    return makeRequest(asset.url, 60000, function (loaded, total) {
      var pct = total > 0 ? Math.min(99, Math.round(loaded * 100 / total)) : 0;
      setState({ progress: pct, received: loaded, total: total || asset.size || 0 });
    }, true).then(function (res) {
      var buf = res.buffer;
      var extDigest = (asset.digest || '').indexOf('sha256:') === 0 ? asset.digest.slice(7).toLowerCase() : '';
      return sha256Hex(buf).then(function (hash) {
        if (extDigest && hash && extDigest !== hash) {
          var ve = makeErr('sha_mismatch', '文件 SHA-256 校验不一致，已丢弃。');
          setState({ downloading: false, stage: 'error', shaVerified: false, message: ve.message });
          throw ve;
        }
        saveBlobDownload(buf, asset.name);
        setState({
          downloading: false, stage: 'downloaded', progress: 100,
          downloadedFile: { name: asset.name, size: buf.byteLength },
          shaVerified: extDigest ? true : null,
          message: '文件已保存到浏览器下载目录：' + asset.name + (extDigest && hash ? '（SHA-256 校验通过）' : '') +
            (isWindowsAsset(asset) ? '。运行它即可安装/升级，存档不会丢失。' : '。解压覆盖到原目录即可，存档在独立 profile 目录不会丢失。')
        });
        notify('download-done', state);
      });
    }).catch(function (err) {
      setState({
        downloading: false,
        stage: state.release && isNewerTag(state.release.tag) ? 'available' : 'latest',
        message: '浏览器无法直接跨域下载 GitHub 附件（CORS 限制）。请改用下方「打开下载页 / 复制直链 / 复制命令」，下载后点「选择已下载的文件」即可自动校验和引导安装。'
      });
      notify('cors-fallback', { err: err, asset: asset, state: state });
    });
  }

  function isWindowsAsset(asset) {
    return asset && /\.exe$/i.test(asset.name || '');
  }

  function saveBlobDownload(buf, name) {
    var blob = new Blob([buf], { type: 'application/octet-stream' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name || 'ThreeGrubs-update';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch (e) {}
    }, 1000);
  }

  // 玩家手动选择已下载的安装包文件：计算 SHA-256 并给出安装入口
  function handleLocalFile(file) {
    if (!file) return Promise.resolve();
    var maxSize = 256 * 1024 * 1024;
    if (file.size > maxSize) {
      var msg = '文件超过 256 MB，不像本游戏的安装包，请确认选对文件。';
      setState({ message: msg });
      return Promise.resolve({ ok: false, message: msg });
    }
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = function () { reject(makeErr('read_fail', '读取本地文件失败')); };
      reader.readAsArrayBuffer(file);
    }).then(function (buf) {
      return sha256Hex(buf).then(function (hash) {
        var extDigest = state.asset && state.asset.digest && state.asset.digest.indexOf('sha256:') === 0
          ? state.asset.digest.slice(7).toLowerCase() : '';
        var ok = extDigest && hash ? (extDigest === hash) : null;
        var hint = '';
        if (ok === false) {
          hint = 'SHA-256 与 GitHub Release 记录不一致，请重新下载，不要运行此文件！';
        } else if (/\.exe$/i.test(file.name)) {
          hint = '已选择安装程序 ' + file.name + '（' + fmtBytes(file.size) + '）。直接双击运行该 exe 即可完成覆盖安装，存档保留在 ThreeGrubs-data。';
        } else if (/\.zip$/i.test(file.name) || /\.tar\.gz$/i.test(file.name)) {
          hint = '已选择压缩包 ' + file.name + '。请解压到原游戏目录覆盖旧文件（保留 ThreeGrubs-data 文件夹）。';
        } else {
          hint = '已选择文件 ' + file.name + '，请按对应平台方式安装。';
        }
        setState({
          stage: 'local-ready',
          downloadedFile: { name: file.name, size: file.size },
          shaVerified: ok,
          message: (ok === true ? 'SHA-256 校验通过！' : ok === false ? '' : '') + hint
        });
        return { ok: ok !== false, sha: hash, message: hint };
      });
    });
  }

  function applyDownloaded() {
    if (isNativeBridge() && state.downloadedPath && /\.exe$/i.test(state.downloadedPath)) {
      if (state.shaVerified === false) return false;
      setState({ stage: 'applying', message: '正在准备退出并自动替换…' });
      postNative({ action: 'apply-update', path: state.downloadedPath });
      return true;
    }
    return false;
  }

  function openNativeFolder() {
    if (isNativeBridge()) {
      postNative({ action: 'open-folder' });
      return true;
    }
    return false;
  }

  function openReleasePage(tagUrl) {
    var url = tagUrl || (state.release && state.release.url) ||
      (getRepo() ? 'https://github.com/' + getRepo() + '/releases' : 'https://github.com');
    try { window.open(url, '_blank', 'noopener,noreferrer'); } catch (e) {}
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function commandForAsset(asset) {
    var a = asset || state.asset;
    if (!a) return '';
    if (detectPlatform() === 'linux') {
      return 'curl -fL --retry 3 -o "' + a.name + '" "' + a.url + '"';
    }
    return 'curl.exe -fL --ssl-no-revoke --retry 3 -o "' + a.name + '" "' + a.url + '"';
  }

  function cancelDownload() {
    if (isNativeBridge()) postNative({ action: 'cancel-download' });
  }

  function autoCheckOnBoot() {
    if (storeGet(STORAGE_AUTO) === '0') return;
    var last = parseInt(storeGet(LAST_CHECK_KEY) || '0', 10) || 0;
    if (Date.now() - last < DAY_MS) return;
    if (!getRepo()) return;
    // 延迟 8 秒静默检查，避免影响首屏加载与第三方 SDK 初始化
    setTimeout(function () {
      fetchLatestRelease('', { silent: true }).then(function (res) {
        if (res && res.stage === 'available' && res.release) {
          var skip = storeGet(STORAGE_SKIP) || '';
          if (skip === res.release.tag) return;
          notify('update-found', res);
        }
      }).catch(function () {
        setState({ checking: false, stage: 'idle', message: '' });
      });
    }, 8000);
  }

  function skipTag(tag) {
    if (tag) storeSet(STORAGE_SKIP, tag);
  }

  global.TGUpdater = {
    state: state,
    onChange: onChange,
    onEvent: onEvent,
    normalizeRepo: normalizeRepo,
    getRepo: getRepo,
    setRepo: setRepo,
    getBuildVersion: getBuildVersion,
    compareVersions: compareVersions,
    isNewerTag: isNewerTag,
    pickAsset: pickAsset,
    detectPlatform: detectPlatform,
    isNativeBridge: isNativeBridge,
    isLinuxDesktop: isLinuxDesktop,
    fmtBytes: fmtBytes,
    fetchLatest: fetchLatestRelease,
    download: downloadCurrentAsset,
    cancelDownload: cancelDownload,
    handleLocalFile: handleLocalFile,
    applyDownloaded: applyDownloaded,
    openNativeFolder: openNativeFolder,
    openReleasePage: openReleasePage,
    copyText: copyText,
    commandForAsset: commandForAsset,
    autoCheckOnBoot: autoCheckOnBoot,
    skipTag: skipTag,
    esc: esc,
    nowText: nowText
  };
})(window);
