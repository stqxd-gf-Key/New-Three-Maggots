/* =========================================================
   auth.js — 注册 / 登录 / 管理员模式
   ========================================================= */
'use strict';

/* 纯 JS SHA-256：HTTP 页面没有 crypto.subtle 时兜底 */
function _createForOfIteratorHelper(e, t) { var _n = "undefined" != typeof Symbol && e[Symbol.iterator] || e["@@iterator"]; if (!_n) { if (Array.isArray(e) || (_n = _unsupportedIterableToArray(e)) || t && e && "number" == typeof e.length) { _n && (e = _n); var o = 0, F = function F() {}; return { s: F, n: function n() { return o >= e.length ? { done: !0 } : { done: !1, value: e[o++] }; }, e: function e(r) { throw r; }, f: F }; } throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); } var a, u, i = !0; return { s: function s() { _n = _n.call(e); }, n: function n() { i = !0; var r = _n.next(); return r.done ? { done: !0 } : { value: r.value, done: i = !1 }; }, e: function e(r) { a = !0, u = r; }, f: function f() { try { i || null == _n.return || _n.return(); } finally { if (a) throw u; } } }; }
function _typeof(o) { "@babel/helpers - typeof"; return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function (o) { return typeof o; } : function (o) { return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o; }, _typeof(o); }
function _regenerator() { /*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */ var r, e, o = "function" == typeof Symbol ? Symbol : {}, n = o.iterator || "@@iterator", a = o.toStringTag || "@@toStringTag"; function i(o, n, a, i) { var u = n && n.prototype instanceof Generator ? n : Generator, f = Object.create(u.prototype); return _regeneratorDefine2(f, "_invoke", function (t, o, n) { var a, i, u, f = 0, p = n || [], y = !1, G = { p: 0, n: 0, v: r, a: l, f: l.bind(r, 4), d: function d(t, e) { return a = t, i = 0, u = r, G.n = e, c; } }; function l(t, o) { for (i = t, u = o, e = 0; !y && f && !n && e < p.length; e++) { var n, a = p[e], l = G.p, F = a[2]; t > 3 ? (n = F === o) && (u = a[(i = a[4]) ? 5 : (i = 3, 3)], a[4] = a[5] = r) : a[0] <= l && ((n = t < 2 && l < a[1]) ? (i = 0, G.v = o, G.n = a[1]) : l < F && (n = t < 3 || a[0] > o || o > F) && (a[4] = t, a[5] = o, G.n = F, i = 0)); } if (n || t > 1) return c; throw y = !0, o; } return function (n, p, F) { if (f > 1) throw TypeError("Generator is already running"); for (y && 1 === p && l(p, F), i = p, u = F; (e = i < 2 ? r : u) || !y;) { a || (i ? (i > 1 && (G.n = i < 3 ? -1 : u), l(i, u)) : G.v = u); try { if (f = 2, a) { if (i || (n = "next"), e = a[n]) { if (!(e = e.call(a, u))) throw TypeError("iterator result is not an object"); if (!e.done) return e; u = e.value, i < 2 && (i = 0); } else 1 === i && (e = a.return) && e.call(a), i < 2 && (u = TypeError("The iterator does not provide a '" + n + "' method"), i = 1); a = r; } else if ((e = (y = G.n < 0) ? u : t.call(o, G)) !== c) break; } catch (t) { a = r, i = 1, u = t; } finally { f = 1; } } return { value: e, done: y }; }; }(o, a, i), !0), f; } var c = {}; function Generator() {} function GeneratorFunction() {} function GeneratorFunctionPrototype() {} e = Object.getPrototypeOf; var u = [][n] ? e(e([][n]())) : (_regeneratorDefine2(e = {}, n, function () { return this; }), e), f = GeneratorFunctionPrototype.prototype = Generator.prototype = Object.create(u); function p(r) { return Object.setPrototypeOf ? Object.setPrototypeOf(r, GeneratorFunctionPrototype) : (r.__proto__ = GeneratorFunctionPrototype, _regeneratorDefine2(r, a, "GeneratorFunction")), r.prototype = Object.create(f), r; } return GeneratorFunction.prototype = GeneratorFunctionPrototype, _regeneratorDefine2(f, "constructor", GeneratorFunctionPrototype), _regeneratorDefine2(GeneratorFunctionPrototype, "constructor", GeneratorFunction), GeneratorFunction.displayName = "GeneratorFunction", _regeneratorDefine2(GeneratorFunctionPrototype, a, "GeneratorFunction"), _regeneratorDefine2(f), _regeneratorDefine2(f, a, "Generator"), _regeneratorDefine2(f, n, function () { return this; }), _regeneratorDefine2(f, "toString", function () { return "[object Generator]"; }), (_regenerator = function _regenerator() { return { w: i, m: p }; })(); }
function _regeneratorDefine2(e, r, n, t) { var i = Object.defineProperty; try { i({}, "", {}); } catch (e) { i = 0; } _regeneratorDefine2 = function _regeneratorDefine(e, r, n, t) { function o(r, n) { _regeneratorDefine2(e, r, function (e) { return this._invoke(r, n, e); }); } r ? i ? i(e, r, { value: n, enumerable: !t, configurable: !t, writable: !t }) : e[r] = n : (o("next", 0), o("throw", 1), o("return", 2)); }, _regeneratorDefine2(e, r, n, t); }
function asyncGeneratorStep(n, t, e, r, o, a, c) { try { var i = n[a](c), u = i.value; } catch (n) { return void e(n); } i.done ? t(u) : Promise.resolve(u).then(r, o); }
function _asyncToGenerator(n) { return function () { var t = this, e = arguments; return new Promise(function (r, o) { var a = n.apply(t, e); function _next(n) { asyncGeneratorStep(a, r, o, _next, _throw, "next", n); } function _throw(n) { asyncGeneratorStep(a, r, o, _next, _throw, "throw", n); } _next(void 0); }); }; }
function _slicedToArray(e, i) { return _iterableToArrayLimit(e, i) || _unsupportedIterableToArray(e, i) || _nonIterableRest(); }
function _nonIterableRest() { throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); }
function _unsupportedIterableToArray(t, e) { if (t) { if ("string" == typeof t) return _arrayLikeToArray(t, e); var o = {}.toString.call(t).slice(8, -1); return "Object" === o && t.constructor && (o = t.constructor.name), "Map" === o || "Set" === o ? Array.from(t) : "Arguments" === o || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(o) ? _arrayLikeToArray(t, e) : void 0; } }
function _arrayLikeToArray(r, a) { (null == a || a > r.length) && (a = r.length); for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e]; return n; }
function _iterableToArrayLimit(r, t) { var e = null == r ? null : "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"]; if (Array.isArray(r) && (null == e || e === ("undefined" != typeof Symbol && [][Symbol.iterator]) || e === []["@@iterator"])) return r; if (null != e) { var l, n, i, a, u = [], o = !0, f = !1; try { if (i = (e = e.call(r)).next, 0 === t) { if (Object(e) !== e) return; o = !1; } else for (; !(o = (l = i.call(e)).done) && (u.push(l.value), u.length !== t); o = !0); } catch (r) { f = !0, n = r; } finally { try { if (!o && null != e.return && (a = e.return(), Object(a) !== a)) return; } finally { if (f) throw n; } } return u; } }
function sha256Hex(text) {
  var rotr = function rotr(x, n) {
    return x >>> n | x << 32 - n;
  };
  var K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  var bytes = new TextEncoder().encode(text);
  var l = bytes.length;
  var paddedLen = l + 9 + 63 >> 6 << 6;
  var buf = new Uint8Array(paddedLen);
  buf.set(bytes);
  buf[l] = 0x80;
  var bitLen = l * 8;
  var dv = new DataView(buf.buffer);
  dv.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  dv.setUint32(paddedLen - 4, bitLen >>> 0, false);
  var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  var w = new Uint32Array(64);
  for (var off = 0; off < paddedLen; off += 64) {
    for (var i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
    for (var _i = 16; _i < 64; _i++) {
      var s0 = rotr(w[_i - 15], 7) ^ rotr(w[_i - 15], 18) ^ w[_i - 15] >>> 3;
      var s1 = rotr(w[_i - 2], 17) ^ rotr(w[_i - 2], 19) ^ w[_i - 2] >>> 10;
      w[_i] = w[_i - 16] + s0 + w[_i - 7] + s1 >>> 0;
    }
    var _H = H,
      _H2 = _slicedToArray(_H, 8),
      a = _H2[0],
      b = _H2[1],
      c = _H2[2],
      d = _H2[3],
      e = _H2[4],
      f = _H2[5],
      g = _H2[6],
      h = _H2[7];
    for (var _i2 = 0; _i2 < 64; _i2++) {
      var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      var ch = e & f ^ ~e & g;
      var t1 = h + S1 + ch + K[_i2] + w[_i2] >>> 0;
      var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      var maj = a & b ^ a & c ^ b & c;
      var t2 = S0 + maj >>> 0;
      h = g;
      g = f;
      f = e;
      e = d + t1 >>> 0;
      d = c;
      c = b;
      b = a;
      a = t1 + t2 >>> 0;
    }
    H = [H[0] + a >>> 0, H[1] + b >>> 0, H[2] + c >>> 0, H[3] + d >>> 0, H[4] + e >>> 0, H[5] + f >>> 0, H[6] + g >>> 0, H[7] + h >>> 0];
  }
  return H.map(function (x) {
    return x.toString(16).padStart(8, '0');
  }).join('');
}
var Auth = {
  user: null,
  mode: 'login',
  _syncTimer: 0,
  _adminKey: '',
  _justMerged: 0,
  $: function $(s) {
    return document.querySelector(s);
  },
  /** 本地档案隔离键：未登录存 'local'，登录/注册后按账号名换钥匙，重新加载存档 */ownerKey: function ownerKey() {
    return this.user ? 'acct:' + this.user.username.toLowerCase() : 'local';
  },
  /** 当前本地存档的主人是这个账号吗（决定能不能继承本机存档） */ownsLocalSave: function ownsLocalSave() {
    var s = Game.save;
    if (!s) return false;
    return (s.owner || 'local') === this.ownerKey();
  },
  init: function init() {
    var _this = this;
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
    document.querySelectorAll('[data-auth-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        return _this.setMode(btn.dataset.authMode);
      });
    });
    this.form.addEventListener('submit', function (e) {
      e.preventDefault();
      _this.submit();
    });
    this.$('#auth-guest').addEventListener('click', function () {
      return _this.guest();
    });
    var logoutBtn = this.$('#auth-logout');
    if (logoutBtn) logoutBtn.addEventListener('click', function () {
      return _this.logout();
    });
    this.$('#auth-admin').addEventListener('click', function () {
      return _this.openAdmin();
    });
    this.$('#admin-close').addEventListener('click', function () {
      return _this.closeAdmin();
    });
    this.$('#admin-enter').addEventListener('click', function () {
      return _this.adminEnter();
    });
    this.$('#admin-refresh').addEventListener('click', function () {
      return _this.adminLoad(_this._adminKey);
    });
    this.adminCode.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') _this.adminEnter();
    });
    this.adminOverlay.addEventListener('click', function (e) {
      if (e.target === _this.adminOverlay) _this.closeAdmin();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && _this.adminOverlay.classList.contains('show')) _this.closeAdmin();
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
    setTimeout(function () {
      return _this.userInput.focus();
    }, 80);
  },
  show: function show() {
    this.overlay.classList.add('show');
    this.clearError();
    var lo = this.$('#auth-logout');
    if (lo) lo.hidden = !this.user;
    if (this.user && this.user.username) {
      this.userInput.value = this.user.username;
      this.setMode('login');
      this.showError('当前已登录：' + this.user.username + '（可直接切换其他账号）');
      this.err.classList.remove('show');
    }
  },
  hide: function hide() {
    this.overlay.classList.remove('show');
  },
  setMode: function setMode(mode) {
    var _this2 = this;
    this.mode = mode === 'register' ? 'register' : 'login';
    document.querySelectorAll('[data-auth-mode]').forEach(function (b) {
      b.classList.toggle('active', b.dataset.authMode === _this2.mode);
    });
    this.updateModeUI();
    this.clearError();
  },
  updateModeUI: function updateModeUI() {
    var reg = this.mode === 'register';
    this.pass2Wrap.hidden = !reg;
    this.submitBtn.textContent = reg ? '创建账号' : '登录';
    this.$('#auth-title').textContent = reg ? '注册新账号' : '登录账号';
    this.$('#auth-lead').textContent = reg ? '账号信息会同步到云端。' : '登录后虫币与战绩自动同步；没有账号可先注册。';
    this.passInput.autocomplete = reg ? 'new-password' : 'current-password';
  },
  clearError: function clearError() {
    if (this.err) {
      this.err.textContent = '';
      this.err.classList.remove('show');
    }
  },
  showError: function showError(msg) {
    this.err.textContent = msg;
    this.err.classList.add('show');
  },
  hash: function hash(username, password) {
    return _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee() {
      var text, buf, _t;
      return _regenerator().w(function (_context) {
        while (1) switch (_context.p = _context.n) {
          case 0:
            text = username.trim().toLowerCase() + '|three-grubs|' + password;
            if (!(window.crypto && crypto.subtle)) {
              _context.n = 4;
              break;
            }
            _context.p = 1;
            _context.n = 2;
            return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
          case 2:
            buf = _context.v;
            return _context.a(2, Array.from(new Uint8Array(buf)).map(function (b) {
              return b.toString(16).padStart(2, '0');
            }).join(''));
          case 3:
            _context.p = 3;
            _t = _context.v;
          case 4:
            return _context.a(2, sha256Hex(text));
        }
      }, _callee, null, [[1, 3]]);
    }))();
  },
  submit: function submit() {
    var _this3 = this;
    return _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee2() {
      var username, password, old, hash, r, _t2, _t3;
      return _regenerator().w(function (_context2) {
        while (1) switch (_context2.p = _context2.n) {
          case 0:
            _this3.clearError();
            username = _this3.userInput.value.trim();
            password = _this3.passInput.value;
            if (/^[A-Za-z0-9_\u4e00-\u9fa5]{2,16}$/.test(username)) {
              _context2.n = 1;
              break;
            }
            return _context2.a(2, _this3.showError('账号需 2–16 位，只能包含中英文、数字、下划线'));
          case 1:
            if (!(password.length < 4 || password.length > 32)) {
              _context2.n = 2;
              break;
            }
            return _context2.a(2, _this3.showError('密码需 4–32 位'));
          case 2:
            if (!(_this3.mode === 'register' && password !== _this3.pass2.value)) {
              _context2.n = 3;
              break;
            }
            return _context2.a(2, _this3.showError('两次输入的密码不一致'));
          case 3:
            _this3.submitBtn.disabled = true;
            old = _this3.submitBtn.textContent;
            _this3.submitBtn.textContent = '连接中…';
            _context2.p = 4;
            _context2.n = 5;
            return _this3.hash(username, password);
          case 5:
            hash = _context2.v;
            if (!(_this3.mode === 'register')) {
              _context2.n = 7;
              break;
            }
            _context2.n = 6;
            return Cloud.register(username, hash);
          case 6:
            _t2 = _context2.v;
            _context2.n = 9;
            break;
          case 7:
            _context2.n = 8;
            return Cloud.login(username, hash);
          case 8:
            _t2 = _context2.v;
          case 9:
            r = _t2;
            if (!(!r || !r.ok)) {
              _context2.n = 10;
              break;
            }
            _this3.showError(r && r.msg || '账号操作失败');
            return _context2.a(2);
          case 10:
            _this3.user = {
              username: r.profile.username,
              hash: hash
            };
            _this3.mergeProfile(r.profile);
            try {
              localStorage.setItem('three_grubs_last_user', r.profile.username.toLowerCase());
            } catch (e) {}
            _this3.hide();
            _this3.clearError();
            _this3.passInput.value = '';
            _this3.pass2.value = '';
            if (window.UI && Game.state === 'title') UI.toastModal('登录成功', '欢迎，' + _this3.user.username + '。虫币和战绩会在后台同步到' + (Cloud.isCloud ? '云端。' : '本地演示存储。'));
            _context2.n = 12;
            break;
          case 11:
            _context2.p = 11;
            _t3 = _context2.v;
            _this3.showError(_t3.message || '登录失败');
          case 12:
            _context2.p = 12;
            _this3.submitBtn.disabled = false;
            _this3.submitBtn.textContent = old;
            return _context2.f(12);
          case 13:
            return _context2.a(2);
        }
      }, _callee2, null, [[4, 11, 12, 13]]);
    }))();
  },
  /** 把一个存档完整合并到默认存档结构上 */_hydrate: function _hydrate(c, owner) {
    var def = SAVE_DEFAULT();
    var s = Object.assign({}, def, c);
    s.stats = Object.assign({}, def.stats, c.stats || {});
    s.loadout = Object.assign({}, def.loadout, c.loadout || {});
    s.keys = Object.assign({}, def.keys, c.keys || {});
    s.worms = Object.assign({}, def.worms, c.worms || {});
    s.stash = Array.isArray(c.stash) ? c.stash : [];
    s.gear = Object.assign({}, def.gear, c.gear || {});
    s.mods = c.mods && _typeof(c.mods) === 'object' ? c.mods : {};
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
  /** 登录 / 注册成功后决定本机当前存档 */mergeProfile: function mergeProfile(p) {
    var def = SAVE_DEFAULT();
    var isRegister = this.mode === 'register';
    var owner = this.ownerKey();
    var prev = Game.save || def;
    var prevOwner = prev.owner || 'local';
    var s = prev;

    // ---------- 决定用哪份存档 ----------
    var useCloud = false;
    var cloudSave = p.save_data && _typeof(p.save_data) === 'object' ? p.save_data : null;
    if (cloudSave) {
      // 拿云存档时间和"本机属于该账号的存档"比新旧
      var cloudTs = Number(cloudSave.lastSaved || 0) || (p.save_updated_at ? Date.parse(p.save_updated_at) || 0 : 0);
      var localTs = this.ownsLocalSave() ? Number(prev.lastSaved || 0) : 0;
      useCloud = !localTs || cloudTs >= localTs;
    }
    if (useCloud) {
      // 云端有更新版本：以前先把自己本机这份备份进隔离档案库，不会丢
      Store.archivePut(prevOwner, JSON.parse(JSON.stringify(prev)));
      s = this._hydrate(cloudSave, owner);
    } else if (!isRegister) {
      // 登录一个还没有云存档的账号：采用该账号自己在本机的存档；
      // 本机没有就开一个干净的，虫币取服务端给的值（绝不继承别人的余额）
      var mine = Store.archiveGet(owner);
      if (mine) {
        s = this._hydrate(mine, owner);
      } else {
        s = SAVE_DEFAULT();
        s.tutorialDone = true;
        s.credits = Math.min(BAL.CREDIT_CAP, Math.max(0, Number(p.credits) || 0));
        s.stats = Object.assign({}, def.stats, {
          raids: Number(p.raids) || 0,
          extracts: Number(p.extracts) || 0,
          kills: Number(p.kills) || 0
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
        raids: Number(p.raids) || 0,
        extracts: Number(p.extracts) || 0,
        kills: Number(p.kills) || 0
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
  /** 退出登录：把当前存档归档到它自己的钥匙下，再切回未登录档案 */logout: function logout(silent) {
    var _this4 = this;
    if (Game.save) Store.archivePut(Game.save.owner || 'local', JSON.parse(JSON.stringify(Game.save)));
    this.user = null;
    var local = Store.archiveGet('local');
    Game.save = local ? this._hydrate(local, 'local') : function () {
      var d = SAVE_DEFAULT();
      d.owner = 'local';
      d.credits = BAL.START_CREDITS;
      return d;
    }();
    Game.persist();
    if (window.UI) {
      UI.applyBgTheme(Game.save);
      if (Game.state === 'hangar') UI.renderHangar(Game.save);
    }
    this.mode = 'login';
    this.setMode('login');
    this.show();
    setTimeout(function () {
      return _this4.userInput.focus();
    }, 80);
    if (!silent) this.showError('已退出登录');
  },
  guest: function guest() {
    this.user = null;
    this.hide();
    this.clearError();
    if (window.UI) UI.toastModal('游客模式', '游客存档单独保存在本机，不参与任何账号；注册或登录后会切换到对应账号的存档。');
  },
  sync: function sync() {
    var _this5 = this;
    if (!this.user || !window.Cloud) return;
    // 刚登录/注册的头 3 秒内不推送，避免把本机旧存档覆盖到云端
    if (this._justMerged && Date.now() - this._justMerged < 3000) {
      clearTimeout(this._syncTimer);
      this._syncTimer = setTimeout(function () {
        return _this5.sync();
      }, 3000);
      return;
    }
    clearTimeout(this._syncTimer);
    this._syncTimer = setTimeout(function () {
      if (!_this5.user) return;
      var s = Game.save;
      var snapshot = JSON.parse(JSON.stringify(s));
      Cloud.sync(_this5.user.username, _this5.user.hash, {
        credits: s.credits,
        raids: s.stats ? s.stats.raids : 0,
        extracts: s.stats ? s.stats.extracts : 0,
        kills: s.stats ? s.stats.kills : 0,
        save: snapshot
      }).catch(function () {});
    }, 800);
  },
  openAdmin: function openAdmin(code) {
    var _this6 = this;
    if (!this.adminOverlay) return;
    this.adminOverlay.classList.add('show');
    this.adminGate.hidden = false;
    this.adminList.hidden = true;
    this.adminErr.classList.remove('show');
    this.adminErr.textContent = '';
    this.adminCode.value = code || '';
    if (code) this.adminLoad(code);else setTimeout(function () {
      return _this6.adminCode.focus();
    }, 60);
  },
  closeAdmin: function closeAdmin() {
    this.adminOverlay.classList.remove('show');
  },
  adminEnter: function adminEnter() {
    var _this7 = this;
    return _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee3() {
      var key;
      return _regenerator().w(function (_context3) {
        while (1) switch (_context3.n) {
          case 0:
            key = _this7.adminCode.value.trim();
            if (key) {
              _context3.n = 1;
              break;
            }
            _this7.adminErr.textContent = '请输入管理员代码';
            _this7.adminErr.classList.add('show');
            return _context3.a(2);
          case 1:
            _context3.n = 2;
            return _this7.adminLoad(key);
          case 2:
            return _context3.a(2);
        }
      }, _callee3);
    }))();
  },
  adminLoad: function adminLoad(key) {
    var _this8 = this;
    return _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee4() {
      var btn, old, r, _t4;
      return _regenerator().w(function (_context4) {
        while (1) switch (_context4.p = _context4.n) {
          case 0:
            _this8.adminErr.classList.remove('show');
            _this8.adminErr.textContent = '';
            _this8._adminKey = key;
            btn = _this8.$('#admin-enter');
            old = btn.textContent;
            btn.disabled = true;
            btn.textContent = '验证中…';
            _context4.p = 1;
            _context4.n = 2;
            return Cloud.adminList(key);
          case 2:
            r = _context4.v;
            if (!(!r || !r.ok)) {
              _context4.n = 3;
              break;
            }
            _this8.adminErr.textContent = r && r.msg || '管理员代码错误';
            _this8.adminErr.classList.add('show');
            return _context4.a(2);
          case 3:
            _this8.renderAdmin(r.players || []);
            _this8.adminGate.hidden = true;
            _this8.adminList.hidden = false;
            _context4.n = 5;
            break;
          case 4:
            _context4.p = 4;
            _t4 = _context4.v;
            _this8.adminErr.textContent = '连接失败：' + _t4.message;
            _this8.adminErr.classList.add('show');
          case 5:
            _context4.p = 5;
            btn.disabled = false;
            btn.textContent = old;
            return _context4.f(5);
          case 6:
            return _context4.a(2);
        }
      }, _callee4, null, [[1, 4, 5, 6]]);
    }))();
  },
  renderAdmin: function renderAdmin(players) {
    this.adminRows.textContent = '';
    this.$('#admin-count').textContent = String(players.length);
    if (!players.length) {
      var tr = document.createElement('tr');
      var td = document.createElement('td');
      td.colSpan = 7;
      td.textContent = '暂无账号';
      td.style.textAlign = 'center';
      tr.appendChild(td);
      this.adminRows.appendChild(tr);
      return;
    }
    var fmtDate = function fmtDate(v) {
      if (!v) return '—';
      try {
        return new Date(v).toLocaleString('zh-CN', {
          hour12: false
        });
      } catch (e) {
        return String(v);
      }
    };
    var _iterator = _createForOfIteratorHelper(players),
      _step;
    try {
      for (_iterator.s(); !(_step = _iterator.n()).done;) {
        var p = _step.value;
        var _tr = document.createElement('tr');
        var cells = [p.username, '◇' + (window.fmtMoney ? fmtMoney(p.credits || 0) : String(p.credits || 0)), String(p.raids || 0), String(p.extracts || 0), String(p.kills || 0), fmtDate(p.created_at), fmtDate(p.last_login)];
        for (var _i3 = 0, _cells = cells; _i3 < _cells.length; _i3++) {
          var v = _cells[_i3];
          var _td = document.createElement('td');
          _td.textContent = v;
          _tr.appendChild(_td);
        }
        this.adminRows.appendChild(_tr);
      }
    } catch (err) {
      _iterator.e(err);
    } finally {
      _iterator.f();
    }
  }
};
window.Auth = Auth;