/* =========================================================
   兼容层 —— 让老浏览器（Windows 7 的 IE11 / 旧内核）也能跑
   ---------------------------------------------------------
   Win7 上能用的浏览器大致三类：
     · IE11          —— 不支持 fetch / Promise / TextEncoder / crypto.subtle / 箭头函数
     · 旧 Chrome/Firefox —— 有 fetch 但可能缺 TextEncoder、Object.fromEntries
     · 360/QQ 极速内核  —— 多半是 Chrome 63 左右，基本够用

   注意：可选链（问号加点）和空值合并（双问号）属于**语法**，polyfill 补不了，
   那部分已经直接改写成 ES5 写法了（见 entity.js / ui.js / mod-ui.js）。
   本文件只补运行时 API，不改语法。
   ========================================================= */
(function (global) {
  'use strict';

  /* ---------- TextEncoder / TextDecoder ---------- */
  // IE11 和部分老 WebKit 完全没有 TextEncoder，而存档加密和密码哈希都要用
  if (typeof global.TextEncoder === 'undefined') {
    global.TextEncoder = function TextEncoder() {};
    global.TextEncoder.prototype.encode = function (str) {
      str = String(str == null ? '' : str);
      var arr = [],
        i,
        c,
        c2,
        c3;
      for (i = 0; i < str.length; i++) {
        c = str.charCodeAt(i);
        if (c < 0x80) {
          arr.push(c);
        } else if (c < 0x800) {
          arr.push(0xc0 | c >> 6, 0x80 | c & 0x3f);
        } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
          // 代理对：合成完整码点再编码
          c2 = str.charCodeAt(i + 1);
          if (c2 >= 0xdc00 && c2 <= 0xdfff) {
            c3 = 0x10000 + (c - 0xd800 << 10) + (c2 - 0xdc00);
            arr.push(0xf0 | c3 >> 18, 0x80 | c3 >> 12 & 0x3f, 0x80 | c3 >> 6 & 0x3f, 0x80 | c3 & 0x3f);
            i++;
          } else {
            arr.push(0xef, 0xbf, 0xbd); // 孤立代理替换为 U+FFFD
          }
        } else if (c >= 0xd800 && c <= 0xdfff) {
          arr.push(0xef, 0xbf, 0xbd);
        } else {
          arr.push(0xe0 | c >> 12, 0x80 | c >> 6 & 0x3f, 0x80 | c & 0x3f);
        }
      }
      return new Uint8Array(arr);
    };
    global.TextEncoder.prototype.encoding = 'utf-8';
  }

  /* ---------- Array.from ---------- */
  // NodeList 在 IE11 里没有 forEach，这里一并保证可遍历成真数组
  var nativeFrom = Array.from;
  if (typeof nativeFrom !== 'function') {
    Array.from = function (src, mapFn, thisArg) {
      if (src == null) throw new TypeError('Array.from: 参数为空');
      var out = [],
        i,
        len,
        v;
      if (typeof src.length === 'number') {
        len = src.length;
        for (i = 0; i < len; i++) {
          v = src[i];
          out.push(mapFn ? mapFn.call(thisArg, v, i) : v);
        }
      } else if (typeof src[Symbol.iterator] === 'function' && typeof Symbol !== 'undefined') {
        var it = src[Symbol.iterator](),
          step;
        i = 0;
        while (!(step = it.next()).done) out.push(mapFn ? mapFn.call(thisArg, step.value, i++) : step.value);
      }
      return out;
    };
  }

  /* ---------- String.prototype.includes / startsWith / endsWith ---------- */
  if (!String.prototype.includes) {
    String.prototype.includes = function (search, start) {
      if (typeof start !== 'number') start = 0;
      if (start + search.length > this.length) return false;
      return this.indexOf(search, start) !== -1;
    };
  }
  if (!String.prototype.startsWith) {
    String.prototype.startsWith = function (s, pos) {
      return this.substr(pos || 0, s.length) === s;
    };
  }
  if (!String.prototype.endsWith) {
    String.prototype.endsWith = function (s, len) {
      if (len === undefined || len > this.length) len = this.length;
      return this.substring(len - s.length, len) === s;
    };
  }
  if (!String.prototype.padStart) {
    String.prototype.padStart = function (len, pad) {
      var s = String(this);
      pad = pad === undefined ? ' ' : String(pad);
      if (s.length >= len || !pad) return s;
      var fill = '';
      while (fill.length < len - s.length) fill += pad;
      return fill.slice(0, len - s.length) + s;
    };
  }
  if (!String.prototype.trim) {
    String.prototype.trim = function () {
      return this.replace(/^[\s\uFEFF\xA0]+|[\s\uFEFF\xA0]+$/g, '');
    };
  }

  /* ---------- Array.prototype.includes ---------- */
  if (!Array.prototype.includes) {
    Array.prototype.includes = function (v, from) {
      for (var i = from || 0; i < this.length; i++) if (this[i] === v || v !== v && this[i] !== this[i]) return true;
      return false;
    };
  }

  /* ---------- Object.entries / Object.values / Object.fromEntries ---------- */
  // IE11 一个都没有，而这些在仓库、装备、改枪台里到处都是
  if (!Object.entries) {
    Object.entries = function (o) {
      var out = [];
      if (o == null) throw new TypeError('Object.entries: 参数为空');
      for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) out.push([k, o[k]]);
      return out;
    };
  }
  if (!Object.values) {
    Object.values = function (o) {
      var out = [];
      if (o == null) throw new TypeError('Object.values: 参数为空');
      for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) out.push(o[k]);
      return out;
    };
  }
  if (!Object.fromEntries) {
    Object.fromEntries = function (it) {
      var o = {};
      var arr = typeof it.length === 'number' ? it : Array.from(it || []);
      for (var i = 0; i < arr.length; i++) o[arr[i][0]] = arr[i][1];
      return o;
    };
  }
  if (!Object.assign) {
    Object.assign = function (t) {
      for (var i = 1; i < arguments.length; i++) {
        var s = arguments[i];
        if (!s) continue;
        for (var k in s) if (Object.prototype.hasOwnProperty.call(s, k)) t[k] = s[k];
      }
      return t;
    };
  }

  /* ---------- Promise ---------- */
  // 极简实现：够应付 fetch/async 链的 then/catch；不做完整微任务调度
  if (typeof global.Promise === 'undefined') {
    var PENDING = 0,
      FULFILLED = 1,
      REJECTED = 2;
    function _Promise(fn) {
      var self = this;
      self._s = PENDING;
      self._v = undefined;
      self._q = [];
      function settle(s, v) {
        if (self._s !== PENDING) return;
        self._s = s;
        self._v = v;
        setTimeout(function () {
          self._drain();
        }, 0);
      }
      function res(v) {
        if (v && typeof v.then === 'function') {
          v.then(res, rej);
          return;
        }
        settle(FULFILLED, v);
      }
      function rej(e) {
        settle(REJECTED, e);
      }
      try {
        fn(res, rej);
      } catch (e) {
        rej(e);
      }
    }
    _Promise.prototype._drain = function () {
      var q = this._q;
      this._q = [];
      for (var i = 0; i < q.length; i++) q[i]();
    };
    _Promise.prototype.then = function (onOk, onErr) {
      var self = this;
      return new _Promise(function (res, rej) {
        function run() {
          try {
            if (self._s === FULFILLED) {
              res(typeof onOk === 'function' ? onOk(self._v) : self._v);
            } else {
              if (typeof onErr === 'function') res(onErr(self._v));else rej(self._v);
            }
          } catch (e) {
            rej(e);
          }
        }
        if (self._s === PENDING) self._q.push(run);else setTimeout(run, 0);
      });
    };
    _Promise.prototype['catch'] = function (f) {
      return this.then(null, f);
    };
    _Promise.resolve = function (v) {
      return v instanceof _Promise ? v : new _Promise(function (r) {
        r(v);
      });
    };
    _Promise.reject = function (e) {
      return new _Promise(function (_, r) {
        r(e);
      });
    };
    _Promise.all = function (list) {
      return new _Promise(function (res, rej) {
        var arr = Array.from(list || []),
          out = [],
          left = arr.length;
        if (!left) return res([]);
        for (var i = 0; i < arr.length; i++) (function (i) {
          _Promise.resolve(arr[i]).then(function (v) {
            out[i] = v;
            if (--left === 0) res(out);
          }, rej);
        })(i);
      });
    };
    global.Promise = _Promise;
  }

  /* ---------- fetch（基于 XMLHttpRequest） ---------- */
  // IE11 完全没有 fetch，没有它连不上 Supabase，也就无法登录 / 同步
  if (typeof global.fetch === 'undefined' && typeof global.XMLHttpRequest !== 'undefined') {
    global.fetch = function (url, opts) {
      opts = opts || {};
      return new global.Promise(function (resolve, reject) {
        var xhr = new global.XMLHttpRequest();
        var method = (opts.method || 'GET').toUpperCase();
        try {
          xhr.open(method, url, true);
        } catch (e) {
          return reject(e);
        }
        // 请求头
        if (opts.headers) {
          if (typeof opts.headers.forEach === 'function' && !(opts.headers instanceof global.Array)) {
            opts.headers.forEach(function (v, k) {
              xhr.setRequestHeader(k, v);
            });
          } else {
            for (var k in opts.headers) {
              if (Object.prototype.hasOwnProperty.call(opts.headers, k)) xhr.setRequestHeader(k, opts.headers[k]);
            }
          }
        }
        xhr.onreadystatechange = function () {
          if (xhr.readyState !== 4) return;
          var headers = {
            get: function get(n) {
              return xhr.getResponseHeader(n);
            }
          };
          var body = xhr.responseText;
          resolve({
            ok: xhr.status >= 200 && xhr.status < 300,
            status: xhr.status,
            statusText: xhr.statusText,
            headers: headers,
            url: url,
            text: function text() {
              return global.Promise.resolve(body);
            },
            json: function json() {
              return new global.Promise(function (res, rej) {
                try {
                  res(JSON.parse(body));
                } catch (e) {
                  rej(e);
                }
              });
            }
          });
        };
        xhr.onerror = function () {
          reject(new Error('网络错误：' + url));
        };
        xhr.ontimeout = function () {
          reject(new Error('请求超时：' + url));
        };
        if (opts.timeout) xhr.timeout = opts.timeout;
        try {
          xhr.send(opts.body == null ? null : opts.body);
        } catch (e) {
          reject(e);
        }
      });
    };
  }

  /* ---------- NodeList.forEach / matches ---------- */
  if (typeof global.NodeList !== 'undefined' && global.NodeList.prototype && !global.NodeList.prototype.forEach) {
    global.NodeList.prototype.forEach = Array.prototype.forEach;
  }
  if (typeof global.Element !== 'undefined' && global.Element.prototype && !global.Element.prototype.matches) {
    global.Element.prototype.matches = global.Element.prototype.msMatchesSelector || global.Element.prototype.webkitMatchesSelector;
  }
  if (typeof global.Element !== 'undefined' && global.Element.prototype && !global.Element.prototype.closest) {
    global.Element.prototype.closest = function (sel) {
      var el = this;
      while (el && el.nodeType === 1) {
        if (el.matches && el.matches(sel)) return el;
        el = el.parentElement || el.parentNode;
      }
      return null;
    };
  }

  /* ---------- 其余零散 API ---------- */
  if (!global.requestAnimationFrame) {
    global.requestAnimationFrame = function (cb) {
      return setTimeout(function () {
        cb(Date.now ? Date.now() : new Date().getTime());
      }, 1000 / 60);
    };
    global.cancelAnimationFrame = function (id) {
      clearTimeout(id);
    };
  }
  if (!global.Set) {
    global.Set = function () {
      this._h = {};
    };
    global.Set.prototype.add = function (v) {
      this._h['$' + v] = v;
      return this;
    };
    global.Set.prototype.has = function (v) {
      return this._h.hasOwnProperty('$' + v);
    };
    global.Set.prototype['delete'] = function (v) {
      delete this._h['$' + v];
      return true;
    };
    global.Set.prototype.forEach = function (fn, thisArg) {
      for (var k in this._h) if (this._h.hasOwnProperty(k)) fn.call(thisArg, this._h[k], this._h[k], this);
    };
    global.Set.prototype.clear = function () {
      this._h = {};
    };
  }
  if (typeof global.performance === 'undefined') {
    global.performance = {};
  }
  if (typeof global.performance.now !== 'function') {
    var _t0 = new Date().getTime();
    global.performance.now = function () {
      return new Date().getTime() - _t0;
    };
  }
  // IE11 的 console 只在开发者工具打开时存在，直接调用会报错
  if (typeof global.console === 'undefined') {
    global.console = {
      log: function log() {},
      warn: function warn() {},
      error: function error() {},
      info: function info() {}
    };
  }

  /* ---------- Pointer Events → Mouse/Touch 事件桥接 ---------- */
  // IE11 和 Chrome<55 都没有 pointerdown/pointermove/pointerup，
  // 而背包拖拽、手机摇杆全靠它们。这里把鼠标/触摸事件重新包装成指针事件。
  if (typeof global.PointerEvent === 'undefined' && global.addEventListener && typeof global.Event === 'function') {
    var POINTER_MAP = {
      pointerdown: 'down',
      pointermove: 'move',
      pointerup: 'up',
      pointercancel: 'cancel'
    };
    var _addEventListener = global.addEventListener;
    var _removeEventListener = global.removeEventListener;
    var _captured = null;
    function _patchEvent(e, type, fallbackId) {
      var t = e.touches && e.touches[0];
      var src = t || e.changedTouches && e.changedTouches[0] || e;
      try {
        if (e.pointerId === undefined) e.pointerId = src.identifier !== undefined ? src.identifier : fallbackId;
      } catch (err) {/* 只读属性，忽略 */}
      try {
        if (e.clientX === undefined) e.clientX = src.clientX;
        if (e.clientY === undefined) e.clientY = src.clientY;
      } catch (err) {/* 同上 */}
      try {
        if (e.pointerType === undefined) e.pointerType = e.touches || e.changedTouches ? 'touch' : 'mouse';
      } catch (err) {/* 同上 */}
      return e;
    }
    function _wrap(target, type, listener, options) {
      var mode = POINTER_MAP[type];
      if (!mode) return null;
      var once = options === true || options && options.once;
      function handler(e) {
        var ev = _patchEvent(e, type, 1);
        if (once) target.removeEventListener(e.type, handler);
        listener.call(target, ev);
      }
      var srcTypes = mode === 'down' ? ['mousedown', 'touchstart'] : mode === 'move' ? ['mousemove', 'touchmove'] : ['mouseup', 'touchend', 'touchcancel'];
      for (var i = 0; i < srcTypes.length; i++) {
        _addEventListener.call(target, srcTypes[i], handler, options === true ? false : options);
      }
      listener.__grubHandlers = listener.__grubHandlers || [];
      listener.__grubHandlers.push({
        target: target,
        types: srcTypes,
        handler: handler
      });
      return handler;
    }
    function _unwrap(target, type, listener, options) {
      var list = listener && listener.__grubHandlers;
      if (!list) return;
      for (var i = list.length - 1; i >= 0; i--) {
        if (list[i].target === target) {
          for (var j = 0; j < list[i].types.length; j++) {
            _removeEventListener.call(target, list[i].types[j], list[i].handler, options === true ? false : options);
          }
          list.splice(i, 1);
        }
      }
    }

    // 元素级
    if (global.Element && global.Element.prototype) {
      var EP = global.Element.prototype;
      var _elAdd = EP.addEventListener,
        _elRem = EP.removeEventListener;
      EP.addEventListener = function (type, listener, options) {
        if (POINTER_MAP[type] && typeof listener === 'function') return _wrap(this, type, listener, options) || undefined;
        return _elAdd.call(this, type, listener, options);
      };
      EP.removeEventListener = function (type, listener, options) {
        if (POINTER_MAP[type]) return _unwrap(this, type, listener, options);
        return _elRem.call(this, type, listener, options);
      };
      if (!EP.setPointerCapture) {
        // 没有真捕获，只能记住目标；离开元素时的 move 会丢，但拖拽已能工作
        EP.setPointerCapture = function (id) {
          _captured = {
            el: this,
            id: id
          };
        };
        EP.releasePointerCapture = function () {
          _captured = null;
        };
      }
    }
    // window 级（拖拽用 window.addEventListener('pointermove')）
    global.addEventListener = function (type, listener, options) {
      if (POINTER_MAP[type] && typeof listener === 'function') return _wrap(global, type, listener, options) || undefined;
      return _addEventListener.call(global, type, listener, options);
    };
    global.removeEventListener = function (type, listener, options) {
      if (POINTER_MAP[type]) return _unwrap(global, type, listener, options);
      return _removeEventListener.call(global, type, listener, options);
    };
    // CSS 里的 touch-action 老浏览器不认，补上触摸滚动抑制
    if (global.document && !('ontouchstart' in global.document.documentElement)) {
      try {
        global.document.addEventListener('touchmove', function (e) {
          if (e.target && e.target.closest && e.target.closest('.mobile, .joystick, .bg-grid')) e.preventDefault();
        }, {
          passive: false
        });
      } catch (err) {/* 老浏览器不支持 options 对象 */}
    }
  }

  /* ---------- URLSearchParams ---------- */
  // IE11 没有；mobile.js 用它读 ?mobile=1 判定移动端，缺了整个文件会抛错
  if (typeof global.URLSearchParams === 'undefined') {
    global.URLSearchParams = function URLSearchParams(init) {
      var self = this;
      self._p = [];
      var push = function push(k, v) {
        self._p.push([String(k), v == null ? '' : String(v)]);
      };
      if (typeof init === 'string') {
        var s = init.replace(/^\?/, '');
        if (s) {
          var parts = s.split('&');
          for (var i = 0; i < parts.length; i++) {
            if (!parts[i]) continue;
            var eq = parts[i].indexOf('=');
            var k = eq < 0 ? parts[i] : parts[i].slice(0, eq);
            var v = eq < 0 ? '' : parts[i].slice(eq + 1);
            try {
              push(decodeURIComponent(k.replace(/\+/g, ' ')), decodeURIComponent(v.replace(/\+/g, ' ')));
            } catch (e) {
              push(k, v);
            }
          }
        }
      }
    };
    global.URLSearchParams.prototype.get = function (k) {
      for (var i = 0; i < this._p.length; i++) if (this._p[i][0] === k) return this._p[i][1];
      return null;
    };
    global.URLSearchParams.prototype.getAll = function (k) {
      var out = [];
      for (var i = 0; i < this._p.length; i++) if (this._p[i][0] === k) out.push(this._p[i][1]);
      return out;
    };
    global.URLSearchParams.prototype.has = function (k) {
      for (var i = 0; i < this._p.length; i++) if (this._p[i][0] === k) return true;
      return false;
    };
    global.URLSearchParams.prototype.set = function (k, v) {
      for (var i = 0; i < this._p.length; i++) {
        if (this._p[i][0] === k) {
          this._p[i][1] = String(v);
          this._p.splice(i + 1);
          return;
        }
      }
      this._p.push([String(k), String(v)]);
    };
    global.URLSearchParams.prototype.append = function (k, v) {
      this._p.push([String(k), String(v)]);
    };
    global.URLSearchParams.prototype['delete'] = function (k) {
      this._p = this._p.filter ? this._p.filter(function (x) {
        return x[0] !== k;
      }) : function (arr) {
        var o = [];
        for (var i = 0; i < arr.length; i++) if (arr[i][0] !== k) o.push(arr[i]);
        return o;
      }(this._p);
    };
    global.URLSearchParams.prototype.toString = function () {
      var out = [];
      for (var i = 0; i < this._p.length; i++) {
        out.push(encodeURIComponent(this._p[i][0]) + '=' + encodeURIComponent(this._p[i][1]));
      }
      return out.join('&');
    };
  }
  // 老 IE 的 location.search 存在但不规范，兜底保证是字符串
  if (typeof global.URL === 'undefined') {
    global.URL = {};
  }
  if (typeof global.URL.createObjectURL === 'undefined' && global.URL) {
    // 不支持时导出存档会退化成 data URI（见 ui.js 的兜底）
    global.URL.createObjectURL = null;
  }

  /* ---------- 标记：方便在调试面板确认补丁已加载 ---------- */
  global.__GRUB_COMPAT__ = true;
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : typeof globalThis !== 'undefined' ? globalThis : Function('return this')());