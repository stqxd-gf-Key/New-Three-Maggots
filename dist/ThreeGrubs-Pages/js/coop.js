/* =========================================================
   coop.js — 联机合作：房间创建/加入、状态同步、队友渲染
   ========================================================= */
'use strict';

function _createForOfIteratorHelper(e, t) { var _n = "undefined" != typeof Symbol && e[Symbol.iterator] || e["@@iterator"]; if (!_n) { if (Array.isArray(e) || (_n = _unsupportedIterableToArray(e)) || t && e && "number" == typeof e.length) { _n && (e = _n); var o = 0, F = function F() {}; return { s: F, n: function n() { return o >= e.length ? { done: !0 } : { done: !1, value: e[o++] }; }, e: function e(r) { throw r; }, f: F }; } throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); } var a, u, i = !0; return { s: function s() { _n = _n.call(e); }, n: function n() { i = !0; var r = _n.next(); return r.done ? { done: !0 } : { value: r.value, done: i = !1 }; }, e: function e(r) { a = !0, u = r; }, f: function f() { try { i || null == _n.return || _n.return(); } finally { if (a) throw u; } } }; }
function _unsupportedIterableToArray(t, e) { if (t) { if ("string" == typeof t) return _arrayLikeToArray(t, e); var o = {}.toString.call(t).slice(8, -1); return "Object" === o && t.constructor && (o = t.constructor.name), "Map" === o || "Set" === o ? Array.from(t) : "Arguments" === o || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(o) ? _arrayLikeToArray(t, e) : void 0; } }
function _arrayLikeToArray(r, a) { (null == a || a > r.length) && (a = r.length); for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e]; return n; }
function _regenerator() { /*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */ var r, e, o = "function" == typeof Symbol ? Symbol : {}, n = o.iterator || "@@iterator", a = o.toStringTag || "@@toStringTag"; function i(o, n, a, i) { var u = n && n.prototype instanceof Generator ? n : Generator, f = Object.create(u.prototype); return _regeneratorDefine2(f, "_invoke", function (t, o, n) { var a, i, u, f = 0, p = n || [], y = !1, G = { p: 0, n: 0, v: r, a: l, f: l.bind(r, 4), d: function d(t, e) { return a = t, i = 0, u = r, G.n = e, c; } }; function l(t, o) { for (i = t, u = o, e = 0; !y && f && !n && e < p.length; e++) { var n, a = p[e], l = G.p, F = a[2]; t > 3 ? (n = F === o) && (u = a[(i = a[4]) ? 5 : (i = 3, 3)], a[4] = a[5] = r) : a[0] <= l && ((n = t < 2 && l < a[1]) ? (i = 0, G.v = o, G.n = a[1]) : l < F && (n = t < 3 || a[0] > o || o > F) && (a[4] = t, a[5] = o, G.n = F, i = 0)); } if (n || t > 1) return c; throw y = !0, o; } return function (n, p, F) { if (f > 1) throw TypeError("Generator is already running"); for (y && 1 === p && l(p, F), i = p, u = F; (e = i < 2 ? r : u) || !y;) { a || (i ? (i > 1 && (G.n = i < 3 ? -1 : u), l(i, u)) : G.v = u); try { if (f = 2, a) { if (i || (n = "next"), e = a[n]) { if (!(e = e.call(a, u))) throw TypeError("iterator result is not an object"); if (!e.done) return e; u = e.value, i < 2 && (i = 0); } else 1 === i && (e = a.return) && e.call(a), i < 2 && (u = TypeError("The iterator does not provide a '" + n + "' method"), i = 1); a = r; } else if ((e = (y = G.n < 0) ? u : t.call(o, G)) !== c) break; } catch (t) { a = r, i = 1, u = t; } finally { f = 1; } } return { value: e, done: y }; }; }(o, a, i), !0), f; } var c = {}; function Generator() {} function GeneratorFunction() {} function GeneratorFunctionPrototype() {} e = Object.getPrototypeOf; var u = [][n] ? e(e([][n]())) : (_regeneratorDefine2(e = {}, n, function () { return this; }), e), f = GeneratorFunctionPrototype.prototype = Generator.prototype = Object.create(u); function p(r) { return Object.setPrototypeOf ? Object.setPrototypeOf(r, GeneratorFunctionPrototype) : (r.__proto__ = GeneratorFunctionPrototype, _regeneratorDefine2(r, a, "GeneratorFunction")), r.prototype = Object.create(f), r; } return GeneratorFunction.prototype = GeneratorFunctionPrototype, _regeneratorDefine2(f, "constructor", GeneratorFunctionPrototype), _regeneratorDefine2(GeneratorFunctionPrototype, "constructor", GeneratorFunction), GeneratorFunction.displayName = "GeneratorFunction", _regeneratorDefine2(GeneratorFunctionPrototype, a, "GeneratorFunction"), _regeneratorDefine2(f), _regeneratorDefine2(f, a, "Generator"), _regeneratorDefine2(f, n, function () { return this; }), _regeneratorDefine2(f, "toString", function () { return "[object Generator]"; }), (_regenerator = function _regenerator() { return { w: i, m: p }; })(); }
function _regeneratorDefine2(e, r, n, t) { var i = Object.defineProperty; try { i({}, "", {}); } catch (e) { i = 0; } _regeneratorDefine2 = function _regeneratorDefine(e, r, n, t) { function o(r, n) { _regeneratorDefine2(e, r, function (e) { return this._invoke(r, n, e); }); } r ? i ? i(e, r, { value: n, enumerable: !t, configurable: !t, writable: !t }) : e[r] = n : (o("next", 0), o("throw", 1), o("return", 2)); }, _regeneratorDefine2(e, r, n, t); }
function asyncGeneratorStep(n, t, e, r, o, a, c) { try { var i = n[a](c), u = i.value; } catch (n) { return void e(n); } i.done ? t(u) : Promise.resolve(u).then(r, o); }
function _asyncToGenerator(n) { return function () { var t = this, e = arguments; return new Promise(function (r, o) { var a = n.apply(t, e); function _next(n) { asyncGeneratorStep(a, r, o, _next, _throw, "next", n); } function _throw(n) { asyncGeneratorStep(a, r, o, _next, _throw, "throw", n); } _next(void 0); }); }; }
var Coop = {
  room: null,
  // { id, code, seed, mapIndex, difficulty, knifeMode }
  players: {},
  // username -> { wormId, x, y, aim, hp, alive, loot, kills, extracted }
  me: null,
  joined: false,
  _syncTimer: 0,
  _lastSync: 0,
  _overlay: null,
  isActive: function isActive() {
    return !!this.room && this.joined;
  },
  restUrl: function restUrl(path) {
    return CLOUD_CONFIG.url.replace(/\/+$/, '') + '/rest/v1/' + path;
  },
  headers: function headers(extra) {
    var key = CLOUD_CONFIG.anonKey;
    var h = {
      apikey: key,
      'Content-Type': 'application/json'
    };
    if (!key.startsWith('sb_publishable_')) h.Authorization = 'Bearer ' + key;
    return Object.assign(h, extra || {});
  },
  rpc: function rpc(fn, body) {
    var _this = this;
    return _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee() {
      var res, data, _t;
      return _regenerator().w(function (_context) {
        while (1) switch (_context.p = _context.n) {
          case 0:
            if (Cloud.isCloud) {
              _context.n = 1;
              break;
            }
            return _context.a(2, {
              ok: false,
              msg: '联机需要云端账号（Supabase）'
            });
          case 1:
            _context.n = 2;
            return fetch(_this.restUrl('rpc/' + fn), {
              method: 'POST',
              headers: _this.headers(),
              body: JSON.stringify(body || {})
            });
          case 2:
            res = _context.v;
            data = null;
            _context.p = 3;
            _context.n = 4;
            return res.json();
          case 4:
            data = _context.v;
            _context.n = 6;
            break;
          case 5:
            _context.p = 5;
            _t = _context.v;
          case 6:
            if (res.ok) {
              _context.n = 7;
              break;
            }
            return _context.a(2, {
              ok: false,
              msg: data && (data.message || data.hint) || 'HTTP ' + res.status
            });
          case 7:
            return _context.a(2, data);
        }
      }, _callee, null, [[3, 5]]);
    }))();
  },
  rest: function rest(path, opts) {
    var _this2 = this;
    return _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee2() {
      var res, _t2;
      return _regenerator().w(function (_context2) {
        while (1) switch (_context2.p = _context2.n) {
          case 0:
            if (Cloud.isCloud) {
              _context2.n = 1;
              break;
            }
            return _context2.a(2, null);
          case 1:
            _context2.n = 2;
            return fetch(_this2.restUrl(path), Object.assign({
              headers: _this2.headers()
            }, opts || {}));
          case 2:
            res = _context2.v;
            if (res.ok) {
              _context2.n = 3;
              break;
            }
            return _context2.a(2, null);
          case 3:
            _context2.p = 3;
            _context2.n = 4;
            return res.json();
          case 4:
            return _context2.a(2, _context2.v);
          case 5:
            _context2.p = 5;
            _t2 = _context2.v;
            return _context2.a(2, null);
        }
      }, _callee2, null, [[3, 5]]);
    }))();
  },
  currentUser: function currentUser() {
    return window.Auth && Auth.user ? Auth.user : null;
  },
  get wormId() {
    return WORMS && WORMS[Game.selectedWorm] ? WORMS[Game.selectedWorm].id : 'green';
  },
  createRoom: function createRoom(mapIndex, diff, knife) {
    var _this3 = this;
    return _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee3() {
      var u, seed, r;
      return _regenerator().w(function (_context3) {
        while (1) switch (_context3.n) {
          case 0:
            u = _this3.currentUser();
            if (u) {
              _context3.n = 1;
              break;
            }
            return _context3.a(2, {
              ok: false,
              msg: '请先登录账号再建房'
            });
          case 1:
            seed = Math.random() * Math.pow(2, 31) | 0;
            _context3.n = 2;
            return _this3.rpc('create_room', {
              p_username: u.username,
              p_hash: u.hash,
              p_map: mapIndex,
              p_diff: diff,
              p_knife: !!knife,
              p_seed: seed,
              p_worm: _this3.wormId
            });
          case 2:
            r = _context3.v;
            if (!(!r || !r.ok)) {
              _context3.n = 3;
              break;
            }
            return _context3.a(2, r || {
              ok: false,
              msg: '建房失败'
            });
          case 3:
            _this3.room = {
              id: r.room_id,
              code: r.code,
              seed: Number(r.seed) || seed,
              mapIndex: mapIndex,
              difficulty: diff,
              knifeMode: !!knife
            };
            _this3.me = u.username;
            _this3.joined = true;
            _this3.players[_this3.me] = {
              wormId: _this3.wormId,
              x: 0,
              y: 0,
              aim: 0,
              hp: 130,
              alive: true,
              loot: 0,
              kills: 0,
              extracted: false
            };
            _this3.startPolling();
            _this3.showOverlay();
            return _context3.a(2, r);
        }
      }, _callee3);
    }))();
  },
  joinRoom: function joinRoom(code) {
    var _this4 = this;
    return _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee4() {
      var u, r;
      return _regenerator().w(function (_context4) {
        while (1) switch (_context4.n) {
          case 0:
            u = _this4.currentUser();
            if (u) {
              _context4.n = 1;
              break;
            }
            return _context4.a(2, {
              ok: false,
              msg: '请先登录账号再加入'
            });
          case 1:
            _context4.n = 2;
            return _this4.rpc('join_room', {
              p_code: code,
              p_username: u.username,
              p_hash: u.hash,
              p_worm: _this4.wormId
            });
          case 2:
            r = _context4.v;
            if (!(!r || !r.ok)) {
              _context4.n = 3;
              break;
            }
            return _context4.a(2, r || {
              ok: false,
              msg: '加入失败'
            });
          case 3:
            _this4.room = {
              id: r.room_id,
              code: r.code,
              seed: Number(r.seed) || 0,
              mapIndex: r.map_index || 0,
              difficulty: r.difficulty || 0,
              knifeMode: !!r.knife_mode
            };
            _this4.me = u.username;
            _this4.joined = true;
            _this4.startPolling();
            _this4.showOverlay();
            return _context4.a(2, r);
        }
      }, _callee4);
    }))();
  },
  startRaid: function startRaid() {
    var _this5 = this;
    return _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee5() {
      var u;
      return _regenerator().w(function (_context5) {
        while (1) switch (_context5.n) {
          case 0:
            u = _this5.currentUser();
            if (!(!u || !_this5.room)) {
              _context5.n = 1;
              break;
            }
            return _context5.a(2);
          case 1:
            _context5.n = 2;
            return _this5.rpc('start_room', {
              p_code: _this5.room.code,
              p_host_hash: u.hash
            });
          case 2:
            return _context5.a(2);
        }
      }, _callee5);
    }))();
  },
  leave: function leave() {
    var _this6 = this;
    return _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee6() {
      var u;
      return _regenerator().w(function (_context6) {
        while (1) switch (_context6.n) {
          case 0:
            clearInterval(_this6._syncTimer);
            clearInterval(_this6._matchTimer);
            _this6.stopMatch();
            u = _this6.currentUser();
            if (!(u && _this6.room)) {
              _context6.n = 1;
              break;
            }
            _context6.n = 1;
            return _this6.rpc('leave_room', {
              p_code: _this6.room.code,
              p_username: u.username
            });
          case 1:
            _this6.room = null;
            _this6.players = {};
            _this6.joined = false;
            _this6.me = null;
            _this6.hideOverlay();
          case 2:
            return _context6.a(2);
        }
      }, _callee6);
    }))();
  },
  /* ---------- 快速匹配 ---------- */
  matching: false,
  _matchTimer: 0,
  _matchStarted: 0,
  _matchBody: '',
  startMatch: function startMatch() {
    var _this7 = this;
    return _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee7() {
      var u, r;
      return _regenerator().w(function (_context7) {
        while (1) switch (_context7.n) {
          case 0:
            u = _this7.currentUser();
            if (u) {
              _context7.n = 1;
              break;
            }
            return _context7.a(2, {
              ok: false,
              msg: '请先登录账号再匹配'
            });
          case 1:
            _context7.n = 2;
            return _this7.rpc('match_enqueue', {
              p_username: u.username,
              p_hash: u.hash,
              p_map: UI.selectedMap,
              p_diff: UI.selectedDiff,
              p_knife: !!UI.knifeMode,
              p_worm: _this7.wormId
            });
          case 2:
            r = _context7.v;
            if (!(!r || !r.ok)) {
              _context7.n = 3;
              break;
            }
            return _context7.a(2, r || {
              ok: false,
              msg: '匹配失败'
            });
          case 3:
            if (!(r.matched && r.code)) {
              _context7.n = 4;
              break;
            }
            return _context7.a(2, _this7._finishMatch(r.code));
          case 4:
            _this7.matching = true;
            _this7._matchStarted = Date.now();
            _this7.showMatching();
            clearInterval(_this7._matchTimer);
            _this7._matchTimer = setInterval(function () {
              return _this7.pollMatch();
            }, 1500);
            return _context7.a(2, r);
        }
      }, _callee7);
    }))();
  },
  stopMatch: function stopMatch() {
    this.matching = false;
    clearInterval(this._matchTimer);
    this._matchTimer = 0;
  },
  pollMatch: function pollMatch() {
    var _this8 = this;
    return _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee8() {
      var u, r;
      return _regenerator().w(function (_context8) {
        while (1) switch (_context8.n) {
          case 0:
            if (_this8.matching) {
              _context8.n = 1;
              break;
            }
            return _context8.a(2);
          case 1:
            u = _this8.currentUser();
            if (u) {
              _context8.n = 2;
              break;
            }
            return _context8.a(2, _this8.stopMatch());
          case 2:
            _context8.n = 3;
            return _this8.rpc('match_status', {
              p_username: u.username
            }).catch(function () {
              return null;
            });
          case 3:
            r = _context8.v;
            if (!(!r || !r.ok)) {
              _context8.n = 4;
              break;
            }
            return _context8.a(2);
          case 4:
            if (!(r.state === 'matched' && r.code)) {
              _context8.n = 6;
              break;
            }
            _this8.stopMatch();
            _context8.n = 5;
            return _this8._finishMatch(r.code);
          case 5:
            return _context8.a(2);
          case 6:
            _this8.renderMatching(r);
          case 7:
            return _context8.a(2);
        }
      }, _callee8);
    }))();
  },
  cancelMatch: function cancelMatch() {
    var _this9 = this;
    return _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee9() {
      var u;
      return _regenerator().w(function (_context9) {
        while (1) switch (_context9.n) {
          case 0:
            _this9.stopMatch();
            u = _this9.currentUser();
            if (!u) {
              _context9.n = 1;
              break;
            }
            _context9.n = 1;
            return _this9.rpc('match_cancel', {
              p_username: u.username
            }).catch(function () {});
          case 1:
            _this9._matchBody = '';
            _this9.openPanel();
          case 2:
            return _context9.a(2);
        }
      }, _callee9);
    }))();
  },
  _finishMatch: function _finishMatch(code) {
    var _this0 = this;
    return _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee0() {
      var u, r;
      return _regenerator().w(function (_context0) {
        while (1) switch (_context0.n) {
          case 0:
            u = _this0.currentUser();
            _context0.n = 1;
            return _this0.rpc('join_room', {
              p_code: code,
              p_username: u ? u.username : '',
              p_hash: u ? u.hash : '',
              p_worm: _this0.wormId
            });
          case 1:
            r = _context0.v;
            if (!(!r || !r.ok)) {
              _context0.n = 2;
              break;
            }
            _this0._matchBody = '';
            UI.toastModal('匹配失败', r && r.msg || '加入房间失败');
            return _context0.a(2);
          case 2:
            _this0.room = {
              id: r.room_id,
              code: r.code,
              seed: Number(r.seed) || 0,
              mapIndex: r.map_index || 0,
              difficulty: r.difficulty || 0,
              knifeMode: !!r.knife_mode
            };
            _this0.me = u ? u.username : null;
            _this0.joined = true;
            _this0.startPolling();
            _this0.showOverlay();
            Audio2.play('rare');
            _this0.openPanel();
          case 3:
            return _context0.a(2);
        }
      }, _callee0);
    }))();
  },
  showMatching: function showMatching() {
    this._matchBody = '';
    this.openPanel();
  },
  renderMatching: function renderMatching(st) {
    var _this1 = this;
    var secs = Math.floor((Date.now() - this._matchStarted) / 1000);
    var html = "\n      <div class=\"coop-match\">\n        <div class=\"coop-spinner\"></div>\n        <div class=\"coop-match-text\">\u6B63\u5728\u5339\u914D\u540C\u56FE\u961F\u53CB\u2026</div>\n        <div class=\"coop-match-sub\">\u5DF2\u7B49\u5F85 ".concat(secs, "s \xB7 \u6C60\u4E2D ").concat(st && st.waiting || 1, " \u4EBA</div>\n        <div class=\"coop-match-sub\">\u5730\u56FE\u4E0E\u96BE\u5EA6\u5FC5\u987B\u4E00\u81F4\u624D\u4F1A\u62FC\u5230\u4E00\u8D77</div>\n        <button class=\"btn btn-ghost\" id=\"coop-cancel-match\">\u53D6\u6D88\u5339\u914D</button>\n      </div>");
    var body = document.querySelector('#modal-body');
    if (body && this._matchBody !== html) {
      this._matchBody = html;
      body.innerHTML = html;
      var cancel = document.querySelector('#coop-cancel-match');
      if (cancel) cancel.onclick = function () {
        return _this1.cancelMatch();
      };
    }
  },
  pushState: function pushState(g) {
    var _this10 = this;
    return _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee1() {
      var u, w, now;
      return _regenerator().w(function (_context1) {
        while (1) switch (_context1.n) {
          case 0:
            u = _this10.currentUser();
            if (!(!u || !_this10.room || !g || !g.active)) {
              _context1.n = 1;
              break;
            }
            return _context1.a(2);
          case 1:
            w = g.active;
            now = performance.now();
            if (!(now - _this10._lastSync < 120)) {
              _context1.n = 2;
              break;
            }
            return _context1.a(2);
          case 2:
            _this10._lastSync = now;
            _context1.n = 3;
            return _this10.rpc('sync_room_player', {
              p_code: _this10.room.code,
              p_username: u.username,
              p_x: w.x,
              p_y: w.y,
              p_aim: w.aim,
              p_hp: Math.round(w.hp),
              p_alive: !!w.alive,
              p_loot: Math.round(g.lootValue || 0),
              p_kills: g.kills || 0,
              p_extracted: false
            }).catch(function () {});
          case 3:
            return _context1.a(2);
        }
      }, _callee1);
    }))();
  },
  startPolling: function startPolling() {
    var _this11 = this;
    clearInterval(this._syncTimer);
    this._syncTimer = setInterval(function () {
      return _this11.poll();
    }, 700);
    this.poll();
  },
  poll: function poll() {
    var _this12 = this;
    return _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee10() {
      var rows, now, next, _iterator, _step, r, seen, _t3;
      return _regenerator().w(function (_context10) {
        while (1) switch (_context10.p = _context10.n) {
          case 0:
            if (_this12.room) {
              _context10.n = 1;
              break;
            }
            return _context10.a(2);
          case 1:
            _context10.n = 2;
            return _this12.rest('room_players?room_id=eq.' + encodeURIComponent(_this12.room.id) + '&select=username,worm_id,x,y,aim,hp,alive,loot,kills,extracted,last_seen');
          case 2:
            rows = _context10.v;
            if (Array.isArray(rows)) {
              _context10.n = 3;
              break;
            }
            return _context10.a(2);
          case 3:
            now = Date.now();
            next = {};
            _iterator = _createForOfIteratorHelper(rows);
            _context10.p = 4;
            _iterator.s();
          case 5:
            if ((_step = _iterator.n()).done) {
              _context10.n = 9;
              break;
            }
            r = _step.value;
            if (r.username) {
              _context10.n = 6;
              break;
            }
            return _context10.a(3, 8);
          case 6:
            seen = r.last_seen ? Date.parse(r.last_seen) : now;
            if (!(now - seen > 30000 && r.username !== _this12.me)) {
              _context10.n = 7;
              break;
            }
            return _context10.a(3, 8);
          case 7:
            next[r.username] = {
              wormId: r.worm_id,
              x: r.x,
              y: r.y,
              aim: r.aim,
              hp: r.hp,
              alive: r.alive,
              loot: r.loot,
              kills: r.kills,
              extracted: r.extracted
            };
          case 8:
            _context10.n = 5;
            break;
          case 9:
            _context10.n = 11;
            break;
          case 10:
            _context10.p = 10;
            _t3 = _context10.v;
            _iterator.e(_t3);
          case 11:
            _context10.p = 11;
            _iterator.f();
            return _context10.f(11);
          case 12:
            _this12.players = next;
            _this12.renderOverlayList();
          case 13:
            return _context10.a(2);
        }
      }, _callee10, null, [[4, 10, 11, 12]]);
    }))();
  },
  /* ---------- 队友在战场上的渲染 ---------- */drawTeammates: function drawTeammates(ctx, cam) {
    var _this13 = this;
    if (!this.isActive() || !Game.g) return;
    var _loop = function _loop() {
        var name = _Object$keys[_i];
        if (name === _this13.me) return 0; // continue
        var p = _this13.players[name];
        if (!p || !p.alive) return 0; // continue
        var def = WORMS.find(function (w) {
          return w.id === p.wormId;
        }) || WORMS[1];
        var sx = p.x - cam.x,
          sy = p.y - cam.y;
        if (sx < -200 || sy < -200 || sx > Render.W + 200 || sy > Render.H + 200) return 0; // continue
        // 身体
        for (var i = 4; i >= 0; i--) {
          ctx.globalAlpha = .9;
          ctx.fillStyle = def.color2;
          ctx.beginPath();
          ctx.arc(sx - i * 6, sy + i * 3, 13 - i * 1.6, 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = def.color;
        ctx.beginPath();
        ctx.arc(sx, sy, 15, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#f6f9ea';
        ctx.beginPath();
        ctx.arc(sx + 6, sy - 4, 5, 0, TAU);
        ctx.fill();
        // 朝向
        ctx.strokeStyle = 'rgba(184,242,74,.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(p.aim) * 40, sy + Math.sin(p.aim) * 40);
        ctx.stroke();
        // 名牌 + 血条
        ctx.font = 'bold 11px "Microsoft YaHei",sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(0,0,0,.6)';
        ctx.fillRect(sx - 34, sy - 42, 68, 15);
        ctx.fillStyle = '#d9ffa0';
        ctx.fillText(name, sx, sy - 30);
        var hpPct = clamp((p.hp || 0) / 130, 0, 1);
        ctx.fillStyle = 'rgba(0,0,0,.55)';
        ctx.fillRect(sx - 26, sy - 26, 52, 4);
        ctx.fillStyle = hpPct > .35 ? '#7fd84a' : '#ff5a45';
        ctx.fillRect(sx - 26, sy - 26, 52 * hpPct, 4);
        ctx.textAlign = 'left';
      },
      _ret;
    for (var _i = 0, _Object$keys = Object.keys(this.players); _i < _Object$keys.length; _i++) {
      _ret = _loop();
      if (_ret === 0) continue;
    }
  },
  /* ---------- 大厅里的联机面板 ---------- */openPanel: function openPanel() {
    var _this14 = this;
    var u = this.currentUser();
    UI.showModalHtml('联机 · 合作行动', "\n      <div class=\"coop\">\n        ".concat(this.isActive() ? "\n          <div class=\"coop-room\">\n            <div class=\"coop-code\">\u623F\u95F4\u7801 <b>".concat(this.room.code, "</b></div>\n            <div class=\"coop-idtip\">").concat(Cloud.isCloud ? '队友输入此房间码即可加入' : '当前为本地演示，联机需配置 Supabase', "</div>\n            <div class=\"coop-players\" id=\"coop-players\"></div>\n            <div class=\"coop-actions\">\n              <button class=\"btn btn-primary\" id=\"coop-start\">\u5F00\u59CB\u884C\u52A8</button>\n              <button class=\"btn btn-ghost\" id=\"coop-leave\">\u79BB\u5F00\u623F\u95F4</button>\n            </div>\n          </div>") : "\n          <div class=\"coop-input-row\">\n            <input id=\"coop-code\" class=\"coop-input\" maxlength=\"6\" placeholder=\"\u8F93\u5165\u623F\u95F4\u7801\uFF084 \u4F4D\uFF09\" autocomplete=\"off\">\n            <button class=\"btn btn-primary\" id=\"coop-join\">\u52A0\u5165</button>\n          </div>\n          <div class=\"coop-actions\">\n            <button class=\"btn btn-primary\" id=\"coop-match\">\u5FEB\u901F\u5339\u914D</button>\n            <button class=\"btn btn-ghost\" id=\"coop-create\">\u521B\u5EFA\u623F\u95F4</button>\n          </div>\n          <p class=\"coop-note\">\u5FEB\u901F\u5339\u914D\u4F1A\u628A\u540C\u5730\u56FE\u3001\u540C\u96BE\u5EA6\u7684\u73A9\u5BB6\u62FC\u5230\u4E00\u4E2A\u623F\u95F4\uFF08\u6700\u591A 4 \u4EBA\uFF09\u3002\u4F60\u4E5F\u53EF\u4EE5\u521B\u5EFA\u623F\u95F4\uFF0C\u628A\u623F\u53F7\u53D1\u7ED9\u670B\u53CB\u3002".concat(u ? '已登录：' + u.username : '请先登录账号。', "</p>"), "\n      </div>"));
    var start = document.querySelector('#coop-start');
    if (start) start.onclick = /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee11() {
      return _regenerator().w(function (_context11) {
        while (1) switch (_context11.n) {
          case 0:
            _context11.n = 1;
            return _this14.startRaid();
          case 1:
            return _context11.a(2);
        }
      }, _callee11);
    }));
    var leave = document.querySelector('#coop-leave');
    if (leave) leave.onclick = /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee12() {
      return _regenerator().w(function (_context12) {
        while (1) switch (_context12.n) {
          case 0:
            _context12.n = 1;
            return _this14.leave();
          case 1:
            UI.hideModal();
          case 2:
            return _context12.a(2);
        }
      }, _callee12);
    }));
    var create = document.querySelector('#coop-create');
    if (create) create.onclick = /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee13() {
      var r;
      return _regenerator().w(function (_context13) {
        while (1) switch (_context13.n) {
          case 0:
            _context13.n = 1;
            return _this14.createRoom(UI.selectedMap, UI.selectedDiff, UI.knifeMode);
          case 1:
            r = _context13.v;
            if (r.ok) {
              _context13.n = 2;
              break;
            }
            UI.toastModal('建房失败', r.msg || '请稍后重试');
            return _context13.a(2);
          case 2:
            _this14.openPanel();
          case 3:
            return _context13.a(2);
        }
      }, _callee13);
    }));
    var match = document.querySelector('#coop-match');
    if (match) match.onclick = /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee14() {
      var r;
      return _regenerator().w(function (_context14) {
        while (1) switch (_context14.n) {
          case 0:
            _context14.n = 1;
            return _this14.startMatch();
          case 1:
            r = _context14.v;
            if (r.ok) {
              _context14.n = 2;
              break;
            }
            UI.toastModal('匹配失败', r.msg || '请稍后重试');
            return _context14.a(2);
          case 2:
            if (!r.matched) _this14.renderMatching({
              waiting: 1
            });
          case 3:
            return _context14.a(2);
        }
      }, _callee14);
    }));
    var join = document.querySelector('#coop-join');
    if (join) join.onclick = /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee15() {
      var code, r;
      return _regenerator().w(function (_context15) {
        while (1) switch (_context15.n) {
          case 0:
            code = (document.querySelector('#coop-code') || {}).value || '';
            _context15.n = 1;
            return _this14.joinRoom(code.trim());
          case 1:
            r = _context15.v;
            if (r.ok) {
              _context15.n = 2;
              break;
            }
            alert(r.msg || '加入失败');
            return _context15.a(2);
          case 2:
            _this14.openPanel();
          case 3:
            return _context15.a(2);
        }
      }, _callee15);
    }));
    this.renderOverlayList();
  },
  showOverlay: function showOverlay() {
    if (!this._overlay) {
      var el = document.createElement('div');
      el.id = 'coop-hud';
      el.className = 'coop-hud';
      document.body.appendChild(el);
      this._overlay = el;
    }
    this._overlay.classList.add('show');
    this.renderOverlayList();
  },
  hideOverlay: function hideOverlay() {
    if (this._overlay) this._overlay.classList.remove('show');
  },
  renderOverlayList: function renderOverlayList() {
    var _this15 = this;
    var box = document.querySelector('#coop-players');
    if (box) {
      var names = Object.keys(this.players);
      box.innerHTML = names.length ? names.map(function (n) {
        var p = _this15.players[n];
        var def = WORMS.find(function (w) {
          return w.id === p.wormId;
        }) || WORMS[0];
        return "<div class=\"coop-player ".concat(p.alive ? '' : 'down', "\">\n          <i style=\"background:").concat(def.color, "\"></i>\n          <b>").concat(n, "</b>").concat(n === _this15.me ? '<span class="coop-me">我</span>' : '', "\n          <span>HP ").concat(p.hp, "</span><span>\u51FB\u6740 ").concat(p.kills, "</span></div>");
      }).join('') : '<div class="coop-empty">等待队友加入…</div>';
    }
    if (this._overlay && this.isActive()) {
      var _names = Object.keys(this.players);
      this._overlay.innerHTML = "<div class=\"coop-hud-top\"><span class=\"coop-hud-code\">\u623F\u95F4 ".concat(this.room.code, "</span>\n        <span class=\"coop-hud-count\">").concat(_names.length, "/4</span></div>");
    }
  }
};
window.Coop = Coop;