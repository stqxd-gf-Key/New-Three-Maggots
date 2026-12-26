/* =========================================================
   toy-platform.js — B站 Toy 平台接入
   生效范围：B 站 App 内的 Toy 容器 + www.bilibili.com/toy/ 网页端。
   自己的网站 / 本地 exe / 离线环境一律静默降级，不影响原有注册登录流程。
   当前接入：用户资料免登录、充电档位、一键三连、云存档。
   ========================================================= */
'use strict';

const ToyPlatform = {
  /** SDK 实例（window.toy），没有就是 null */
  sdk: null,
  /** 是否在 B 站 App 的 Toy 容器内 */
  inApp: false,
  /** 是否在 www.bilibili.com 的 Toy 网页内（端外浏览器） */
  isWebToyPage: false,
  /** 端内用户资料：{ avatar, nickname, level, toyOpenId } */
  profile: null,
  /** 当前已解锁的充电档位（分）；0 = 未充也能玩 */
  chargeTier: 0,
  /** 已经发放过的档位，防止重复领币 */
  _grantedTier: 0,
  CHARGE_KEY: 'three_grubs_charge_grant',
  _chargeOff: null,
  _started: false,
  _initPromise: null,

  /** 充电档位（单位：分，全链路同口径，不做换算） */
  TIERS: [
    { price: 600,  coins: 1000000, label: '充电 6 元', desc: '送 1M 虫币' },
    { price: 1200, coins: 2000000, label: '充电 12 元', desc: '送 2M 虫币' },
    { price: 3300, coins: 0,       label: '充电 33 元', desc: '加入股东徽章', badge: true }
  ],

  /**
   * 一键三连只判定这一条作品：
   *   https://www.bilibili.com/video/BV1mYC4z2EnD?t=19.0
   * 同一稿件必须点赞 + 投币 + 收藏，缺一项都不算。
   */
  TRIPLE_VIDEO: { aid: 117767936153890, bvid: 'BV1mYC4z2EnD', aid_url: '117767936153890', t: 19 },
  /** 一键三连每次最多再领 3M 虫币，每天封顶 9M */
  TRIPLE_CAP: 3000000,
  TRIPLE_DAILY: 9000000,

/* -------- 云存档 --------
   平台限制：key 只允许 [A-Za-z0-9_-]、≤128 字节、不能以 __ 开头；
   单个 value 是字符串且 ≤1024 字节；每个 Toy 最多 128 个键值对。
   存档 JSON 远超 1KB，所以按 1000 字符分片写进 save_c0..save_cN，
   save_meta 记录分片数 / 总长度 / 时间戳；分片变少时用 removeCloudStorage 清掉多余旧片。 */
  CLOUD_KEY: 'save_v1',              // 旧版单 key 存档（只读兼容，迁移后删除）
  CLOUD_META_KEY: 'save_meta',
  CLOUD_CHUNK_PREFIX: 'save_c',
  CLOUD_CHUNK_SIZE: 1000,            // 单值上限 1024 字节，留出余量
  CLOUD_MAX_CHUNKS: 110,             // 128 键上限内：110 分片 + meta + ts + 旧 key 清理
  CLOUD_TS_KEY: 'save_ts',
  _cloudTimer: 0,
  _cloudReady: false,
  _cloudChunks: 0,                   // 云上当前分片数（用于清理多余旧片）
  _legacyKey: false,                 // 云上是否还留着旧版 save_v1
  /** 平台对云存储按 Toy 共享额度限流，超限 reject 307044 —— 退避，不立即重试 */
  RATE_LIMIT_CODE: '307044',
  _cloudBackoff: 0,
  _cloudBackoffUntil: 0,
  /** 用户最后一次点充电选的档位（供 onChargeUnlockChange 基线对齐） */
  _lastChargePrice: 0,
  /** 与作者的关系（关注 / 老粉 / 勋章 / 是否在充） */
  relation: null,

  /** 是否有可用的端能力 */
  get available() { return !!(this.sdk && this.inApp); },

  /** 是否运行在 B 站页面（App 内或 www.bilibili.com 的 Toy 页面） */
  get onBilibili() { return this.inApp || this.isWebToyPage; },

  /** SDK 在 B 站环境中拿得到（云存储 / 充电 / 三连都在这个前提内） */
  get sdkReady() { return !!(this.sdk && this.onBilibili); },

  /** 只有 B 站环境下、有存档时才动云存储 */
  _canSync() {
    return !!(this.sdkReady && window.Game && Game.save);
  },

  /* ================= 云存档（跨设备，不充也能用） ================= */

  /** 把本地存档编码成与 Store 一致的密文，分片塞进云存储 */
  _encodeSave(save) {
    const bytes = new TextEncoder().encode(JSON.stringify(save));
    xorBytes(bytes, SAVE_XOR);
    return SAVE_MAGIC + bytesToB64(bytes);
  },

  _decodeSave(raw) {
    if (!raw) return null;
    if (raw.indexOf(SAVE_MAGIC) === 0) {
      const bytes = b64ToBytes(raw.slice(SAVE_MAGIC.length));
      xorBytes(bytes, SAVE_XOR);
      return JSON.parse(new TextDecoder().decode(bytes));
    }
    return JSON.parse(raw);
  },

  /**
   * 启动时拉云端存档并按新旧合并。
   * 云端更新 → 载入云端；本机更新 → 等下回 persist 推上去。
   * 任何失败（未登录 / 超频 / 网络）都静默退回本机存档。
   * 用 Promise 链而不是 async/await，避免转 ES5 后静态检查误报。
   */
  loadCloudSave() {
    if (!this.sdkReady || !window.Game) return Promise.resolve(false);
    return this.fetchCloudSave().then(cloud => {
      if (!cloud || typeof cloud !== 'object') return false;
      const local = Game.save;
      if (!local) return false;
      const cloudTs = Number(cloud.lastSaved || 0) || 0;
      const localTs = Number(local.lastSaved || 0);
      this._cloudReady = true;
      // 本机是全新档（刚开号）或云端更新 → 采用云端
      if (!localTs || cloudTs > localTs + 1000) {
        if (window.Auth) {
          Game.save = Auth._hydrate(cloud, local.owner || 'local');
        } else {
          Game.save = cloud;
        }
        Store.save(Game.save);
        if (window.UI) {
          UI.applyBgTheme(Game.save);
          if (Game.state === 'title' || Game.state === 'hangar') UI.renderHangar(Game.save);
        }
        return true;
      }
      return false;
    }).catch(() => false);
  },

  /**
   * 读取 B 站用户的云端存档（云存储按「B 站用户 + Toy」隔离）。
   * 兼容旧版单 key（save_v1），读到后下次推送会自动迁移并清掉旧 key。
   * 无存档 / 解码失败 / 超频都返回 null，不抛错。
   */
  fetchCloudSave() {
    if (!this.sdkReady) return Promise.resolve(null);
    let req;
    try { req = this.sdk.getCloudStorage(); } catch (e) { return Promise.resolve(null); }
    return Promise.resolve(req).then(res => this._parseCloudSave(res), () => null);
  },

  _parseCloudSave(res) {
    if (!res || typeof res !== 'object') return null;

    let raw = '';
    const metaRaw = res[this.CLOUD_META_KEY];
    if (metaRaw) {
      try {
        const meta = JSON.parse(metaRaw);
        const n = Math.max(0, Number(meta && meta.n) || 0);
        if (n > 0 && n <= this.CLOUD_MAX_CHUNKS) {
          let joined = '';
          for (let i = 0; i < n; i++) {
            const part = res[this.CLOUD_CHUNK_PREFIX + i];
            if (typeof part !== 'string') { joined = ''; break; }
            joined += part;
          }
          if (joined && (!meta.len || joined.length === Number(meta.len))) {
            raw = joined;
            this._cloudChunks = n;
            this._legacyKey = !!res[this.CLOUD_KEY];
          }
        }
      } catch (e) { raw = ''; }
    }
    if (!raw && typeof res[this.CLOUD_KEY] === 'string' && res[this.CLOUD_KEY]) {
      raw = res[this.CLOUD_KEY];
      this._cloudChunks = 0;
      this._legacyKey = true;
    }
    if (!raw) return null;

    let cloud = null;
    try { cloud = this._decodeSave(raw); } catch (e) { return null; }
    if (!cloud || typeof cloud !== 'object') return null;
    const ts = Number(cloud.lastSaved || 0) || (Number(res[this.CLOUD_TS_KEY]) || 0);
    if (ts) cloud.lastSaved = ts;
    this._cloudReady = true;
    return cloud;
  },

  /** 防抖推云端：只在存档真正变化后落一次，避免触发平台频率限制 */
  scheduleCloudSave() {
    if (!this._canSync()) return;
    // 正在退避期（刚被 307044 拒过）就不排新的写入，避免把额度烧光
    if (this._cloudBackoffUntil && Date.now() < this._cloudBackoffUntil) return;
    clearTimeout(this._cloudTimer);
    this._cloudTimer = setTimeout(() => {
      this._cloudTimer = 0;
      this.pushCloudSave();
    }, 1500);
  },

  /**
   * 立即把当前存档写进云存储（批量 upsert + 清理旧分片）。
   * 页面隐藏时用，保证退场不丢进度。
   * 被平台限流（307044）时按 5s / 15s / 45s 退避，绝不立即重试。
   * 同 fetchCloudSave：用 Promise 链而不是 async/await，避免静态检查误报。
   */
  pushCloudSave() {
    if (!this._canSync()) return Promise.resolve(false);
    if (this._cloudBackoffUntil && Date.now() < this._cloudBackoffUntil) return Promise.resolve(false);
    const payload = {};
    let n = 0;
    try {
      const encoded = this._encodeSave(Game.save);
      n = Math.ceil(encoded.length / this.CLOUD_CHUNK_SIZE) || 1;
      if (n > this.CLOUD_MAX_CHUNKS) return Promise.resolve(false);   // 存档大到超出云存储容量：只保本机
      for (let i = 0; i < n; i++) {
        payload[this.CLOUD_CHUNK_PREFIX + i] = encoded.slice(i * this.CLOUD_CHUNK_SIZE, (i + 1) * this.CLOUD_CHUNK_SIZE);
      }
      const ts = Number(Game.save.lastSaved) || Date.now();
      payload[this.CLOUD_META_KEY] = JSON.stringify({ v: 1, n: n, len: encoded.length, ts: ts });
      payload[this.CLOUD_TS_KEY] = String(ts);
    } catch (e) { return Promise.resolve(false); }

    let req;
    try { req = this.sdk.setCloudStorage(payload); }
    catch (e) { this._noteCloudError(e); return Promise.resolve(false); }
    return Promise.resolve(req).then(
      () => this._cleanupCloudStale(n),
      (err) => { this._noteCloudError(err); return false; }
    ).then((ok) => {
      if (ok === false) return false;
      this._cloudBackoff = 0;
      this._cloudBackoffUntil = 0;
      this._cloudReady = true;
      return true;
    });
  },

  /** 清理上一次写多了的旧分片 / 旧版单 key 存档，别占着 128 个键的额度 */
  _cleanupCloudStale(n) {
    const stale = [];
    const oldN = this._cloudChunks || 0;
    for (let i = n; i < oldN; i++) stale.push(this.CLOUD_CHUNK_PREFIX + i);
    if (this._legacyKey) stale.push(this.CLOUD_KEY);
    if (!stale.length) { this._cloudChunks = n; return Promise.resolve(true); }
    let req;
    try { req = this.sdk.removeCloudStorage(stale); }
    catch (e) { return Promise.resolve(true); }   // 清理失败不影响本次写入，下次推再清
    return Promise.resolve(req).then(() => {
      this._cloudChunks = n;
      this._legacyKey = false;
      return true;
    }, () => true);
  },

  /** 认 307044 才退避；其它错误（未登录 / 网络抖动）只记一次，不重试 */
  _noteCloudError(err) {
    const msg = String((err && err.message) || err || '');
    const limited = msg.indexOf(this.RATE_LIMIT_CODE) !== -1 || msg.indexOf('too many') !== -1 || msg.indexOf('rate') !== -1;
    if (!limited) return false;
    this._cloudBackoff = Math.min(3, (this._cloudBackoff || 0) + 1);
    const wait = 5000 * Math.pow(3, this._cloudBackoff - 1);   // 5s → 15s → 45s
    this._cloudBackoffUntil = Date.now() + wait;
    clearTimeout(this._cloudTimer);
    this._cloudTimer = setTimeout(() => {
      this._cloudTimer = 0;
      this._cloudBackoffUntil = 0;
      this.pushCloudSave();
    }, wait);
    return true;
  },

  /** 绑定退场时刻的落盘：切后台 / 关页面 / App 切走都推一次（非高频，不违反限流） */
  bindCloudFlush() {
    if (!this.sdkReady || this._cloudFlushBound) return;
    this._cloudFlushBound = true;
    const flush = () => { this.pushCloudSave(); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
    window.addEventListener('pagehide', flush);
    if (this.inApp && typeof this.sdk.onPageClose === 'function') {
      try { this.sdk.onPageClose(flush); } catch (e) { }
    }
  },

  /** 可重复调用：返回同一个检测 Promise，Auth 可 await 它拿到最终环境判定 */
  init() {
    if (this._initPromise) return this._initPromise;
    this._initPromise = this._doInit();
    return this._initPromise;
  },

  async _doInit() {
    this._started = true;
    try {
      const sdk = window.toy;
      // 先把 URL 判定跑掉：即使 SDK 没加载出来（脚本被拦、加载慢），
      // 只要页面在 B 站上，按钮就该出现 —— 否则玩家会看到「找不到入口」。
      this._detectWebToyPage();
      if (!sdk || typeof sdk.getContainerState !== 'function') {
        if (this.isWebToyPage) this.revealEntries();
        return this;
      }
      this.sdk = sdk;
      // 只要 SDK 在，就说明宿主是 B 站（App 内置容器或 www.bilibili.com/toy/... 页面）。
      // 云存储、充电、三连这些能力必须在浏览器里也能用，因此不能以「容器 API 能否调用」为门槛。
      // 容器 API 只在 App 内可用，Web 端会抛错 —— 仅用它区分「App 内」与「网页端」
      const ok = await this.maybe(() => sdk.isSupport('getContainerState'), false);
      const supported = typeof ok === 'boolean' ? ok : true;
      if (!supported) { this.inApp = false; this.revealEntries(); return this; }
      try {
        await sdk.getContainerState();
        this.inApp = true;
      } catch (e) {
        this.inApp = false;   // 端外网页：SDK 在，但容器能力不可用
      }
      // 只要 SDK 在且页面在 B 站上，入口立刻点亮（不等登录）
      this.revealEntries();
    } catch (e) {
      // 非 B 站环境：走普通浏览器流程
      this.inApp = false;
      this.sdk = null;
      if (this.isWebToyPage) this.revealEntries();
    }
    this._boot();
    return this;
  },

  /** 判断当前是不是 B 站上的 Toy 页面（www.bilibili.com/toy/... 与预览地址） */
  _detectWebToyPage() {
    try {
      const host = location.hostname.toLowerCase();
      const path = location.pathname.toLowerCase();
      this.isWebToyPage = /\.bilibili\.com$|^bilibili\.com$/.test(host) && /^\/toy\//.test(path);
    } catch (e) {
      this.isWebToyPage = false;
    }
    return this.isWebToyPage;
  },

  /* ================= 充电档位（可选加成，不充也能玩） ================= */

  /** 读一次当前档位；不传 minPrice 时取最低档做基线 */
  async syncCharge(minPrice) {
    if (!this.sdk) return null;
    const price = Number(minPrice) || this.TIERS[0].price;
    const resp = await this.maybe(() => this.sdk.getChargeUnlock({ minPrice: price }), null);
    return resp;
  },

  /** 从所有档位里挑出当前用户已达成的最高档 */
  async resolveTier() {
    if (!this.sdk) return 0;
    let best = 0;
    for (const t of this.TIERS) {
      const r = await this.syncCharge(t.price);
      if (r && r.status === 'ok' && r.data && r.data.unlocked) best = Math.max(best, t.price);
    }
    return best;
  },

  /**
   * 按档位发放虫币（只发一次，幂等）。
   * 以本地已发放档位为准（B 站账号维度的档位状态由 SDK 返回；
   * 本地存档只是记账，不因重新登录/切账号就重发）。
   * 注意：作者本人的 getChargeUnlock 恒返回 unlocked=true（SDK 口径），
   * 不能当成「已充电」，否则作者一进 Toy 就自动点亮股东徽章 —— 用 isAuthor 排除。
   */
  async applyCharge() {
    if (!this.available || !window.Game || !Game.save) return 0;
    const rel = await this._getRelation();
    // 关系查不到（抖动 / 未登录）这一轮就不发，也不记账，下次再查；避免把作者本人的恒 true 误当已充电
    if (!rel || rel.status !== 'ok') return 0;
    if (rel.isAuthor) {
      this.chargeTier = 0;
      return 0;
    }
    const tier = await this.resolveTier();
    this.chargeTier = tier;
    if (!tier) return 0;

    let granted = this._grantedTier;
    try {
      const saved = JSON.parse(localStorage.getItem(this.CHARGE_KEY) || '0');
      granted = Math.max(granted, Number(saved) || 0);
    } catch (e) { }
    if (granted >= tier) {
      this._grantedTier = Math.max(this._grantedTier, granted);
      return 0;
    }

    const prev = granted;
    this._grantedTier = tier;
    const add = this.TIERS
      .filter(t => t.price > prev && t.price <= tier)
      .reduce((sum, t) => sum + t.coins, 0);
    const reached = this.TIERS.find(x => x.price === tier);

    try { localStorage.setItem(this.CHARGE_KEY, String(tier)); } catch (e) { }
    if (add > 0) {
      Game.addCredits(add);
      Game.persist();
    }
    if (window.UI && reached && (add > 0 || reached.badge)) {
      UI.toastModal('感谢充电 · ' + reached.label, reached.badge ? '股东徽章已点亮，感谢你养这三条蛆。' : '已到账 ' + fmtMoney(add) + ' 虫币。');
    }
    return add;
  },

  /** 监听「付款回来」：只改 UI，绝不 refresh（会把游戏内存态清零） */
  watchCharge() {
    if (!this.sdk || this._chargeOff) return;
    try {
      this._chargeOff = this.sdk.onChargeUnlockChange(res => {
        if (res && res.status === 'ok' && res.data && res.data.unlocked) {
          this.applyCharge().catch(() => { });
        }
      });
    } catch (e) { this._chargeOff = null; }
  },

  /**
   * 拉起充电收银台。
   * 关键：**必须同步调用 sdk.openChargePanel()**，不能套 async 包装 ——
   * 只要中间隔了一个 microtask（哪怕只是 `async` 函数的返回），浏览器和 SDK
   * 就会认为不在用户手势内，直接抛 unsupported，表现为「点了没反应」。
   */
  openChargePanel(price) {
    if (!this.sdk) {
      this._chargeHint('充电功能需要从 B站 App 里打开，或登录 B站账号后再试。');
      return;
    }
    const p = Number(price) || this.TIERS[0].price;
    this._lastChargePrice = p;
    let ret;
    try {
      ret = this.sdk.openChargePanel({ minPrice: p });
    } catch (e) {
      this._chargeHint(this._chargeErrorText(e));
      return;
    }
    if (ret && typeof ret.then === 'function') {
      ret.then(function () { }).catch(e => this._chargeHint(this._chargeErrorText(e)));
    }
  },

  /** 把 SDK 的充电错误翻成玩家看得懂的一句话 */
  _chargeErrorText(e) {
    const msg = String((e && e.message) || e || '');
    if (/unsupported/i.test(msg)) {
      return '预览页不支持充电，正式上线后才能拉起收银台。';
    }
    if (/not_logged_in|unauthorized/i.test(msg)) {
      return '需要先登录 B站账号才能充。';
    }
    if (/user_denied|denied/i.test(msg)) {
      return '授权被取消了，再点一次试试。';
    }
    return '收银台没拉起来：' + (msg || '未知原因') + '（稍后再试）';
  },

  _chargeHint(text) {
    if (window.UI && UI.toastModal) UI.toastModal('充电', text);
  },

  /* ================= 站内跳转 ================= */

  /**
   * 同步跳转到指定视频。
   * `navigate` 会检查 navigator.userActivation，所以**必须同步调用**，
   * 不能包在 Promise.then 里，否则会被判定为非用户手势直接抛错。
   * 非 B 站环境退回 window.open。
   */
  navigateVideo(bvid) {
    const id = String(bvid || '').replace(/^BV/, 'BV');
    if (!id) return;
    if (this.sdk && this.onBilibili) {
      let ret;
      try {
        ret = this.sdk.navigate({ type: 'video', id: id });
      } catch (e) {
        this._navigateFallback(id);
        return;
      }
      if (ret && typeof ret.then === 'function') {
        ret.catch(() => this._navigateFallback(id));
      }
      return;
    }
    this._navigateFallback(id);
  },

  _navigateFallback(bvid) {
    try { window.open('https://www.bilibili.com/video/' + bvid, '_blank'); } catch (e) { }
  },

  /* ================= 一键三连（点赞 + 投币 + 收藏） ================= */

  /** 今日领取记录 { date: 'YYYY-MM-DD', amount } —— 无 toyOpenId，只用本机 */
  _claimKey() { return 'three_grubs_triple_claim'; },

  _readClaim() {
    try {
      const raw = localStorage.getItem(this._claimKey());
      const o = raw ? JSON.parse(raw) : null;
      if (o && typeof o === 'object') return o;
    } catch (e) { }
    return null;
  },

  _writeClaim(o) {
    try { localStorage.setItem(this._claimKey(), JSON.stringify(o)); } catch (e) { }
  },

  _today() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  },

  /** 今天还能领多少 */
  tripleRemain() {
    const c = this._readClaim();
    if (!c || c.date !== this._today()) return this.TRIPLE_DAILY;
    return Math.max(0, this.TRIPLE_DAILY - (Number(c.amount) || 0));
  },

  /**
   * 查当前用户对指定作品（默认为 TRIPLE_VIDEO）的点赞 / 投币 / 收藏状态。
   * 只有 status === 'ok' 的项才算数；partial / unsupported / denied 一律不认。
   */
  async checkTriple(videoId) {
    if (!this.sdk) return { liked: 0, coined: 0, faved: 0, ok: 0, total: 0, raw: null };
    const v = videoId ? { aid: Number(videoId) } : this.TRIPLE_VIDEO;
    const resp = await this.maybe(() => this.sdk.getVideoUserActions({ aids: [v.aid] }), null);
    const out = { liked: 0, coined: 0, faved: 0, ok: 0, total: 0, raw: resp };
    if (!resp || !Array.isArray(resp.items)) return out;
    out.total = resp.items.length;
    for (const it of resp.items) {
      if (!it || it.status !== 'ok') continue;
      out.ok++;
      if (it.liked === true) out.liked++;
      if (Number(it.coinCount) > 0) out.coined++;
      if (it.favorited === true) out.faved++;
    }
    return out;
  },

  /* ================= 与作者的关系（关注 / 老粉 / 粉丝勋章 / 充电） ================= */

  /**
   * 查当前用户与作者的关系。
   * 返回 { isFollowing, isOldFan, hasFanMedal, fanMedalName, fanMedalLevel, isFanMedalActive, isCharging, status }
   * 失败一律返回全 false —— 关系只做「加成」，绝不能当门槛。
   */
  async checkRelation() {
    const empty = {
      status: 'unsupported', isFollowing: false, isOldFan: false,
      hasFanMedal: false, fanMedalName: '', fanMedalLevel: 0,
      isFanMedalActive: false, isCharging: false, isAuthor: false
    };
    if (!this.sdkReady) return empty;
    const resp = await this.maybe(() => this.sdk.getAuthorRelation(), null);
    if (!resp || resp.status !== 'ok' || !resp.data) return empty;
    const d = resp.data;
    return {
      status: 'ok',
      isFollowing: !!d.isFollowing,
      isOldFan: !!d.isOldFan,
      isAuthor: !!d.isAuthor,
      hasFanMedal: !!d.hasFanMedal,
      fanMedalName: d.fanMedalName || '',
      fanMedalLevel: Number(d.fanMedalLevel) || 0,
      isFanMedalActive: !!d.isFanMedalActive,
      isCharging: !!d.isCharging
    };
  },

  RELATION_KEY: 'three_grubs_relation_grant',

  /** 取当前用户与作者的关系：成功结果本次会话内复用，失败下次重查 */
  async _getRelation() {
    if (this.relation && this.relation.status === 'ok') return this.relation;
    const r = await this.checkRelation();
    if (r && r.status === 'ok') this.relation = r;
    return r;
  },

  /**
   * 关系加成：关注 / 老粉 / 粉丝勋章 各发一次，互不重叠，幂等。
   * 全部是可选的额外奖励，未关注照样能玩。
   */
  async applyRelation() {
    if (!this.sdkReady || !window.Game || !Game.save) return 0;
    const r = await this._getRelation();
    this.relation = r;
    if (r.status !== 'ok') return 0;
    if (r.isAuthor) return 0;                     // 作者自己不加成

    let granted = null;
    try { granted = JSON.parse(localStorage.getItem(this.RELATION_KEY) || 'null'); } catch (e) { }
    if (!granted || typeof granted !== 'object') granted = {};

    const REWARDS = [
      { key: 'follow', on: r.isFollowing, coins: 500000, label: '已关注 · 500K 虫币' },
      { key: 'oldfan', on: r.isOldFan, coins: 500000, label: '老粉 · 500K 虫币' },
      { key: 'medal', on: r.hasFanMedal, coins: 1000000, label: '粉丝勋章 · 1M 虫币' }
    ];

    let add = 0;
    const hits = [];
    for (const rw of REWARDS) {
      if (!rw.on || granted[rw.key]) continue;
      granted[rw.key] = true;
      add += rw.coins;
      hits.push(rw.label);
    }
    if (add > 0) {
      try { localStorage.setItem(this.RELATION_KEY, JSON.stringify(granted)); } catch (e) { }
      Game.addCredits(add);
      Game.persist();
      if (window.UI) {
        UI.toastModal('感谢支持 · ' + fmtMoney(add) + ' 虫币',
          hits.join('；') + '。勋章等级 Lv.' + (r.fanMedalLevel || 0) + '，已计入你的档案。');
      }
    }
    return add;
  },

  /** 同一稿件上点赞、投币、收藏三项都达成 */
  isTripleDone(st) {
    return !!(st && st.ok > 0 && st.liked > 0 && st.coined > 0 && st.faved > 0 &&
      st.liked === st.ok && st.coined === st.ok && st.faved === st.ok);
  },

  /**
   * 一键三连结算：查状态 → 三连达成且今日未领 → 发 3M。
   * 返回 { done, added, state, remain }，任何失败都按未达成处理。
   */
  async claimTriple() {
    if (!this.available || !window.Game || !Game.save) {
      return { done: false, added: 0, state: null, remain: this.tripleRemain() };
    }
    const state = await this.checkTriple();
    const done = this.isTripleDone(state);
    let added = 0;
    if (done) {
      const today = this._today();
      const prev = this._readClaim();
      const used = (prev && prev.date === today) ? (Number(prev.amount) || 0) : 0;
      const room = Math.max(0, this.TRIPLE_DAILY - used);
      if (room > 0) {
        added = Math.min(this.TRIPLE_CAP, room);
        Game.addCredits(added);
        Game.persist();
        this._writeClaim({ date: today, amount: used + added });
      }
    }
    return { done, added, state, remain: this.tripleRemain() };
  },

  /**
   * 「一键三连」：左下角礼盒菜单里的入口，所有页面共用同一套逻辑。
   * 只做结算与提示，绝不跳转外部、绝不 refresh。
   */
  _claimTripleClick(btn) {
    if (!btn || btn.disabled) return;
    btn.disabled = true;
    this.claimTriple().then(r => {
      btn.disabled = false;
      this.syncGiftEntry();
      if (!window.UI) return;
      if (r.added > 0) {
        UI.toastModal('一键三连 · 感谢', '点赞、投币、收藏都收到了，' + fmtMoney(r.added) + ' 虫币已到账。今日还可领 ' + fmtMoney(r.remain) + '。');
      } else if (r.done) {
        UI.toastModal('今日已领完', '三连奖励每天封顶 9M，明天再来。');
      } else {
        const s = r.state || {};
        const miss = [];
        if (!s.ok) miss.push('没查成（稍后再试）');
        else {
          if (!s.liked) miss.push('点赞');
          if (!s.coined) miss.push('投币');
          if (!s.faved) miss.push('收藏');
        }
        UI.toastModal('还差一点',
          '到这条作品一键三连后回来再点一次：BV' + this.TRIPLE_VIDEO.bvid.slice(2) +
          '（还差：' + (miss.join('、') || '无') + '）',
          {
            text: '去看这条视频 ▶',
            onClick: () => this.navigateVideo(this.TRIPLE_VIDEO.bvid)
          });
      }
    }).catch(() => { btn.disabled = false; });
  },

  /** 安全调用：失败返回 fallback，绝不抛到调用方 */
  async maybe(fn, fallback) {
    try {
      const v = fn();
      return (v && typeof v.then === 'function') ? await v : v;
    } catch (e) {
      return fallback;
    }
  },

  /**
   * 左下角小礼盒：点开菜单，里面是充电与三连。
   * 充电必须在 click 同一手势里同步调用 openChargePanel，所以监听器直接绑在充电项上，
   * 不能先 await 再调用。
   */
  bindGiftEntry() {
    const root = document.getElementById('toy-gift-entry');
    const toggle = document.getElementById('toy-gift-btn');
    const menu = document.getElementById('toy-gift-menu');
    const charge = document.getElementById('toy-gift-charge');
    const triple = document.getElementById('toy-gift-triple');
    if (!root || !toggle || !menu) return;
    if (!root._giftBound) {
      root._giftBound = true;
      toggle.addEventListener('click', (e) => {
        e.stopPropagation();
        menu.hidden = !menu.hidden;
        if (!menu.hidden) this.syncGiftEntry();
      });
      // 点菜单外部收起
      document.addEventListener('click', (e) => {
        if (menu.hidden) return;
        if (!root.contains(e.target)) menu.hidden = true;
      });
    }
    if (charge && !charge._chargeBound) {
      charge._chargeBound = true;
      charge.addEventListener('click', () => {
        // 同步调用，绝不能 await —— 见 openChargePanel 的注释
        menu.hidden = true;
        this.openChargePanel(this.chargeTier ? this.chargeTier : this.TIERS[0].price);
      });
    }
    if (triple && !triple._tripleBound) {
      triple._tripleBound = true;
      triple.addEventListener('click', () => {
        menu.hidden = true;
        this._claimTripleClick(triple);
      });
    }
  },

  /**
   * 点亮充电 / 三连入口。
   * 只要确认在 B 站页面（App 内或 www.bilibili.com/toy/）就点亮，
   * **不依赖 getUserProfile 是否成功** —— 网页端未登录、用户拒绝授权、
   * 预览态查不到资料时，入口也不该消失。
   */
  revealEntries() {
    this.bindGiftEntry();
    this.syncGiftEntry();
    const el = document.getElementById('toy-gift-entry');
    if (el) el.hidden = false;
  },

  /**
   * B 站环境（App 内 + 网页端）统一入口：
   *  - 一律显示充电 / 三连入口（这两项 SDK 在网页端同样可用）
   *  - App 内额外尝试免账号进入
   * 返回 true 表示已处理（页面不要再弹注册登录框）。
   */
  async autoEnter() {
    if (!this.sdk || !this.onBilibili) return false;

    // 入口按钮先亮出来，再去做网络请求 —— 网页端拿不到资料也不该把按钮藏掉
    this.revealEntries();

    // 充电档位与三连在网页端也能查；失败一律当未充，不影响游玩
    this.watchCharge();
    // 先发充电档位、再发关注 / 老粉 / 勋章加成（共用一次关系查询，幂等，已发过就不再发）
    this.applyCharge().then(() => this.applyRelation()).catch(() => { });
    this.checkTriple().then(() => this.syncGiftEntry()).catch(() => { });

    // 云存档：先拉后推，绑好退场落盘
    this.bindCloudFlush();
    this.loadCloudSave().then(hit => { if (hit) this.syncGiftEntry(); }).catch(() => { });

    // 只有 App 内才尝试免账号进入；网页端保留原有账号体系
    if (!this.available) return false;
    const p = await this.maybe(() => this.sdk.getUserProfile(), null);
    if (!p || !p.nickname) return false;
    this.profile = p;
    try {
      if (window.Auth) {
        Auth.user = null;               // 不占用账号体系，不参与云端同步
        Auth.hide && Auth.hide();
        Auth.clearError && Auth.clearError();
      }
    } catch (e) { /* 纯展示，失败不影响游戏 */ }
    return true;
  },

  /** 礼盒菜单里的文案跟随充电档位与今日三连进度 */
  syncGiftEntry() {
    const remain = this.tripleRemain();
    const tripleSub = document.getElementById('toy-gift-triple-sub');
    if (tripleSub) tripleSub.textContent = remain > 0 ? '今日还可领 ' + fmtMoney(remain) : '今日已领完';
    const chargeSub = document.getElementById('toy-gift-charge-sub');
    if (chargeSub) {
      const gold = this.chargeTier ? this.TIERS.filter(t => t.price === this.chargeTier)[0] : null;
      chargeSub.textContent = (gold && gold.desc ? gold.desc : '可选加成，不充也能玩');
    }
  },

  /**
   * DOM 就绪兜底：脚本在 </body> 前加载，但宿主若插入了更早执行的时机，
   * 元素可能还不存在。这里再点亮一次，保证按钮不会因为时序丢掉。
   */
  _boot() {
    const go = () => {
      if (!this.sdk || !this.onBilibili) return;
      this.revealEntries();
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', go);
    } else {
      setTimeout(go, 0);
    }
  }
};

window.ToyPlatform = ToyPlatform;
