/* =========================================================
   game.js — 主控：存档 / 行动状态机 / 循环 / 战斗结算 / 撤离
   ========================================================= */
'use strict';

function _callSpread(a, e, l) { return a.apply(e, l); }
function _toConsumableArray(t) { var m = _iterableToArray(t); return m === t ? _arrayLikeToArray(t) : m || _unsupportedIterableToArray(t) || _nonIterableSpread(); }
function _nonIterableSpread() { throw new TypeError("Invalid attempt to spread non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); }
function _iterableToArray(r) { var e = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"]; if (Array.isArray(r) && (null == e || e === ("undefined" != typeof Symbol && [][Symbol.iterator]) || e === []["@@iterator"])) return r; if (null != e) { for (var t, o = [], a = e.call(r); !(t = a.next()).done;) o.push(t.value); return o; } }
function _createForOfIteratorHelper(e, t) { var _n = "undefined" != typeof Symbol && e[Symbol.iterator] || e["@@iterator"]; if (!_n) { if (Array.isArray(e) || (_n = _unsupportedIterableToArray(e)) || t && e && "number" == typeof e.length) { _n && (e = _n); var o = 0, F = function F() {}; return { s: F, n: function n() { return o >= e.length ? { done: !0 } : { done: !1, value: e[o++] }; }, e: function e(r) { throw r; }, f: F }; } throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); } var a, u, i = !0; return { s: function s() { _n = _n.call(e); }, n: function n() { i = !0; var r = _n.next(); return r.done ? { done: !0 } : { value: r.value, done: i = !1 }; }, e: function e(r) { a = !0, u = r; }, f: function f() { try { i || null == _n.return || _n.return(); } finally { if (a) throw u; } } }; }
function _unsupportedIterableToArray(t, e) { if (t) { if ("string" == typeof t) return _arrayLikeToArray(t, e); var o = {}.toString.call(t).slice(8, -1); return "Object" === o && t.constructor && (o = t.constructor.name), "Map" === o || "Set" === o ? Array.from(t) : "Arguments" === o || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(o) ? _arrayLikeToArray(t, e) : void 0; } }
function _arrayLikeToArray(r, a) { (null == a || a > r.length) && (a = r.length); for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e]; return n; }
var SAVE_DEFAULT = function SAVE_DEFAULT() {
  return {
    version: 1,
    owner: 'local',
    // 'local' = 未登录档案；'acct:账号名' = 某账号的档案
    economyV2: true,
    bgTheme: 'default',
    bgColor: null,
    credits: BAL.START_CREDITS,
    worms: {
      green: {
        downed: false
      },
      yellow: {
        downed: false
      },
      purple: {
        downed: false
      }
    },
    loadout: {
      weapons: {
        green: 'rifle77',
        yellow: 'smg9',
        purple: 'shot12'
      },
      armorTier: {
        green: 1,
        yellow: 1,
        purple: 1
      },
      bonusArmor: {
        green: 0,
        yellow: 0,
        purple: 0
      },
      bonusHp: {
        green: 0,
        yellow: 0,
        purple: 0
      },
      eliteArmor: 0,
      eliteHelmet: 0,
      carryBonus: 0,
      ammoBonus: 0,
      acidResist: 0,
      radar: false,
      accuracy: 0
    },
    consumables: {
      medkit: 2,
      grenade: 2,
      smoke: 1
    },
    ownedWeapons: ['rifle77', 'smg9', 'shot12'],
    ownedGear: [],
    activeWorm: 'green',
    stash: [],
    gear: GEAR_DEFAULT(),
    mods: {},
    // weaponId → { muzzle, barrel, sight, grip, mag, stock, tactical }
    ownedMods: [],
    stashCap: 40,
    ammo: 0,
    market: {
      day: 0,
      seed: 1,
      bought: {}
    },
    redeemed: [],
    reviveCount: 0,
    tutorialDone: false,
    keys: {
      up: 'w',
      down: 's',
      left: 'a',
      right: 'd',
      ability: 'shift',
      reload: 'r',
      grenade: 'g',
      medkit: '1',
      smoke: '2',
      interact: 'e',
      extract: 'f',
      inventory: 'tab',
      pause: 'escape',
      mute: 'm',
      cycle: 'q',
      knife: 'v'
    },
    unlockedMaps: ['pipes'],
    stats: {
      raids: 0,
      extracts: 0,
      kills: 0,
      earned: 0,
      loot: 0,
      best: 0,
      bossKills: 0
    },
    welcomed: false,
    lastMap: 0,
    lastDiff: 0
  };
};
var Game = {
  save: null,
  state: 'title',
  // title | hangar | raid | result
  g: null,
  raf: 0,
  lastT: 0,
  _acc: 0,
  titleT: 0,
  init: function init() {
    var loaded = Store.load();
    this.save = loaded || SAVE_DEFAULT();
    // 老存档没有 owner 字段：默认算"未登录档案"；
    // 若本机留下过登录记录，就认领给那个账号，避免换账号时互相顶掉
    if (!this.save.owner) {
      var lastUser = '';
      try {
        lastUser = (localStorage.getItem('three_grubs_last_user') || '').trim().toLowerCase();
      } catch (e) {}
      this.save.owner = lastUser ? 'acct:' + lastUser : 'local';
    }
    // 物价 ×100 版本：老存档一次性补 99 万
    if (loaded && !this.save.economyV2) {
      this.save.credits = (this.save.credits || 0) + 990000;
      this.save.economyV2 = true;
    }
    // 迁移/补全
    var def = SAVE_DEFAULT();
    for (var k in def) if (this.save[k] === undefined) this.save[k] = def[k];
    for (var _k in def.loadout) if (this.save.loadout[_k] === undefined) this.save.loadout[_k] = def.loadout[_k];
    for (var _k2 in def.stats) if (this.save.stats[_k2] === undefined) this.save.stats[_k2] = def.stats[_k2];
    if (this.save.activeWorm === undefined) this.save.activeWorm = def.activeWorm;
    if (!this.save.stash) this.save.stash = [];
    if (window.GearStats) GearStats.ensure(this.save);
    if (window.ModSystem) ModSystem.ensure(this.save);
    if (this.save.stashCap === undefined) this.save.stashCap = def.stashCap;
    if (this.save.ammo === undefined) this.save.ammo = 0;
    if (!this.save.market) this.save.market = {
      day: 0,
      seed: 1,
      bought: {}
    };
    if (!this.save.redeemed) this.save.redeemed = [];
    if (this.save.reviveCount === undefined) this.save.reviveCount = 0;
    if (this.save.tutorialDone === undefined) this.save.tutorialDone = false;
    if (!this.save.keys) this.save.keys = Object.assign({}, SAVE_DEFAULT().keys);else {
      var dk = SAVE_DEFAULT().keys;
      for (var _k3 in dk) if (!this.save.keys[_k3]) this.save.keys[_k3] = dk[_k3];
    }
    if (this.save.loadout.eliteArmor === undefined) this.save.loadout.eliteArmor = 0;
    if (this.save.loadout.eliteHelmet === undefined) this.save.loadout.eliteHelmet = 0;
    if (!this.save.bgTheme) this.save.bgTheme = 'default';
    if (this.save.credits > BAL.CREDIT_CAP) this.save.credits = BAL.CREDIT_CAP;
    this.persist();
    UI.applyBgTheme(this.save);
    Render.init($('#game-canvas'));
    Input.init($('#game-canvas'));
    this.bindUI();
    this.startTitle();
  },
  persist: function persist() {
    this.save.lastSaved = Date.now();
    Store.save(this.save);
    // 同步到按账号隔离的档案库，换账号再换回来不会丢
    if (this.save.owner) Store.archivePut(this.save.owner, this.save);
    if (window.Auth) Auth.sync();
  },
  /** 加虫币（自动封顶 2199M），返回实际到账 */addCredits: function addCredits(n) {
    var cap = BAL.CREDIT_CAP;
    var before = this.save.credits || 0;
    var next = Math.min(cap, Math.max(0, before + n));
    this.save.credits = next;
    return next - before;
  },
  /* =========================================================
     标题画面
     ========================================================= */
  startTitle: function startTitle() {
    var _this = this;
    this.state = 'title';
    UI.gotoScreen('title');
    Audio2.init();
    var tc = $('#title-canvas');
    var tctx = tc.getContext('2d');
    var resize = function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      tc.width = innerWidth * dpr;
      tc.height = innerHeight * dpr;
      tc.style.width = innerWidth + 'px';
      tc.style.height = innerHeight + 'px';
      tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    this.titleT = 0;
    var _titleLoop = function titleLoop(ts) {
      if (_this.state !== 'title') return;
      var t = ts / 1000;
      _this.titleT = t;
      tctx.setTransform(Math.min(devicePixelRatio || 1, 2), 0, 0, Math.min(devicePixelRatio || 1, 2), 0, 0);
      Render.drawTitleScene(tctx, innerWidth, innerHeight, t, WORMS);
      requestAnimationFrame(_titleLoop);
    };
    requestAnimationFrame(_titleLoop);
    // 存档信息
    var s = this.save;
    $('#title-save-info').textContent = "\u6863\u6848\uFF1A\u5DF2\u884C\u52A8 ".concat(s.stats.raids, " \u6B21 / \u64A4\u79BB ").concat(s.stats.extracts, " \u6B21 / \u866B\u5E01 \u25C7").concat(fmt(s.credits));
    Audio2.startMusic('menu');
  },
  /* =========================================================
     大厅
     ========================================================= */
  gotoHangar: function gotoHangar() {
    var _this2 = this;
    this.state = 'hangar';
    UI.gotoScreen('hangar');
    Audio2.stopMusic();
    Audio2.startMusic('menu');
    UI._tip = TIPS[Math.floor(Math.random() * TIPS.length)];
    // 出战干员：优先沿用上次选择，若在医疗舱则换一条可用的
    var sel = WORMS.findIndex(function (w) {
      return w.id === _this2.save.activeWorm;
    });
    if (sel < 0 || this.save.worms[WORMS[sel].id].downed) {
      sel = WORMS.findIndex(function (w) {
        return !_this2.save.worms[w.id].downed;
      });
      if (sel < 0) sel = 0;
    }
    UI.selectedWorm = sel;
    UI.selectedMap = this.save.lastMap != null ? this.save.lastMap : 0;
    UI.selectedDiff = this.save.lastDiff != null ? this.save.lastDiff : 0;
    if (!this.save.unlockedMaps.includes(MAPS[UI.selectedMap].id)) UI.selectedMap = 0;
    UI.renderHangar(this.save);
    setText('#prep-note', '保险箱默认开启 · 点击角色切换');
    if (!this.save.welcomed) {
      this.save.welcomed = true;
      this.persist();
      setTimeout(function () {
        if (_this2.state !== 'hangar' || $('#modal').classList.contains('show')) return;
        UI.toastModal('三个蛆行动', "\u4E09\u6761\u86C6\uFF0C\u6BCF\u6B21\u53EA\u6D3E\u4E00\u6761\uFF0C\u6CA1\u6709\u961F\u53CB\u3002<br>\n          \u2460 \u9009\u86C6\u3000\u2461 \u641C\u7269\u8D44\u3000\u2462 \u6253\u6216\u8EB2\u3000\u2463 \u64A4\u79BB<br>\n          \u9635\u4EA1\u4F1A\u4E22\u5B89\u5168\u7BB1\u5916\u7684\u7269\u8D44\uFF0C\u5E72\u5458\u8FDB\u533B\u7597\u8231\u3002<br>\n          \u7269\u8D44\u8FDB\u4ED3\u5E93\uFF0C\u56DE\u5927\u5385\u51FA\u552E\u3002");
      }, 400);
    }
    setTimeout(function () {
      return UI.maybeTutorial();
    }, 900);
  },
  /* =========================================================
     开始行动
     ========================================================= */
  /** 返回不能出发的原因（没有则 null） */
  deployBlock: function deployBlock() {
    var save = this.save;
    var mapCfg = MAPS[UI.selectedMap];
    var alive = WORMS.filter(function (w) {
      return !save.worms[w.id].downed;
    });
    if (!alive.length) {
      return {
        title: '全员在医疗舱',
        body: '三条蛆都躺在医疗舱里。先复苏一条，或者重置档案。'
      };
    }
    var op = WORMS[UI.selectedWorm];
    if (!op || save.worms[op.id].downed) op = alive[0];
    var knife = !!UI.knifeMode;
    var gear = knife ? 0 : UI.gearScore(save, op.id);
    if (!knife && gear < (mapCfg.minGear || 0)) {
      return {
        title: '战备不足',
        body: "\u300C".concat(mapCfg.short, "\u300D\u51C6\u5165\u6218\u5907 <b style=\"color:#ffb02e\">\u25C7").concat(fmt(mapCfg.minGear), "</b>\uFF0C\u5F53\u524D\u300C").concat(op.name, "\u300D\u6218\u5907 <b style=\"color:#ff8a7d\">\u25C7").concat(fmt(gear), "</b>\u3002<br><br>\n        \u63D0\u5347\u65B9\u5F0F\uFF1A\u6539\u67AA\u53F0\u6362\u67AA\u4E0E\u88C5\u914D\u4EF6\u3001\u519B\u68B0\u5904\u4E70\u62A4\u7532\u5F3A\u5316\uFF1B\u4E5F\u53EF\u4EE5\u6362\u4E00\u6761\u6218\u5907\u66F4\u9AD8\u7684\u86C6\u3002<br>\n        \u6216\u8005\u5207\u5230\u300C\u8DD1\u5200\u300D\u6A21\u5F0F\uFF1A\u6218\u5907 0\uFF0C\u53EA\u5E26\u4E00\u628A\u86C6\u5200\uFF0C\u7269\u8D44 +25%\u3002")
      };
    }
    return null;
  },
  /** 部署前的二次确认 */askDeploy: function askDeploy() {
    var _this3 = this;
    if (this.state !== 'hangar' || this.g) return;
    var modal = document.getElementById('modal');
    if (modal && modal.classList.contains('show')) return;
    var block = this.deployBlock();
    if (block) {
      UI.toastModal(block.title, block.body);
      return;
    }
    var save = this.save;
    var mapCfg = MAPS[UI.selectedMap];
    var diff = DIFFICULTIES[UI.selectedDiff];
    var alive = WORMS.filter(function (w) {
      return !save.worms[w.id].downed;
    });
    var op = WORMS[UI.selectedWorm];
    if (!op || save.worms[op.id].downed) op = alive[0];
    var knife = !!UI.knifeMode;
    var gear = knife ? 0 : UI.gearScore(save, op.id);
    var cons = save.consumables || {};
    var ammo = save.ammo || 0;
    UI.hideModal();
    $('#modal-title').textContent = '确认出发';
    $('#modal-body').innerHTML = "\n      <div class=\"deploy-confirm\">\n        <div class=\"dc-head\"><b>".concat(mapCfg.name, "</b><span>").concat(diff.name, "</span></div>\n        <div class=\"dc-grid\">\n          <div><span>\u51FA\u6218\u5E72\u5458</span><b style=\"color:").concat(op.color, "\">\u300E").concat(op.name, "\u300F</b></div>\n          <div><span>\u884C\u52A8\u6A21\u5F0F</span><b>").concat(knife ? '跑刀' : '常规', "</b></div>\n          <div><span>\u6218\u5907</span><b>").concat(knife ? '◇0（无视准入）' : '◇' + fmt(gear), "</b></div>\n          <div><span>\u989D\u5916\u5907\u5F39</span><b>").concat(knife ? '不适用' : ammo + ' 发', "</b></div>\n          <div><span>\u6D88\u8017\u54C1</span><b>").concat(knife ? '无' : "\u533B\u7597\u5305\xD7".concat(cons.medkit || 0, " \xB7 \u624B\u96F7\xD7").concat(cons.grenade || 0, " \xB7 \u70DF\u96FE\xD7").concat(cons.smoke || 0), "</b></div>\n          <div><span>\u4ED3\u5E93</span><b>").concat((save.stash || []).length, " / ").concat(save.stashCap || 40, " \u683C</b></div>\n        </div>\n        <p class=\"dc-warn\">").concat(knife ? '跑刀模式：只带一把蛆刀，无护甲、无消耗品；带出物资价值 +25%。阵亡或超时仍会损失安全箱以外的物资。' : '阵亡或超时：除安全箱里的 3 件物资外全部丢失，出战的蛆将进入医疗舱。', "</p>\n        <div class=\"dc-actions\">\n          <button class=\"btn btn-primary\" id=\"dc-confirm\">\u786E\u8BA4\u51FA\u53D1</button>\n          <button class=\"btn btn-ghost\" id=\"dc-cancel\">\u518D\u60F3\u60F3</button>\n        </div>\n      </div>");
    UI.showModal();
    setTimeout(function () {
      var b = $('#dc-confirm');
      if (b) b.focus();
    }, 40);
    $('#dc-confirm').onclick = function () {
      UI.hideModal();
      Audio2.play('ui_big');
      _this3.startRaid();
    };
    $('#dc-cancel').onclick = function () {
      return UI.hideModal();
    };
  },
  startRaid: function startRaid() {
    var _this4 = this;
    if (this.state === 'raid') return;
    var save = this.save;
    var mapCfg = MAPS[UI.selectedMap];
    var diffIdx = UI.selectedDiff;
    var diff = DIFFICULTIES[diffIdx];
    var block = this.deployBlock();
    if (block) {
      UI.toastModal(block.title, block.body);
      return;
    }
    var knifeMode = !!UI.knifeMode;
    // 单人渗透：只能带一条蛆进场
    var aliveWorms = WORMS.filter(function (w) {
      return !save.worms[w.id].downed;
    });
    var operator = WORMS[UI.selectedWorm];
    if (!operator || save.worms[operator.id].downed) {
      operator = aliveWorms[0];
      UI.selectedWorm = WORMS.indexOf(operator);
    }
    Audio2.init();
    Audio2.resume();
    this.state = 'raid';
    UI.gotoScreen('raid');
    Audio2.startMusic('raid');
    // 联机：使用房间同一地图种子
    var coopedMapCfg = mapCfg;
    if (window.Coop && Coop.isActive() && Coop.room && Coop.room.seed) {
      coopedMapCfg = Object.assign({}, mapCfg, {
        seed: Coop.room.seed
      });
    }
    // 清理上一次行动遗留的遮罩
    UI.hideModal();
    $('#raid-paused').classList.remove('show');
    $('#inventory-overlay').classList.remove('show');
    $('#channel-ui').classList.remove('show');
    $('#interact-hint').classList.remove('show');
    $('#boss-bar').classList.remove('show');
    $('#event-feed').innerHTML = '';
    $('#subtitle').classList.remove('show');
    $('#center-toast').classList.remove('show');
    var world = MapGen.generate(coopedMapCfg, diffIdx + 1);
    var g = {
      map: world.map,
      mapCfg: coopedMapCfg,
      diff: diff,
      diffIdx: diffIdx,
      knife: knifeMode,
      spawn: world.spawn,
      extracts: world.extracts,
      containers: world.containers,
      props: world.props,
      puddles: world.puddles,
      enemies: [],
      bullets: [],
      acids: [],
      grenades: [],
      smokes: [],
      groundItems: [],
      particles: new Particles(1800),
      popups: [],
      flashes: [],
      worms: [],
      active: null,
      camera: new Camera(),
      time: 0,
      timeLeft: mapCfg.time,
      explored: new Uint8Array(world.map.w * world.map.h),
      lootList: [],
      lootValue: 0,
      squadWeight: 0,
      consumables: knifeMode ? {
        medkit: 0,
        grenade: 0,
        smoke: 0
      } : Object.assign({}, save.consumables),
      containersOpened: 0,
      kills: 0,
      dmgDealt: 0,
      hurtFlash: 0,
      collectFlash: 0,
      hitMarkerT: 0,
      mouseWorld: {
        x: 0,
        y: 0
      },
      mouseScreen: {
        x: 0,
        y: 0
      },
      inputState: {
        up: false,
        down: false,
        left: false,
        right: false,
        fire: false,
        reload: false
      },
      paused: false,
      invOpen: false,
      ended: false,
      inExtract: null,
      channeling: false,
      channelT: 0,
      nearestExtract: null,
      boss: null,
      bossSpawned: false,
      bossSpawn: world.bossSpawn,
      slowMul: 1,
      noise: 0,
      fHeld: false,
      time0: performance.now()
    };
    // 引用存档中的装备加成
    g.meta = save;
    g.loadout = save.loadout;
    // —— 状态对象上的回调桥接（实体层通过 g.xxx 调用） ——
    g.popup = function (x, y, t, c, s) {
      return Game.popup(x, y, t, c, s);
    };
    g.feed = function (t, k) {
      return UI.feed(g, t, k);
    };
    g.toast = function (t, s) {
      return UI.toast(g, t, s);
    };
    g.subtitle = function (t, d) {
      return UI.subtitle(t, d);
    };
    g.logEvent = function (t, k) {
      return UI.feed(g, t, k);
    };
    g.onWormHurt = function (w, d, s) {
      return Game.onWormHurt(w, d, s);
    };
    g.onWormDowned = function (w) {
      return Game.onWormDowned(w);
    };
    g.onEnemyAlert = function (e) {
      return Game.onEnemyAlert(e);
    };
    g.onEnemyKilled = function (e, s) {
      return Game.onEnemyKilled(e, s);
    };
    g.onBossKilled = function (b) {
      return Game.onBossKilled(b);
    };
    g.spawnEnemy = function (t, x, y) {
      return Game.spawnEnemy(t, x, y, g);
    };
    this.g = g;
    // 相机
    g.camera.w = Render.W;
    g.camera.h = Render.H;
    g.camera.x = world.spawn.x;
    g.camera.y = world.spawn.y;

    // 行动契约
    var pool = CONTRACTS.filter(function (c) {
      return !c.onlyBoss || mapCfg.boss;
    });
    g.contract = pick(pool);

    // 生成蛆虫：单人渗透，只带选中的一条
    var pw = new Worm(operator, world.spawn.x, world.spawn.y, true, g);
    g.worms.push(pw);
    g.active = pw;
    g.operator = operator;
    save.activeWorm = operator.id;
    // 交易行买的弹药：部署时一次性带入（跑刀无枪，不消耗）
    if (!knifeMode && (save.ammo || 0) > 0) {
      pw.reserve += save.ammo;
      this.feed('额外备弹 +' + save.ammo + ' 发', 'cyan');
      save.ammo = 0;
    }
    this.persist();

    // 敌人
    var _iterator = _createForOfIteratorHelper(world.enemySpawns),
      _step;
    try {
      for (_iterator.s(); !(_step = _iterator.n()).done;) {
        var sp = _step.value;
        this.spawnEnemy(sp.type, sp.x, sp.y, g);
      }
      // 接触发式提示
    } catch (err) {
      _iterator.e(err);
    } finally {
      _iterator.f();
    }
    this.subtitle(pick(SUBTITLES.start));
    if (knifeMode) {
      this.feed('跑刀模式 · 战备 0 · 只带一把蛆刀', 'gold');
      this.feed('跑刀加成：带出物资价值 +25%', 'gold');
    } else {
      this.feed('单人渗透 · ' + operator.name + ' 已进入 ' + mapCfg.short, 'cyan');
    }
    this.feed('目标：搜刮物资，撤离带出', '');
    setTimeout(function () {
      if (_this4.state !== 'raid') return;
      _this4.subtitle(knifeMode ? operator.name + '：刀在嘴里，货在别人箱子里。' : operator.name + '：只有我一个。别指望有人来拉你。');
    }, 4200);
    UI.initHud(g);
    // BOSS 提前提示
    if (mapCfg.boss) {
      setTimeout(function () {
        if (_this4.state === 'raid') {
          _this4.feed('侦测到大型生命信号 · 巢母在深处呼吸', 'red');
          _this4.subtitle(pick(SUBTITLES.boss));
        }
      }, 2500);
    }
    // 首次教程提示
    setTimeout(function () {
      if (_this4.state === 'raid' && g.time < 8) _this4.subtitle('靠近箱子按 E 搜刮，发光的东西可以直接捡。撤离点按住 F。', 5000);
    }, 8000);
    this.lastT = performance.now();
    this._acc = 0;
  },
  spawnEnemy: function spawnEnemy(type, x, y, g) {
    g = g || this.g;
    var diff = g.diff;
    var e = new Enemy(type, x, y, g, {
      hpMul: type === 'queen' ? 1 + g.diffIdx * .2 : 1 + (g.diffIdx - 1) * .18,
      dmgMul: diff.dmgMul * (type === 'queen' ? 1.1 : 1)
    });
    if (type === 'queen') {
      e.isBoss = true;
      g.boss = e;
    }
    g.enemies.push(e);
    return e;
  },
  spawnBoss: function spawnBoss() {
    var g = this.g;
    if (g.bossSpawned || !g.bossSpawn) return;
    g.bossSpawned = true;
    var b = this.spawnEnemy('queen', g.bossSpawn.x, g.bossSpawn.y, g);
    b.summonT = 2;
    Shake.add(14, 1);
    this.feed('巢母苏醒了', 'red');
    this.toast('巢母苏醒', '');
    Audio2.play('fail', {
      vol: .35
    });
    $('#boss-bar').classList.add('show');
    setText('#boss-name', '巢母 · ' + g.mapCfg.short);
  },
  /* =========================================================
     主循环
     ========================================================= */
  loop: function loop(ts) {
    Game.raf = requestAnimationFrame(Game.loop);
    var now = ts;
    var dt = (now - Game.lastT) / 1000;
    Game.lastT = now;
    if (dt > .1) dt = .1;
    if (Game.state === 'raid' && Game.g) {
      if (!Game.g.paused) Game.simulate(Game.g, dt);
      Game.renderRaid(Game.g, dt);
    }
    Input.endFrame();
  },
  simulate: function simulate(g, dt) {
    // 联机：向云端推送本机位置（内部已限流）
    if (window.Coop && Coop.isActive()) Coop.pushState(g);
    g.time += dt;
    if (g.timeLeft > 0) g.timeLeft -= dt;
    g.hurtFlash = Math.max(0, g.hurtFlash - dt * 2.2);
    g.collectFlash = Math.max(0, g.collectFlash - dt * 2.6);
    g.hitMarkerT = Math.max(0, g.hitMarkerT - dt * 3);
    if (g.slowMul < 1) g.slowMul = Math.min(1, g.slowMul + dt * 1.5);
    this.handleInput(g, dt);
    this.updateMouse(g);

    // 视野探索
    this.explore(g);

    // 蛆虫
    var _iterator2 = _createForOfIteratorHelper(g.worms),
      _step2;
    try {
      for (_iterator2.s(); !(_step2 = _iterator2.n()).done;) {
        var w = _step2.value;
        if (w.alive) w.update(dt, g);
      }
      // 敌人（AI 周期性刷新流场与标记）
    } catch (err) {
      _iterator2.e(err);
    } finally {
      _iterator2.f();
    }
    var aiTick = Math.floor(g.time / .35);
    if (aiTick !== this._aiTick) {
      this._aiTick = aiTick;
      AI.rebuild(g);
      var act = g.active;
      var _iterator3 = _createForOfIteratorHelper(g.enemies),
        _step3;
      try {
        for (_iterator3.s(); !(_step3 = _iterator3.n()).done;) {
          var e = _step3.value;
          if (!e.alive) continue;
          var pd = act && act.alive ? dist(e.x, e.y, act.x, act.y) : 9999;
          if (!e.marked && pd < 660) {
            if (pd < 240 || AI.hasLOS(g, e.x, e.y, act.x, act.y, 680)) e.marked = true;
          }
        }
      } catch (err) {
        _iterator3.e(err);
      } finally {
        _iterator3.f();
      }
    }
    var _iterator4 = _createForOfIteratorHelper(g.enemies),
      _step4;
    try {
      for (_iterator4.s(); !(_step4 = _iterator4.n()).done;) {
        var _e = _step4.value;
        if (_e.alive) _e.update(dt, g);
      }

      // BOSS 触发：靠近大房间
    } catch (err) {
      _iterator4.e(err);
    } finally {
      _iterator4.f();
    }
    if (g.mapCfg.boss && !g.bossSpawned) {
      if (g.active && g.active.alive) {
        var d = dist(g.active.x, g.active.y, g.bossSpawn.x, g.bossSpawn.y);
        if (d < 460 || g.time > 145) this.spawnBoss();
      }
    }
    this.updateBullets(g, dt);
    this.updateAcids(g, dt);
    this.updateGrenades(g, dt);
    this.updateSmokes(g, dt);
    this.updateGroundItems(g, dt);
    this.updateExtraction(g, dt);
    this.updateCracking(g, dt);
    this.updateRadar(g, dt);

    // 粒子/飘字/闪光
    g.particles.update(dt);
    for (var i = g.popups.length - 1; i >= 0; i--) {
      var p = g.popups[i];
      p.life -= dt;
      p.y -= 34 * dt;
      p.x += (p.vx || 0) * dt;
      if (p.life <= 0) g.popups.splice(i, 1);
    }
    for (var _i = g.flashes.length - 1; _i >= 0; _i--) {
      g.flashes[_i].life -= dt;
      if (g.flashes[_i].life <= 0) g.flashes.splice(_i, 1);
    }
    Shake.update(dt);

    // 相机
    var cam = g.camera;
    cam.w = Render.W;
    cam.h = Render.H;
    var a = g.active;
    if (a && a.alive) {
      // 朝鼠标方向偏移
      var offX = clamp((g.mouseScreen.x - Render.W / 2) * .22, -110, 110);
      var offY = clamp((g.mouseScreen.y - Render.H / 2) * .22, -80, 80);
      var z = clamp(Render.W / 1500, .82, 1.15);
      cam.zoom = lerp(cam.zoom, z, 1 - Math.exp(-4 * dt));
      cam.follow(a.x + offX / cam.zoom, a.y + offY / cam.zoom, dt, 7);
    }
    cam.shakeX = Shake.x;
    cam.shakeY = Shake.y;

    // HUD 在渲染阶段更新（节流），这里只做必要的战斗状态检查

    // 结束条件
    if (!g.ended) {
      if (!g.worms.some(function (w) {
        return w.alive;
      })) this.endRaid(false, 'wipe');else if (g.timeLeft <= 0) this.endRaid(false, 'timeout');
    }
    // 清理「单次按下」状态：一次按键只触发一次，避免连触发
    Input.endFrame();
  },
  updateMouse: function updateMouse(g) {
    var m = Input.mouse;
    g.mouseScreen.x = m.x;
    g.mouseScreen.y = m.y;
    var w = g.camera.screenToWorld(m.x + Shake.x, m.y + Shake.y);
    g.mouseWorld.x = w.x;
    g.mouseWorld.y = w.y;
  },
  keyDown: function keyDown(name) {
    var k = (this.save.keys || {})[name];
    return !!k && !!Input.keys[k];
  },
  keyHit: function keyHit(name) {
    var k = (this.save.keys || {})[name];
    return !!k && !!Input.pressed[k];
  },
  handleInput: function handleInput(g, dt) {
    var K = Input.keys;
    var I = g.inputState;
    var tm = Input.touchMove || {
      x: 0,
      y: 0
    };
    I.up = this.keyDown('up') || !!K['arrowup'] || tm.y < -.25;
    I.down = this.keyDown('down') || !!K['arrowdown'] || tm.y > .25;
    I.left = this.keyDown('left') || !!K['arrowleft'] || tm.x < -.25;
    I.right = this.keyDown('right') || !!K['arrowright'] || tm.x > .25;
    I.fire = Input.mouse.down;
    I.reload = this.keyHit('reload');
    var a = g.active;
    if (!a || !a.alive) return;
    if (this.keyHit('ability')) a.useAbility(g);
    if (this.keyHit('cycle')) this.cycleWorm();
    if (this.keyHit('grenade')) this.throwGrenade(g, a);
    if (this.keyHit('medkit')) this.useConsumable(g, 'medkit');
    if (this.keyHit('smoke')) this.useConsumable(g, 'smoke');
    if (this.keyHit('interact')) this.interact(g, a);
    if (this.keyHit('inventory')) this.toggleInventory(g);
    if (this.keyHit('knife')) this.togglePlayerKnife(g);
    if (this.keyHit('mute')) this.toggleMute();
    if (this.keyHit('pause')) {
      if (g.invOpen) this.toggleInventory(g);else this.togglePause(g);
    }
    // 按住撤离键（读秒在 updateExtraction 里推进）
    g.fHeld = this.keyDown('extract');
  },
  /** V 键：切刀 / 收刀 */togglePlayerKnife: function togglePlayerKnife(g) {
    var a = g.active;
    if (!a || !a.alive) return;
    if (g.channeling || g.paused || g.invOpen) return;
    var r = a.toggleKnife(g);
    if (!r.ok) {
      if (r.msg) this.feed(r.msg, '');
      return;
    }
    this.feed(r.knife ? '拔刀 · ' + r.name : '举枪 · ' + r.name, r.knife ? 'gold' : 'cyan');
    UI.updateHud(g);
  },
  cycleWorm: function cycleWorm() {
    var g = this.g;
    var alive = g.worms.filter(function (w) {
      return w.alive;
    });
    if (alive.length <= 1) {
      this.feed('单人渗透：没有可切换的队友', '');
      return;
    }
    var idx = alive.indexOf(g.active);
    var next = alive[(idx + 1) % alive.length];
    this.setActive(next);
    Audio2.play('swap');
    this.feed('切换 → 『' + next.def.name + '』', 'cyan');
  },
  setActive: function setActive(w) {
    var g = this.g;
    if (!w || !w.alive) return;
    g.active = w;
    w.isPlayer = true;
    g.channeling = false;
    g.channelT = 0;
    this.feed('『' + w.def.name + '』接管行动', '');
  },
  /* ---------- 交互 ---------- */interact: function interact(g, a) {
    // 最近的容器
    var best = null,
      bd = 70;
    var _iterator5 = _createForOfIteratorHelper(g.containers),
      _step5;
    try {
      for (_iterator5.s(); !(_step5 = _iterator5.n()).done;) {
        var c = _step5.value;
        if (c.done) continue;
        var d = dist(a.x, a.y, c.x, c.y);
        if (d < bd) {
          bd = d;
          best = c;
        }
      }
    } catch (err) {
      _iterator5.e(err);
    } finally {
      _iterator5.f();
    }
    if (best) {
      this.openContainer(g, best);
      return;
    }
    // 地面物品
    var gi = null,
      gd = 60;
    var _iterator6 = _createForOfIteratorHelper(g.groundItems),
      _step6;
    try {
      for (_iterator6.s(); !(_step6 = _iterator6.n()).done;) {
        var it = _step6.value;
        var _d = dist(a.x, a.y, it.x, it.y);
        if (_d < gd) {
          gd = _d;
          gi = it;
        }
      }
    } catch (err) {
      _iterator6.e(err);
    } finally {
      _iterator6.f();
    }
    if (gi) {
      this.pickupGround(g, gi);
      return;
    }
    // 撤离点（E 也接受）
    if (g.inExtract) {
      this.feed('撤离区：按住 F 读秒', 'cyan');
      return;
    }
    this.feed('附近没有可交互的东西', '');
  },
  openContainer: function openContainer(g, c) {
    if (c.done) return;
    // 保险箱：需要持续撬锁，不能一按就开
    if (c.lock && !c.cracking) {
      c.cracking = true;
      c.crackT = 0;
      g.cracking = c;
      this.feed('正在撬锁…保持不动', 'gold');
      // 撬锁噪音惊动附近敌人（投喂 AI 实际读取的状态字段）
      var _iterator7 = _createForOfIteratorHelper(g.enemies),
        _step7;
      try {
        for (_iterator7.s(); !(_step7 = _iterator7.n()).done;) {
          var e = _step7.value;
          if (!e.alive) continue;
          if (dist(e.x, e.y, c.x, c.y) > BAL.SAFE_LOUD_RADIUS) continue;
          e.state = 'chase';
          e.stateT = 3.5;
          e.searchT = 5;
          e.alertT = Math.max(e.alertT || 0, 3);
          e.lastSeen = {
            x: c.x,
            y: c.y
          };
          e.target = g.active;
        }
      } catch (err) {
        _iterator7.e(err);
      } finally {
        _iterator7.f();
      }
      return;
    }
    if (c.lock && c.cracking) return;
    c.done = true;
    c.opened = true;
    g.containersOpened++;
    var rar = this.rollRarity(c);
    var items = [];
    for (var i = 0; i < c.rolls; i++) {
      var rr = rar;
      if (i > 0) {
        // 后续格位以首格稀有度为中心向下浮动
        var r2 = Math.random();
        rr = Math.max(0, rar - (r2 < .35 ? 1 : r2 < .8 ? 2 : 3));
      }
      items.push(this.rollItem(g, rr));
    }
    c.loot = items;
    // 直接收入背包；超出负重部分掉地上
    for (var _i2 = 0, _items = items; _i2 < _items.length; _i2++) {
      var it = _items[_i2];
      this.collectItem(g, it);
    }
    Audio2.play(rar >= 4 ? 'epic' : rar >= 2 ? 'rare' : 'pickup');
    g.collectFlash = .5;
    if (items.length) {
      var best = _callSpread(Math.max, Math, _toConsumableArray(items.map(function (i) {
        return i.rarity;
      })));
      var cname = (CONTAINERS.find(function (x) {
        return x.id === c.id;
      }) || {}).name || '容器';
      this.feed('搜刮 ' + cname + ' · ' + items.map(function (i) {
        return ITEMS_BY_ID[i.id].name;
      }).join('、'), best >= 4 ? 'gold' : best >= 2 ? 'cyan' : '');
    }
    UI.hudRefresh = true;
  },
  /* 撬锁进度：每帧推进，玩家离开或移动则中断 */updateCracking: function updateCracking(g, dt) {
    var c = g.cracking;
    if (!c) return;
    var a = g.active;
    if (!a || !a.alive || c.done) {
      g.cracking = null;
      if (c) c.cracking = false;
      return;
    }
    // 距离太远或被拉走就中断
    if (dist(a.x, a.y, c.x, c.y) > 90) {
      c.cracking = false;
      c.crackT = 0;
      g.cracking = null;
      this.feed('撬锁中断', '');
      return;
    }
    c.crackT += dt;
    if (c.crackT >= c.crack) {
      c.cracking = false;
      g.cracking = null;
      Audio2.play('reload');
      this.openContainer(g, c);
    }
  },
  /* 按 6 档权重掷稀有度 */rollRarity: function rollRarity(c) {
    var w = c.rar || [1, 0, 0, 0, 0, 0];
    var total = 0;
    var _iterator8 = _createForOfIteratorHelper(w),
      _step8;
    try {
      for (_iterator8.s(); !(_step8 = _iterator8.n()).done;) {
        var x = _step8.value;
        total += x;
      }
    } catch (err) {
      _iterator8.e(err);
    } finally {
      _iterator8.f();
    }
    var r = Math.random() * total;
    for (var i = 0; i < w.length; i++) {
      r -= w[i];
      if (r <= 0) return i;
    }
    return 0;
  },
  rollItem: function rollItem(g, rarity) {
    rarity = clamp(rarity, 0, 5);
    var pool = ITEMS.filter(function (i) {
      return i.rarity === rarity && i.id !== 'tear';
    });
    var base = pick(pool);
    // 大红「蛆虫之泪」独立 0.01% 掉落（万分之一）
    if (Math.random() < .0001) base = ITEMS_BY_ID.tear;
    var knifeMul = g.knife ? 1.25 : 1;
    var range = (RARITY[base.rarity] || RARITY[0]).range;
    var value;
    if (base.rarity === 5) {
      value = Math.round(base.value * (0.9 + Math.random() * 0.1));
    } else {
      // 在当前档区间内取值，保留物品基准价的偏好
      var t = clamp(base.value / range[1], 0, 1) * 0.35 + Math.random() * 0.65;
      value = Math.round(range[0] + (range[1] - range[0]) * t);
    }
    value = Math.round(value * (g.diff ? g.diff.lootMul : 1) * knifeMul);
    return {
      id: base.id,
      rarity: base.rarity,
      value: value
    };
  },
  collectItem: function collectItem(g, it) {
    var def = ITEMS_BY_ID[it.id];
    var wt = weightOf(it);
    g.lootList.push(it);
    g.lootValue += it.value;
    g.squadWeight += wt;
    // 进背包格（背包满则只记在物资清单里）
    if (window.GearUI && g.meta) {
      if (GearUI.tryCarry(g.meta, it)) Audio2.play('pickup', {
        vol: .5
      });
    }
    g.popup(g.active.x + rnd(-10, 10), g.active.y - 26, '+' + def.name, RARITY[it.rarity].color, 12);
  },
  pickupGround: function pickupGround(g, it) {
    var idx = g.groundItems.indexOf(it);
    if (idx >= 0) g.groundItems.splice(idx, 1);
    this.collectItem(g, it);
    Audio2.play(it.rarity >= 4 ? 'epic' : it.rarity >= 2 ? 'rare' : 'pickup', {
      vol: .8
    });
    this.feed('拾取 ' + ITEMS_BY_ID[it.id].name + ' ◇' + fmt(it.value), it.rarity >= 2 ? 'gold' : '');
    g.collectFlash = .35;
  },
  useConsumable: function useConsumable(g, kind) {
    var a = g.active;
    if (!a || !a.alive) return;
    if (kind === 'medkit') {
      if (!g.consumables.medkit) {
        this.feed('没有医疗包了', 'red');
        return;
      }
      if (a.hp >= a.maxHp) {
        this.feed('生命已满，省着点', '');
        return;
      }
      g.consumables.medkit--;
      a.hp = Math.min(a.maxHp, a.hp + 50);
      a.invuln = .35;
      g.popup(a.x, a.y - 30, '+50', '#b8f24a', 15);
      g.particles.burst(a.x, a.y, 12, {
        color: '#b8f24a',
        lifeMin: .3,
        lifeMax: .6,
        size: 2.2,
        speedMin: 20,
        speedMax: 90,
        glow: true
      });
      Audio2.play('ability', {
        vol: .7
      });
      this.feed('使用战地医疗包 +50', 'cyan');
    } else if (kind === 'smoke') {
      if (!g.consumables.smoke) {
        this.feed('没有烟雾弹了', 'red');
        return;
      }
      g.consumables.smoke--;
      var target = g.mouseWorld;
      var a2 = angleTo(a.x, a.y, target.x, target.y);
      var d = clamp(dist(a.x, a.y, target.x, target.y), 60, 320);
      var sx = a.x + Math.cos(a2) * d,
        sy = a.y + Math.sin(a2) * d;
      g.smokes.push({
        x: sx,
        y: sy,
        r: 130,
        life: 8,
        maxLife: 8,
        seed: rnd(0, 100)
      });
      Audio2.play('grenade_throw', {
        vol: .8
      });
      this.feed('菌孢烟雾弹已投掷', 'cyan');
    }
  },
  throwGrenade: function throwGrenade(g, a) {
    if (!g.consumables.grenade) {
      this.feed('没有手雷了', 'red');
      return;
    }
    g.consumables.grenade--;
    var target = g.mouseWorld;
    var ang = angleTo(a.x, a.y, target.x, target.y);
    var dd = clamp(dist(a.x, a.y, target.x, target.y), 60, 420);
    var sx = a.x + Math.cos(ang) * 22,
      sy = a.y + Math.sin(ang) * 22;
    g.grenades.push({
      x: sx,
      y: sy,
      sx: sx,
      sy: sy,
      tx: a.x + Math.cos(ang) * dd,
      ty: a.y + Math.sin(ang) * dd,
      t: 0,
      dur: clamp(dd / 520, .35, .75),
      fuse: .85,
      fuseMax: .85,
      spin: 0,
      height: 0,
      owner: a
    });
    Audio2.play('grenade_throw');
    this.feed('投出手雷', '');
  },
  /* ---------- 撤离 ---------- */updateExtraction: function updateExtraction(g, dt) {
    var a = g.active;
    var inside = null;
    if (a && a.alive) {
      var _iterator9 = _createForOfIteratorHelper(g.extracts),
        _step9;
      try {
        for (_iterator9.s(); !(_step9 = _iterator9.n()).done;) {
          var z = _step9.value;
          if (z.done) continue;
          if (dist(a.x, a.y, z.x, z.y) < z.r) {
            inside = z;
            break;
          }
        }
      } catch (err) {
        _iterator9.e(err);
      } finally {
        _iterator9.f();
      }
    }
    g.inExtract = inside;
    // 最近撤离点
    var near = null,
      nd = Infinity;
    if (a && a.alive) {
      var _iterator0 = _createForOfIteratorHelper(g.extracts),
        _step0;
      try {
        for (_iterator0.s(); !(_step0 = _iterator0.n()).done;) {
          var _z = _step0.value;
          if (_z.done) continue;
          var d = dist(a.x, a.y, _z.x, _z.y);
          if (d < nd) {
            nd = d;
            near = _z;
          }
        }
      } catch (err) {
        _iterator0.e(err);
      } finally {
        _iterator0.f();
      }
    }
    g.nearestExtract = near;
    if (!inside) {
      if (g.channeling) {
        g.channeling = false;
        this.feed('撤离中断', 'red');
      }
      var _iterator1 = _createForOfIteratorHelper(g.extracts),
        _step1;
      try {
        for (_iterator1.s(); !(_step1 = _iterator1.n()).done;) {
          var _z2 = _step1.value;
          if (!_z2.done) _z2.progress = Math.max(0, _z2.progress - dt * 1.5);
        }
      } catch (err) {
        _iterator1.e(err);
      } finally {
        _iterator1.f();
      }
      g.channelT = 0;
      return;
    }
    if (inside.done) return;
    // 按住 F 才读秒
    if (!g.fHeld) {
      if (g.channeling) {
        g.channeling = false;
        this.feed('撤离中断 · 进度开始回退', 'red');
      }
      inside.progress = Math.max(0, inside.progress - dt * .7);
      return;
    }
    // 付费撤离：进入时结算一次
    if (inside.paid && !inside.paidDone) {
      if (this.save.credits >= inside.cost) {
        this.save.credits -= inside.cost;
        inside.paidDone = true;
        this.persist();
        this.feed('支付 ◇' + fmt(inside.cost) + ' · 撤离通道开启', 'gold');
      } else {
        if (!g._payWarned) {
          g._payWarned = true;
          this.feed('虫币不足 ◇' + fmt(inside.cost) + '，无法使用付费撤离', 'red');
          setTimeout(function () {
            g._payWarned = false;
          }, 4000);
        }
        return;
      }
    }
    if (!g.channeling) {
      g.channeling = true;
      g.channelT = inside.progress * BAL.CHANNEL_TIME;
      this.feed('撤离倒计时开始 · 保持在撤离区', 'cyan');
      Audio2.play('extract_go', {
        vol: .5
      });
    }
    var before = Math.floor(g.channelT);
    g.channelT += dt;
    inside.progress = clamp(g.channelT / BAL.CHANNEL_TIME, 0, 1);
    if (Math.floor(g.channelT) !== before) Audio2.play('extract_tick', {
      vol: .45
    });
    if (inside.progress >= 1) this.finishExtract(g, inside);
  },
  finishExtract: function finishExtract(g, z) {
    if (g.ended) return;
    z.done = true;
    g.ended = true;
    this.endRaid(true, 'extract');
  },
  /* ---------- 子弹 / 酸液 / 手雷 ---------- */updateBullets: function updateBullets(g, dt) {
    var bl = g.bullets;
    for (var i = bl.length - 1; i >= 0; i--) {
      var b = bl[i];
      b.life -= dt;
      if (b.life <= 0) {
        bl.splice(i, 1);
        continue;
      }
      var px = b.x,
        py = b.y;
      var nx = b.x + b.vx * dt,
        ny = b.y + b.vy * dt;
      // 命中墙
      var tWall = Collide.rayWall(g, px, py, nx, ny);
      var hitT = tWall,
        hitEnt = null;
      if (b.kind === 'player') {
        var _iterator10 = _createForOfIteratorHelper(g.enemies),
          _step10;
        try {
          for (_iterator10.s(); !(_step10 = _iterator10.n()).done;) {
            var e = _step10.value;
            if (!e.alive) continue;
            var t = Collide.segCircle(px, py, nx, ny, e.x, e.y, e.radius + 2);
            if (t >= 0 && t < hitT) {
              hitT = t;
              hitEnt = e;
            }
          }
        } catch (err) {
          _iterator10.e(err);
        } finally {
          _iterator10.f();
        }
      } else {
        var _iterator11 = _createForOfIteratorHelper(g.worms),
          _step11;
        try {
          for (_iterator11.s(); !(_step11 = _iterator11.n()).done;) {
            var w = _step11.value;
            if (!w.alive) continue;
            var _t = Collide.segCircle(px, py, nx, ny, w.x, w.y, w.radius + 2);
            if (_t >= 0 && _t < hitT) {
              hitT = _t;
              hitEnt = w;
            }
          }
        } catch (err) {
          _iterator11.e(err);
        } finally {
          _iterator11.f();
        }
      }
      var hx = px + (nx - px) * hitT,
        hy = py + (ny - py) * hitT;
      if (hitEnt) {
        if (b.kind === 'player') {
          var dmg = b.dmg * rnd(.9, 1.1);
          var dealt = hitEnt.takeDamage(dmg, b.owner, {});
          g.dmgDealt += dealt || dmg;
          g.hitMarkerT = .18;
          g.popup(hx, hy - 8, Math.round(dealt || dmg), '#ffe9a0', 12);
          g.particles.burst(hx, hy, 6, {
            color: '#ffd9a0',
            lifeMin: .1,
            lifeMax: .35,
            size: 2,
            angle: Math.atan2(b.vy, b.vx) + Math.PI,
            spread: .9,
            speedMin: 40,
            speedMax: 180
          });
          Audio2.play('hit', {
            vol: .25
          });
          if (b.owner && b.owner.alive) b.owner.dmgDealt += dealt || dmg;
        } else {
          hitEnt.takeDamage(b.dmg, b.owner, {
            knock: 4
          });
          g.particles.burst(hx, hy, 5, {
            color: b.kind === 'acid' ? '#c8f24a' : '#ffb0a0',
            lifeMin: .1,
            lifeMax: .3,
            size: 2,
            speedMin: 30,
            speedMax: 120
          });
          Audio2.play('hurt', {
            vol: .35
          });
          // 酸液命中处留下腐蚀滩
          if (b.kind === 'acid' && Math.random() < .55) this.addAcidPool(g, hx, hy, b.owner);
        }
        bl.splice(i, 1);
        continue;
      }
      if (hitT < 1) {
        // 打墙
        g.particles.burst(hx, hy, 4, {
          color: '#cfd6c0',
          lifeMin: .1,
          lifeMax: .3,
          size: 1.8,
          angle: Math.atan2(b.vy, b.vx) + Math.PI,
          spread: 1,
          speedMin: 30,
          speedMax: 150,
          kind: 'spark'
        });
        if (b.kind === 'player') Audio2.play('hit_wall', {
          vol: .08
        });
        if (b.kind === 'acid' && Math.random() < .4) this.addAcidPool(g, hx, hy, b.owner);
        bl.splice(i, 1);
        continue;
      }
      b.x = nx;
      b.y = ny;
      // 酸液飞行拖尾
      if (b.kind === 'acid' && Math.random() < .35) {
        g.particles.spawn({
          x: b.x,
          y: b.y,
          vx: rnd(-10, 10),
          vy: rnd(-10, 10),
          life: .3,
          maxLife: .3,
          size: 2,
          color: '#c8f24a',
          glow: true
        });
      }
    }
  },
  addAcidPool: function addAcidPool(g, x, y, owner) {
    if (g.acids.length > 40) g.acids.shift();
    g.acids.push({
      x: x + rnd(-10, 10),
      y: y + rnd(-10, 10),
      r: rnd(28, 42),
      life: 6,
      dmgT: .3,
      owner: owner,
      ph: rnd(0, 6)
    });
  },
  updateAcids: function updateAcids(g, dt) {
    for (var i = g.acids.length - 1; i >= 0; i--) {
      var a = g.acids[i];
      a.life -= dt;
      if (a.life <= 0) {
        g.acids.splice(i, 1);
        continue;
      }
      a.dmgT -= dt;
      if (a.dmgT <= 0) {
        a.dmgT = .6;
        var resist = this.g && this.g.knife ? 0 : this.save.loadout.acidResist || 0;
        var _iterator12 = _createForOfIteratorHelper(g.worms),
          _step12;
        try {
          for (_iterator12.s(); !(_step12 = _iterator12.n()).done;) {
            var w = _step12.value;
            if (!w.alive) continue;
            if (dist(w.x, w.y, a.x, a.y) < a.r + w.radius) {
              w.takeDamage(7 * (1 - resist), a.owner, {});
              if (w === g.active) g.slowMul = .72;
            }
          }
        } catch (err) {
          _iterator12.e(err);
        } finally {
          _iterator12.f();
        }
      }
    }
  },
  updateGrenades: function updateGrenades(g, dt) {
    for (var i = g.grenades.length - 1; i >= 0; i--) {
      var gr = g.grenades[i];
      gr.t += dt;
      var p = clamp(gr.t / gr.dur, 0, 1);
      var e = easeOutCubic(p);
      gr.x = lerp(gr.sx, gr.tx, e);
      gr.y = lerp(gr.sy, gr.ty, e);
      gr.height = Math.sin(p * Math.PI) * 46;
      gr.spin += dt * 14;
      gr.fuse -= dt;
      // 拖尾
      if (Math.random() < .6) g.particles.spawn({
        x: gr.x,
        y: gr.y - gr.height,
        vx: 0,
        vy: 0,
        life: .25,
        maxLife: .25,
        size: 1.4,
        color: '#ffd98a'
      });
      if (gr.fuse <= 0) {
        this.explode(g, gr.x, gr.y, BAL.GRENADE_RADIUS, BAL.GRENADE_DMG, gr.owner);
        g.grenades.splice(i, 1);
      }
    }
  },
  explode: function explode(g, x, y, radius, dmg, owner) {
    Audio2.play('explode');
    Shake.add(12, .45);
    g.flashes.push({
      x: x,
      y: y,
      r: radius * 2,
      life: .3,
      maxLife: .3
    });
    g.particles.burst(x, y, 46, {
      color: '#ffb45a',
      lifeMin: .2,
      lifeMax: .7,
      size: 3.4,
      speedMin: 60,
      speedMax: 340,
      drag: .92,
      glow: true,
      kind: 'spark'
    });
    g.particles.burst(x, y, 24, {
      color: '#5c4a38',
      lifeMin: .4,
      lifeMax: 1.2,
      size: 4,
      speedMin: 20,
      speedMax: 160,
      drag: .9,
      grav: -20
    });
    g.particles.spawn({
      x: x,
      y: y,
      vx: 0,
      vy: 0,
      life: .4,
      maxLife: .4,
      size: 10,
      color: '#ffd9a0',
      kind: 'ring',
      glow: true
    });
    var _iterator13 = _createForOfIteratorHelper(g.enemies),
      _step13;
    try {
      for (_iterator13.s(); !(_step13 = _iterator13.n()).done;) {
        var e = _step13.value;
        if (!e.alive) continue;
        var d = dist(x, y, e.x, e.y);
        if (d < radius + e.radius) {
          var falloff = 1 - clamp((d - e.radius) / radius, 0, 1) * .6;
          var dealt = e.takeDamage(dmg * falloff, owner, {});
          g.dmgDealt += dealt || 0;
          g.popup(e.x, e.y - 16, Math.round(dealt || dmg * falloff), '#ffb45a', 13);
        }
      }
    } catch (err) {
      _iterator13.e(err);
    } finally {
      _iterator13.f();
    }
    var _iterator14 = _createForOfIteratorHelper(g.worms),
      _step14;
    try {
      for (_iterator14.s(); !(_step14 = _iterator14.n()).done;) {
        var w = _step14.value;
        if (!w.alive) continue;
        var _d2 = dist(x, y, w.x, w.y);
        if (_d2 < radius * .7 + w.radius) w.takeDamage(dmg * .35, null, {
          knock: 18
        });
      }
    } catch (err) {
      _iterator14.e(err);
    } finally {
      _iterator14.f();
    }
  },
  updateSmokes: function updateSmokes(g, dt) {
    for (var i = g.smokes.length - 1; i >= 0; i--) {
      var s = g.smokes[i];
      s.life -= dt;
      if (s.life <= 0) g.smokes.splice(i, 1);
    }
  },
  updateGroundItems: function updateGroundItems(g, dt) {
    // 自动拾取
    var a = g.active;
    if (!a || !a.alive) return;
    for (var i = g.groundItems.length - 1; i >= 0; i--) {
      var it = g.groundItems[i];
      it.ph = (it.ph || 0) + dt;
      if (dist(a.x, a.y, it.x, it.y) < 34) {
        this.pickupGround(g, it);
      }
    }
  },
  updateRadar: function updateRadar(g, dt) {
    if (!this.save.loadout.radar || g.knife) return;
    this._radarT = (this._radarT || 0) + dt;
    if (this._radarT > 12) {
      this._radarT = 0;
      var a = g.active;
      var n = 0;
      var _iterator15 = _createForOfIteratorHelper(g.enemies),
        _step15;
      try {
        for (_iterator15.s(); !(_step15 = _iterator15.n()).done;) {
          var e = _step15.value;
          if (e.alive && dist(e.x, e.y, a.x, a.y) < 520) {
            e.marked = true;
            n++;
          }
        }
      } catch (err) {
        _iterator15.e(err);
      } finally {
        _iterator15.f();
      }
      if (n) this.feed('地底声呐：标记 ' + n + ' 个生命信号', 'cyan');
    }
  },
  explore: function explore(g) {
    var TS = g.map.TS,
      W = g.map.w;
    var a = g.active;
    if (!a) return;
    var cx = Math.floor(a.x / TS),
      cy = Math.floor(a.y / TS);
    var R = 8;
    var changed = 0;
    for (var dy = -R; dy <= R; dy++) for (var dx = -R; dx <= R; dx++) {
      var x = cx + dx,
        y = cy + dy;
      if (x < 0 || y < 0 || x >= W || y >= g.map.h) continue;
      if (dx * dx + dy * dy > R * R) continue;
      var i = y * W + x;
      if (!g.explored[i]) {
        g.explored[i] = 1;
        changed++;
      }
    }
    if (changed) g.exploredV = (g.exploredV || 0) + 1;
  },
  /* ---------- 事件回调 ---------- */onWormHurt: function onWormHurt(w, dmg, src) {
    var _this5 = this;
    var g = this.g;
    g.hurtFlash = Math.min(.8, g.hurtFlash + .35);
    Shake.add(4, .16);
    Audio2.play('hurt', {
      vol: .5
    });
    if (w === g.active && g.channeling) {
      g.channeling = false;
      g.channelT = 0;
      if (g.inExtract) g.inExtract.progress *= .5;
      this.feed('撤离被打断！', 'red');
    }
    if (w === g.active && w.hp / w.maxHp < .3 && !this._lowHpSaid) {
      this._lowHpSaid = true;
      this.subtitle(pick(SUBTITLES.low_hp));
      this.feed(pick(LINES.low_hp), 'red');
      setTimeout(function () {
        _this5._lowHpSaid = false;
      }, 12000);
    }
  },
  onWormDowned: function onWormDowned(w) {
    var g = this.g;
    this.feed('『' + w.def.name + '』倒下了', 'red');
    this.subtitle(pick(SUBTITLES.death));
    if (w === g.active) {
      var alive = g.worms.filter(function (x) {
        return x.alive;
      });
      if (alive.length) {
        this.setActive(alive[0]);
        this.toast('『' + w.def.name + '』阵亡', 'small');
      } else {
        this.toast('渗透失败', '');
      }
    } else {
      this.toast('『' + w.def.name + '』阵亡', 'small');
    }
  },
  onEnemyAlert: function onEnemyAlert(e) {},
  onEnemyKilled: function onEnemyKilled(e, src) {
    var g = this.g;
    g.kills++;
    if (src && src.hp !== undefined) src.kills = (src.kills || 0) + 1;
    this.save.stats.kills++;
    // 掉落
    if (Math.random() < .35) {
      var r = Math.random();
      var rar = r < .08 ? 2 : r < .38 ? 1 : 0;
      var it = this.rollItem(g, rar);
      g.groundItems.push({
        x: e.x + rnd(-14, 14),
        y: e.y + rnd(-14, 14),
        id: it.id,
        rarity: it.rarity,
        value: it.value,
        ph: rnd(0, 6)
      });
    }
    // 小概率掉消耗品（跑刀模式不补给）
    if (!g.knife && Math.random() < .18) {
      var kind = Math.random() < .5 ? 'medkit' : 'grenade';
      g.consumables[kind] = (g.consumables[kind] || 0) + 1;
      this.feed('缴获 ' + (kind === 'medkit' ? '战地医疗包' : '浓缩手雷') + ' ×1', 'cyan');
    }
    if (e.def.boss) {}
  },
  onBossKilled: function onBossKilled(b) {
    var g = this.g;
    this.save.stats.bossKills++;
    this.feed('巢母已被击杀 · 有机物停止溢出', 'gold');
    this.toast('巢母已消灭', '');
    // 掉落史诗
    for (var i = 0; i < 3; i++) {
      var it = this.rollItem(g, 2);
      g.groundItems.push({
        x: b.x + rnd(-50, 50),
        y: b.y + rnd(-50, 50),
        id: it.id,
        rarity: it.rarity,
        value: it.value,
        ph: rnd(0, 6)
      });
    }
    if (!g.knife) g.consumables.grenade += 2;
    setTimeout(function () {
      $('#boss-bar').classList.remove('show');
    }, 2500);
    this.subtitle('大紫：拆完了。这就是它呼吸的地方？');
  },
  /* ---------- 渲染 ---------- */renderRaid: function renderRaid(g, dt) {
    Render.ensureSize();
    var cam = g.camera;
    Render.drawWorld(g);
    UI.updateHud(g);
    // 小地图
    var mm = $('#minimap');
    if (mm) Render.drawMinimap(mm.getContext('2d'), g, mm.width, mm.height);
  },
  /* ---------- 结束行动 ---------- */endRaid: function endRaid(success, reason) {
    var _this6 = this;
    var g = this.g;
    if (g._ending) return;
    g._ending = true;
    g.ended = true;
    g.paused = true;
    var save = this.save;
    save.stats.raids++;
    // 安全箱：阵亡时保留 3 件最稀有
    var loot = g.lootList.slice();
    var keptLoot = [];
    var lostValue = 0;
    if (!success) {
      loot.sort(function (a, b) {
        return b.rarity - a.rarity || b.value - a.value;
      });
      keptLoot = loot.slice(0, BAL.SAFE_SLOTS);
      var lost = loot.slice(BAL.SAFE_SLOTS);
      lostValue = lost.reduce(function (a, b) {
        return a + b.value;
      }, 0);
      loot = keptLoot;
      // 阵亡：背包里除安全箱保住外的物资全部丢失
      if (window.GearUI && save.gear) {
        var keep = new Set(keptLoot.map(function (x) {
          return x.id + ':' + x.value;
        }));
        save.gear.grid = (save.gear.grid || []).filter(function (it) {
          return keep.has(it.id + ':' + it.value);
        });
      }
    }
    var lootValue = loot.reduce(function (a, b) {
      return a + b.value;
    }, 0);
    // 撤离成功：背包格全部倒入仓库
    if (success && window.GearUI && save.gear) save.gear.grid = [];
    // 入库：仓库有空位就存进去，满了的部分直接折现
    var stashCap = save.stashCap || 40;
    var storedValue = 0,
      storedCount = 0,
      overflowValue = 0;
    var _iterator16 = _createForOfIteratorHelper(loot),
      _step16;
    try {
      for (_iterator16.s(); !(_step16 = _iterator16.n()).done;) {
        var it = _step16.value;
        if (save.stash.length < stashCap) {
          save.stash.push({
            id: it.id,
            value: it.value
          });
          storedValue += it.value;
          storedCount++;
        } else {
          overflowValue += it.value;
        }
      }
      // 阵亡处理
    } catch (err) {
      _iterator16.e(err);
    } finally {
      _iterator16.f();
    }
    var dead = g.worms.filter(function (w) {
      return !w.alive;
    }).map(function (w) {
      return w.def.id;
    });
    var _iterator17 = _createForOfIteratorHelper(dead),
      _step17;
    try {
      for (_iterator17.s(); !(_step17 = _iterator17.n()).done;) {
        var id = _step17.value;
        save.worms[id].downed = true;
      }
    } catch (err) {
      _iterator17.e(err);
    } finally {
      _iterator17.f();
    }
    var revived = [];
    var reviveFee = 0;
    // 收入：物资本身不直接变成虫币，回大厅出售；仓库溢出才自动折现
    var earned = overflowValue;
    var contractDone = false,
      contractBonus = 0;
    save.credits = Math.min(BAL.CREDIT_CAP, save.credits + overflowValue);
    save.stats.earned += overflowValue;
    if (success) {
      save.stats.extracts++;
      save.stats.loot += lootValue;
      save.stats.best = Math.max(save.stats.best, lootValue);
      // 解锁地图（按累计撤离次数）
      var _iterator18 = _createForOfIteratorHelper(MAPS),
        _step18;
      try {
        for (_iterator18.s(); !(_step18 = _iterator18.n()).done;) {
          var m = _step18.value;
          if (!save.unlockedMaps.includes(m.id) && save.stats.extracts >= m.unlock) save.unlockedMaps.push(m.id);
        }
        // 行动契约
      } catch (err) {
        _iterator18.e(err);
      } finally {
        _iterator18.f();
      }
      if (g.contract && g.contract.check(g)) {
        contractDone = true;
        contractBonus = g.contract.bonus;
        var got = this.addCredits(contractBonus);
        save.stats.earned += got;
        earned += got;
      }
    } else {
      // 医疗费：救活一条（随机/最贵的）
      var downedIds = WORMS.filter(function (w) {
        return save.worms[w.id].downed;
      }).map(function (w) {
        return w.id;
      });
      if (downedIds.length >= 3) {
        // 全灭：自动复活一条，扣医疗费（随复苏次数递增）
        var cheapest = downedIds[0];
        save.worms[cheapest].downed = false;
        reviveFee = UI.reviveBase(save);
        save.credits = Math.max(0, save.credits - reviveFee);
        save.reviveCount = (save.reviveCount || 0) + 1;
        revived.push(WORM_BY_ID[cheapest].name);
      }
      save.stats.loot += lootValue;
    }
    if (success && !g.knife) {
      save.consumables = Object.assign({}, g.consumables);
    }
    // 地图解锁的提示
    var beforeMaps = save.unlockedMaps.length;
    save.lastMap = UI.selectedMap;
    save.lastDiff = UI.selectedDiff;
    this.persist();
    // 医疗舱说明
    var medbay = '';
    if (revived.length) {
      medbay = "\u5168\u5458\u5728\u533B\u7597\u8231\u3002\u6263\u4E86 \u25C7".concat(fmtMoney(reviveFee), " \u533B\u7597\u8D39\uFF0C\u628A\u300C").concat(revived[0], "\u300D\u62FC\u4E86\u56DE\u6765\uFF1B\u5176\u4F59\u6210\u5458\u53EF\u5728\u51C6\u5907\u754C\u9762\u4ED8\u8D39\u590D\u82CF\u3002");
    } else if (!success) {
      medbay = dead.length ? '这次出战的蛆已被送进医疗舱，可在准备界面付费复苏。' : '';
    }
    this.medbayNote = medbay;
    // 结算画面
    var lootForDisplay = success ? loot : keptLoot;
    UI.gotoScreen('result');
    UI.renderResult({
      success: success,
      reason: reason,
      knife: !!g.knife,
      mapName: g.mapCfg.name,
      diffName: g.diff.name,
      stats: {
        duration: g.time,
        kills: g.kills,
        dmg: Math.round(g.dmgDealt),
        containers: g.containersOpened,
        lootValue: lootValue,
        lost: lostValue,
        earned: earned,
        credits: save.credits,
        storedValue: storedValue,
        storedCount: storedCount,
        overflow: overflowValue,
        stashCount: save.stash.length,
        stashCap: stashCap
      },
      loot: lootForDisplay,
      squad: g.worms.map(function (w) {
        return {
          name: w.def.name,
          color: w.def.color,
          alive: w.alive,
          kills: w.kills
        };
      }),
      safeKept: success ? 0 : keptLoot.length,
      medbay: medbay,
      contract: g.contract ? {
        name: g.contract.name,
        desc: g.contract.desc,
        bonus: g.contract.bonus,
        done: contractDone,
        got: contractBonus
      } : null
    });
    if (success) {
      Audio2.play('success');
      setTimeout(function () {
        if (save.unlockedMaps.length > beforeMaps) UI.toastModal('新区域解锁', '特勤处批准了新的行动区域，返回大厅查看。');
      }, 1200);
    } else {
      Audio2.play('fail');
    }
    Audio2.stopMusic();
    setTimeout(function () {
      if (_this6.state === 'result' || _this6.state === 'raid') {
        _this6.g = null;
        _this6.state = 'result';
      }
    }, 120);
  },
  toggleMute: function toggleMute() {
    var on = Audio2.toggleMute();
    var btn = $('#btn-mute');
    if (btn) btn.textContent = on ? '音效 开' : '音效 关';
    if (this.g) this.feed(on ? '音效已开启' : '音效已关闭', '');
  },
  /* ---------- 全屏 ---------- */toggleFullscreen: function toggleFullscreen() {
    var _this7 = this;
    var doc = document;
    var el = doc.fullscreenElement || doc.webkitFullscreenElement;
    if (el) {
      var exit = doc.exitFullscreen || doc.webkitExitFullscreen;
      try {
        exit.call(doc);
      } catch (e) {}
      return;
    }
    var root = doc.documentElement;
    var req = root.requestFullscreen || root.webkitRequestFullscreen;
    if (!req) {
      if (this.g) this.feed('当前浏览器不支持全屏，请按 F11', 'red');
      return;
    }
    try {
      var p = req.call(root);
      if (p && p.catch) p.catch(function () {
        if (_this7.g) _this7.feed('浏览器拒绝了全屏，请按 F11', 'red');
      });
    } catch (e) {
      if (this.g) this.feed('全屏失败，请按 F11', 'red');
    }
  },
  syncFullscreenUI: function syncFullscreenUI() {
    var on = !!(document.fullscreenElement || document.webkitFullscreenElement);
    for (var _i3 = 0, _arr = ['#btn-fullscreen', '#btn-hangar-fullscreen']; _i3 < _arr.length; _i3++) {
      var sel = _arr[_i3];
      var b = $(sel);
      if (b) b.textContent = on ? '退出全屏' : '全屏';
    }
  },
  onFullscreenChange: function onFullscreenChange() {
    this.syncFullscreenUI();
    Render.resize(true);
    if (this.state === 'raid' && this.g) this.renderRaid(this.g, 0);
  },
  togglePause: function togglePause(g) {
    g.paused = !g.paused;
    $('#raid-paused').classList.toggle('show', g.paused);
    if (g.paused) {
      Input.mouse.down = false;
    }
  },
  toggleInventory: function toggleInventory(g) {
    g.invOpen = !g.invOpen;
    if (g.invOpen) {
      var grid = $('#inv-grid');
      grid.innerHTML = '';
      if (!g.lootList.length) grid.innerHTML = '<div style="grid-column:1/3;color:#7f887c;font-size:11px;line-height:1.8">还没有搜到任何东西。<br>靠近箱子按 E。</div>';
      var sorted = g.lootList.slice().sort(function (a, b) {
        return b.value - a.value;
      });
      var _iterator19 = _createForOfIteratorHelper(sorted),
        _step19;
      try {
        for (_iterator19.s(); !(_step19 = _iterator19.n()).done;) {
          var it = _step19.value;
          var def = ITEMS_BY_ID[it.id];
          var row = el('div', 'inv-row');
          row.style.borderLeftColor = RARITY[def.rarity].color;
          row.innerHTML = "<span class=\"nm\">".concat(def.name, "</span><span class=\"vl\">\u25C7").concat(fmt(it.value), "</span>");
          grid.appendChild(row);
        }
      } catch (err) {
        _iterator19.e(err);
      } finally {
        _iterator19.f();
      }
      $('#inv-total').textContent = '合计 ◇ ' + fmt(g.lootValue) + ' · ' + g.squadWeight.toFixed(1) + ' kg';
      $('#inventory-overlay').classList.add('show');
      var icb = document.querySelector('#btn-inv-close');
      if (icb && !icb._b) {
        icb._b = 1;
        icb.onclick = function () {
          var gg = Game.g;
          if (gg && gg.invOpen) Game.toggleInventory(gg);
        };
      }
    } else $('#inventory-overlay').classList.remove('show');
  },
  /* ---------- 小工具 ---------- */feed: function feed(text, kind) {
    if (this.g) UI.feed(this.g, text, kind);
  },
  toast: function toast(text, size) {
    if (this.g) UI.toast(this.g, text, size);
  },
  subtitle: function subtitle(text, dur) {
    UI.subtitle(text, dur);
  },
  popup: function popup(x, y, text, color, size) {
    if (!this.g) return;
    this.g.popups.push({
      x: x,
      y: y,
      text: String(text),
      color: color,
      size: size || 13,
      life: .9,
      maxLife: .9,
      vx: rnd(-8, 8)
    });
    while (this.g.popups.length > 40) this.g.popups.shift();
  },
  /* ---------- 事件绑定 ---------- */bindUI: function bindUI() {
    var _this8 = this;
    $('#btn-start').onclick = function () {
      Audio2.init();
      Audio2.resume();
      Audio2.play('ui_big');
      _this8.gotoHangar();
    };
    $('#btn-title-help').onclick = function () {
      return UI.showHelp();
    };
    $('#btn-hangar-shop').onclick = function () {
      UI.openShop(_this8.save, function () {
        _this8.persist();
        UI.renderHangar(_this8.save);
      });
    };
    $('#btn-hangar-help').onclick = function () {
      return UI.showHelp();
    };
    var coopBtn = $('#btn-hangar-coop');
    if (coopBtn) coopBtn.onclick = function () {
      return Coop.openPanel();
    };
    $('#btn-hangar-stash').onclick = function () {
      return UI.openStash(_this8.save);
    };
    var hangarGearBtn = document.querySelector('#btn-hangar-gear');
    if (hangarGearBtn) hangarGearBtn.onclick = function () {
      return GearUI.open(_this8.save);
    };
    var hangarModBtn = document.querySelector('#btn-hangar-mod');
    if (hangarModBtn) hangarModBtn.onclick = function () {
      Audio2.play('ui');
      ModUI.open(_this8.save);
    };
    $('#btn-hangar-market').onclick = function () {
      return UI.openMarket(_this8.save);
    };
    $('#btn-hangar-redeem').onclick = function () {
      return UI.openRedeem(_this8.save);
    };
    $('#btn-hangar-theme').onclick = function () {
      return UI.cycleBgTheme();
    };
    $('#tut-next').onclick = function () {
      return UI.nextTutorial();
    };
    $('#tut-skip').onclick = function () {
      return UI.endTutorial();
    };
    $('#btn-model').onclick = function () {
      return UI.openModel();
    };
    var creditToggle = function creditToggle() {
      UI.exactCredits = !UI.exactCredits;
      Audio2.play('ui');
      UI.renderHangar(_this8.save);
    };
    var creditChip = $('#credit-chip') || $('#dh-credits');
    if (creditChip) creditChip.onclick = creditToggle;
    $('#btn-mute').onclick = function () {
      return _this8.toggleMute();
    };
    $('#btn-hangar-reset').onclick = function () {
      UI.toastModal('重置档案', '这会清空所有虫币、装备与仓库记录，无法恢复。<br><br>' + '<button class="btn btn-primary" onclick="Game.doReset()">确认重置</button>');
    };
    $('#btn-deploy').onclick = function () {
      if (_this8.state !== 'raid') {
        Audio2.play('ui');
        _this8.askDeploy();
      }
    };
    $$('#difficulty-row .diff-btn').forEach(function (b) {
      return b.onclick = function () {
        UI.selectedDiff = +b.dataset.diff;
        UI.renderBrief(_this8.save);
        UI.updateDeployBar(_this8.save);
        Audio2.play('ui');
      };
    });
    $$('.mode-btn').forEach(function (b) {
      return b.onclick = function () {
        UI.knifeMode = b.dataset.mode === 'knife';
        UI.syncModeButtons();
        Audio2.play('ui');
        UI.renderHangar(_this8.save);
      };
    });
    $('#modal-close').onclick = function () {
      return UI.hideModal();
    };
    $('#modal').onclick = function (e) {
      if (e.target.id === 'modal') UI.hideModal();
    };
    $('#btn-resume').onclick = function () {
      if (_this8.g) _this8.togglePause(_this8.g);
    };
    $('#btn-abandon').onclick = function () {
      if (_this8.g) {
        _this8.g.paused = false;
        $('#raid-paused').classList.remove('show');
        _this8.abandonRaid();
      }
    };
    $('#btn-result-continue').onclick = function () {
      Audio2.play('ui_big');
      _this8.gotoHangar();
    };
    // 全屏
    $('#btn-fullscreen').onclick = function () {
      return _this8.toggleFullscreen();
    };
    $('#btn-hangar-fullscreen').onclick = function () {
      return _this8.toggleFullscreen();
    };
    document.addEventListener('fullscreenchange', function () {
      return _this8.onFullscreenChange();
    });
    document.addEventListener('webkitfullscreenchange', function () {
      return _this8.onFullscreenChange();
    });
    window.addEventListener('keydown', function (e) {
      if (e.altKey && (e.key === 'Enter' || e.code === 'NumpadEnter')) {
        e.preventDefault();
        _this8.toggleFullscreen();
      }
    });
    this.syncFullscreenUI();
    // 回车：确认出发弹层里再按一次回车 = 确认
    window.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || e.altKey) return;
      var btn = document.getElementById('dc-confirm');
      var modal = document.getElementById('modal');
      if (btn && modal && modal.classList.contains('show')) {
        e.preventDefault();
        btn.click();
      }
    });
    // ESC 关闭弹层
    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && UI.currentScreen === 'hangar') UI.hideModal();
    });
    // 回车开始行动（大厅）；Alt+Enter 是全屏，不能触发开始
    window.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.altKey) {
        var modal = document.getElementById('modal');
        if (_this8.state === 'hangar') {
          if (!modal || !modal.classList.contains('show')) {
            Audio2.play('ui');
            _this8.askDeploy();
          }
        } else if (_this8.state === 'title') {
          Audio2.play('ui_big');
          _this8.gotoHangar();
        } else if (_this8.state === 'result') _this8.gotoHangar();
      }
    });
  },
  doReset: function doReset() {
    Store.clear();
    // 重置只作用于"当前这份档案"，保留账号归属，不会污染别的账号
    this.save = SAVE_DEFAULT();
    this.save.owner = window.Auth && Auth.user ? Auth.ownerKey() : 'local';
    if (window.Store) Store.archivePut(this.save.owner, JSON.parse(JSON.stringify(this.save)));
    this.persist();
    UI.hideModal();
    this.gotoHangar();
    UI.toastModal('档案已重置', '新的三条蛆已经就位。别浪费它们。');
  },
  abandonRaid: function abandonRaid() {
    var g = this.g;
    if (!g) return;
    g.ended = true;
    var save = this.save;
    save.stats.raids++;
    save.stats.earned += 0;
    // 撤退视为失败但没有阵亡惩罚
    this.persist();
    UI.gotoScreen('hangar');
    this.state = 'hangar';
    this.g = null;
    Audio2.stopMusic();
    Audio2.startMusic('menu');
    UI.renderHangar(this.save);
    this.feed('已放弃行动，物资全部遗失。', 'red');
  }
};

/** 撤离读秒逻辑（抽出来避免 updateExtraction 过长） */
function z_channelTick(game, g, z, dt) {
  g.channelT += dt;
  z.progress = clamp(g.channelT / BAL.CHANNEL_TIME, 0, 1);
  if (Math.floor(g.channelT - dt) !== Math.floor(g.channelT)) {
    Audio2.play('extract_tick', {
      vol: .4
    });
  }
  if (z.progress >= 1) game.finishExtract(g, z);
}

/** 物资重量（kg）：优先用物品定义重量，否则按稀有度估算 */
function weightOf(it) {
  var def = ITEMS_BY_ID[it.id];
  if (def && def.weight) return def.weight;
  var base = [1.2, 2.0, 3.0, 4.0, 5.0, 0.5][it.rarity] || 1.5;
  return base;
}

/** 物资占用格数 */
function sizeOf(it) {
  var def = ITEMS_BY_ID[it.id];
  return def && def.size || 1;
}