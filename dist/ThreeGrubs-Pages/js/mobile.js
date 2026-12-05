/* =========================================================
   mobile.js — 手机端虚拟摇杆 / 触控按钮 / 自定义布局
   ?mobile=1 可强制在桌面预览
   ========================================================= */
'use strict';

var MobileControls = {
  active: false,
  editing: false,
  container: null,
  layout: {},
  autoFire: true,
  fireHeld: false,
  aimActive: false,
  movePointer: null,
  aimPointer: null,
  wasPaused: false,
  _toastT: 0,
  defaults: {
    move: {
      x: 14,
      y: 72
    },
    aim: {
      x: 86,
      y: 72
    },
    fire: {
      x: 74,
      y: 50
    },
    reload: {
      x: 90,
      y: 42
    },
    knife: {
      x: 80,
      y: 38
    },
    interact: {
      x: 90,
      y: 26
    },
    extract: {
      x: 74,
      y: 26
    },
    grenade: {
      x: 62,
      y: 44
    },
    ability: {
      x: 54,
      y: 32
    },
    medkit: {
      x: 54,
      y: 50
    },
    smoke: {
      x: 64,
      y: 32
    },
    inventory: {
      x: 44,
      y: 62
    }
  },
  keyDefaults: {
    reload: 'r',
    interact: 'e',
    extract: 'f',
    grenade: 'g',
    knife: 'v',
    ability: 'shift',
    medkit: '1',
    smoke: '2',
    inventory: 'tab',
    pause: 'escape'
  },
  init: function init() {
    var q = new URLSearchParams(location.search).get('mobile');
    var coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    var small = Math.min(innerWidth, innerHeight) < 900;
    var touch = navigator.maxTouchPoints > 0;
    var force = q === '1';
    if (q === '0') return;
    if (!force && !((coarse || touch) && small)) return;
    this.active = true;
    document.body.classList.add('mobile-mode');
    this.build();
    this.load();
    this.bind();
    this.loop();
    Input.mouse.x = innerWidth / 2;
    Input.mouse.y = innerHeight / 2 - 120;
    var pauseText = document.querySelector('#raid-paused p');
    if (pauseText) pauseText.textContent = '点「继续行动」返回 · 数据不会保存，直到撤离成功。';
  },
  build: function build() {
    var w = document.createElement('div');
    w.id = 'mobile-controls';
    w.className = 'mobile-controls';
    w.innerHTML = "\n      <button class=\"m-top m-edit\" id=\"m-edit\" type=\"button\">\u6539\u952E\u4F4D</button>\n      <button class=\"m-top m-pause\" id=\"m-pause\" type=\"button\">\u6682\u505C</button>\n      <div class=\"m-hud\">\n        <div class=\"m-hud-row\">\n          <div class=\"m-hp\">\n            <span>HP</span>\n            <div class=\"m-bars\">\n              <i id=\"m-hp-fill\"></i>\n              <i id=\"m-armor-fill\" class=\"armor\"></i>\n            </div>\n            <b id=\"m-hp-text\">\u2014</b>\n          </div>\n          <div class=\"m-timer-wrap\">\n            <div id=\"m-timer\">05:00</div>\n            <div class=\"m-timerbar\"><i id=\"m-timer-fill\"></i></div>\n          </div>\n          <div class=\"m-ammo\" id=\"m-ammo\">\u2014 / \u2014</div>\n        </div>\n        <div class=\"m-hud-sub\">\n          <span id=\"m-map\" class=\"m-map\">\u2014</span>\n          <span id=\"m-loot\" class=\"m-loot\">\u25C70</span>\n          <span id=\"m-sync\" class=\"m-sync\">\u6E38\u5BA2</span>\n        </div>\n      </div>\n      <div class=\"m-joy\" data-mid=\"move\"><div class=\"m-knob\"></div><span>\u79FB\u52A8</span></div>\n      <div class=\"m-joy\" data-mid=\"aim\"><div class=\"m-knob\"></div><span>\u7784\u51C6</span></div>\n      <button class=\"m-btn m-fire\" data-mid=\"fire\" data-action=\"fire\" type=\"button\">\u5F00\u706B</button>\n      <button class=\"m-btn\" data-mid=\"reload\" data-action=\"reload\" type=\"button\">\u6362\u5F39</button>\n      <button class=\"m-btn\" data-mid=\"knife\" data-action=\"knife\" type=\"button\">\u5207\u5200</button>\n      <button class=\"m-btn\" data-mid=\"interact\" data-action=\"interact\" type=\"button\">\u641C\u522E</button>\n      <button class=\"m-btn\" data-mid=\"extract\" data-action=\"extract\" type=\"button\">\u64A4\u79BB</button>\n      <button class=\"m-btn\" data-mid=\"grenade\" data-action=\"grenade\" type=\"button\">\u624B\u96F7</button>\n      <button class=\"m-btn\" data-mid=\"ability\" data-action=\"ability\" type=\"button\">\u6280\u80FD</button>\n      <button class=\"m-btn\" data-mid=\"medkit\" data-action=\"medkit\" type=\"button\">\u533B\u7597</button>\n      <button class=\"m-btn\" data-mid=\"smoke\" data-action=\"smoke\" type=\"button\">\u70DF\u96FE</button>\n      <button class=\"m-btn\" data-mid=\"inventory\" data-action=\"inventory\" type=\"button\">\u80CC\u5305</button>\n      <div class=\"m-editbar\" id=\"m-editbar\">\n        <span>\u62D6\u52A8\u6309\u94AE\u8C03\u6574\u4F4D\u7F6E</span>\n        <button id=\"m-autofire\" type=\"button\">\u81EA\u52A8\u5F00\u706B\uFF1A\u5F00</button>\n        <button id=\"m-reset\" type=\"button\">\u91CD\u7F6E</button>\n        <button id=\"m-done\" type=\"button\">\u5B8C\u6210</button>\n      </div>\n      <div class=\"m-tip\" id=\"m-tip\">\u5DE6\u6447\u6746\u79FB\u52A8 \xB7 \u53F3\u6447\u6746\u7784\u51C6</div>";
    document.body.appendChild(w);
    this.container = w;
    this.$ = function (s) {
      return w.querySelector(s);
    };
    this.$$ = function (s) {
      return Array.from(w.querySelectorAll(s));
    };
    this.apply();
  },
  load: function load() {
    var saved = {};
    try {
      saved = JSON.parse(localStorage.getItem('three_grubs_mobile_layout_v1') || '{}');
    } catch (e) {}
    this.layout = {};
    for (var _i = 0, _Object$keys = Object.keys(this.defaults); _i < _Object$keys.length; _i++) {
      var k = _Object$keys[_i];
      var p = saved[k] || this.defaults[k];
      this.layout[k] = {
        x: Math.max(4, Math.min(96, Number(p.x) || this.defaults[k].x)),
        y: Math.max(4, Math.min(96, Number(p.y) || this.defaults[k].y))
      };
    }
    if (saved.autoFire === false) this.autoFire = false;
    this.apply();
  },
  save: function save() {
    localStorage.setItem('three_grubs_mobile_layout_v1', JSON.stringify(Object.assign({
      autoFire: this.autoFire
    }, this.layout)));
  },
  apply: function apply() {
    if (!this.container) return;
    for (var _i2 = 0, _Object$keys2 = Object.keys(this.defaults); _i2 < _Object$keys2.length; _i2++) {
      var mid = _Object$keys2[_i2];
      var el = this.container.querySelector("[data-mid=\"".concat(mid, "\"]"));
      var p = this.layout[mid];
      if (!el || !p) continue;
      el.style.left = p.x + '%';
      el.style.top = p.y + '%';
    }
    var af = this.$('#m-autofire');
    if (af) af.textContent = '自动开火：' + (this.autoFire ? '开' : '关');
  },
  bind: function bind() {
    var _this = this;
    this.bindStick(this.container.querySelector('[data-mid="move"]'), 'move');
    this.bindStick(this.container.querySelector('[data-mid="aim"]'), 'aim');
    this.$$('.m-btn').forEach(function (el) {
      var action = el.dataset.action;
      el.addEventListener('pointerdown', function (e) {
        if (_this.editing) return;
        e.preventDefault();
        e.stopPropagation();
        el.setPointerCapture(e.pointerId);
        el.classList.add('active');
        if (action === 'fire') _this.setFire(true);else _this.press(action, true);
      });
      var up = function up(e) {
        if (_this.editing) return;
        el.classList.remove('active');
        if (action === 'fire') _this.setFire(false);else _this.press(action, false);
      };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
    });
    var pause = this.$('#m-pause');
    pause.addEventListener('pointerdown', function (e) {
      if (_this.editing) return;
      e.preventDefault();
      _this.press('pause', true);
      setTimeout(function () {
        return _this.press('pause', false);
      }, 30);
    });
    this.$('#m-edit').addEventListener('click', function () {
      return _this.enterEdit();
    });
    this.$('#m-done').addEventListener('click', function () {
      return _this.exitEdit();
    });
    this.$('#m-reset').addEventListener('click', function () {
      for (var _i3 = 0, _Object$keys3 = Object.keys(_this.defaults); _i3 < _Object$keys3.length; _i3++) {
        var k = _Object$keys3[_i3];
        _this.layout[k] = Object.assign({}, _this.defaults[k]);
      }
      _this.apply();
      _this.save();
    });
    this.$('#m-autofire').addEventListener('click', function () {
      _this.autoFire = !_this.autoFire;
      _this.apply();
      if (_this.aimActive) _this.setFire(_this.autoFire);
      _this.save();
    });

    // 编辑模式：拖动任意控件
    this.$$('[data-mid]').forEach(function (el) {
      el.addEventListener('pointerdown', function (e) {
        if (!_this.editing) return;
        e.preventDefault();
        e.stopPropagation();
        var mid = el.dataset.mid;
        var start = Object.assign({}, _this.layout[mid]);
        var sx = e.clientX,
          sy = e.clientY;
        var move = function move(ev) {
          var x = Math.max(4, Math.min(96, start.x + (ev.clientX - sx) / innerWidth * 100));
          var y = Math.max(4, Math.min(96, start.y + (ev.clientY - sy) / innerHeight * 100));
          _this.layout[mid] = {
            x: x,
            y: y
          };
          el.style.left = x + '%';
          el.style.top = y + '%';
        };
        var _up = function up() {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', _up);
          _this.save();
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', _up, {
          once: true
        });
      });
    });
    window.addEventListener('contextmenu', function (e) {
      if (e.target.closest && e.target.closest('#mobile-controls')) e.preventDefault();
    });
  },
  bindStick: function bindStick(el, kind) {
    var _this2 = this;
    if (!el) return;
    var pid = null;
    var reset = function reset() {
      pid = null;
      el.classList.remove('active');
      var knob = el.querySelector('.m-knob');
      if (knob) knob.style.transform = 'translate(0,0)';
      if (kind === 'move') {
        Input.touchMove.x = 0;
        Input.touchMove.y = 0;
      } else {
        _this2.aimActive = false;
        if (!_this2.fireHeld) Input.mouse.down = false;
      }
    };
    el.addEventListener('pointerdown', function (e) {
      if (_this2.editing) return;
      e.preventDefault();
      e.stopPropagation();
      pid = e.pointerId;
      el.setPointerCapture(pid);
      el.classList.add('active');
      _this2.stickMove(el, kind, e);
    });
    el.addEventListener('pointermove', function (e) {
      if (pid !== e.pointerId) return;
      e.preventDefault();
      _this2.stickMove(el, kind, e);
    });
    el.addEventListener('pointerup', function (e) {
      if (pid === e.pointerId) reset();
    });
    el.addEventListener('pointercancel', function (e) {
      if (pid === e.pointerId) reset();
    });
  },
  stickMove: function stickMove(el, kind, e) {
    var r = el.getBoundingClientRect();
    var cx = r.left + r.width / 2,
      cy = r.top + r.height / 2;
    var rad = r.width * 0.36;
    var dx = e.clientX - cx,
      dy = e.clientY - cy;
    var len = Math.hypot(dx, dy);
    if (len > rad) {
      dx = dx / len * rad;
      dy = dy / len * rad;
    }
    var nx = dx / rad,
      ny = dy / rad;
    var knob = el.querySelector('.m-knob');
    if (knob) knob.style.transform = "translate(".concat(dx, "px,").concat(dy, "px)");
    var dead = 0.18;
    var ox = Math.abs(nx) < dead ? 0 : nx;
    var oy = Math.abs(ny) < dead ? 0 : ny;
    if (kind === 'move') {
      Input.touchMove.x = ox;
      Input.touchMove.y = oy;
    } else {
      if (ox || oy) {
        this.aimActive = true;
        var scale = Math.min(innerWidth, innerHeight) * 0.45;
        Input.mouse.x = innerWidth / 2 + ox * scale;
        Input.mouse.y = innerHeight / 2 + oy * scale;
        Input.mouse.down = this.autoFire || this.fireHeld;
      } else {
        this.aimActive = false;
        if (!this.fireHeld) Input.mouse.down = false;
      }
    }
  },
  setFire: function setFire(on) {
    this.fireHeld = !!on;
    if (on) {
      Input.mouse.down = true;
      Input.mouse.clicked = true;
    } else if (!this.aimActive) {
      Input.mouse.down = false;
    }
  },
  press: function press(action, on) {
    if (action === 'fire') return this.setFire(on);
    if (action === 'pause') {
      var _k = this.keyDefaults.pause;
      if (on) {
        Input.pressed[_k] = true;
        Input.keys[_k] = true;
      } else Input.keys[_k] = false;
      return;
    }
    var k = Game.save && Game.save.keys && Game.save.keys[action] || this.keyDefaults[action];
    if (!k) return;
    if (on) {
      if (!Input.keys[k]) Input.pressed[k] = true;
      Input.keys[k] = true;
    } else {
      Input.keys[k] = false;
    }
  },
  enterEdit: function enterEdit() {
    this.editing = true;
    document.body.classList.add('mobile-edit');
    this.container.classList.add('editing');
    this.wasPaused = !!(Game.g && Game.g.paused);
    if (Game.g) Game.g.paused = true;
    this.$('#m-editbar').classList.add('show');
    this.showTip('拖动任意按钮/摇杆调整位置');
  },
  exitEdit: function exitEdit() {
    this.editing = false;
    document.body.classList.remove('mobile-edit');
    this.container.classList.remove('editing');
    this.$('#m-editbar').classList.remove('show');
    this.save();
    if (Game.g) Game.g.paused = this.wasPaused;
  },
  showTip: function showTip(text) {
    var tip = this.$('#m-tip');
    if (!tip) return;
    tip.textContent = text;
    tip.classList.add('show');
    clearTimeout(this._toastT);
    this._toastT = setTimeout(function () {
      return tip.classList.remove('show');
    }, 2200);
  },
  loop: function loop() {
    var _this3 = this;
    var lastStatus = 0;
    var _tick = function tick() {
      requestAnimationFrame(_tick);
      if (!_this3.container) return;
      var overlayOpen = !!document.querySelector('.inventory-overlay.show, .raid-paused-overlay.show, #modal.show');
      var show = (Game.state === 'raid' || _this3.editing) && !overlayOpen;
      _this3.container.classList.toggle('show', show);
      _this3.container.classList.toggle('hidden', overlayOpen);
      if (!show && _this3.editing) _this3.exitEdit();
      var now = performance.now();
      if (show && now - lastStatus > 200) {
        lastStatus = now;
        var q = function q(s) {
          return document.querySelector(s);
        };
        var hpFill = q('#hud-hp'),
          armorFill = q('#hud-armor'),
          hpText = q('#hud-hp-text');
        var timer = q('#hud-timer'),
          timerBar = q('#hud-timer-bar');
        var mag = q('#hud-mag'),
          reserve = q('#hud-reserve'),
          loot = q('#hud-loot');
        var map = q('#hud-map');
        var set = function set(id, v) {
          var e = _this3.$(id);
          if (e) e.textContent = v;
        };
        if (hpFill) {
          var e = _this3.$('#m-hp-fill');
          if (e) e.style.width = hpFill.style.width || '0%';
        }
        if (armorFill) {
          var _e = _this3.$('#m-armor-fill');
          if (_e) _e.style.width = armorFill.style.width || '0%';
        }
        if (hpText) set('#m-hp-text', hpText.textContent);
        if (timer) set('#m-timer', timer.textContent);
        if (timerBar) {
          var _e2 = _this3.$('#m-timer-fill');
          if (_e2) _e2.style.width = timerBar.style.width || '0%';
        }
        if (mag && reserve) set('#m-ammo', mag.textContent + ' / ' + reserve.textContent);
        if (loot) set('#m-loot', loot.textContent);
        if (map) set('#m-map', map.textContent || '—');
        var sync = _this3.$('#m-sync');
        if (sync) {
          if (window.Auth && Auth.user) {
            sync.textContent = Cloud.isCloud ? '云同步' : '本地账号';
            sync.className = 'm-sync ' + (Cloud.isCloud ? 'online' : 'local');
          } else {
            sync.textContent = '游客';
            sync.className = 'm-sync guest';
          }
        }
      }
    };
    requestAnimationFrame(_tick);
  }
};
window.MobileControls = MobileControls;