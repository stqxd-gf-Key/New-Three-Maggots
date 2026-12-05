/* =========================================================
   util.js — 数学 / 随机 / 输入 / 存储 / DOM 小工具
   ========================================================= */
'use strict';

function _classCallCheck(a, n) { if (!(a instanceof n)) throw new TypeError("Cannot call a class as a function"); }
function _defineProperties(r, t) { for (var o = 0; o < t.length; o++) { var i = t[o]; i.enumerable = i.enumerable || !1, i.configurable = !0, "value" in i && (i.writable = !0), Object.defineProperty(r, _toPropertyKey(i.key), i); } }
function _createClass(e, r, t) { return r && _defineProperties(e.prototype, r), t && _defineProperties(e, t), Object.defineProperty(e, "prototype", { writable: !1 }), e; }
function _toPropertyKey(r) { var o = _toPrimitive(r, "string"); return "symbol" == _typeof(o) ? o : o + ""; }
function _toPrimitive(t, e) { if ("object" != _typeof(t) || !t) return t; var r; if ("undefined" != typeof Symbol && void 0 !== (r = t[Symbol.toPrimitive])) { var i = r.call(t, e || "default"); if ("object" != _typeof(i)) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === e ? String : Number)(t); }
function _createForOfIteratorHelper(e, t) { var _n = "undefined" != typeof Symbol && e[Symbol.iterator] || e["@@iterator"]; if (!_n) { if (Array.isArray(e) || (_n = _unsupportedIterableToArray(e)) || t && e && "number" == typeof e.length) { _n && (e = _n); var o = 0, F = function F() {}; return { s: F, n: function n() { return o >= e.length ? { done: !0 } : { done: !1, value: e[o++] }; }, e: function e(r) { throw r; }, f: F }; } throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); } var a, u, i = !0; return { s: function s() { _n = _n.call(e); }, n: function n() { i = !0; var r = _n.next(); return r.done ? { done: !0 } : { value: r.value, done: i = !1 }; }, e: function e(r) { a = !0, u = r; }, f: function f() { try { i || null == _n.return || _n.return(); } finally { if (a) throw u; } } }; }
function _unsupportedIterableToArray(t, e) { if (t) { if ("string" == typeof t) return _arrayLikeToArray(t, e); var o = {}.toString.call(t).slice(8, -1); return "Object" === o && t.constructor && (o = t.constructor.name), "Map" === o || "Set" === o ? Array.from(t) : "Arguments" === o || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(o) ? _arrayLikeToArray(t, e) : void 0; } }
function _arrayLikeToArray(r, a) { (null == a || a > r.length) && (a = r.length); for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e]; return n; }
function _typeof(o) { "@babel/helpers - typeof"; return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function (o) { return typeof o; } : function (o) { return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o; }, _typeof(o); }
var TAU = Math.PI * 2;
var clamp = function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
};
var lerp = function lerp(a, b, t) {
  return a + (b - a) * t;
};
var mix = lerp;
var invLerp = function invLerp(a, b, v) {
  return (v - a) / (b - a || 1);
};
var dist2 = function dist2(x1, y1, x2, y2) {
  var dx = x2 - x1,
    dy = y2 - y1;
  return dx * dx + dy * dy;
};
var dist = function dist(x1, y1, x2, y2) {
  return Math.sqrt(dist2(x1, y1, x2, y2));
};
var angleTo = function angleTo(x1, y1, x2, y2) {
  return Math.atan2(y2 - y1, x2 - x1);
};
var angleDiff = function angleDiff(a, b) {
  var d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
};
var approach = function approach(cur, target, step) {
  return cur < target ? Math.min(cur + step, target) : Math.max(cur - step, target);
};
var easeOutCubic = function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
};
var easeOutQuad = function easeOutQuad(t) {
  return 1 - (1 - t) * (1 - t);
};
var easeInOutQuad = function easeInOutQuad(t) {
  return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
};
var smoothstep = function smoothstep(a, b, x) {
  var t = clamp((x - a) / (b - a || 1), 0, 1);
  return t * t * (3 - 2 * t);
};
var pick = function pick(arr) {
  return arr[Math.random() * arr.length | 0];
};
var chance = function chance(p) {
  return Math.random() < p;
};
var rnd = function rnd() {
  var a = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : 0;
  var b = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : 1;
  return a + Math.random() * (b - a);
};
var rndInt = function rndInt(a, b) {
  return Math.floor(a + Math.random() * (b - a + 1));
};
var rndSign = function rndSign() {
  return Math.random() < .5 ? -1 : 1;
};

/** 可复现随机数（mulberry32），用于地图生成 */
function RNG(seed) {
  var a = seed >>> 0 || 1;
  var f = function f() {
    a |= 0;
    a = a + 0x6D2B79F5 | 0;
    var t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  f.range = function (a2, b) {
    return a2 + f() * (b - a2);
  };
  f.int = function (a2, b) {
    return Math.floor(a2 + f() * (b - a2 + 1));
  };
  f.pick = function (arr) {
    return arr[Math.floor(f() * arr.length)];
  };
  f.chance = function (p) {
    return f() < p;
  };
  return f;
}

/** 字符串哈希（稳定） */
function hashStr(s) {
  var h = 2166136261;
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}
/** 二维整数哈希 -> [0,1) */
function hash2(x, y) {
  var salt = arguments.length > 2 && arguments[2] !== undefined ? arguments[2] : 0;
  var h = x * 374761393 + y * 668265263 + salt * 2147483647 | 0;
  h = h ^ h >>> 13 | 0;
  h = Math.imul(h, 1274126177) | 0;
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
}
/** 平滑值噪声 */
function noise2(x, y) {
  var salt = arguments.length > 2 && arguments[2] !== undefined ? arguments[2] : 0;
  var xi = Math.floor(x),
    yi = Math.floor(y);
  var xf = x - xi,
    yf = y - yi;
  var u = xf * xf * (3 - 2 * xf),
    v = yf * yf * (3 - 2 * yf);
  var a = hash2(xi, yi, salt),
    b = hash2(xi + 1, yi, salt);
  var c = hash2(xi, yi + 1, salt),
    d = hash2(xi + 1, yi + 1, salt);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}

/** 数字格式化：1234567 -> 1,234,567 */
function fmt(n) {
  n = Math.round(n);
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
/** 紧凑数字 12.3k */
function fmtK(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
  if (n >= 1e4) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'k';
  return fmt(n);
}

/** 虫币格式：10 万起 K，100 万起 M，10 亿起 B（内部数值不变，仅显示） */
function fmtMoney(n) {
  n = Number(n) || 0;
  var abs = Math.abs(n);
  var cut = function cut(div, suffix, digits) {
    var p = Math.pow(10, digits || 2);
    var v = Math.floor(abs / div * p) / p;
    var s = v.toFixed(digits || 2).replace(/\.?0+$/, '') || '0';
    return (n < 0 ? '-' : '') + s + suffix;
  };
  if (abs >= 1e9) return cut(1e9, 'B', 3);
  if (abs >= 1e6) return cut(1e6, 'M', 2);
  if (abs >= 1e5) return cut(1e3, 'K', 2);
  return fmt(n);
}
function fmtTime(sec) {
  sec = Math.max(0, Math.ceil(sec));
  var m = Math.floor(sec / 60),
    s = sec % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}
function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[c];
  });
}
var $ = function $(s) {
  return document.querySelector(s);
};
var $$ = function $$(s) {
  return Array.from(document.querySelectorAll(s));
};
function el(tag, cls, html) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}
function setText(sel, txt) {
  var e = typeof sel === 'string' ? $(sel) : sel;
  if (e && e.textContent !== String(txt)) e.textContent = txt;
}
function show(sel) {
  var on = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : true;
  var e = typeof sel === 'string' ? $(sel) : sel;
  if (e) e.classList.toggle('show', on);
}
function poll(cond, fn) {
  var timeout = arguments.length > 2 && arguments[2] !== undefined ? arguments[2] : 3000;
} /* 简易等待 */

/* ------------------------- 存储 ------------------------- */
var SAVE_KEY = 'three_grubs_save_v1';
var SAVE_MAGIC = 'GRUB2:';
var SAVE_XOR = 'ThreeGrubs|2026|local';
function xorBytes(bytes, key) {
  var k = new TextEncoder().encode(key);
  for (var i = 0; i < bytes.length; i++) bytes[i] ^= k[i % k.length];
  return bytes;
}
function bytesToB64(bytes) {
  var s = '';
  for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}
function b64ToBytes(str) {
  var s = atob(str);
  var out = new Uint8Array(s.length);
  for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
var Store = {
  load: function load() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      if (raw.startsWith(SAVE_MAGIC)) {
        var bytes = b64ToBytes(raw.slice(SAVE_MAGIC.length));
        xorBytes(bytes, SAVE_XOR);
        return JSON.parse(new TextDecoder().decode(bytes));
      }
      // 旧明文存档：读取后，下次保存会自动转成密文
      return JSON.parse(raw);
    } catch (e) {
      console.warn('存档读取失败', e);
      return null;
    }
  },
  save: function save(data) {
    try {
      var bytes = new TextEncoder().encode(JSON.stringify(data));
      xorBytes(bytes, SAVE_XOR);
      localStorage.setItem(SAVE_KEY, SAVE_MAGIC + bytesToB64(bytes));
      return true;
    } catch (e) {
      console.warn('存档写入失败', e);
      return false;
    }
  },
  clear: function clear() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch (e) {}
  },
  /* -------- 按账号隔离的档案库 --------
     key: 'local'（未登录）或 'acct:账号名小写'
     每个账号各存一份，切换账号不会互相顶掉/继承 */
  ARCHIVE_KEY: 'three_grubs_archive_v1',
  archiveLoad: function archiveLoad() {
    try {
      var raw = localStorage.getItem(this.ARCHIVE_KEY);
      if (!raw) return {};
      var o = JSON.parse(raw);
      return o && _typeof(o) === 'object' ? o : {};
    } catch (e) {
      return {};
    }
  },
  archiveSave: function archiveSave(map) {
    try {
      localStorage.setItem(this.ARCHIVE_KEY, JSON.stringify(map));
      return true;
    } catch (e) {
      console.warn('档案库写入失败', e);
      return false;
    }
  },
  archiveGet: function archiveGet(key) {
    var a = this.archiveLoad();
    return a[key] ? a[key].data || null : null;
  },
  archivePut: function archivePut(key, data) {
    var a = this.archiveLoad();
    a[key] = {
      data: data,
      at: Date.now()
    };
    // 只留最近 8 份，防止无限膨胀
    var keys = Object.keys(a).sort(function (x, y) {
      return (a[y].at || 0) - (a[x].at || 0);
    });
    var _iterator = _createForOfIteratorHelper(keys.slice(8)),
      _step;
    try {
      for (_iterator.s(); !(_step = _iterator.n()).done;) {
        var k = _step.value;
        delete a[k];
      }
    } catch (err) {
      _iterator.e(err);
    } finally {
      _iterator.f();
    }
    return this.archiveSave(a);
  },
  /** 当前主存档的主人是哪把钥匙 */currentOwner: function currentOwner(data) {
    return data && data.owner || 'local';
  }
};

/* ------------------------- 输入 ------------------------- */
var Input = {
  keys: Object.create(null),
  pressed: Object.create(null),
  mouse: {
    x: 0,
    y: 0,
    wx: 0,
    wy: 0,
    down: false,
    rdown: false,
    clicked: false
  },
  touchMove: {
    x: 0,
    y: 0
  },
  wheel: 0,
  init: function init(canvas) {
    var _this = this;
    window.addEventListener('keydown', function (e) {
      var k = e.key.toLowerCase();
      if (!_this.keys[k]) _this.pressed[k] = true;
      _this.keys[k] = true;
      if (['tab', ' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    });
    window.addEventListener('keyup', function (e) {
      var k = e.key.toLowerCase();
      _this.keys[k] = false;
    });
    window.addEventListener('blur', function () {
      _this.keys = Object.create(null);
      _this.mouse.down = false;
      _this.touchMove.x = 0;
      _this.touchMove.y = 0;
    });
    window.addEventListener('mousemove', function (e) {
      _this.mouse.x = e.clientX;
      _this.mouse.y = e.clientY;
    });
    window.addEventListener('mousedown', function (e) {
      if (e.button === 0) {
        _this.mouse.down = true;
        _this.mouse.clicked = true;
      }
      if (e.button === 2) _this.mouse.rdown = true;
    });
    window.addEventListener('mouseup', function (e) {
      if (e.button === 0) _this.mouse.down = false;
      if (e.button === 2) _this.mouse.rdown = false;
    });
    window.addEventListener('contextmenu', function (e) {
      return e.preventDefault();
    });
    window.addEventListener('wheel', function (e) {
      _this.wheel += Math.sign(e.deltaY);
    }, {
      passive: true
    });
  },
  key: function key(k) {
    return !!this.keys[k];
  },
  hit: function hit(k) {
    return !!this.pressed[k];
  },
  endFrame: function endFrame() {
    this.pressed = Object.create(null);
    this.mouse.clicked = false;
    this.wheel = 0;
  },
  pressedKeys: function pressedKeys() {
    return Object.keys(this.pressed);
  }
};

/* ------------------------- 粒子系统 ------------------------- */
var Particles = /*#__PURE__*/function () {
  function Particles() {
    var max = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : 1400;
    _classCallCheck(this, Particles);
    this.max = max;
    this.list = [];
  }
  return _createClass(Particles, [{
    key: "spawn",
    value: function spawn(o) {
      if (this.list.length >= this.max) this.list.shift();
      this.list.push(Object.assign({
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0.5,
        maxLife: 0.5,
        size: 2,
        color: '#fff',
        drag: 0.94,
        grav: 0,
        glow: false,
        shrink: true,
        rot: 0,
        vr: 0,
        kind: 'dot',
        alpha: 1
      }, o));
    }
  }, {
    key: "burst",
    value: function burst(x, y, n) {
      var opt = arguments.length > 3 && arguments[3] !== undefined ? arguments[3] : {};
      for (var i = 0; i < n; i++) {
        var a = opt.angle != null ? opt.angle + rnd(-(opt.spread || TAU / 2), opt.spread || TAU / 2) : rnd(0, TAU);
        var sp = rnd(opt.speedMin || 20, opt.speedMax || 160);
        this.spawn(Object.assign({}, opt, {
          x: x + rnd(-(opt.jitter || 0), opt.jitter || 0),
          y: y + rnd(-(opt.jitter || 0), opt.jitter || 0),
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: rnd(opt.lifeMin || .2, opt.lifeMax || .6)
        }));
      }
    }
  }, {
    key: "update",
    value: function update(dt) {
      var L = this.list;
      for (var i = L.length - 1; i >= 0; i--) {
        var p = L[i];
        p.life -= dt;
        if (p.life <= 0) {
          L.splice(i, 1);
          continue;
        }
        p.vx *= p.drag;
        p.vy *= p.drag;
        p.vy += p.grav * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
      }
    }
  }, {
    key: "draw",
    value: function draw(ctx) {
      var _iterator2 = _createForOfIteratorHelper(this.list),
        _step2;
      try {
        for (_iterator2.s(); !(_step2 = _iterator2.n()).done;) {
          var p = _step2.value;
          var t = clamp(p.life / p.maxLife, 0, 1);
          var a = t * (p.alpha != null ? p.alpha : 1);
          if (a <= 0.01) continue;
          var s = (p.shrink ? t : 1) * p.size;
          if (p.kind === 'spark' || p.kind === 'streak') {
            ctx.globalAlpha = a;
            ctx.fillStyle = p.color;
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(Math.atan2(p.vy, p.vx));
            ctx.fillRect(-s * 2, -s * .35, s * 3, s * .7);
            ctx.restore();
          } else if (p.kind === 'ring') {
            ctx.globalAlpha = a;
            ctx.strokeStyle = p.color;
            ctx.lineWidth = Math.max(.7, s * .4);
            ctx.beginPath();
            ctx.arc(p.x, p.y, s * 4 * (1 - t) + 2, 0, TAU);
            ctx.stroke();
          } else {
            // 光晕：用两层半透明圆代替昂贵的 shadowBlur
            if (p.glow && s > 1.4) {
              ctx.globalAlpha = a * .22;
              ctx.fillStyle = p.color;
              ctx.beginPath();
              ctx.arc(p.x, p.y, s * 2.6, 0, TAU);
              ctx.fill();
            }
            ctx.globalAlpha = a;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, Math.max(.4, s), 0, TAU);
            ctx.fill();
          }
        }
      } catch (err) {
        _iterator2.e(err);
      } finally {
        _iterator2.f();
      }
      ctx.globalAlpha = 1;
    }
  }]);
}();
/* ------------------------- 页面震动 ------------------------- */
var Shake = {
  t: 0,
  mag: 0,
  x: 0,
  y: 0,
  add: function add(mag) {
    var time = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : .25;
    this.mag = Math.max(this.mag, mag);
    this.t = Math.max(this.t, time);
  },
  update: function update(dt) {
    if (this.t > 0) {
      this.t -= dt;
      var k = this.mag * Math.max(0, this.t) * 2;
      this.x = rnd(-k, k);
      this.y = rnd(-k, k);
      if (this.t <= 0) {
        this.mag = 0;
        this.x = this.y = 0;
      }
    }
  }
};

/* ------------------------- 摄像机 ------------------------- */
var Camera = /*#__PURE__*/function () {
  function Camera() {
    _classCallCheck(this, Camera);
    this.x = 0;
    this.y = 0;
    this.w = 1280;
    this.h = 720;
    this.zoom = 1;
    this.targetZoom = 1;
    this.shakeX = 0;
    this.shakeY = 0;
    this.dead = 0;
  }
  return _createClass(Camera, [{
    key: "follow",
    value: function follow(tx, ty, dt) {
      var smooth = arguments.length > 3 && arguments[3] !== undefined ? arguments[3] : 9;
      var k = 1 - Math.exp(-smooth * dt);
      this.x = lerp(this.x, tx, k);
      this.y = lerp(this.y, ty, k);
    }
  }, {
    key: "apply",
    value: function apply(ctx) {
      ctx.translate(Math.round(this.w / 2 - this.x * this.zoom), Math.round(this.h / 2 - this.y * this.zoom));
      ctx.scale(this.zoom, this.zoom);
    }
  }, {
    key: "screenToWorld",
    value: function screenToWorld(sx, sy) {
      return {
        x: (sx - this.w / 2) / this.zoom + this.x,
        y: (sy - this.h / 2) / this.zoom + this.y
      };
    }
  }, {
    key: "worldToScreen",
    value: function worldToScreen(wx, wy) {
      return {
        x: (wx - this.x) * this.zoom + this.w / 2,
        y: (wy - this.y) * this.zoom + this.h / 2
      };
    }
  }, {
    key: "visible",
    value: function visible(wx, wy) {
      var r = arguments.length > 2 && arguments[2] !== undefined ? arguments[2] : 0;
      var s = this.worldToScreen(wx, wy);
      return s.x > -r - 60 && s.x < this.w + r + 60 && s.y > -r - 60 && s.y < this.h + r + 60;
    }
  }]);
}();
/* ------------------------- 环形缓冲事件日志 ------------------------- */
var Ring = /*#__PURE__*/function () {
  function Ring() {
    var n = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : 80;
    _classCallCheck(this, Ring);
    this.n = n;
    this.a = [];
  }
  return _createClass(Ring, [{
    key: "push",
    value: function push(v) {
      this.a.push(v);
      if (this.a.length > this.n) this.a.shift();
    }
  }]);
}();
/* ------------------------- 简单缓动相机辅助 ------------------------- */
function dampAngle(cur, target, lambda, dt) {
  return cur + angleDiff(cur, target) * (1 - Math.exp(-lambda * dt));
}