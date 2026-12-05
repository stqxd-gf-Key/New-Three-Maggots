/* =========================================================
   cloud.js — 账号/存档云同步适配器
   配置 Supabase 后自动走云端；未配置时使用本地演示账号。
   ========================================================= */
'use strict';

function _typeof(o) { "@babel/helpers - typeof"; return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function (o) { return typeof o; } : function (o) { return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o; }, _typeof(o); }
function _regenerator() { /*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */ var r, e, o = "function" == typeof Symbol ? Symbol : {}, n = o.iterator || "@@iterator", a = o.toStringTag || "@@toStringTag"; function i(o, n, a, i) { var u = n && n.prototype instanceof Generator ? n : Generator, f = Object.create(u.prototype); return _regeneratorDefine2(f, "_invoke", function (t, o, n) { var a, i, u, f = 0, p = n || [], y = !1, G = { p: 0, n: 0, v: r, a: l, f: l.bind(r, 4), d: function d(t, e) { return a = t, i = 0, u = r, G.n = e, c; } }; function l(t, o) { for (i = t, u = o, e = 0; !y && f && !n && e < p.length; e++) { var n, a = p[e], l = G.p, F = a[2]; t > 3 ? (n = F === o) && (u = a[(i = a[4]) ? 5 : (i = 3, 3)], a[4] = a[5] = r) : a[0] <= l && ((n = t < 2 && l < a[1]) ? (i = 0, G.v = o, G.n = a[1]) : l < F && (n = t < 3 || a[0] > o || o > F) && (a[4] = t, a[5] = o, G.n = F, i = 0)); } if (n || t > 1) return c; throw y = !0, o; } return function (n, p, F) { if (f > 1) throw TypeError("Generator is already running"); for (y && 1 === p && l(p, F), i = p, u = F; (e = i < 2 ? r : u) || !y;) { a || (i ? (i > 1 && (G.n = i < 3 ? -1 : u), l(i, u)) : G.v = u); try { if (f = 2, a) { if (i || (n = "next"), e = a[n]) { if (!(e = e.call(a, u))) throw TypeError("iterator result is not an object"); if (!e.done) return e; u = e.value, i < 2 && (i = 0); } else 1 === i && (e = a.return) && e.call(a), i < 2 && (u = TypeError("The iterator does not provide a '" + n + "' method"), i = 1); a = r; } else if ((e = (y = G.n < 0) ? u : t.call(o, G)) !== c) break; } catch (t) { a = r, i = 1, u = t; } finally { f = 1; } } return { value: e, done: y }; }; }(o, a, i), !0), f; } var c = {}; function Generator() {} function GeneratorFunction() {} function GeneratorFunctionPrototype() {} e = Object.getPrototypeOf; var u = [][n] ? e(e([][n]())) : (_regeneratorDefine2(e = {}, n, function () { return this; }), e), f = GeneratorFunctionPrototype.prototype = Generator.prototype = Object.create(u); function p(r) { return Object.setPrototypeOf ? Object.setPrototypeOf(r, GeneratorFunctionPrototype) : (r.__proto__ = GeneratorFunctionPrototype, _regeneratorDefine2(r, a, "GeneratorFunction")), r.prototype = Object.create(f), r; } return GeneratorFunction.prototype = GeneratorFunctionPrototype, _regeneratorDefine2(f, "constructor", GeneratorFunctionPrototype), _regeneratorDefine2(GeneratorFunctionPrototype, "constructor", GeneratorFunction), GeneratorFunction.displayName = "GeneratorFunction", _regeneratorDefine2(GeneratorFunctionPrototype, a, "GeneratorFunction"), _regeneratorDefine2(f), _regeneratorDefine2(f, a, "Generator"), _regeneratorDefine2(f, n, function () { return this; }), _regeneratorDefine2(f, "toString", function () { return "[object Generator]"; }), (_regenerator = function _regenerator() { return { w: i, m: p }; })(); }
function _regeneratorDefine2(e, r, n, t) { var i = Object.defineProperty; try { i({}, "", {}); } catch (e) { i = 0; } _regeneratorDefine2 = function _regeneratorDefine(e, r, n, t) { function o(r, n) { _regeneratorDefine2(e, r, function (e) { return this._invoke(r, n, e); }); } r ? i ? i(e, r, { value: n, enumerable: !t, configurable: !t, writable: !t }) : e[r] = n : (o("next", 0), o("throw", 1), o("return", 2)); }, _regeneratorDefine2(e, r, n, t); }
function asyncGeneratorStep(n, t, e, r, o, a, c) { try { var i = n[a](c), u = i.value; } catch (n) { return void e(n); } i.done ? t(u) : Promise.resolve(u).then(r, o); }
function _asyncToGenerator(n) { return function () { var t = this, e = arguments; return new Promise(function (r, o) { var a = n.apply(t, e); function _next(n) { asyncGeneratorStep(a, r, o, _next, _throw, "next", n); } function _throw(n) { asyncGeneratorStep(a, r, o, _next, _throw, "throw", n); } _next(void 0); }); }; }
var CLOUD_CONFIG = {
  url: 'https://hfighghwenywrjwosvul.supabase.co',
  anonKey: 'sb_publishable_-aiiUsXxZiSWFTVkIdZk1w_wSYB4LAO'
};
var Cloud = {
  get isCloud() {
    return !!(CLOUD_CONFIG.url && CLOUD_CONFIG.anonKey);
  },
  get mode() {
    return this.isCloud ? 'cloud' : 'local';
  },
  rpc: function rpc(fn, body) {
    return _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee() {
      var url, key, headers, res, data, _t;
      return _regenerator().w(function (_context) {
        while (1) switch (_context.p = _context.n) {
          case 0:
            url = CLOUD_CONFIG.url.replace(/\/+$/, '') + '/rest/v1/rpc/' + fn;
            key = CLOUD_CONFIG.anonKey;
            headers = {
              apikey: key,
              'Content-Type': 'application/json'
            }; // 新版 sb_publishable_ key 只放 apikey；旧版 anon JWT 才用 Bearer
            if (!key.startsWith('sb_publishable_')) {
              headers.Authorization = 'Bearer ' + key;
            }
            _context.n = 1;
            return fetch(url, {
              method: 'POST',
              headers: headers,
              body: JSON.stringify(body || {})
            });
          case 1:
            res = _context.v;
            data = null;
            _context.p = 2;
            _context.n = 3;
            return res.json();
          case 3:
            data = _context.v;
            _context.n = 5;
            break;
          case 4:
            _context.p = 4;
            _t = _context.v;
          case 5:
            if (res.ok) {
              _context.n = 6;
              break;
            }
            return _context.a(2, {
              ok: false,
              msg: data && (data.message || data.error_description) || '云端 HTTP ' + res.status
            });
          case 6:
            return _context.a(2, data);
        }
      }, _callee, null, [[2, 4]]);
    }))();
  },
  register: function register(username, hash) {
    var _this = this;
    return _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee2() {
      var r, _t2;
      return _regenerator().w(function (_context2) {
        while (1) switch (_context2.p = _context2.n) {
          case 0:
            if (_this.isCloud) {
              _context2.n = 1;
              break;
            }
            return _context2.a(2, _this._mockRegister(username, hash));
          case 1:
            _context2.p = 1;
            _context2.n = 2;
            return _this.rpc('register_player', {
              p_username: username,
              p_hash: hash
            });
          case 2:
            r = _context2.v;
            return _context2.a(2, _this._norm(r));
          case 3:
            _context2.p = 3;
            _t2 = _context2.v;
            return _context2.a(2, {
              ok: false,
              msg: '云端连接失败：' + _t2.message
            });
        }
      }, _callee2, null, [[1, 3]]);
    }))();
  },
  login: function login(username, hash) {
    var _this2 = this;
    return _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee3() {
      var r, out, sv, _t3;
      return _regenerator().w(function (_context3) {
        while (1) switch (_context3.p = _context3.n) {
          case 0:
            if (_this2.isCloud) {
              _context3.n = 1;
              break;
            }
            return _context3.a(2, _this2._mockLogin(username, hash));
          case 1:
            _context3.p = 1;
            _context3.n = 2;
            return _this2.rpc('login_player', {
              p_username: username,
              p_hash: hash
            });
          case 2:
            r = _context3.v;
            out = _this2._norm(r);
            if (!(out.ok && out.profile && _this2.isCloud)) {
              _context3.n = 4;
              break;
            }
            _context3.n = 3;
            return _this2.getSave(username, hash);
          case 3:
            sv = _context3.v;
            if (sv && sv.ok) {
              out.profile.save_data = sv.save_data;
              out.profile.save_updated_at = sv.save_updated_at;
            }
          case 4:
            return _context3.a(2, out);
          case 5:
            _context3.p = 5;
            _t3 = _context3.v;
            return _context3.a(2, {
              ok: false,
              msg: '云端连接失败：' + _t3.message
            });
        }
      }, _callee3, null, [[1, 5]]);
    }))();
  },
  getSave: function getSave(username, hash) {
    var _this3 = this;
    return _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee4() {
      var r, _t4;
      return _regenerator().w(function (_context4) {
        while (1) switch (_context4.p = _context4.n) {
          case 0:
            _context4.p = 0;
            _context4.n = 1;
            return _this3.rpc('get_save', {
              p_username: username,
              p_hash: hash
            });
          case 1:
            r = _context4.v;
            return _context4.a(2, r || {
              ok: false
            });
          case 2:
            _context4.p = 2;
            _t4 = _context4.v;
            return _context4.a(2, {
              ok: false,
              msg: _t4.message
            });
        }
      }, _callee4, null, [[0, 2]]);
    }))();
  },
  sync: function sync(username, hash, data) {
    var _this4 = this;
    return _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee5() {
      var r, old, _t5;
      return _regenerator().w(function (_context5) {
        while (1) switch (_context5.p = _context5.n) {
          case 0:
            if (_this4.isCloud) {
              _context5.n = 1;
              break;
            }
            return _context5.a(2, _this4._mockSync(username, hash, data));
          case 1:
            _context5.p = 1;
            _context5.n = 2;
            return _this4.rpc('sync_player', {
              p_username: username,
              p_hash: hash,
              p_credits: data.credits,
              p_raids: data.raids,
              p_extracts: data.extracts,
              p_kills: data.kills,
              p_save: data.save || null
            });
          case 2:
            r = _context5.v;
            if (!(r && r.ok === false && /Could not find the function|schema cache|does not exist|404/i.test(String(r.msg || '')))) {
              _context5.n = 4;
              break;
            }
            _context5.n = 3;
            return _this4.rpc('sync_player', {
              p_username: username,
              p_hash: hash,
              p_credits: data.credits,
              p_raids: data.raids,
              p_extracts: data.extracts,
              p_kills: data.kills
            });
          case 3:
            old = _context5.v;
            return _context5.a(2, _this4._norm(old));
          case 4:
            return _context5.a(2, _this4._norm(r));
          case 5:
            _context5.p = 5;
            _t5 = _context5.v;
            return _context5.a(2, {
              ok: false,
              msg: _t5.message
            });
        }
      }, _callee5, null, [[1, 5]]);
    }))();
  },
  adminList: function adminList(key) {
    var _this5 = this;
    return _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee6() {
      var r, _t6;
      return _regenerator().w(function (_context6) {
        while (1) switch (_context6.p = _context6.n) {
          case 0:
            if (_this5.isCloud) {
              _context6.n = 1;
              break;
            }
            return _context6.a(2, _this5._mockAdmin(key));
          case 1:
            _context6.p = 1;
            _context6.n = 2;
            return _this5.rpc('admin_players', {
              p_key: key
            });
          case 2:
            r = _context6.v;
            if (!Array.isArray(r)) {
              _context6.n = 3;
              break;
            }
            return _context6.a(2, {
              ok: true,
              players: r
            });
          case 3:
            return _context6.a(2, r || {
              ok: false,
              msg: '云端无响应'
            });
          case 4:
            _context6.p = 4;
            _t6 = _context6.v;
            return _context6.a(2, {
              ok: false,
              msg: '云端连接失败：' + _t6.message
            });
        }
      }, _callee6, null, [[1, 4]]);
    }))();
  },
  _norm: function _norm(r) {
    if (!r) return {
      ok: false,
      msg: '云端无响应'
    };
    if (r.ok === false) return r;
    if (r.profile) return {
      ok: true,
      profile: r.profile
    };
    return r;
  },
  _profile: function _profile(a) {
    return {
      username: a.username,
      credits: a.credits,
      raids: a.raids,
      extracts: a.extracts,
      kills: a.kills,
      created_at: a.created_at,
      last_login: a.last_login
    };
  },
  _self: function _self(a) {
    return Object.assign(this._profile(a), {
      save_data: a.save_data || null,
      save_updated_at: a.save_updated_at || null
    });
  },
  _mockAll: function _mockAll() {
    try {
      return JSON.parse(localStorage.getItem('three_grubs_accounts_v1') || '[]');
    } catch (e) {
      return [];
    }
  },
  _mockSave: function _mockSave(all) {
    localStorage.setItem('three_grubs_accounts_v1', JSON.stringify(all));
  },
  _mockRegister: function _mockRegister(username, hash) {
    var all = this._mockAll();
    if (all.some(function (a) {
      return a.username.toLowerCase() === username.toLowerCase();
    })) {
      return {
        ok: false,
        msg: '这个账号已经注册过了'
      };
    }
    var now = new Date().toISOString();
    var a = {
      username: username,
      password_hash: hash,
      credits: 990000,
      raids: 0,
      extracts: 0,
      kills: 0,
      created_at: now,
      last_login: now
    };
    all.push(a);
    this._mockSave(all);
    return {
      ok: true,
      profile: this._self(a)
    };
  },
  _mockLogin: function _mockLogin(username, hash) {
    var all = this._mockAll();
    var a = all.find(function (x) {
      return x.username.toLowerCase() === username.toLowerCase();
    });
    if (!a) return {
      ok: false,
      msg: '账号不存在'
    };
    if (a.password_hash !== hash) return {
      ok: false,
      msg: '密码错误'
    };
    a.last_login = new Date().toISOString();
    this._mockSave(all);
    return {
      ok: true,
      profile: this._self(a)
    };
  },
  _mockSync: function _mockSync(username, hash, data) {
    var all = this._mockAll();
    var a = all.find(function (x) {
      return x.username.toLowerCase() === username.toLowerCase();
    });
    if (!a || a.password_hash !== hash) return {
      ok: false,
      msg: '账号校验失败'
    };
    a.credits = Math.max(0, Math.min(2199000000, Number(data.credits) || 0));
    a.raids = Math.max(0, Number(data.raids) || 0);
    a.extracts = Math.max(0, Number(data.extracts) || 0);
    a.kills = Math.max(0, Number(data.kills) || 0);
    if (data.save && _typeof(data.save) === 'object') {
      a.save_data = data.save;
      a.save_updated_at = new Date().toISOString();
    }
    this._mockSave(all);
    return {
      ok: true,
      profile: this._self(a)
    };
  },
  _mockAdmin: function _mockAdmin(key) {
    var _this6 = this;
    if (String(key).trim() !== '11Key') return {
      ok: false,
      msg: '管理员代码错误'
    };
    var players = this._mockAll().map(function (a) {
      return _this6._profile(a);
    }).sort(function (a, b) {
      return String(b.created_at).localeCompare(String(a.created_at));
    });
    return {
      ok: true,
      players: players
    };
  }
};
window.Cloud = Cloud;
window.CLOUD_CONFIG = CLOUD_CONFIG;