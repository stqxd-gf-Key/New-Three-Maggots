/* =========================================================
   auth.js — 注册 / 登录 / 管理员模式
   ========================================================= */
'use strict';

/* 纯 JS SHA-256：HTTP 页面没有 crypto.subtle 时兜底 */
function sha256Hex(text) {
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  const bytes = new TextEncoder().encode(text);
  const l = bytes.length;
  const paddedLen = (((l + 9) + 63) >> 6) << 6;
  const buf = new Uint8Array(paddedLen);
  buf.set(bytes);
  buf[l] = 0x80;
  const bitLen = l * 8;
  const dv = new DataView(buf.buffer);
  dv.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  dv.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const w = new Uint32Array(64);
  for (let off = 0; off < paddedLen; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    H = [(H[0] + a) >>> 0, (H[1] + b) >>> 0, (H[2] + c) >>> 0, (H[3] + d) >>> 0,
         (H[4] + e) >>> 0, (H[5] + f) >>> 0, (H[6] + g) >>> 0, (H[7] + h) >>> 0];
  }
  return H.map(x => x.toString(16).padStart(8, '0')).join('');
}

const Auth = {
  user: null,
  mode: 'login',
  _syncTimer: 0,
  _adminKey: '',
  _justMerged: 0,

  $(s) { return document.querySelector(s); },

  /** 本地档案隔离键：未登录存 'local'，登录/注册后按账号名换钥匙，重新加载存档 */
  ownerKey() { return this.user ? 'acct:' + this.user.username.toLowerCase() : 'local'; },

  /** 当前本地存档的主人是这个账号吗（决定能不能继承本机存档） */
  ownsLocalSave() {
    const s = Game.save;
    if (!s) return false;
    return (s.owner || 'local') === this.ownerKey();
  },

  init() {
    this.overlay = this.$('#auth-overlay');
    this.form = this.$('#auth-form');
    this.userInput = this.$('#auth-user');
    this.passInput = this.$('#auth-pass');
    this.pass2 = this.$('#auth-pass2');
    this.pass2Wrap = this.$('#auth-pass2-wrap');
    this.err = this.$('#auth-error');
    this.submitBtn = this.$('#auth-submit');
    this.cloudLabel = this.$('#auth-cloud');
    this.adminOverlay = this.$('#admin-overlay');
    this.adminGate = this.$('#admin-gate');
    this.adminList = this.$('#admin-list');
    this.adminRows = this.$('#admin-rows');
    this.adminErr = this.$('#admin-error');
    this.adminCode = this.$('#admin-code');

    if (!this.overlay) return;

    document.querySelectorAll('[data-auth-mode]').forEach(btn => {
      btn.addEventListener('click', () => this.setMode(btn.dataset.authMode));
    });
    this.form.addEventListener('submit', e => { e.preventDefault(); this.submit(); });
    this.$('#auth-guest').addEventListener('click', () => this.guest());
    const logoutBtn = this.$('#auth-logout');
    if (logoutBtn) logoutBtn.addEventListener('click', () => this.logout());
    this.$('#auth-admin').addEventListener('click', () => this.openAdmin());
    this.$('#admin-close').addEventListener('click', () => this.closeAdmin());
    this.$('#admin-enter').addEventListener('click', () => this.adminEnter());
    this.$('#admin-refresh').addEventListener('click', () => this.adminLoad(this._adminKey));
    this.adminCode.addEventListener('keydown', e => { if (e.key === 'Enter') this.adminEnter(); });
    this.adminOverlay.addEventListener('click', e => { if (e.target === this.adminOverlay) this.closeAdmin(); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && this.adminOverlay.classList.contains('show')) this.closeAdmin();
    });

    if (Cloud.isCloud) {
      this.cloudLabel.textContent = '云端已连接 · Supabase';
      this.cloudLabel.classList.add('online');
    } else {
      this.cloudLabel.textContent = '本地演示模式 · 配置 Supabase 后上传云端';
      this.cloudLabel.classList.add('offline');
    }
    this.updateModeUI();
    this.show();
    setTimeout(() => this.userInput.focus(), 80);
  },

  show() {
    this.overlay.classList.add('show');
    this.clearError();
    const lo = this.$('#auth-logout');
    if (lo) lo.hidden = !this.user;
    if (this.user && this.user.username) {
      this.userInput.value = this.user.username;
      this.setMode('login');
      this.showError('当前已登录：' + this.user.username + '（可直接切换其他账号）');
      this.err.classList.remove('show');
    }
  },
  hide() { this.overlay.classList.remove('show'); },

  setMode(mode) {
    this.mode = mode === 'register' ? 'register' : 'login';
    document.querySelectorAll('[data-auth-mode]').forEach(b => {
      b.classList.toggle('active', b.dataset.authMode === this.mode);
    });
    this.updateModeUI();
    this.clearError();
  },

  updateModeUI() {
    const reg = this.mode === 'register';
    this.pass2Wrap.hidden = !reg;
    this.submitBtn.textContent = reg ? '创建账号' : '登录';
    this.$('#auth-title').textContent = reg ? '注册新账号' : '登录账号';
    this.$('#auth-lead').textContent = reg
      ? '账号信息会同步到云端。'
      : '登录后虫币与战绩自动同步；没有账号可先注册。';
    this.passInput.autocomplete = reg ? 'new-password' : 'current-password';
  },

  clearError() { if (this.err) { this.err.textContent = ''; this.err.classList.remove('show'); } },
  showError(msg) { this.err.textContent = msg; this.err.classList.add('show'); },

  async hash(username, password) {
    const text = username.trim().toLowerCase() + '|three-grubs|' + password;
    if (window.crypto && crypto.subtle) {
      try {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
        return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
      } catch (e) { /* HTTP 非安全上下文时走下面的纯 JS 实现 */ }
    }
    return sha256Hex(text);
  },

  async submit() {
    this.clearError();
    const username = this.userInput.value.trim();
    const password = this.passInput.value;
    if (!/^[A-Za-z0-9_\u4e00-\u9fa5]{2,16}$/.test(username)) {
      return this.showError('账号需 2–16 位，只能包含中英文、数字、下划线');
    }
    if (password.length < 4 || password.length > 32) {
      return this.showError('密码需 4–32 位');
    }
    if (this.mode === 'register' && password !== this.pass2.value) {
      return this.showError('两次输入的密码不一致');
    }

    this.submitBtn.disabled = true;
    const old = this.submitBtn.textContent;
    this.submitBtn.textContent = '连接中…';
    try {
      const hash = await this.hash(username, password);
      const r = this.mode === 'register'
        ? await Cloud.register(username, hash)
        : await Cloud.login(username, hash);
      if (!r || !r.ok) {
        this.showError((r && r.msg) || '账号操作失败');
        return;
      }
      this.user = { username: r.profile.username, hash };
      this.mergeProfile(r.profile);
      try { localStorage.setItem('three_grubs_last_user', r.profile.username.toLowerCase()); } catch (e) { }
      this.hide();
      this.clearError();
      this.passInput.value = ''; this.pass2.value = '';
      if (window.UI && Game.state === 'title') UI.toastModal('登录成功', '欢迎，' + this.user.username + '。虫币和战绩会在后台同步到' + (Cloud.isCloud ? '云端。' : '本地演示存储。'));
    } catch (e) {
      this.showError(e.message || '登录失败');
    } finally {
      this.submitBtn.disabled = false;
      this.submitBtn.textContent = old;
    }
  },

  /** 把一个存档完整合并到默认存档结构上 */
  _hydrate(c, owner) {
    const def = SAVE_DEFAULT();
    const s = Object.assign({}, def, c);
    s.stats = Object.assign({}, def.stats, c.stats || {});
    s.loadout = Object.assign({}, def.loadout, c.loadout || {});
    s.keys = Object.assign({}, def.keys, c.keys || {});
    s.worms = Object.assign({}, def.worms, c.worms || {});
    s.stash = Array.isArray(c.stash) ? c.stash : [];
    s.gear = Object.assign({}, def.gear, c.gear || {});
    s.mods = (c.mods && typeof c.mods === 'object') ? c.mods : {};
    s.ownedMods = Array.isArray(c.ownedMods) ? c.ownedMods : [];
    s.ownedWeapons = Array.isArray(c.ownedWeapons) ? c.ownedWeapons : def.ownedWeapons.slice();
    s.ownedGear = Array.isArray(c.ownedGear) ? c.ownedGear : [];
    s.unlockedMaps = Array.isArray(c.unlockedMaps) ? c.unlockedMaps : def.unlockedMaps.slice();
    s.redeemed = Array.isArray(c.redeemed) ? c.redeemed : [];
    s.currencies = c.currencies || def.currencies;
    s.consumables = Object.assign({}, def.consumables, c.consumables || {});
    s.market = c.market || def.market;
    s.credits = Math.min(BAL.CREDIT_CAP, Math.max(0, Number(c.credits) || 0));
    s.lastSaved = Number(c.lastSaved || 0) || Date.now();
    s.owner = owner;
    return s;
  },

  /** 登录 / 注册成功后决定本机当前存档 */
  mergeProfile(p) {
    const def = SAVE_DEFAULT();
    const isRegister = this.mode === 'register';
    const owner = this.ownerKey();
    const prev = Game.save || def;
    const prevOwner = prev.owner || 'local';
    let s = prev;

    // ---------- 决定用哪份存档 ----------
    let useCloud = false;
    const cloudSave = (p.save_data && typeof p.save_data === 'object') ? p.save_data : null;
    if (cloudSave) {
      // 拿云存档时间和"本机属于该账号的存档"比新旧
      const cloudTs = Number(cloudSave.lastSaved || 0) ||
        (p.save_updated_at ? Date.parse(p.save_updated_at) || 0 : 0);
      const localTs = this.ownsLocalSave() ? Number(prev.lastSaved || 0) : 0;
      useCloud = !localTs || cloudTs >= localTs;
    }

    if (useCloud) {
      // 云端有更新版本：以前先把自己本机这份备份进隔离档案库，不会丢
      Store.archivePut(prevOwner, JSON.parse(JSON.stringify(prev)));
      s = this._hydrate(cloudSave, owner);
    } else if (!isRegister) {
      // 登录一个还没有云存档的账号：采用该账号自己在本机的存档；
      // 本机没有就开一个干净的，虫币取服务端给的值（绝不继承别人的余额）
      const mine = Store.archiveGet(owner);
      if (mine) {
        s = this._hydrate(mine, owner);
      } else {
        s = SAVE_DEFAULT();
        s.tutorialDone = true;
        s.credits = Math.min(BAL.CREDIT_CAP, Math.max(0, Number(p.credits) || 0));
        s.stats = Object.assign({}, def.stats, {
          raids: Number(p.raids) || 0, extracts: Number(p.extracts) || 0, kills: Number(p.kills) || 0
        });
      }
      s.stats = s.stats || {};
      s.stats.raids = Math.max(Number(s.stats.raids) || 0, Number(p.raids) || 0);
      s.stats.extracts = Math.max(Number(s.stats.extracts) || 0, Number(p.extracts) || 0);
      s.stats.kills = Math.max(Number(s.stats.kills) || 0, Number(p.kills) || 0);
      s.owner = owner;
    } else {
      // 注册：**从不继承本机任何存档**（不管是未登录档案还是别的账号的）。
      // 这就是原来白拿 2199M 的入口：
      //   未登录刷满 → 注册 → 旧逻辑让新号接管 local 档案。
      // 现在新号一律从服务端给的开局虫币起，本机旧档一律归档保底。
      Store.archivePut(prevOwner, JSON.parse(JSON.stringify(prev)));
      s = SAVE_DEFAULT();
      s.tutorialDone = true;
      s.credits = Math.min(BAL.CREDIT_CAP, Math.max(0, Number(p.credits) || 0));
      s.stats = Object.assign({}, def.stats, {
        raids: Number(p.raids) || 0, extracts: Number(p.extracts) || 0, kills: Number(p.kills) || 0
      });
      s.owner = owner;
    }

    s.owner = owner;
    Game.save = s;
    this._justMerged = Date.now();
    Game.persist();
    if (window.UI) {
      UI.applyBgTheme(Game.save);
      if (Game.state === 'title' || Game.state === 'hangar') UI.renderHangar(Game.save);
    }
  },

  /** 退出登录：把当前存档归档到它自己的钥匙下，再切回未登录档案 */
  logout(silent) {
    if (Game.save) Store.archivePut(Game.save.owner || 'local', JSON.parse(JSON.stringify(Game.save)));
    this.user = null;
    const local = Store.archiveGet('local');
    Game.save = local ? this._hydrate(local, 'local') : (function () {
      const d = SAVE_DEFAULT(); d.owner = 'local'; d.credits = BAL.START_CREDITS; return d;
    })();
    Game.persist();
    if (window.UI) {
      UI.applyBgTheme(Game.save);
      if (Game.state === 'hangar') UI.renderHangar(Game.save);
    }
    this.mode = 'login';
    this.setMode('login');
    this.show();
    setTimeout(() => this.userInput.focus(), 80);
    if (!silent) this.showError('已退出登录');
  },

  guest() {
    this.user = null;
    this.hide();
    this.clearError();
    if (window.UI) UI.toastModal('游客模式', '游客存档单独保存在本机，不参与任何账号；注册或登录后会切换到对应账号的存档。');
  },

  sync() {
    if (!this.user || !window.Cloud) return;
    // 刚登录/注册的头 3 秒内不推送，避免把本机旧存档覆盖到云端
    if (this._justMerged && Date.now() - this._justMerged < 3000) {
      clearTimeout(this._syncTimer);
      this._syncTimer = setTimeout(() => this.sync(), 3000);
      return;
    }
    clearTimeout(this._syncTimer);
    this._syncTimer = setTimeout(() => {
      if (!this.user) return;
      const s = Game.save;
      const snapshot = JSON.parse(JSON.stringify(s));
      Cloud.sync(this.user.username, this.user.hash, {
        credits: s.credits,
        raids: s.stats ? s.stats.raids : 0,
        extracts: s.stats ? s.stats.extracts : 0,
        kills: s.stats ? s.stats.kills : 0,
        save: snapshot
      }).catch(() => { });
    }, 800);
  },

  openAdmin(code) {
    if (!this.adminOverlay) return;
    this.adminOverlay.classList.add('show');
    this.adminGate.hidden = false;
    this.adminList.hidden = true;
    this.adminErr.classList.remove('show');
    this.adminErr.textContent = '';
    this.adminCode.value = code || '';
    if (code) this.adminLoad(code);
    else setTimeout(() => this.adminCode.focus(), 60);
  },

  closeAdmin() {
    this.adminOverlay.classList.remove('show');
  },

  async adminEnter() {
    const key = this.adminCode.value.trim();
    if (!key) {
      this.adminErr.textContent = '请输入管理员代码';
      this.adminErr.classList.add('show');
      return;
    }
    await this.adminLoad(key);
  },

  async adminLoad(key) {
    this.adminErr.classList.remove('show');
    this.adminErr.textContent = '';
    this._adminKey = key;
    const btn = this.$('#admin-enter');
    const old = btn.textContent;
    btn.disabled = true;
    btn.textContent = '验证中…';
    try {
      const r = await Cloud.adminList(key);
      if (!r || !r.ok) {
        this.adminErr.textContent = (r && r.msg) || '管理员代码错误';
        this.adminErr.classList.add('show');
        return;
      }
      this.renderAdmin(r.players || []);
      this.adminGate.hidden = true;
      this.adminList.hidden = false;
    } catch (e) {
      this.adminErr.textContent = '连接失败：' + e.message;
      this.adminErr.classList.add('show');
    } finally {
      btn.disabled = false;
      btn.textContent = old;
    }
  },

  renderAdmin(players) {
    this.adminRows.textContent = '';
    this.$('#admin-count').textContent = String(players.length);
    if (!players.length) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 7;
      td.textContent = '暂无账号';
      td.style.textAlign = 'center';
      tr.appendChild(td);
      this.adminRows.appendChild(tr);
      return;
    }
    const fmtDate = v => {
      if (!v) return '—';
      try { return new Date(v).toLocaleString('zh-CN', { hour12: false }); }
      catch (e) { return String(v); }
    };
    for (const p of players) {
      const tr = document.createElement('tr');
      const cells = [
        p.username,
        '◇' + (window.fmtMoney ? fmtMoney(p.credits || 0) : String(p.credits || 0)),
        String(p.raids || 0), String(p.extracts || 0), String(p.kills || 0),
        fmtDate(p.created_at), fmtDate(p.last_login)
      ];
      for (const v of cells) {
        const td = document.createElement('td');
        td.textContent = v;
        tr.appendChild(td);
      }
      this.adminRows.appendChild(tr);
    }
  }
};

window.Auth = Auth;
