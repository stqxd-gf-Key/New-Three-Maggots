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
      var arr = [], i, c, c2, c3;
      for (i = 0; i < str.length; i++) {
        c = str.charCodeAt(i);
        if (c < 0x80) {
          arr.push(c);
        } else if (c < 0x800) {
          arr.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
        } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
          // 代理对：合成完整码点再编码
          c2 = str.charCodeAt(i + 1);
          if (c2 >= 0xdc00 && c2 <= 0xdfff) {
            c3 = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
            arr.push(0xf0 | (c3 >> 18), 0x80 | ((c3 >> 12) & 0x3f), 0x80 | ((c3 >> 6) & 0x3f), 0x80 | (c3 & 0x3f));
            i++;
          } else {
            arr.push(0xef, 0xbf, 0xbd); // 孤立代理替换为 U+FFFD
          }
        } else if (c >= 0xd800 && c <= 0xdfff) {
          arr.push(0xef, 0xbf, 0xbd);
        } else {
          arr.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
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
      var out = [], i, len, v;
      if (typeof src.length === 'number') {
        len = src.length;
        for (i = 0; i < len; i++) {
          v = src[i];
          out.push(mapFn ? mapFn.call(thisArg, v, i) : v);
        }
      } else if (typeof src[Symbol.iterator] === 'function' && typeof Symbol !== 'undefined') {
        var it = src[Symbol.iterator](), step;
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
    String.prototype.startsWith = function (s, pos) { return this.substr(pos || 0, s.length) === s; };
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
    String.prototype.trim = function () { return this.replace(/^[\s\uFEFF\xA0]+|[\s\uFEFF\xA0]+$/g, ''); };
  }

  /* ---------- Array.prototype.includes ---------- */
  if (!Array.prototype.includes) {
    Array.prototype.includes = function (v, from) {
      for (var i = from || 0; i < this.length; i++) if (this[i] === v || (v !== v && this[i] !== this[i])) return true;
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
    var PENDING = 0, FULFILLED = 1, REJECTED = 2;
    function _Promise(fn) {
      var self = this;
      self._s = PENDING; self._v = undefined; self._q = [];
      function settle(s, v) {
        if (self._s !== PENDING) return;
        self._s = s; self._v = v;
        setTimeout(function () { self._drain(); }, 0);
      }
      function res(v) {
        if (v && typeof v.then === 'function') { v.then(res, rej); return; }
        settle(FULFILLED, v);
      }
      function rej(e) { settle(REJECTED, e); }
      try { fn(res, rej); } catch (e) { rej(e); }
    }
    _Promise.prototype._drain = function () {
      var q = this._q; this._q = [];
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
              if (typeof onErr === 'function') res(onErr(self._v));
              else rej(self._v);
            }
          } catch (e) { rej(e); }
        }
        if (self._s === PENDING) self._q.push(run); else setTimeout(run, 0);
      });
    };
    _Promise.prototype['catch'] = function (f) { return this.then(null, f); };
    _Promise.resolve = function (v) {
      return v instanceof _Promise ? v : new _Promise(function (r) { r(v); });
    };
    _Promise.reject = function (e) { return new _Promise(function (_, r) { r(e); }); };
    _Promise.all = function (list) {
      return new _Promise(function (res, rej) {
        var arr = Array.from(list || []), out = [], left = arr.length;
        if (!left) return res([]);
        for (var i = 0; i < arr.length; i++) (function (i) {
          _Promise.resolve(arr[i]).then(function (v) { out[i] = v; if (--left === 0) res(out); }, rej);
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
        try { xhr.open(method, url, true); } catch (e) { return reject(e); }
        // 请求头
        if (opts.headers) {
          if (typeof opts.headers.forEach === 'function' && !(opts.headers instanceof global.Array)) {
            opts.headers.forEach(function (v, k) { xhr.setRequestHeader(k, v); });
          } else {
            for (var k in opts.headers) {
              if (Object.prototype.hasOwnProperty.call(opts.headers, k)) xhr.setRequestHeader(k, opts.headers[k]);
            }
          }
        }
        xhr.onreadystatechange = function () {
          if (xhr.readyState !== 4) return;
          var headers = {
            get: function (n) { return xhr.getResponseHeader(n); }
          };
          var body = xhr.responseText;
          resolve({
            ok: xhr.status >= 200 && xhr.status < 300,
            status: xhr.status,
            statusText: xhr.statusText,
            headers: headers,
            url: url,
            text: function () { return global.Promise.resolve(body); },
            json: function () {
              return new global.Promise(function (res, rej) {
                try { res(JSON.parse(body)); } catch (e) { rej(e); }
              });
            }
          });
        };
        xhr.onerror = function () { reject(new Error('网络错误：' + url)); };
        xhr.ontimeout = function () { reject(new Error('请求超时：' + url)); };
        if (opts.timeout) xhr.timeout = opts.timeout;
        try { xhr.send(opts.body == null ? null : opts.body); } catch (e) { reject(e); }
      });
    };
  }

  /* ---------- NodeList.forEach / matches ---------- */
  if (typeof global.NodeList !== 'undefined' && global.NodeList.prototype && !global.NodeList.prototype.forEach) {
    global.NodeList.prototype.forEach = Array.prototype.forEach;
  }
  if (typeof global.Element !== 'undefined' && global.Element.prototype && !global.Element.prototype.matches) {
    global.Element.prototype.matches = global.Element.prototype.msMatchesSelector ||
      global.Element.prototype.webkitMatchesSelector;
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
      return setTimeout(function () { cb(Date.now ? Date.now() : new Date().getTime()); }, 1000 / 60);
    };
    global.cancelAnimationFrame = function (id) { clearTimeout(id); };
  }
  if (!global.Set) {
    global.Set = function () { this._h = {}; };
    global.Set.prototype.add = function (v) { this._h['$' + v] = v; return this; };
    global.Set.prototype.has = function (v) { return this._h.hasOwnProperty('$' + v); };
    global.Set.prototype['delete'] = function (v) { delete this._h['$' + v]; return true; };
    global.Set.prototype.forEach = function (fn, thisArg) {
      for (var k in this._h) if (this._h.hasOwnProperty(k)) fn.call(thisArg, this._h[k], this._h[k], this);
    };
    global.Set.prototype.clear = function () { this._h = {}; };
  }
  if (typeof global.performance === 'undefined') {
    global.performance = {};
  }
  if (typeof global.performance.now !== 'function') {
    var _t0 = new Date().getTime();
    global.performance.now = function () { return new Date().getTime() - _t0; };
  }
  // IE11 的 console 只在开发者工具打开时存在，直接调用会报错
  if (typeof global.console === 'undefined') {
    global.console = { log: function () {}, warn: function () {}, error: function () {}, info: function () {} };
  }

  /* ---------- Pointer Events → Mouse/Touch 事件桥接 ---------- */
  // IE11 和 Chrome<55 都没有 pointerdown/pointermove/pointerup，
  // 而背包拖拽、手机摇杆全靠它们。这里把鼠标/触摸事件重新包装成指针事件。
  if (typeof global.PointerEvent === 'undefined' && global.addEventListener && typeof global.Event === 'function') {
    var POINTER_MAP = { pointerdown: 'down', pointermove: 'move', pointerup: 'up', pointercancel: 'cancel' };
    var _addEventListener = global.addEventListener;
    var _removeEventListener = global.removeEventListener;
    var _captured = null;

    function _patchEvent(e, type, fallbackId) {
      var t = e.touches && e.touches[0];
      var src = t || e.changedTouches && e.changedTouches[0] || e;
      try {
        if (e.pointerId === undefined) e.pointerId = src.identifier !== undefined ? src.identifier : fallbackId;
      } catch (err) { /* 只读属性，忽略 */ }
      try {
        if (e.clientX === undefined) e.clientX = src.clientX;
        if (e.clientY === undefined) e.clientY = src.clientY;
      } catch (err) { /* 同上 */ }
      try {
        if (e.pointerType === undefined) e.pointerType = (e.touches || e.changedTouches) ? 'touch' : 'mouse';
      } catch (err) { /* 同上 */ }
      return e;
    }

    function _wrap(target, type, listener, options) {
      var mode = POINTER_MAP[type];
      if (!mode) return null;
      var once = options === true || (options && options.once);
      function handler(e) {
        var ev = _patchEvent(e, type, 1);
        if (once) target.removeEventListener(e.type, handler);
        listener.call(target, ev);
      }
      var srcTypes = mode === 'down' ? ['mousedown', 'touchstart']
        : mode === 'move' ? ['mousemove', 'touchmove']
          : ['mouseup', 'touchend', 'touchcancel'];
      for (var i = 0; i < srcTypes.length; i++) {
        _addEventListener.call(target, srcTypes[i], handler, options === true ? false : options);
      }
      listener.__grubHandlers = listener.__grubHandlers || [];
      listener.__grubHandlers.push({ target: target, types: srcTypes, handler: handler });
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
      var _elAdd = EP.addEventListener, _elRem = EP.removeEventListener;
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
        EP.setPointerCapture = function (id) { _captured = { el: this, id: id }; };
        EP.releasePointerCapture = function () { _captured = null; };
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
        }, { passive: false });
      } catch (err) { /* 老浏览器不支持 options 对象 */ }
    }
  }

  /* ---------- URLSearchParams ---------- */
  // IE11 没有；mobile.js 用它读 ?mobile=1 判定移动端，缺了整个文件会抛错
  if (typeof global.URLSearchParams === 'undefined') {
    global.URLSearchParams = function URLSearchParams(init) {
      var self = this;
      self._p = [];
      var push = function (k, v) { self._p.push([String(k), v == null ? '' : String(v)]); };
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
            } catch (e) { push(k, v); }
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
        if (this._p[i][0] === k) { this._p[i][1] = String(v); this._p.splice(i + 1); return; }
      }
      this._p.push([String(k), String(v)]);
    };
    global.URLSearchParams.prototype.append = function (k, v) { this._p.push([String(k), String(v)]); };
    global.URLSearchParams.prototype['delete'] = function (k) {
      this._p = this._p.filter ? this._p.filter(function (x) { return x[0] !== k; })
        : (function (arr) { var o = []; for (var i = 0; i < arr.length; i++) if (arr[i][0] !== k) o.push(arr[i]); return o; })(this._p);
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

  /* =========================================================
     IE7 / IE8 专用：补齐最基础的三个 API
     ---------------------------------------------------------
     IE7 没有 querySelector / classList / addEventListener，
     而游戏里这三样被用了 250+ 次。不补的话：
       · 登录界面能显示（纯 HTML）
       · 但一操作就抛 "Object doesn't support this property"
       · 表现就是「能登录，进去啥也干不了」
     ========================================================= */

  /* ---------- querySelector / querySelectorAll ---------- */
  // 优先用 IE8+ 自带的；IE7 只能用选择器引擎，这里实现常用的那部分
  if (typeof global.document !== 'undefined' && !global.document.querySelector) {
    var _qs_findAll = function (root, sel) {
      sel = String(sel).replace(/^\s+|\s+$/g, '');
      var out = [];
      // 支持：「.class」「#id」「tag」「[attr=value]」「.a .b」「.a > .b」的简化版
      var groups = sel.split(',');
      for (var g = 0; g < groups.length; g++) {
        var part = groups[g].replace(/^\s+|\s+$/g, '');
        if (!part) continue;
        // 取最后一个 token 作为实际匹配条件
        var tokens = part.split(/\s+/);
        var last = tokens[tokens.length - 1].replace(/^>\s*/, '');
        var all = root.getElementsByTagName('*');
        for (var i = 0; i < all.length; i++) {
          if (_qs_match(all[i], last) && out.indexOf(all[i]) < 0) out.push(all[i]);
        }
      }
      return out;
    };
    var _qs_match = function (el, sel) {
      if (!el || el.nodeType !== 1) return false;
      var m;
      // #id
      if ((m = sel.match(/^#([\w-]+)$/))) return el.id === m[1];
      // .class（支持多个 .a.b）
      if (sel.length && sel.charAt(0) === '.' && sel.indexOf('.') === 0) {
        var cls = sel.split('.').filter(function (x) { return x; });
        var hit = true;
        for (var i = 0; i < cls.length; i++) {
          if (!_hasClass(el, cls[i])) { hit = false; break; }
        }
        return hit;
      }
      // tag.class / tag#id
      if ((m = sel.match(/^([\w-]+)([.#][\w-]+)?$/))) {
        if (el.tagName.toLowerCase() !== m[1].toLowerCase()) return false;
        if (!m[2]) return true;
        if (m[2].charAt(0) === '.') return _hasClass(el, m[2].slice(1));
        return el.id === m[2].slice(1);
      }
      // [attr=value] / [attr]
      if ((m = sel.match(/^\[([\w-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\]]*)))?\]$/))) {
        var v = el.getAttribute(m[1]);
        if (v === null) return false;
        var want = m[2] !== undefined ? m[2] : (m[3] !== undefined ? m[3] : m[4]);
        return want === undefined ? true : String(v) === String(want);
      }
      return false;
    };
    var _hasClass = function (el, name) {
      if (!el || !el.className) return false;
      var re = new RegExp('(^|\\s)' + name + '(\\s|$)');
      return re.test(String(el.className).replace(/\s+/g, ' '));
    };
    global.__grubHasClass = _hasClass;

    if (global.Element && global.Element.prototype) {
      global.Element.prototype.querySelector = function (sel) {
        var r = _qs_findAll(this, sel);
        var el = r.length ? r[0] : null;
        return (el && global.__grubEnsureClassList) ? global.__grubEnsureClassList(el) : el;
      };
      global.Element.prototype.querySelectorAll = function (sel) {
        var r = _qs_findAll(this, sel);
        if (global.__grubEnsureClassList) {
          for (var i = 0; i < r.length; i++) global.__grubEnsureClassList(r[i]);
        }
        return r;
      };
    }
    if (global.document) {
      global.document.querySelector = function (sel) {
        var r = _qs_findAll(global.document, sel);
        var el = r.length ? r[0] : null;
        return (el && global.__grubEnsureClassList) ? global.__grubEnsureClassList(el) : el;
      };
      global.document.querySelectorAll = function (sel) {
        var r = _qs_findAll(global.document, sel);
        // 返回数组（IE7 没有 NodeList.forEach，数组更稳）
        if (global.__grubEnsureClassList) {
          for (var i = 0; i < r.length; i++) global.__grubEnsureClassList(r[i]);
        }
        return r;
      };
    }
  }

  /* ---------- classList ---------- */
  // IE7/IE8 没有 classList，游戏里用了 90+ 次（is-active / show / selected…）
  // 注意：IE7 连 global.Element 这个构造器都没有，所以不能拿它当开关，
  // 改成检测「document 存在 且 元素确实没有 classList」。
  if (typeof global.document !== 'undefined' &&
      !(global.document.body && global.document.body.classList)) {
    var _clRead = function (el) {
      return String(el.className || '').replace(/^\s+|\s+$/g, '');
    };
    var _clWrite = function (el, arr) {
      el.className = arr.join(' ');
    };
    var _clSplit = function (s) {
      return s ? s.replace(/\s+/g, ' ').split(' ') : [];
    };
    var ClassList = function (el) { this._el = el; };
    ClassList.prototype.add = function () {
      var arr = _clSplit(_clRead(this._el));
      for (var i = 0; i < arguments.length; i++) {
        if (arr.indexOf(arguments[i]) < 0) arr.push(arguments[i]);
      }
      _clWrite(this._el, arr);
    };
    ClassList.prototype.remove = function () {
      var arr = _clSplit(_clRead(this._el));
      for (var i = 0; i < arguments.length; i++) {
        var k = arr.indexOf(arguments[i]);
        if (k >= 0) arr.splice(k, 1);
      }
      _clWrite(this._el, arr);
    };
    ClassList.prototype.contains = function (name) {
      return _clSplit(_clRead(this._el)).indexOf(name) >= 0;
    };
    ClassList.prototype.toggle = function (name, force) {
      var has = this.contains(name);
      var want = force === undefined ? !has : !!force;
      if (want && !has) this.add(name);
      else if (!want && has) this.remove(name);
      return want;
    };
    ClassList.prototype.item = function (i) {
      return _clSplit(_clRead(this._el))[i] || null;
    };
    // ---- 把 classList 挂到元素上 ----
    // IE7 的 Object.defineProperty 不能给 JS 对象加 getter，
    // Element.prototype 也不是可枚举扩展对象，所以采用「取到元素就挂上」的策略：
    // 劫持 getElementById / getElementsByTagName / createElement，
    // 返回前统一 ensureClassList(el)。游戏里所有元素都从这几个入口拿到。
    var _ensureCL = function (el) {
      if (el && el.nodeType === 1 && !el.classList) {
        try { el.classList = new ClassList(el); } catch (e) { }
      }
      return el;
    };
    global.__grubEnsureClassList = _ensureCL;

    var _hookDoc = function (doc) {
      if (!doc || doc.__grubHooked) return;
      doc.__grubHooked = true;
      var _gebi = doc.getElementById;
      doc.getElementById = function (id) { return _ensureCL(_gebi.call(doc, id)); };
      var _gce = doc.createElement;
      doc.createElement = function (tag) { return _ensureCL(_gce.call(doc, tag)); };
      var _gebtn = doc.getElementsByTagName;
      doc.getElementsByTagName = function (t) {
        var list = _gebtn.call(doc, t);
        if (list && !list.__grubWrapped) {
          list.__grubWrapped = true;
          var _item = list.item;
          // NodeList 上做延迟包装：item(i) 返回时挂 classList
          try {
            list.item = function (i) { return _ensureCL(_item ? _item.call(list, i) : list[i]); };
          } catch (e) { }
        }
        return list;
      };
    };
    if (global.document) _hookDoc(global.document);
  }

  /* ---------- addEventListener / removeEventListener ---------- */
  // IE7/IE8 只有 attachEvent/detachEvent，事件对象也不一样（window.event）
  // IE7 没有 Element 构造器，所以改用「document.body 没这个方法」来判断
  var _needEvtShim = typeof global.document !== 'undefined' &&
    !(global.document.body && global.document.body.addEventListener);
  if (_needEvtShim) {
    var _evtGuid = 0;
    // 元素级：给每个元素单独挂（IE7 没有 Element.prototype 可用）
    var _ensureEvt = function (el) {
      if (!el || el.nodeType !== 1 || el.addEventListener) return el;
      el.addEventListener = function (type, listener, options) {
        var self = this;
        if (!listener) return;
        if (!listener.__grubWraps) listener.__grubWraps = {};
        var key = type + '__' + (++_evtGuid);
        var wrap = function () {
          var e = global.event || {};
          try {
            if (e.target === undefined) e.target = e.srcElement || self;
            if (e.preventDefault === undefined) e.preventDefault = function () { e.returnValue = false; };
            if (e.stopPropagation === undefined) e.stopPropagation = function () { e.cancelBubble = true; };
            if (e.which === undefined) e.which = e.keyCode || e.charCode || 0;
          } catch (err) { }
          listener.call(self, e);
        };
        listener.__grubWraps[key] = wrap;
        self.attachEvent('on' + type, wrap);
      };
      el.removeEventListener = function (type, listener) {
        if (!listener || !listener.__grubWraps) return;
        for (var k in listener.__grubWraps) {
          if (k.indexOf(type + '__') === 0) {
            try { this.detachEvent('on' + type, listener.__grubWraps[k]); } catch (e) { }
            delete listener.__grubWraps[k];
          }
        }
      };
      return el;
    };
    global.__grubEnsureEvents = _ensureEvt;
    // 和 classList 一样，从 document 的几个入口统一挂上
    if (global.document) {
      var _d2 = global.document;
      var _g2 = _d2.getElementById, _c2 = _d2.createElement;
      _d2.getElementById = function (id) { return _ensureEvt(_g2.call(_d2, id)); };
      _d2.createElement = function (t) { return _ensureEvt(_c2.call(_d2, t)); };
    }
    // window 级
    if (global.attachEvent) {
      global.addEventListener = function (type, listener) {
        if (!listener) return;
        if (!listener.__grubWraps) listener.__grubWraps = {};
        var key = type + '__' + (++_evtGuid);
        var wrap = function () {
          var e = global.event || {};
          try {
            if (e.preventDefault === undefined) e.preventDefault = function () { e.returnValue = false; };
            if (e.stopPropagation === undefined) e.stopPropagation = function () { e.cancelBubble = true; };
            if (e.which === undefined) e.which = e.keyCode || e.charCode || 0;
            if (e.target === undefined) e.target = e.srcElement;
          } catch (err) { }
          listener.call(global, e);
        };
        listener.__grubWraps[key] = wrap;
        global.attachEvent('on' + type, wrap);
      };
      global.removeEventListener = function (type, listener) {
        if (!listener || !listener.__grubWraps) return;
        for (var k in listener.__grubWraps) {
          if (k.indexOf(type + '__') === 0) {
            try { global.detachEvent('on' + type, listener.__grubWraps[k]); } catch (e) { }
            delete listener.__grubWraps[k];
          }
        }
      };
    }
  }

  /* ---------- 其它 IE7 缺失的基础 API ---------- */
  // Array.prototype.indexOf（游戏里 indexOf 用得很多）
  if (!Array.prototype.indexOf) {
    Array.prototype.indexOf = function (v, from) {
      for (var i = from || 0; i < this.length; i++) if (this[i] === v) return i;
      return -1;
    };
  }
  // Array.prototype.filter / map
  if (!Array.prototype.filter) {
    Array.prototype.filter = function (fn, thisArg) {
      var out = [];
      for (var i = 0; i < this.length; i++) if (fn.call(thisArg, this[i], i, this)) out.push(this[i]);
      return out;
    };
  }
  if (!Array.prototype.forEach) {
    Array.prototype.forEach = function (fn, thisArg) {
      for (var i = 0; i < this.length; i++) fn.call(thisArg, this[i], i, this);
    };
  }
  if (!Array.prototype.map) {
    Array.prototype.map = function (fn, thisArg) {
      var out = [];
      for (var i = 0; i < this.length; i++) out.push(fn.call(thisArg, this[i], i, this));
      return out;
    };
  }
  if (!Array.prototype.some) {
    Array.prototype.some = function (fn, thisArg) {
      for (var i = 0; i < this.length; i++) if (fn.call(thisArg, this[i], i, this)) return true;
      return false;
    };
  }
  // Object.keys（IE7 没有；游戏里到处在用）
  if (!Object.keys) {
    Object.keys = function (o) {
      var out = [];
      if (o == null) throw new TypeError('Object.keys: 参数为空');
      for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) out.push(k);
      return out;
    };
  }
  // Function.prototype.bind
  if (!Function.prototype.bind) {
    Function.prototype.bind = function (thisArg) {
      var fn = this;
      var pre = Array.prototype.slice.call(arguments, 1);
      return function () {
        return fn.apply(thisArg, pre.concat(Array.prototype.slice.call(arguments)));
      };
    };
  }
  // Date.now
  if (!Date.now) Date.now = function () { return new Date().getTime(); };
  // Array.isArray
  if (!Array.isArray) {
    Array.isArray = function (a) { return Object.prototype.toString.call(a) === '[object Array]'; };
  }
  // JSON（IE7 完全没有）
  if (typeof global.JSON === 'undefined') {
    global.JSON = {
      parse: function (s) {
        if (s === '' || s == null) throw new SyntaxError('JSON.parse: 空字符串');
        // 用 Function 构造，避免 eval 的严格模式问题
        return (new Function('return (' + s + ')'))();
      },
      stringify: function (v) {
        var t = typeof v;
        if (v === null) return 'null';
        if (t === 'number') return isFinite(v) ? String(v) : 'null';
        if (t === 'boolean') return String(v);
        if (t === 'string') {
          return '"' + v.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
            .replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t')
            .replace(/[\u0000-\u001f]/g, function (c) {
              return '\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4);
            }) + '"';
        }
        if (t === 'function' || t === 'undefined') return undefined;
        if (Object.prototype.toString.call(v) === '[object Array]') {
          var arr = [];
          for (var i = 0; i < v.length; i++) {
            var sv = global.JSON.stringify(v[i]);
            arr.push(sv === undefined ? 'null' : sv);
          }
          return '[' + arr.join(',') + ']';
        }
        var parts = [];
        for (var k in v) {
          if (!Object.prototype.hasOwnProperty.call(v, k)) continue;
          var sv2 = global.JSON.stringify(v[k]);
          if (sv2 !== undefined) parts.push(global.JSON.stringify(k) + ':' + sv2);
        }
        return '{' + parts.join(',') + '}';
      }
    };
  }
  // String.prototype.trim
  if (!String.prototype.trim) {
    String.prototype.trim = function () { return this.replace(/^[\s\uFEFF\xA0]+|[\s\uFEFF\xA0]+$/g, ''); };
  }

  /* ---------- 标记：方便在调试面板确认补丁已加载 ---------- */
  global.__GRUB_COMPAT__ = true;
})(typeof window !== 'undefined' ? window
  : typeof self !== 'undefined' ? self
    : typeof globalThis !== 'undefined' ? globalThis
      : Function('return this')());
