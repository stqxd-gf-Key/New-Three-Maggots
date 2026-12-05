/* =========================================================
   mod.js — 改枪台：枪械平台、配件槽、配件库、属性叠加
   参考《三角洲行动》：枪口 / 枪管 / 瞄具 / 握把 / 弹匣 / 枪托 / 战术导轨
   ========================================================= */
'use strict';

/* ---------- 槽位 ---------- */
var MOD_SLOTS = [{
  id: 'muzzle',
  name: '枪口',
  ico: '◉',
  desc: '抑制器 / 补偿器 / 消焰器'
}, {
  id: 'barrel',
  name: '枪管',
  ico: '▬',
  desc: '长短枪管，影响射程与精准'
}, {
  id: 'sight',
  name: '瞄具',
  ico: '◎',
  desc: '红点 / 全息 / 倍镜'
}, {
  id: 'grip',
  name: '握把',
  ico: '✋',
  desc: '垂直握把、前握把'
}, {
  id: 'mag',
  name: '弹匣',
  ico: '▮',
  desc: '扩容弹匣、弹鼓'
}, {
  id: 'stock',
  name: '枪托',
  ico: '⌐',
  desc: '后坐力控制'
}, {
  id: 'tactical',
  name: '战术',
  ico: '✦',
  desc: '激光、手电、两脚架'
}];

/* ---------- 枪械平台（参考三角洲的枪族/平台概念） ---------- */
var GUN_PLATFORMS = {
  ar: {
    name: 'AR 平台',
    ico: '▮',
    desc: '突击步枪 / 精确射手步枪 / 轻机枪通用的北线体系'
  },
  smg: {
    name: 'SMG 平台',
    ico: '▰',
    desc: '冲锋枪 / 钉枪的紧凑枪身'
  },
  sg: {
    name: 'SG 平台',
    ico: '▤',
    desc: '霰弹枪用的大口径短管系统'
  },
  sr: {
    name: 'SR 平台',
    ico: '▬',
    desc: '狙击枪的重型枪机体系'
  },
  pistol: {
    name: 'P 平台',
    ico: '▫',
    desc: '手枪只能装瞄具和枪口'
  }
};
var PLATFORM_WEAPONS = {
  ar: ['rifle77', 'ar90', 'ak_grub', 'dmr5', 'lmg9'],
  smg: ['smg9', 'smg12', 'nailgun'],
  sg: ['shot12', 'auto_shot'],
  sr: ['sniper'],
  pistol: ['pistol']
};
var PLATFORM_SLOTS = {
  ar: ['muzzle', 'barrel', 'sight', 'grip', 'mag', 'stock', 'tactical'],
  smg: ['muzzle', 'barrel', 'sight', 'grip', 'mag', 'stock', 'tactical'],
  sg: ['muzzle', 'barrel', 'sight', 'tactical'],
  sr: ['muzzle', 'barrel', 'sight', 'grip', 'mag', 'stock', 'tactical'],
  pistol: ['muzzle', 'sight']
};

/** 武器 → 平台 */
function platformOf(weaponId) {
  for (var p in PLATFORM_WEAPONS) if (PLATFORM_WEAPONS[p].includes(weaponId)) return p;
  return 'ar';
}
function slotsOf(weaponId) {
  var p = platformOf(weaponId);
  return MOD_SLOTS.filter(function (s) {
    return PLATFORM_SLOTS[p].includes(s.id);
  });
}

/* ---------- 属性键 ---------- */
// dmg 伤害倍率 / rpm 射速倍率 / spread 散布乘数（越小越准） / recoil 后坐倍率
// mag 弹匣格数加值 / reload 换弹倍率 / range 射程倍率 / pen 穿甲加值 / move 移速倍率
var MOD_STAT_LABEL = {
  dmg: '伤害',
  rpm: '射速',
  spread: '精准',
  recoil: '后坐',
  mag: '弹匣',
  reload: '换弹',
  range: '射程',
  pen: '穿甲',
  move: '机动'
};
// 正值表示“越大越好”的属性
var MOD_STAT_UP = {
  dmg: 1,
  rpm: 1,
  mag: 1,
  range: 1,
  pen: 1,
  move: 1
};
// 展示顺序
var MOD_STAT_ORDER = ['dmg', 'rpm', 'range', 'pen', 'spread', 'recoil', 'reload', 'mag', 'move'];
var MOD_STAT_UNIT = {
  mag: ' 发',
  move: '×',
  pen: '×'
};

/* ---------- 配件库 ---------- */
var MOD_TIER_COLOR = {
  1: '#b9c2b4',
  2: '#5fd0e8',
  3: '#b07dff',
  4: '#ff9d3d'
};
var MOD_TIER_NAME = {
  1: '常规',
  2: '精良',
  3: '稀有',
  4: '史诗'
};
var MODS = {
  /* ----- 枪口 ----- */
  supp1: {
    id: 'supp1',
    slot: 'muzzle',
    name: '简易抑制器',
    price: 68000,
    tier: 1,
    eff: {
      recoil: .90,
      range: .94,
      move: .98
    },
    desc: '压住枪口火焰，声音小一点，射程也短一点。'
  },
  supp2: {
    id: 'supp2',
    slot: 'muzzle',
    name: '战术抑制器',
    price: 186000,
    tier: 2,
    eff: {
      recoil: .86,
      spread: .94,
      range: .92
    },
    desc: '多腔泄气结构，后坐和散布同时下降。'
  },
  supp3: {
    id: 'supp3',
    slot: 'muzzle',
    name: '重型抑制器',
    price: 342000,
    tier: 4,
    eff: {
      recoil: .78,
      spread: .90,
      dmg: 1.04,
      range: .90,
      move: .92
    },
    desc: '钢筒里塞满隔板，声音、后坐、散布一起消失。'
  },
  comp1: {
    id: 'comp1',
    slot: 'muzzle',
    name: '补偿器',
    price: 74000,
    tier: 1,
    eff: {
      recoil: .82,
      dmg: .98
    },
    desc: '把火药气往两侧导，后坐明显改善。'
  },
  comp2: {
    id: 'comp2',
    slot: 'muzzle',
    name: '高级补偿器',
    price: 212000,
    tier: 3,
    eff: {
      recoil: .76,
      spread: .95
    },
    desc: '三层泄气孔，连发更稳。'
  },
  flash1: {
    id: 'flash1',
    slot: 'muzzle',
    name: '消焰器',
    price: 42000,
    tier: 1,
    eff: {
      spread: .96
    },
    desc: '不藏着声音，只藏住火光。'
  },
  choke: {
    id: 'choke',
    slot: 'muzzle',
    name: '霰弹缩口器',
    price: 96000,
    tier: 2,
    eff: {
      spread: .86,
      range: 1.08
    },
    desc: '把八颗铅弹捏成一把，霰弹枪的必修课。',
    for: ['sg']
  },
  /* ----- 枪管 ----- */
  barrel_s: {
    id: 'barrel_s',
    slot: 'barrel',
    name: '短枪管',
    price: 88000,
    tier: 1,
    eff: {
      move: 1.10,
      range: .88,
      spread: 1.08
    },
    desc: '跑得快，打不远。'
  },
  barrel_m: {
    id: 'barrel_m',
    slot: 'barrel',
    name: '标准枪管',
    price: 120000,
    tier: 2,
    eff: {
      spread: .94,
      range: 1.06
    },
    desc: '均衡，几乎不挑打法。'
  },
  barrel_l: {
    id: 'barrel_l',
    slot: 'barrel',
    name: '加长枪管',
    price: 246000,
    tier: 3,
    eff: {
      range: 1.18,
      spread: .90,
      move: .94
    },
    desc: '射程和精度都上去了，人也变沉了。'
  },
  barrel_hb: {
    id: 'barrel_hb',
    slot: 'barrel',
    name: '重型枪管',
    price: 312000,
    tier: 4,
    eff: {
      range: 1.22,
      dmg: 1.06,
      spread: .90,
      move: .90
    },
    desc: '钢的，沉。子弹出去更有分量。'
  },
  barrel_hk: {
    id: 'barrel_hk',
    slot: 'barrel',
    name: '短促霰弹管',
    price: 104000,
    tier: 2,
    eff: {
      spread: 1.14,
      move: 1.12,
      range: .90
    },
    desc: '更短的管子，更宽的扇面，更快的人。',
    for: ['sg']
  },
  /* ----- 瞄具 ----- */
  sight_rd: {
    id: 'sight_rd',
    slot: 'sight',
    name: '红点瞄具',
    price: 52000,
    tier: 1,
    eff: {
      spread: .94
    },
    desc: '看得清人形轮廓，就够开枪了。'
  },
  sight_holo: {
    id: 'sight_holo',
    slot: 'sight',
    name: '全息瞄具',
    price: 98000,
    tier: 2,
    eff: {
      spread: .90,
      move: .99
    },
    desc: '视野大一点，瞄准快一点。'
  },
  sight_2x: {
    id: 'sight_2x',
    slot: 'sight',
    name: '2 倍镜',
    price: 164000,
    tier: 3,
    eff: {
      spread: .86,
      range: 1.08,
      move: .96
    },
    desc: '中距离交火的标准答案。'
  },
  sight_4x: {
    id: 'sight_4x',
    slot: 'sight',
    name: '4 倍镜',
    price: 288000,
    tier: 4,
    eff: {
      spread: .82,
      range: 1.15,
      move: .92
    },
    desc: '看得远，抬枪慢。'
  },
  /* ----- 握把 ----- */
  grip_v: {
    id: 'grip_v',
    slot: 'grip',
    name: '垂直握把',
    price: 64000,
    tier: 1,
    eff: {
      recoil: .84
    },
    desc: '最朴素的后坐解决方案。'
  },
  grip_a: {
    id: 'grip_a',
    slot: 'grip',
    name: '角度握把',
    price: 112000,
    tier: 2,
    eff: {
      recoil: .88,
      spread: .92
    },
    desc: '兼顾稳定与快速转向。'
  },
  grip_f: {
    id: 'grip_f',
    slot: 'grip',
    name: '前握把',
    price: 148000,
    tier: 3,
    eff: {
      recoil: .80,
      move: .96
    },
    desc: '双手压得更死，重量也更实。'
  },
  /* ----- 弹匣 ----- */
  mag_s: {
    id: 'mag_s',
    slot: 'mag',
    name: '快拔弹匣',
    price: 46000,
    tier: 1,
    eff: {
      reload: .82
    },
    desc: '换弹更快，弹容量不变。'
  },
  mag_x: {
    id: 'mag_x',
    slot: 'mag',
    name: '扩容弹匣',
    price: 128000,
    tier: 2,
    eff: {
      mag: 10,
      reload: 1.08
    },
    desc: '+10 发，换弹慢一点。'
  },
  mag_xx: {
    id: 'mag_xx',
    slot: 'mag',
    name: '大容量弹鼓',
    price: 268000,
    tier: 3,
    eff: {
      mag: 25,
      reload: 1.22,
      move: .95
    },
    desc: '+25 发，也 + 一点重量。'
  },
  mag_drum: {
    id: 'mag_drum',
    slot: 'mag',
    name: '双鼓弹匣',
    price: 398000,
    tier: 4,
    eff: {
      mag: 45,
      reload: 1.38,
      move: .90
    },
    desc: '两个鼓并在一起，备用弹匣从此成为奢侈品。'
  },
  /* ----- 枪托 ----- */
  stock_h: {
    id: 'stock_h',
    slot: 'stock',
    name: '轻型枪托',
    price: 58000,
    tier: 1,
    eff: {
      move: 1.06,
      recoil: 1.04
    },
    desc: '跑得更快，后坐更野。'
  },
  stock_t: {
    id: 'stock_t',
    slot: 'stock',
    name: '战术枪托',
    price: 136000,
    tier: 2,
    eff: {
      recoil: .86,
      spread: .96
    },
    desc: '抵肩更实，连发更稳。'
  },
  stock_hv: {
    id: 'stock_hv',
    slot: 'stock',
    name: '重型枪托',
    price: 224000,
    tier: 3,
    eff: {
      recoil: .78,
      move: .94
    },
    desc: '重，但几乎不跳。'
  },
  /* ----- 战术 ----- */
  laser: {
    id: 'laser',
    slot: 'tactical',
    name: '激光指示器',
    price: 72000,
    tier: 1,
    eff: {
      spread: .92
    },
    desc: '腰射精度明显提升。'
  },
  light: {
    id: 'light',
    slot: 'tactical',
    name: '战术手电',
    price: 36000,
    tier: 1,
    eff: {
      spread: .98
    },
    desc: '照出别人，也照出自己。'
  },
  bipod: {
    id: 'bipod',
    slot: 'tactical',
    name: '两脚架',
    price: 158000,
    tier: 2,
    eff: {
      recoil: .80,
      move: .92
    },
    desc: '站定射击极稳，移动变慢。'
  },
  grip_fg: {
    id: 'grip_fg',
    slot: 'tactical',
    name: '前护木握把',
    price: 236000,
    tier: 3,
    eff: {
      recoil: .84,
      spread: .94,
      move: .97
    },
    desc: '导轨上多长出一只手。'
  }
};

/** 某槽位、某武器平台可用的配件 */
function MODS_BY_SLOT(slot, weaponId) {
  var p = weaponId ? platformOf(weaponId) : null;
  return Object.values(MODS).filter(function (m) {
    return m.slot === slot && (!m.for || !p || m.for.includes(p));
  });
}

/* ---------- 数值区间（用于进度条） ---------- */
var MOD_STAT_RANGE = {
  dmg: [0, 140],
  rpm: [0, 1300],
  range: [0, 1600],
  pen: [0, 2],
  spread: [0, 10],
  recoil: [0, 8],
  reload: [0, 3.6],
  mag: [0, 90],
  move: [.8, 1.2]
};

/* ---------- 改装存储 ---------- */
var ModSystem = {
  ensure: function ensure(save) {
    if (!save.mods) save.mods = {}; // weaponId → { muzzle, barrel, ... }
    if (!Array.isArray(save.ownedMods)) save.ownedMods = [];
    return save.mods;
  },
  of: function of(save, weaponId) {
    this.ensure(save);
    if (!save.mods[weaponId]) save.mods[weaponId] = {};
    return save.mods[weaponId];
  },
  installed: function installed(save, weaponId, slot) {
    var m = this.of(save, weaponId);
    return m[slot] ? MODS[m[slot]] || null : null;
  },
  /** 按配件叠加计算最终武器属性 */effective: function effective(save, weaponId) {
    var base = WEAPONS[weaponId];
    if (!base) return null;
    var m = this.of(save, weaponId);
    var e = {
      w: base.w,
      rpm: base.rpm,
      spread: base.spread,
      recoil: base.recoil,
      mag: base.mag,
      reload: base.reload,
      range: base.range,
      pen: base.pen
    };
    var move = 1;
    for (var _i = 0, _MOD_SLOTS = MOD_SLOTS; _i < _MOD_SLOTS.length; _i++) {
      var slot = _MOD_SLOTS[_i];
      var id = m[slot.id];
      var mod = id ? MODS[id] : null;
      if (!mod) continue;
      var f = mod.eff || {};
      if (f.dmg) e.w *= f.dmg;
      if (f.rpm) e.rpm *= f.rpm;
      if (f.spread) e.spread *= f.spread;
      if (f.recoil) e.recoil *= f.recoil;
      if (f.mag) e.mag += f.mag;
      if (f.reload) e.reload *= f.reload;
      if (f.range) e.range *= f.range;
      if (f.pen) e.pen += f.pen;
      if (f.move) move *= f.move;
    }
    e.dmg = Math.round(e.w * 10) / 10;
    e.w = e.dmg;
    e.rpm = Math.round(e.rpm);
    e.spread = Math.round(e.spread * 100) / 100;
    e.recoil = Math.round(e.recoil * 100) / 100;
    e.mag = Math.round(e.mag);
    e.reload = Math.round(e.reload * 100) / 100;
    e.range = Math.round(e.range);
    e.pen = Math.round(e.pen * 100) / 100;
    e.move = Math.round(move * 100) / 100;
    e.name = base.name;
    e.short = base.short;
    e.type = base.type;
    e.auto = base.auto;
    e.sound = base.sound;
    e.value = base.value;
    e.pellets = base.pellets;
    e.speed = base.speed;
    e.stats = base.stats;
    e.desc = base.desc;
    e.hidden = base.hidden;
    e.id = weaponId;
    e.baseId = weaponId;
    e.modded = true;
    return e;
  },
  /** 对比基准（原厂） */base: function base(weaponId) {
    var b = WEAPONS[weaponId];
    if (!b) return null;
    return {
      dmg: b.w,
      w: b.w,
      rpm: b.rpm,
      spread: b.spread,
      recoil: b.recoil,
      mag: b.mag,
      reload: b.reload,
      range: b.range,
      pen: b.pen,
      move: 1
    };
  },
  /** 枪械 + 全部配件的总价（战备用） */value: function value(save, weaponId) {
    var m = this.of(save, weaponId);
    var v = 0;
    for (var _i2 = 0, _MOD_SLOTS2 = MOD_SLOTS; _i2 < _MOD_SLOTS2.length; _i2++) {
      var slot = _MOD_SLOTS2[_i2];
      var id = m[slot.id];
      if (id && MODS[id]) v += MODS[id].price;
    }
    return v;
  },
  /** 改装数 */count: function count(save, weaponId) {
    var m = this.of(save, weaponId);
    return MOD_SLOTS.filter(function (s) {
      return m[s.id];
    }).length;
  },
  install: function install(save, weaponId, modId) {
    var mod = MODS[modId];
    if (!mod) return {
      ok: false,
      msg: '未知配件'
    };
    this.ensure(save);
    var m = this.of(save, weaponId);
    if (m[mod.slot] === modId) return {
      ok: false,
      msg: '已经装上了'
    };
    if (!save.ownedMods.includes(modId)) {
      if (save.credits < mod.price) return {
        ok: false,
        msg: '虫币不足，需要 ◇' + fmtMoney(mod.price)
      };
      save.credits -= mod.price;
      save.ownedMods.push(modId);
    }
    var old = m[mod.slot];
    m[mod.slot] = modId;
    return {
      ok: true,
      old: old,
      mod: mod
    };
  },
  remove: function remove(save, weaponId, slot) {
    var m = this.of(save, weaponId);
    var old = m[slot];
    m[slot] = null;
    return old ? MODS[old] : null;
  },
  clear: function clear(save, weaponId) {
    this.ensure(save);
    var removed = [];
    var m = save.mods[weaponId] || {};
    for (var s in m) if (m[s]) removed.push(MODS[m[s]]);
    save.mods[weaponId] = {};
    return removed;
  }
};
window.MOD_SLOTS = MOD_SLOTS;
window.MODS = MODS;
window.MOD_STAT_LABEL = MOD_STAT_LABEL;
window.MOD_STAT_UP = MOD_STAT_UP;
window.MOD_STAT_ORDER = MOD_STAT_ORDER;
window.MOD_STAT_UNIT = MOD_STAT_UNIT;
window.MOD_STAT_RANGE = MOD_STAT_RANGE;
window.MOD_TIER_COLOR = MOD_TIER_COLOR;
window.MOD_TIER_NAME = MOD_TIER_NAME;
window.MODS_BY_SLOT = MODS_BY_SLOT;
window.GUN_PLATFORMS = GUN_PLATFORMS;
window.PLATFORM_WEAPONS = PLATFORM_WEAPONS;
window.platformOf = platformOf;
window.slotsOf = slotsOf;
window.ModSystem = ModSystem;