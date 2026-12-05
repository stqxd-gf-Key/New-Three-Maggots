/* =========================================================
   gear.js — 头盔 / 护甲 / 胸挂 / 背包 装备系统 + 网格背包
   参考《三角洲行动》：各槽位独立，背包含格数，物资占格可拖动整理
   ========================================================= */
'use strict';

/* ---------- 装备定义 ---------- */
// slot: helmet / vest / rig / bag
function _createForOfIteratorHelper(e, t) { var _n = "undefined" != typeof Symbol && e[Symbol.iterator] || e["@@iterator"]; if (!_n) { if (Array.isArray(e) || (_n = _unsupportedIterableToArray(e)) || t && e && "number" == typeof e.length) { _n && (e = _n); var o = 0, F = function F() {}; return { s: F, n: function n() { return o >= e.length ? { done: !0 } : { done: !1, value: e[o++] }; }, e: function e(r) { throw r; }, f: F }; } throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); } var a, u, i = !0; return { s: function s() { _n = _n.call(e); }, n: function n() { i = !0; var r = _n.next(); return r.done ? { done: !0 } : { value: r.value, done: i = !1 }; }, e: function e(r) { a = !0, u = r; }, f: function f() { try { i || null == _n.return || _n.return(); } finally { if (a) throw u; } } }; }
function _unsupportedIterableToArray(t, e) { if (t) { if ("string" == typeof t) return _arrayLikeToArray(t, e); var o = {}.toString.call(t).slice(8, -1); return "Object" === o && t.constructor && (o = t.constructor.name), "Map" === o || "Set" === o ? Array.from(t) : "Arguments" === o || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(o) ? _arrayLikeToArray(t, e) : void 0; } }
function _arrayLikeToArray(r, a) { (null == a || a > r.length) && (a = r.length); for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e]; return n; }
var GEAR_DEFS = {
  // —— 头盔：护头，减爆头伤害 ——
  helmet1: {
    slot: 'helmet',
    name: '轻量战术头盔',
    tier: 1,
    price: 32000,
    armor: 15,
    size: 2,
    ico: '⛑',
    desc: '塑料壳加一条带，挡碎片不挡子弹。'
  },
  helmet2: {
    slot: 'helmet',
    name: '复合防护头盔',
    tier: 2,
    price: 86000,
    armor: 32,
    size: 2,
    ico: '⛑',
    desc: '芳纶衬里，能扛一发手枪弹。'
  },
  helmet3: {
    slot: 'helmet',
    name: '重型防弹头盔',
    tier: 3,
    price: 198000,
    armor: 55,
    size: 3,
    ico: '⛑',
    desc: '很重，但你的头更贵。'
  },
  helmet4: {
    slot: 'helmet',
    name: 'Exfil 战术头盔',
    tier: 4,
    price: 486000,
    armor: 78,
    size: 3,
    ico: '⛑',
    desc: '带耳机导轨，特勤处的标准配置。'
  },
  // —— 护甲：胸甲，主要护甲值 ——
  vest1: {
    slot: 'vest',
    name: '轻型防弹衣',
    tier: 1,
    price: 48000,
    armor: 45,
    size: 3,
    ico: '🛡',
    desc: '两片陶瓷板缝在背心里。'
  },
  vest2: {
    slot: 'vest',
    name: '标准防弹衣',
    tier: 2,
    price: 132000,
    armor: 92,
    size: 4,
    ico: '🛡',
    desc: '常规行动的靠谱选择。'
  },
  vest3: {
    slot: 'vest',
    name: '重型防弹衣',
    tier: 3,
    price: 318000,
    armor: 150,
    size: 5,
    ico: '🛡',
    desc: '穿上它，你会很想坐下。'
  },
  vest4: {
    slot: 'vest',
    name: 'T6 复合装甲',
    tier: 4,
    price: 742000,
    armor: 210,
    size: 6,
    ico: '🛡',
    desc: '实验室产物，正面硬扛步枪弹。'
  },
  // —— 胸挂：弹药与医疗位 ——
  rig1: {
    slot: 'rig',
    name: '轻型胸挂',
    tier: 1,
    price: 26000,
    ammoBonus: 30,
    size: 2,
    ico: '🎽',
    desc: '两个弹匣袋，一个医疗包位。'
  },
  rig2: {
    slot: 'rig',
    name: '战术胸挂',
    tier: 2,
    price: 78000,
    ammoBonus: 80,
    size: 2,
    ico: '🎽',
    desc: '弹匣、手雷、止血带，都够放。'
  },
  rig3: {
    slot: 'rig',
    name: '突击胸挂',
    tier: 3,
    price: 186000,
    ammoBonus: 140,
    size: 3,
    ico: '🎽',
    desc: '一整套前线配置，重量也随之而来。'
  },
  // —— 背包：格数越多背得越多 ——
  bag1: {
    slot: 'bag',
    name: '三级背包',
    tier: 1,
    price: 42000,
    slots: 12,
    size: 3,
    ico: '🎒',
    desc: '12 格，够跑一趟小活。'
  },
  bag2: {
    slot: 'bag',
    name: '四级背包',
    tier: 2,
    price: 118000,
    slots: 18,
    size: 4,
    ico: '🎒',
    desc: '18 格，标准渗透配置。'
  },
  bag3: {
    slot: 'bag',
    name: '五级背包',
    tier: 3,
    price: 296000,
    slots: 24,
    size: 5,
    ico: '🎒',
    desc: '24 格，背得动就赚得动。'
  },
  bag4: {
    slot: 'bag',
    name: '六级背包',
    tier: 4,
    price: 680000,
    slots: 30,
    size: 6,
    ico: '🎒',
    desc: '30 格，真正的移动仓库。'
  }
};
var GEAR_SLOTS = [{
  id: 'helmet',
  name: '头盔',
  ico: '⛑'
}, {
  id: 'vest',
  name: '护甲',
  ico: '🛡'
}, {
  id: 'rig',
  name: '胸挂',
  ico: '🎽'
}, {
  id: 'bag',
  name: '背包',
  ico: '🎒'
}];
var GEAR_BY_SLOT = function GEAR_BY_SLOT(slot) {
  return Object.values(GEAR_DEFS).filter(function (g) {
    return g.slot === slot;
  });
};

/** 补齐 id 字段（gear-ui 模板靠 def.id 生成按钮的 data-id）；
    兜底也保证任何时刻 GEAR_DEFS.x.id 都等于它的键名 */
(function fillGearIds() {
  for (var id in GEAR_DEFS) {
    var d = GEAR_DEFS[id];
    if (!d.id) d.id = id;
  }
})();

/** 按 id 取装备，兼容历史上可能传入的“undefined”字符串等脏参数 */
function gearById(id) {
  if (!id || id === 'undefined' || id === 'null') return null;
  return GEAR_DEFS[id] || null;
}

/* ---------- 默认装备 ---------- */
var GEAR_DEFAULT = function GEAR_DEFAULT() {
  return {
    helmet: null,
    vest: null,
    rig: null,
    bag: 'bag1',
    grid: [] // [{ uid, id, value, rarity, x, y, w, h }]
  };
};

/* ---------- 网格背包 ---------- */
var BagGrid = {
  COLS: 6,
  rows: function rows(save) {
    var gear = save.gear || GEAR_DEFAULT();
    var def = GEAR_DEFS[gear.bag];
    var slots = def && def.slots ? def.slots : 12;
    return Math.ceil(slots / this.COLS);
  },
  capacity: function capacity(save) {
    var gear = save.gear || GEAR_DEFAULT();
    var def = GEAR_DEFS[gear.bag];
    return def && def.slots ? def.slots : 12;
  },
  itemSize: function itemSize(it) {
    var def = ITEMS_BY_ID[it.id];
    var s = def && def.size || 1;
    return {
      w: s >= 3 ? 2 : 1,
      h: s >= 3 ? 2 : 1
    };
  },
  occupied: function occupied(save, excludeUid) {
    var rows = this.rows(save),
      cols = this.COLS;
    var g = Array.from({
      length: rows
    }, function () {
      return new Array(cols).fill(false);
    });
    var _iterator = _createForOfIteratorHelper(save.gear.grid || []),
      _step;
    try {
      for (_iterator.s(); !(_step = _iterator.n()).done;) {
        var it = _step.value;
        if (it.uid === excludeUid) continue;
        for (var y = it.y; y < it.y + it.h; y++) for (var x = it.x; x < it.x + it.w; x++) if (g[y] && g[y][x] !== undefined) g[y][x] = true;
      }
    } catch (err) {
      _iterator.e(err);
    } finally {
      _iterator.f();
    }
    return g;
  },
  fits: function fits(save, x, y, w, h, excludeUid) {
    var rows = this.rows(save),
      cols = this.COLS;
    if (x < 0 || y < 0 || x + w > cols || y + h > rows) return false;
    var occ = this.occupied(save, excludeUid);
    for (var yy = y; yy < y + h; yy++) for (var xx = x; xx < x + w; xx++) if (occ[yy][xx]) return false;
    // 容量限制
    var used = (save.gear.grid || []).filter(function (it) {
      return it.uid !== excludeUid;
    }).reduce(function (s, it) {
      return s + it.w * it.h;
    }, 0);
    if (used + w * h > this.capacity(save)) return false;
    return true;
  },
  findSpot: function findSpot(save, w, h) {
    var rows = this.rows(save),
      cols = this.COLS;
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) if (this.fits(save, x, y, w, h)) return {
      x: x,
      y: y
    };
    return null;
  },
  add: function add(save, it) {
    save.gear = save.gear || GEAR_DEFAULT();
    save.gear.grid = save.gear.grid || [];
    var s = this.itemSize(it);
    var spot = this.findSpot(save, s.w, s.h);
    if (!spot) return false;
    save.gear.grid.push({
      uid: 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      id: it.id,
      value: it.value,
      rarity: it.rarity,
      x: spot.x,
      y: spot.y,
      w: s.w,
      h: s.h
    });
    return true;
  },
  remove: function remove(save, uid) {
    var grid = save.gear && save.gear.grid || [];
    var i = grid.findIndex(function (x) {
      return x.uid === uid;
    });
    if (i < 0) return null;
    return grid.splice(i, 1)[0];
  },
  move: function move(save, uid, x, y) {
    var it = (save.gear && save.gear.grid || []).find(function (a) {
      return a.uid === uid;
    });
    if (!it) return false;
    if (!this.fits(save, x, y, it.w, it.h, uid)) return false;
    it.x = x;
    it.y = y;
    return true;
  },
  total: function total(save) {
    return (save.gear && save.gear.grid || []).reduce(function (s, it) {
      return s + (it.value || 0);
    }, 0);
  },
  compact: function compact(save) {
    var grid = save.gear && save.gear.grid || [];
    var list = grid.slice().sort(function (a, b) {
      return b.w * b.h - a.w * a.h || b.value - a.value;
    });
    save.gear.grid = [];
    var _iterator2 = _createForOfIteratorHelper(list),
      _step2;
    try {
      for (_iterator2.s(); !(_step2 = _iterator2.n()).done;) {
        var it = _step2.value;
        var spot = this.findSpot(save, it.w, it.h);
        if (spot) {
          it.x = spot.x;
          it.y = spot.y;
          save.gear.grid.push(it);
        }
      }
    } catch (err) {
      _iterator2.e(err);
    } finally {
      _iterator2.f();
    }
  }
};

/* ---------- 装备总加成 ---------- */
var GearStats = {
  ensure: function ensure(save) {
    if (!save.gear) save.gear = GEAR_DEFAULT();
    var g = save.gear;
    if (!Array.isArray(g.grid)) g.grid = [];
    if (g.bag === undefined) g.bag = 'bag1';
    return g;
  },
  equipped: function equipped(save, slot) {
    this.ensure(save);
    var id = save.gear[slot];
    return id ? GEAR_DEFS[id] : null;
  },
  armor: function armor(save) {
    this.ensure(save);
    var a = 0;
    for (var _i = 0, _arr = ['helmet', 'vest']; _i < _arr.length; _i++) {
      var s = _arr[_i];
      var d = this.equipped(save, s);
      if (d) a += d.armor || 0;
    }
    return a;
  },
  ammoBonus: function ammoBonus(save) {
    var d = this.equipped(save, 'rig');
    return d ? d.ammoBonus || 0 : 0;
  },
  bagSlots: function bagSlots(save) {
    return BagGrid.capacity(save);
  },
  gearValue: function gearValue(save) {
    this.ensure(save);
    var v = 0;
    for (var _i2 = 0, _arr2 = ['helmet', 'vest', 'rig', 'bag']; _i2 < _arr2.length; _i2++) {
      var s = _arr2[_i2];
      var d = this.equipped(save, s);
      if (d) v += d.price;
    }
    return v;
  },
  equip: function equip(save, id) {
    var def = gearById(id);
    if (!def) return {
      ok: false,
      msg: '未知装备'
    };
    this.ensure(save);
    var old = save.gear[def.slot];
    save.gear[def.slot] = id;
    return {
      ok: true,
      old: old,
      def: def
    };
  },
  unequip: function unequip(save, slot) {
    this.ensure(save);
    var old = save.gear[slot];
    save.gear[slot] = null;
    return old;
  }
};
window.GEAR_DEFS = GEAR_DEFS;
window.GEAR_SLOTS = GEAR_SLOTS;
window.GEAR_DEFAULT = GEAR_DEFAULT;
window.GEAR_BY_SLOT = GEAR_BY_SLOT;
window.gearById = gearById;
window.BagGrid = BagGrid;
window.GearStats = GearStats;