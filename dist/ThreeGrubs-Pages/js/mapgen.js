/* =========================================================
   mapgen.js — 程序化地图：房间 + 走廊 + 主题纹理 + 布点
   ========================================================= */
'use strict';

function _slicedToArray(e, i) { return _iterableToArrayLimit(e, i) || _unsupportedIterableToArray(e, i) || _nonIterableRest(); }
function _nonIterableRest() { throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); }
function _iterableToArrayLimit(r, t) { var e = null == r ? null : "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"]; if (Array.isArray(r) && (null == e || e === ("undefined" != typeof Symbol && [][Symbol.iterator]) || e === []["@@iterator"])) return r; if (null != e) { var l, n, i, a, u = [], o = !0, f = !1; try { if (i = (e = e.call(r)).next, 0 === t) { if (Object(e) !== e) return; o = !1; } else for (; !(o = (l = i.call(e)).done) && (u.push(l.value), u.length !== t); o = !0); } catch (r) { f = !0, n = r; } finally { try { if (!o && null != e.return && (a = e.return(), Object(a) !== a)) return; } finally { if (f) throw n; } } return u; } }
function _typeof(o) { "@babel/helpers - typeof"; return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function (o) { return typeof o; } : function (o) { return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o; }, _typeof(o); }
function _createForOfIteratorHelper(e, t) { var _n = "undefined" != typeof Symbol && e[Symbol.iterator] || e["@@iterator"]; if (!_n) { if (Array.isArray(e) || (_n = _unsupportedIterableToArray(e)) || t && e && "number" == typeof e.length) { _n && (e = _n); var o = 0, F = function F() {}; return { s: F, n: function n() { return o >= e.length ? { done: !0 } : { done: !1, value: e[o++] }; }, e: function e(r) { throw r; }, f: F }; } throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); } var a, u, i = !0; return { s: function s() { _n = _n.call(e); }, n: function n() { i = !0; var r = _n.next(); return r.done ? { done: !0 } : { value: r.value, done: i = !1 }; }, e: function e(r) { a = !0, u = r; }, f: function f() { try { i || null == _n.return || _n.return(); } finally { if (a) throw u; } } }; }
function _unsupportedIterableToArray(t, e) { if (t) { if ("string" == typeof t) return _arrayLikeToArray(t, e); var o = {}.toString.call(t).slice(8, -1); return "Object" === o && t.constructor && (o = t.constructor.name), "Map" === o || "Set" === o ? Array.from(t) : "Arguments" === o || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(o) ? _arrayLikeToArray(t, e) : void 0; } }
function _arrayLikeToArray(r, a) { (null == a || a > r.length) && (a = r.length); for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e]; return n; }
function _classCallCheck(a, n) { if (!(a instanceof n)) throw new TypeError("Cannot call a class as a function"); }
function _defineProperties(r, t) { for (var o = 0; o < t.length; o++) { var i = t[o]; i.enumerable = i.enumerable || !1, i.configurable = !0, "value" in i && (i.writable = !0), Object.defineProperty(r, _toPropertyKey(i.key), i); } }
function _createClass(e, r, t) { return r && _defineProperties(e.prototype, r), t && _defineProperties(e, t), Object.defineProperty(e, "prototype", { writable: !1 }), e; }
function _toPropertyKey(r) { var o = _toPrimitive(r, "string"); return "symbol" == _typeof(o) ? o : o + ""; }
function _toPrimitive(t, e) { if ("object" != _typeof(t) || !t) return t; var r; if ("undefined" != typeof Symbol && void 0 !== (r = t[Symbol.toPrimitive])) { var i = r.call(t, e || "default"); if ("object" != _typeof(i)) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === e ? String : Number)(t); }
var GameMap = /*#__PURE__*/function () {
  function GameMap(cfg) {
    _classCallCheck(this, GameMap);
    this.cfg = cfg;
    this.w = cfg.w;
    this.h = cfg.h;
    this.TS = BAL.TILE;
    this.px = this.w * this.TS;
    this.py = this.h * this.TS;
    this.palette = cfg.palette;
    this.tiles = new Uint8Array(this.w * this.h); // 1=地面 0=墙
    this.rooms = [];
    this.seed = cfg.seed;
  }
  return _createClass(GameMap, [{
    key: "get",
    value: function get(x, y) {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
      return this.tiles[y * this.w + x];
    }
  }, {
    key: "set",
    value: function set(x, y, v) {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      this.tiles[y * this.w + x] = v;
    }
  }, {
    key: "walkableRect",
    value: function walkableRect(x, y, w, h) {
      for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) this.set(x + i, y + j, 1);
    }
  }, {
    key: "isWallAt",
    value: function isWallAt(wx, wy) {
      return this.get(Math.floor(wx / this.TS), Math.floor(wy / this.TS)) === 0;
    }
  }, {
    key: "solidAtTile",
    value: function solidAtTile(tx, ty) {
      return this.get(tx, ty) === 0;
    }
  }, {
    key: "randomFloorPoint",
    value: function randomFloorPoint(rng) {
      var margin = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : 2;
      for (var i = 0; i < 400; i++) {
        var tx = rng.int(margin, this.w - 1 - margin);
        var ty = rng.int(margin, this.h - 1 - margin);
        if (this.get(tx, ty) === 1) return {
          x: (tx + .5) * this.TS,
          y: (ty + .5) * this.TS,
          tx: tx,
          ty: ty
        };
      }
      return {
        x: this.px / 2,
        y: this.py / 2,
        tx: this.w >> 1,
        ty: this.h >> 1
      };
    }
  }, {
    key: "roomAt",
    value: function roomAt(tx, ty) {
      var _iterator = _createForOfIteratorHelper(this.rooms),
        _step;
      try {
        for (_iterator.s(); !(_step = _iterator.n()).done;) {
          var r = _step.value;
          if (tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h) return r;
        }
      } catch (err) {
        _iterator.e(err);
      } finally {
        _iterator.f();
      }
      return null;
    }
  }]);
}();
var MapGen = {
  generate: function generate(cfg, diff) {
    var _this = this;
    var rng = RNG(cfg.seed + diff * 7717);
    var map = new GameMap(cfg);
    var W = map.w,
      H = map.h;
    // 全墙
    map.tiles.fill(0);

    // BSP 切分
    var root = {
      x: 2,
      y: 2,
      w: W - 4,
      h: H - 4
    };
    var leaves = [];
    var _split = function split(node, depth) {
      var minSize = 9;
      if (depth <= 0 || node.w < minSize * 2 && node.h < minSize * 2) {
        leaves.push(node);
        return;
      }
      var canH = node.h >= minSize * 2,
        canV = node.w >= minSize * 2;
      var horiz;
      if (canH && canV) horiz = node.w / node.h > 1.25 ? false : node.h / node.w > 1.25 ? true : rng.chance(.5);else horiz = canH;
      if (horiz) {
        var cut = rng.int(node.y + minSize, node.y + node.h - minSize);
        _split({
          x: node.x,
          y: node.y,
          w: node.w,
          h: cut - node.y
        }, depth - 1);
        _split({
          x: node.x,
          y: cut,
          w: node.w,
          h: node.y + node.h - cut
        }, depth - 1);
      } else {
        var _cut = rng.int(node.x + minSize, node.x + node.w - minSize);
        _split({
          x: node.x,
          y: node.y,
          w: _cut - node.x,
          h: node.h
        }, depth - 1);
        _split({
          x: _cut,
          y: node.y,
          w: node.x + node.w - _cut,
          h: node.h
        }, depth - 1);
      }
    };
    _split(root, 6);

    // 在叶子里挖房间
    for (var _i = 0, _leaves = leaves; _i < _leaves.length; _i++) {
      var leaf = _leaves[_i];
      var pad = 2;
      var minW = 6,
        minH = 6;
      var rw = Math.max(minW, Math.min(leaf.w - pad * 2, rng.int(minW, Math.max(minW, leaf.w - pad * 2))));
      var rh = Math.max(minH, Math.min(leaf.h - pad * 2, rng.int(minH, Math.max(minH, leaf.h - pad * 2))));
      var rx = leaf.x + rng.int(1, Math.max(1, leaf.w - rw - 1));
      var ry = leaf.y + rng.int(1, Math.max(1, leaf.h - rh - 1));
      var room = {
        x: rx,
        y: ry,
        w: rw,
        h: rh,
        cx: rx + rw / 2 | 0,
        cy: ry + rh / 2 | 0,
        kind: 'normal'
      };
      map.walkableRect(rx, ry, rw, rh);
      map.rooms.push(room);
    }

    // 走廊连接：按 BSP 邻接 + 随机环路
    var doCorridor = function doCorridor(a, b) {
      var width = arguments.length > 2 && arguments[2] !== undefined ? arguments[2] : 2;
      var ax = a.cx,
        ay = a.cy,
        bx = b.cx,
        by = b.cy;
      if (rng.chance(.5)) {
        _this.hCorr(map, ax, bx, ay, width);
        _this.vCorr(map, ay, by, bx, width);
      } else {
        _this.vCorr(map, ay, by, ax, width);
        _this.hCorr(map, ax, bx, by, width);
      }
    };
    var connectOrder = map.rooms.slice().sort(function (a, b) {
      return a.cx + a.cy - (b.cx + b.cy);
    });
    for (var i = 0; i < connectOrder.length - 1; i++) doCorridor(connectOrder[i], connectOrder[i + 1], 2);
    for (var _i2 = 0; _i2 < Math.floor(map.rooms.length * .8); _i2++) {
      var a = rng.pick(map.rooms),
        b = rng.pick(map.rooms);
      if (a !== b && dist(a.cx, a.cy, b.cx, b.cy) < 26) doCorridor(a, b, 2);
    }
    // 中心大房间
    var bigRoom = map.rooms.reduce(function (p, c) {
      return c.w * c.h > p.w * p.h ? c : p;
    }, map.rooms[0]);
    bigRoom.kind = 'big';
    // 房间内加柱子
    var _iterator2 = _createForOfIteratorHelper(map.rooms),
      _step2;
    try {
      for (_iterator2.s(); !(_step2 = _iterator2.n()).done;) {
        var r = _step2.value;
        if (r.w >= 10 && r.h >= 8 && rng.chance(.4)) {
          var px = r.x + (r.w >> 1),
            py = r.y + (r.h >> 1);
          map.set(px, py, 0);
          if (r.w >= 12) {
            map.set(px - 1, py, 0);
          }
        }
      }
      // 边界加固
    } catch (err) {
      _iterator2.e(err);
    } finally {
      _iterator2.f();
    }
    for (var x = 0; x < W; x++) {
      map.set(x, 0, 0);
      map.set(x, 1, 0);
      map.set(x, H - 1, 0);
      map.set(x, H - 2, 0);
    }
    for (var y = 0; y < H; y++) {
      map.set(0, y, 0);
      map.set(1, y, 0);
      map.set(W - 1, y, 0);
      map.set(W - 2, y, 0);
    }

    // 连通性修复：从最大房间 BFS，把不可达地面填回墙（避免卡在孤岛）
    this.pruneUnreachable(map, bigRoom);

    // 生成纹理
    Texture.buildFloor(map, rng);

    // 标签/兴趣点
    var spawnRoom = map.rooms.reduce(function (best, r) {
      var d = dist(r.cx, r.cy, bigRoom.cx, bigRoom.cy);
      return d > best.d && d < 999 ? {
        d: d,
        r: r
      } : best;
    }, {
      d: 0,
      r: map.rooms[0]
    }).r;
    var spawn = {
      x: (spawnRoom.cx + .5) * map.TS,
      y: (spawnRoom.cy + .5) * map.TS
    };
    spawnRoom.kind = 'spawn';

    // 撤离点：挑离出生点最远的几个房间
    var far = map.rooms.slice().sort(function (a, b) {
      return dist(b.cx, b.cy, spawnRoom.cx, spawnRoom.cy) - dist(a.cx, a.cy, spawnRoom.cx, spawnRoom.cy);
    });
    var extractRooms = [];
    var _iterator3 = _createForOfIteratorHelper(far),
      _step3;
    try {
      var _loop3 = function _loop3() {
          var r = _step3.value;
          if (extractRooms.length >= (cfg.extractPts || 2)) return 0; // break
          if (r === spawnRoom) return 1; // continue
          if (dist(r.cx, r.cy, spawnRoom.cx, spawnRoom.cy) < 22) return 1; // continue
          if (extractRooms.some(function (e) {
            return dist(e.cx, e.cy, r.cx, r.cy) < 22;
          })) return 1; // continue
          extractRooms.push(r);
        },
        _ret3;
      for (_iterator3.s(); !(_step3 = _iterator3.n()).done;) {
        _ret3 = _loop3();
        if (_ret3 === 0) break;
        if (_ret3 === 1) continue;
      }
    } catch (err) {
      _iterator3.e(err);
    } finally {
      _iterator3.f();
    }
    var extracts = extractRooms.map(function (r, i) {
      var isPaid = i === 0 && extractRooms.length > 1 && rng.chance(.42);
      return {
        id: 'ex' + i,
        x: (r.cx + .5) * map.TS,
        y: (r.cy + .5) * map.TS,
        r: 58,
        active: !isPaid,
        paid: isPaid,
        cost: isPaid ? rng.int(5, 12) * 100 : 0,
        label: isPaid ? '付费撤离' : '常规撤离',
        room: r,
        progress: 0,
        channeling: false,
        channelT: 0,
        done: false
      };
    });

    // 容器
    var containers = [];
    var count = Math.round(map.rooms.length * 1.55 * (cfg.lootDensity || 1) * (1 + (diff - 1) * .12));
    var kinds = ['crate', 'crate', 'crate', 'ammo', 'medical', 'tool', 'server', 'safe', 'egg'];
    var _loop = function _loop() {
        var p = map.randomFloorPoint(rng, 1);
        if (dist(p.x, p.y, spawn.x, spawn.y) < 160) return 0; // continue
        if (containers.some(function (c) {
          return dist(c.x, c.y, p.x, p.y) < 70;
        })) return 0; // continue
        var r = map.roomAt(p.tx, p.ty);
        var kd = rng.pick(kinds);
        var deco = map.palette.deco;
        if (deco === 'flesh' || deco === 'vein') kd = rng.chance(.55) ? 'egg' : kd;
        if (kd === 'safe' && !rng.chance(.35)) kd = 'server';
        if (kd === 'egg' && deco !== 'flesh' && deco !== 'vein' && !rng.chance(.25)) kd = 'medical';
        containers.push(_this.makeContainer(kd, p.x, p.y, rng));
      },
      _ret;
    for (var _i3 = 0; _i3 < count; _i3++) {
      _ret = _loop();
      if (_ret === 0) continue;
    }
    // 保证每个撤离房间至少一个高价值容器
    var _iterator4 = _createForOfIteratorHelper(extracts),
      _step4;
    try {
      var _loop4 = function _loop4() {
        var z = _step4.value;
        if (!containers.some(function (c) {
          return dist(c.x, c.y, z.x, z.y) < 200;
        })) {
          containers.push(_this.makeContainer(rng.chance(.5) ? 'safe' : 'server', z.x + rng.range(-50, 50), z.y + rng.range(-50, 50), rng));
        }
      };
      for (_iterator4.s(); !(_step4 = _iterator4.n()).done;) {
        _loop4();
      }

      // 敌人出生点
    } catch (err) {
      _iterator4.e(err);
    } finally {
      _iterator4.f();
    }
    var enemySpawns = [];
    var enemyDefs = {};
    for (var k in cfg.enemies) enemyDefs[k] = cfg.enemies[k];
    for (var _k in enemyDefs) {
      // 单人渗透：敌人总数按 0.72 缩放（原本是三人小队的量）
      var n = Math.max(1, Math.round(enemyDefs[_k] * DIFFICULTIES[diff - 1].enemyMul * 0.72));
      for (var _i4 = 0; _i4 < n; _i4++) {
        var _loop2 = function _loop2() {
            var p = map.randomFloorPoint(rng, 2);
            if (dist(p.x, p.y, spawn.x, spawn.y) < 560) return 0; // continue
            if (extracts.some(function (z) {
              return dist(p.x, p.y, z.x, z.y) < 240;
            })) return 0; // continue
            enemySpawns.push({
              type: _k,
              x: p.x,
              y: p.y
            });
            return 1; // break
          },
          _ret2;
        for (var tries = 0; tries < 40; tries++) {
          _ret2 = _loop2();
          if (_ret2 === 0) continue;
          if (_ret2 === 1) break;
        }
      }
    }
    // BOSS
    var bossSpawn = null;
    if (cfg.boss) {
      bossSpawn = {
        x: (bigRoom.cx + .5) * map.TS,
        y: (bigRoom.cy + .5) * map.TS
      };
      // 清空 BOSS 周围
      var _iterator5 = _createForOfIteratorHelper(extracts),
        _step5;
      try {
        for (_iterator5.s(); !(_step5 = _iterator5.n()).done;) {
          var z = _step5.value;
        } /* keep */
      } catch (err) {
        _iterator5.e(err);
      } finally {
        _iterator5.f();
      }
    }

    // 道具/装饰
    var props = [];
    var propKinds = map.palette.deco === 'flesh' ? ['bone', 'bone', 'moss', 'cable'] : ['pipe', 'pipe', 'bone', 'moss', 'cable', 'skull'];
    for (var _i5 = 0; _i5 < Math.floor(map.rooms.length * 2.4); _i5++) {
      var p = map.randomFloorPoint(rng, 1);
      props.push({
        type: rng.pick(propKinds),
        x: p.x,
        y: p.y,
        w: rng.range(26, 70),
        h: rng.range(10, 22),
        rot: rng.range(0, TAU),
        seed: rng() * 100
      });
    }
    // 水洼/酸液
    var puddles = [];
    for (var _i6 = 0; _i6 < Math.floor(map.rooms.length * 1.2); _i6++) {
      var _p = map.randomFloorPoint(rng, 1);
      puddles.push({
        x: _p.x,
        y: _p.y,
        r: rng.range(22, 60),
        rot: rng.range(0, TAU),
        ph: rng() * 10,
        color: map.palette.deco === 'flesh' ? 'rgba(120,20,50,.5)' : rng.chance(.5) ? 'rgba(60,80,30,.45)' : 'rgba(30,50,50,.4)'
      });
    }
    return {
      map: map,
      spawn: spawn,
      extracts: extracts,
      containers: containers,
      enemySpawns: enemySpawns,
      bossSpawn: bossSpawn,
      props: props,
      puddles: puddles,
      rooms: map.rooms,
      bigRoom: bigRoom
    };
  },
  hCorr: function hCorr(map, x1, x2, y, width) {
    var a = Math.min(x1, x2),
      b = Math.max(x1, x2);
    for (var x = a; x <= b; x++) for (var w = 0; w < width; w++) map.set(x, y + w, 1);
  },
  vCorr: function vCorr(map, y1, y2, x, width) {
    var a = Math.min(y1, y2),
      b = Math.max(y1, y2);
    for (var y = a; y <= b; y++) for (var w = 0; w < width; w++) map.set(x + w, y, 1);
  },
  pruneUnreachable: function pruneUnreachable(map, startRoom) {
    var W = map.w,
      H = map.h;
    var seen = new Uint8Array(W * H);
    var q = [startRoom.cy * W + startRoom.cx];
    seen[q[0]] = 1;
    while (q.length) {
      var idx = q.pop();
      var x = idx % W,
        y = idx / W | 0;
      var nb = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
      for (var _i7 = 0, _nb = nb; _i7 < _nb.length; _i7++) {
        var _nb$_i = _slicedToArray(_nb[_i7], 2),
          nx = _nb$_i[0],
          ny = _nb$_i[1];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        var ni = ny * W + nx;
        if (seen[ni] || map.tiles[ni] === 0) continue;
        seen[ni] = 1;
        q.push(ni);
      }
    }
    // 把不可达的地面填成墙（保留少量作为视觉）
    for (var i = 0; i < W * H; i++) if (map.tiles[i] === 1 && !seen[i]) map.tiles[i] = 0;
  },
  makeContainer: function makeContainer(kindId, x, y, rng) {
    var def = CONTAINERS.find(function (c) {
      return c.id === kindId;
    }) || CONTAINERS[0];
    var isLocked = !!def.locked;
    return {
      id: kindId,
      x: x,
      y: y,
      r: 15,
      done: false,
      opened: false,
      color: def.color,
      ph: rng() * 10,
      maxRarity: 0,
      rolls: rng.int(def.slots[0], def.slots[1]),
      rar: def.rar,
      lock: isLocked,
      // 保险箱需要撬锁读秒；进度归零表示没在撬
      crack: isLocked ? def.crack || 2.6 : 0,
      crackT: 0,
      cracking: false
    };
  }
};

/* =========================================================
   Texture — 离屏预渲染地面纹理（性能关键）
   ========================================================= */
var Texture = {
  buildFloor: function buildFloor(map, rng) {
    var TS = BAL.TILE,
      W = map.w * TS,
      H = map.h * TS;
    var c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    var ctx = c.getContext('2d');
    var pal = map.palette;
    // 底色
    ctx.fillStyle = pal.floor[0];
    ctx.fillRect(0, 0, W, H);
    // 瓷砖
    for (var y = 0; y < map.h; y++) {
      for (var x = 0; x < map.w; x++) {
        if (map.get(x, y) === 0) {
          // 墙位置也铺暗色，避免缝隙
          ctx.fillStyle = '#101310';
          ctx.fillRect(x * TS, y * TS, TS, TS);
          continue;
        }
        var h = hash2(x, y, map.seed);
        var h2 = hash2(x, y, map.seed + 91);
        var col = pal.floor[Math.floor(h * pal.floor.length)];
        ctx.fillStyle = col;
        ctx.fillRect(x * TS, y * TS, TS, TS);
        // 砖缝
        ctx.strokeStyle = 'rgba(0,0,0,.28)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x * TS + .5, y * TS + .5, TS - 1, TS - 1);
        // 噪点
        if (h2 > .55) {
          ctx.fillStyle = 'rgba(0,0,0,' + (.06 + h2 * .12) + ')';
          var n = 2 + (h2 * 4 | 0);
          for (var i = 0; i < n; i++) {
            var nx = x * TS + hash2(x * 7 + i, y, 3) * TS;
            var ny = y * TS + hash2(x, y * 7 + i, 5) * TS;
            ctx.fillRect(nx, ny, 2 + hash2(i, x, 9) * 4, 2);
          }
        }
        // 高光
        if (h < .12) {
          ctx.fillStyle = 'rgba(255,255,255,.025)';
          ctx.fillRect(x * TS + 2, y * TS + 2, TS - 4, TS - 4);
        }
      }
    }
    // 大范围污渍
    for (var _i8 = 0; _i8 < Math.floor(map.w * map.h * .06); _i8++) {
      var _x = rng() * W,
        _y = rng() * H;
      var r = 20 + rng() * 90;
      var g = ctx.createRadialGradient(_x, _y, 0, _x, _y, r);
      var hh = rng();
      g.addColorStop(0, hh > .5 ? 'rgba(0,0,0,.15)' : 'rgba(120,140,60,.06)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(_x, _y, r, 0, TAU);
      ctx.fill();
    }
    // 主题细节
    var deco = pal.deco;
    if (deco === 'pipe') {
      for (var _i9 = 0; _i9 < map.w; _i9 += 6) {
        ctx.fillStyle = 'rgba(255,200,120,.03)';
        ctx.fillRect(_i9 * TS, 0, 3, H);
      }
      for (var _i0 = 0; _i0 < 40; _i0++) {
        var _x2 = rng() * W,
          _y2 = rng() * H;
        ctx.fillStyle = 'rgba(140,80,30,.10)';
        ctx.beginPath();
        ctx.ellipse(_x2, _y2, 20 + rng() * 40, 10 + rng() * 20, rng() * TAU, 0, TAU);
        ctx.fill();
      }
    } else if (deco === 'moss') {
      for (var _i1 = 0; _i1 < 260; _i1++) {
        var _x3 = rng() * W,
          _y3 = rng() * H;
        var _r = 6 + rng() * 24;
        var _g = ctx.createRadialGradient(_x3, _y3, 0, _x3, _y3, _r);
        _g.addColorStop(0, 'rgba(110,180,120,.10)');
        _g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = _g;
        ctx.beginPath();
        ctx.arc(_x3, _y3, _r, 0, TAU);
        ctx.fill();
      }
      // 菌丝
      for (var _i10 = 0; _i10 < 120; _i10++) {
        var _x4 = rng() * W,
          _y4 = rng() * H;
        ctx.strokeStyle = 'rgba(150,200,150,.07)';
        ctx.lineWidth = .8;
        ctx.beginPath();
        ctx.moveTo(_x4, _y4);
        for (var k = 0; k < 5; k++) ctx.lineTo(_x4 + rng.range(-18, 18), _y4 + rng.range(-18, 18));
        ctx.stroke();
      }
    } else if (deco === 'flesh') {
      for (var _i11 = 0; _i11 < 70; _i11++) {
        var _x5 = rng() * W,
          _y5 = rng() * H;
        var _r2 = 30 + rng() * 80;
        var _g2 = ctx.createRadialGradient(_x5, _y5, 0, _x5, _y5, _r2);
        _g2.addColorStop(0, 'rgba(160,40,80,.09)');
        _g2.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = _g2;
        ctx.beginPath();
        ctx.ellipse(_x5, _y5, _r2, _r2 * .7, rng() * TAU, 0, TAU);
        ctx.fill();
      }
      // 血管
      for (var _i12 = 0; _i12 < 90; _i12++) {
        var _x6 = rng() * W,
          _y6 = rng() * H;
        ctx.strokeStyle = 'rgba(140,30,50,.12)';
        ctx.lineWidth = 1 + rng() * 1.6;
        ctx.beginPath();
        ctx.moveTo(_x6, _y6);
        for (var _k2 = 0; _k2 < 6; _k2++) {
          _x6 += rng.range(-30, 30);
          _y6 += rng.range(-20, 30);
          ctx.lineTo(_x6, _y6);
        }
        ctx.stroke();
      }
    } else if (deco === 'rust') {
      // 锈水渍与铆钉
      for (var _i13 = 0; _i13 < 160; _i13++) {
        var _x7 = rng() * W,
          _y7 = rng() * H;
        var _r3 = 8 + rng() * 46;
        var _g3 = ctx.createRadialGradient(_x7, _y7, 0, _x7, _y7, _r3);
        _g3.addColorStop(0, rng() > .5 ? 'rgba(170,90,40,.13)' : 'rgba(90,50,20,.14)');
        _g3.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = _g3;
        ctx.beginPath();
        ctx.ellipse(_x7, _y7, _r3, _r3 * .6, rng() * TAU, 0, TAU);
        ctx.fill();
      }
      // 铆钉阵列
      for (var _i14 = 0; _i14 < 110; _i14++) {
        var _x8 = Math.floor(rng() * W / 40) * 40 + 8,
          _y8 = Math.floor(rng() * H / 40) * 40 + 8 + rng() * 20;
        ctx.fillStyle = 'rgba(230,180,120,.16)';
        ctx.beginPath();
        ctx.arc(_x8, _y8, 1.8, 0, TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,.35)';
        ctx.beginPath();
        ctx.arc(_x8 + .6, _y8 + .8, 1.8, 0, TAU);
        ctx.fill();
      }
      // 油污条纹
      for (var _i15 = 0; _i15 < 26; _i15++) {
        var _x9 = rng() * W,
          _y9 = rng() * H;
        ctx.strokeStyle = 'rgba(20,14,8,.20)';
        ctx.lineWidth = 2 + rng() * 5;
        ctx.beginPath();
        ctx.moveTo(_x9, _y9);
        ctx.lineTo(_x9 + rng.range(-90, 90), _y9 + rng.range(10, 60));
        ctx.stroke();
      }
    } else if (deco === 'bone') {
      // 骨屑与裂纹
      for (var _i16 = 0; _i16 < 220; _i16++) {
        var _x0 = rng() * W,
          _y0 = rng() * H;
        var len = 3 + rng() * 9;
        ctx.strokeStyle = 'rgba(220,210,180,.10)';
        ctx.lineWidth = 1 + rng();
        ctx.beginPath();
        ctx.moveTo(_x0, _y0);
        ctx.lineTo(_x0 + len, _y0 + rng.range(-3, 3));
        ctx.stroke();
      }
      for (var _i17 = 0; _i17 < 60; _i17++) {
        var _x1 = rng() * W,
          _y1 = rng() * H;
        ctx.strokeStyle = 'rgba(0,0,0,.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(_x1, _y1);
        for (var _k3 = 0; _k3 < 5; _k3++) {
          _x1 += rng.range(-24, 24);
          _y1 += rng.range(-16, 16);
          ctx.lineTo(_x1, _y1);
        }
        ctx.stroke();
      }
      // 跪拜用的甲壳板
      for (var _i18 = 0; _i18 < 40; _i18++) {
        var _x10 = rng() * W,
          _y10 = rng() * H;
        ctx.strokeStyle = 'rgba(200,190,160,.10)';
        ctx.lineWidth = 2;
        ctx.strokeRect(_x10, _y10, 12 + rng() * 18, 8 + rng() * 10);
      }
    } else if (deco === 'vein') {
      // 搏动的心室壁
      for (var _i19 = 0; _i19 < 90; _i19++) {
        var _x11 = rng() * W,
          _y11 = rng() * H;
        var _r4 = 20 + rng() * 70;
        var _g4 = ctx.createRadialGradient(_x11, _y11, 0, _x11, _y11, _r4);
        _g4.addColorStop(0, 'rgba(200,30,90,.10)');
        _g4.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = _g4;
        ctx.beginPath();
        ctx.ellipse(_x11, _y11, _r4, _r4 * .65, rng() * TAU, 0, TAU);
        ctx.fill();
      }
      for (var _i20 = 0; _i20 < 130; _i20++) {
        var _x12 = rng() * W,
          _y12 = rng() * H;
        ctx.strokeStyle = 'rgba(255,80,140,.14)';
        ctx.lineWidth = 1 + rng() * 2.2;
        ctx.beginPath();
        ctx.moveTo(_x12, _y12);
        for (var _k4 = 0; _k4 < 7; _k4++) {
          _x12 += rng.range(-36, 36);
          _y12 += rng.range(-24, 36);
          ctx.lineTo(_x12, _y12);
        }
        ctx.stroke();
      }
      // 黏液点
      for (var _i21 = 0; _i21 < 120; _i21++) {
        var _x13 = rng() * W,
          _y13 = rng() * H;
        ctx.fillStyle = 'rgba(255,150,200,.10)';
        ctx.beginPath();
        ctx.arc(_x13, _y13, 1 + rng() * 3, 0, TAU);
        ctx.fill();
      }
    }
    // 边缘暗角（每块区域）
    this.paintWalls(ctx, map);
    map.floorTex = c;
  },
  /** 一次性把墙体烘焙进静态纹理（避免每帧重绘数万个小矩形） */paintWalls: function paintWalls(ctx, map) {
    var TS = BAL.TILE,
      W = map.w,
      H = map.h;
    var pal = map.palette;
    // 地面环境光遮蔽
    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        if (map.get(x, y) === 0) continue;
        var px = x * TS,
          py = y * TS;
        if (map.get(x, y - 1) === 0) {
          ctx.fillStyle = 'rgba(0,0,0,.34)';
          ctx.fillRect(px, py, TS, 4);
          ctx.fillStyle = 'rgba(0,0,0,.16)';
          ctx.fillRect(px, py + 4, TS, 4);
        }
        if (map.get(x - 1, y) === 0) {
          ctx.fillStyle = 'rgba(0,0,0,.26)';
          ctx.fillRect(px, py, 4, TS);
          ctx.fillStyle = 'rgba(0,0,0,.12)';
          ctx.fillRect(px + 4, py, 4, TS);
        }
      }
    }
    // 墙体
    for (var _y14 = 0; _y14 < H; _y14++) {
      for (var _x14 = 0; _x14 < W; _x14++) {
        if (map.get(_x14, _y14) !== 0) continue;
        var _px = _x14 * TS,
          _py = _y14 * TS;
        var near = map.get(_x14 + 1, _y14) !== 0 || map.get(_x14 - 1, _y14) !== 0 || map.get(_x14, _y14 + 1) !== 0 || map.get(_x14, _y14 - 1) !== 0;
        if (!near) {
          ctx.fillStyle = '#0d100d';
          ctx.fillRect(_px, _py, TS, TS);
          continue;
        }
        var h = hash2(_x14, _y14, 7);
        ctx.fillStyle = pal.wall[h * 3 | 0];
        ctx.fillRect(_px, _py, TS, TS);
        ctx.fillStyle = 'rgba(0,0,0,.16)';
        ctx.fillRect(_px, _py + TS * .5, TS, 1.5);
        ctx.fillRect(_px + TS * .52, _py, 1.5, TS);
        if (map.get(_x14, _y14 - 1) !== 0) {
          ctx.fillStyle = pal.wallTop;
          ctx.globalAlpha = .85;
          ctx.fillRect(_px, _py, TS, 4);
          ctx.globalAlpha = .35;
          ctx.fillRect(_px, _py + 4, TS, 2);
          ctx.globalAlpha = 1;
        }
        if (map.get(_x14 - 1, _y14) !== 0) {
          ctx.fillStyle = 'rgba(255,255,255,.10)';
          ctx.fillRect(_px, _py, 3, TS);
        }
        if (map.get(_x14 + 1, _y14) !== 0) {
          ctx.fillStyle = 'rgba(0,0,0,.35)';
          ctx.fillRect(_px + TS - 3, _py, 3, TS);
        }
        if (map.get(_x14, _y14 + 1) !== 0 || map.get(_x14 + 1, _y14) !== 0) {
          ctx.fillStyle = 'rgba(0,0,0,.5)';
          if (map.get(_x14, _y14 + 1) !== 0) ctx.fillRect(_px, _py + TS - 2, TS, 2);
          if (map.get(_x14 + 1, _y14) !== 0) ctx.fillRect(_px + TS - 2, _py, 2, TS);
        }
        if (h > .78) {
          ctx.fillStyle = 'rgba(0,0,0,.22)';
          ctx.fillRect(_px + h * 20, _py + 8 + h * 12, 4 + h * 10, 3);
        }
        if (h < .18) {
          ctx.fillStyle = pal.accent;
          ctx.globalAlpha = .13;
          ctx.fillRect(_px + 5, _py + 5, TS - 10, TS - 10);
          ctx.globalAlpha = 1;
        }
      }
    }
    ctx.strokeStyle = 'rgba(0,0,0,.8)';
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, map.px, map.py);
  }
};