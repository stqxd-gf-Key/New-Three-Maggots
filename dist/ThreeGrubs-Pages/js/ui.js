/* =========================================================
   ui.js — 界面逻辑：大厅 / 商店 / HUD / 结算 / 弹层
   ========================================================= */
'use strict';

function _callSpread(a, e, l) { return a.apply(e, l); }
function _toConsumableArray(t) { var m = _iterableToArray(t); return m === t ? _arrayLikeToArray(t) : m || _unsupportedIterableToArray(t) || _nonIterableSpread(); }
function _nonIterableSpread() { throw new TypeError("Invalid attempt to spread non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); }
function _iterableToArray(r) { var e = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"]; if (Array.isArray(r) && (null == e || e === ("undefined" != typeof Symbol && [][Symbol.iterator]) || e === []["@@iterator"])) return r; if (null != e) { for (var t, o = [], a = e.call(r); !(t = a.next()).done;) o.push(t.value); return o; } }
function _slicedToArray(e, i) { return _iterableToArrayLimit(e, i) || _unsupportedIterableToArray(e, i) || _nonIterableRest(); }
function _nonIterableRest() { throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); }
function _iterableToArrayLimit(r, t) { var e = null == r ? null : "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"]; if (Array.isArray(r) && (null == e || e === ("undefined" != typeof Symbol && [][Symbol.iterator]) || e === []["@@iterator"])) return r; if (null != e) { var l, n, i, a, u = [], o = !0, f = !1; try { if (i = (e = e.call(r)).next, 0 === t) { if (Object(e) !== e) return; o = !1; } else for (; !(o = (l = i.call(e)).done) && (u.push(l.value), u.length !== t); o = !0); } catch (r) { f = !0, n = r; } finally { try { if (!o && null != e.return && (a = e.return(), Object(a) !== a)) return; } finally { if (f) throw n; } } return u; } }
function _createForOfIteratorHelper(e, t) { var _n = "undefined" != typeof Symbol && e[Symbol.iterator] || e["@@iterator"]; if (!_n) { if (Array.isArray(e) || (_n = _unsupportedIterableToArray(e)) || t && e && "number" == typeof e.length) { _n && (e = _n); var o = 0, F = function F() {}; return { s: F, n: function n() { return o >= e.length ? { done: !0 } : { done: !1, value: e[o++] }; }, e: function e(r) { throw r; }, f: F }; } throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); } var a, u, i = !0; return { s: function s() { _n = _n.call(e); }, n: function n() { i = !0; var r = _n.next(); return r.done ? { done: !0 } : { value: r.value, done: i = !1 }; }, e: function e(r) { a = !0, u = r; }, f: function f() { try { i || null == _n.return || _n.return(); } finally { if (a) throw u; } } }; }
function _unsupportedIterableToArray(t, e) { if (t) { if ("string" == typeof t) return _arrayLikeToArray(t, e); var o = {}.toString.call(t).slice(8, -1); return "Object" === o && t.constructor && (o = t.constructor.name), "Map" === o || "Set" === o ? Array.from(t) : "Arguments" === o || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(o) ? _arrayLikeToArray(t, e) : void 0; } }
function _arrayLikeToArray(r, a) { (null == a || a > r.length) && (a = r.length); for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e]; return n; }
var UI = {
  currentScreen: 'title',
  selectedMap: 0,
  selectedDiff: 0,
  selectedWorm: 0,
  _hudCache: {},
  ARMOR_VALUE: {
    1: 600,
    2: 1800,
    3: 4200
  },
  knifeMode: false,
  exactCredits: false,
  /** 虫币显示：默认缩写，点击后精确 */creditText: function creditText(n) {
    return this.exactCredits ? fmt(n) : fmtMoney(n);
  },
  capLabel: function capLabel() {
    return Math.round(BAL.CREDIT_CAP / 1e6) + 'M';
  },
  /* ---------- 快捷键 ---------- */keyLabel: function keyLabel(k) {
    if (!k) return '—';
    var map = {
      shift: 'Shift',
      tab: 'Tab',
      escape: 'ESC',
      ' ': 'Space',
      control: 'Ctrl',
      alt: 'Alt',
      arrowup: '↑',
      arrowdown: '↓',
      arrowleft: '←',
      arrowright: '→'
    };
    if (map[k]) return map[k];
    return k.length === 1 ? k.toUpperCase() : k.charAt(0).toUpperCase() + k.slice(1);
  },
  applyKeyHints: function applyKeyHints(save) {
    var _this = this;
    var keys = save.keys || {};
    $$('[data-bind]').forEach(function (el) {
      var id = el.dataset.bind;
      if (id === 'move') {
        el.textContent = [keys.up, keys.left, keys.down, keys.right].map(function (k) {
          return _this.keyLabel(k);
        }).join('');
      } else {
        el.textContent = _this.keyLabel(keys[id]);
      }
    });
  },
  /* ---------- 背景主题 ---------- */shade: function shade(hex, amt) {
    var n = parseInt((hex || '#08090a').slice(1), 16);
    var r = clamp((n >> 16) + amt, 0, 255);
    var g = clamp((n >> 8 & 255) + amt, 0, 255);
    var b = clamp((n & 255) + amt, 0, 255);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  },
  applyBgTheme: function applyBgTheme(save) {
    var root = document.documentElement;
    var bg, bg2;
    if (save.bgTheme === 'custom' && save.bgColor) {
      bg = save.bgColor;
      bg2 = this.shade(bg, 8);
    } else {
      var t = BG_THEMES.find(function (x) {
        return x.id === save.bgTheme;
      }) || BG_THEMES[0];
      bg = t.bg;
      bg2 = t.bg2;
    }
    root.style.setProperty('--bg', bg);
    root.style.setProperty('--bg2', bg2);
    // 自定义浅色时把面板压暗，保证文字对比度
    root.style.setProperty('--panel', this.darkenTo(bg2, .20));
    root.style.setProperty('--panel2', this.darkenTo(bg, .16));
  },
  lum: function lum(hex) {
    var n = parseInt((hex || '#08090a').slice(1), 16);
    return (0.2126 * (n >> 16) + 0.7152 * (n >> 8 & 255) + 0.0722 * (n & 255)) / 255;
  },
  darkenTo: function darkenTo(hex, maxLum) {
    var n = parseInt((hex || '#08090a').slice(1), 16);
    var r = n >> 16 & 255,
      g = n >> 8 & 255,
      b = n & 255;
    var L = this.lum(hex);
    if (L <= maxLum) return hex;
    var k = maxLum / L;
    r = Math.round(r * k);
    g = Math.round(g * k);
    b = Math.round(b * k);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  },
  cycleBgTheme: function cycleBgTheme() {
    var list = BG_THEMES;
    var idx = list.findIndex(function (t) {
      return t.id === Game.save.bgTheme;
    });
    idx = (idx + 1) % list.length;
    var t = list[idx];
    Game.save.bgTheme = t.id;
    Game.save.bgColor = null;
    Game.persist();
    this.applyBgTheme(Game.save);
    this.syncBgSwatches();
    Audio2.play('ui');
    var btn = $('#btn-hangar-theme');
    if (btn) {
      btn.textContent = t.name;
      clearTimeout(this._themeT);
      this._themeT = setTimeout(function () {
        btn.textContent = '换色';
      }, 1100);
    }
  },
  mix: function mix(a, b, t) {
    var n1 = parseInt((a || '#08090a').slice(1), 16);
    var n2 = parseInt((b || '#141815').slice(1), 16);
    var ch = function ch(sh) {
      return Math.round((n1 >> sh & 255) * t + (n2 >> sh & 255) * (1 - t));
    };
    return '#' + ((1 << 24) + (ch(16) << 16) + (ch(8) << 8) + ch(0)).toString(16).slice(1);
  },
  syncBgSwatches: function syncBgSwatches() {
    $$('.bg-swatch').forEach(function (b) {
      if (b.dataset.bg) b.classList.toggle('active', Game.save.bgTheme === b.dataset.bg);else b.classList.toggle('active', Game.save.bgTheme === 'custom');
    });
  },
  /** 战备 = 武器 + 护甲 + 战术配件的价值总和（《三角洲行动》式准入指标）；跑刀模式按 0 计 */gearScore: function gearScore(save, wormId) {
    if (this.knifeMode) return 0;
    var d = WORM_BY_ID[wormId] || WORMS[0];
    var L = save.loadout || {};
    var wid = L.weapons && L.weapons[wormId] || d.weapon;
    var w = WEAPONS[wid] || WEAPONS[d.weapon];
    var tier = L.armorTier && L.armorTier[wormId] || 1;
    var s = (w.value || 0) + (this.ARMOR_VALUE[tier] || 600);
    if (window.ModSystem) s += ModSystem.value(save, wid); // 改枪台配件
    if (window.GearStats) s += GearStats.gearValue(save); // 头盔 / 护甲 / 胸挂 / 背包
    if ((L.bonusHp && L.bonusHp[wormId] || 0) > 0) s += 3200; // 腺体供能核心
    var owned = save.ownedGear || [];
    if (owned.includes('filter_mask')) s += 1500; // 菌丝滤面罩
    if (owned.includes('bandolier')) s += 2600; // 弹链背带
    if (owned.includes('scope')) s += 2200; // 触须瞄准镜
    if (owned.includes('radar')) s += 2000; // 地底声呐
    return s;
  },
  /** 战备构成，用于行前准备面板 */gearBreakdown: function gearBreakdown(save, wormId) {
    var d = WORM_BY_ID[wormId] || WORMS[0];
    var L = save.loadout || {};
    var wid = L.weapons && L.weapons[wormId] || d.weapon;
    var w = WEAPONS[wid] || WEAPONS[d.weapon];
    var tier = L.armorTier && L.armorTier[wormId] || 1;
    var parts = [['武器', w.value || 0], ['护甲', this.ARMOR_VALUE[tier] || 600]];
    var modV = window.ModSystem ? ModSystem.value(save, wid) : 0;
    if (modV) parts.push(['配件', modV]);
    if ((L.bonusHp && L.bonusHp[wormId] || 0) > 0) parts.push(['供能核心', 3200]);
    var owned = save.ownedGear || [];
    if (owned.includes('filter_mask')) parts.push(['滤面罩', 1500]);
    if (owned.includes('bandolier')) parts.push(['弹链', 2600]);
    if (owned.includes('scope')) parts.push(['瞄准镜', 2200]);
    if (owned.includes('radar')) parts.push(['声呐', 2000]);
    return parts;
  },
  canDeploy: function canDeploy(save, map, wormId) {
    return this.gearScore(save, wormId) >= (map.minGear || 0);
  },
  gearText: function gearText(save, wormId) {
    return '◇' + fmt(this.gearScore(save, wormId));
  },
  /* ---------- 屏幕切换 ---------- */gotoScreen: function gotoScreen(id) {
    var cur = $('.screen.active');
    if (cur && cur.id !== 'screen-' + id) {
      cur.classList.remove('active');
      cur.classList.add('leaving');
    }
    var next = $('#screen-' + id);
    if (next) {
      next.classList.remove('leaving');
      next.classList.add('active');
    }
    this.currentScreen = id;
  },
  /* ---------- 大厅渲染 ---------- */syncModeButtons: function syncModeButtons() {
    var _this2 = this;
    $$('.mode-btn').forEach(function (b) {
      return b.classList.toggle('active', b.dataset.mode === 'knife' === !!_this2.knifeMode);
    });
  },
  renderHangar: function renderHangar(save) {
    this.syncModeButtons();
    setText('#hangar-credits', this.creditText(save.credits));
    var chip = $('#credit-chip') || $('#dh-credits');
    if (chip) chip.title = '精确：◇' + fmt(save.credits) + ' / 上限 ' + this.capLabel() + ' · 点击切换' + (this.exactCredits ? '为缩写' : '为精确数值');
    var op = WORMS[this.selectedWorm] || WORMS[0];
    setText('#hangar-gear', fmt(this.gearScore(save, op.id)));
    setText('#hangar-raids', save.stats.extracts + ' / ' + save.stats.raids);
    setText('#hangar-total', fmtMoney(save.stats.earned));
    var mapNote = $('#dh-map-note');
    if (mapNote) mapNote.textContent = (MAPS[this.selectedMap] || {}).name || '选择战区';
    this.renderWormCards(save);
    this.renderSquadExtra(save);
    this.renderMapSelect(save);
    this.renderPrep(save);
    this.updateDeployBar(save);
    // 地图锁定检查
  },
  renderWormCards: function renderWormCards(save) {
    var _this3 = this;
    var box = $('#worm-cards');
    box.innerHTML = '';
    WORMS.forEach(function (def, i) {
      var ws = save.worms[def.id];
      var isSel = i === _this3.selectedWorm;
      var card = el('div', 'worm-card' + (isSel ? ' selected' : '') + (ws.downed ? ' downed' : ''));
      card.style.setProperty('--worm-color', def.color);
      var wid = _this3.knifeMode ? 'knife' : save.loadout.weapons[def.id] || def.weapon;
      var wpn = WEAPONS[wid] || WEAPONS[def.weapon];
      var maxHp = _this3.knifeMode ? def.hp : def.hp + (save.loadout.bonusHp && save.loadout.bonusHp[def.id] || 0);
      var eliteA = save.loadout.eliteArmor || 0,
        eliteH = save.loadout.eliteHelmet || 0;
      var gearArmor = window.GearStats ? GearStats.armor(save) : 0;
      var maxArmor = _this3.knifeMode ? 0 : (eliteA > 0 ? eliteA : def.armor + (save.loadout.bonusArmor && save.loadout.bonusArmor[def.id] || 0)) + eliteH + gearArmor;
      var carry = _this3.knifeMode ? def.carry : def.carry + (save.loadout.carryBonus || 0);
      card.innerHTML = "\n        ".concat(isSel && !ws.downed ? '<span class="deploy-badge">本次出战</span>' : '', "\n        <div class=\"worm-portrait\"><canvas width=\"128\" height=\"128\" data-portrait=\"").concat(def.id, "\"></canvas></div>\n        <div class=\"worm-info\">\n          <div class=\"worm-name\">\u300E").concat(def.name, "\u300F<span class=\"role\">").concat(def.title, "</span>").concat(ws.downed ? '<span class="med-tag">医疗舱</span>' : '', "</div>\n          <div class=\"worm-epithet\">").concat(def.epithet, "</div>\n          <div class=\"worm-weapon\"><span class=\"wpn-tag\">").concat(wpn.short, "</span>").concat(wpn.name, "</div>\n          <div class=\"worm-bars\">\n            <div class=\"mini-bar\"><i style=\"width:").concat(ws.downed ? 0 : 100, "%;background:linear-gradient(90deg,").concat(def.color2, ",").concat(def.color, ")\"></i></div>\n            <div class=\"mini-bar armor\"><i style=\"width:").concat(ws.downed ? 0 : 100, "%\"></i></div>\n          </div>\n          <div class=\"stat-line\"><span>HP ").concat(maxHp, "</span><span>\u7532 ").concat(maxArmor, "</span><span>\u8D1F\u91CD ").concat(carry, "kg</span><span>\u6218\u5907 \u25C7").concat(fmt(_this3.gearScore(save, def.id)), "</span></div>\n          ").concat(ws.downed ? "<button class=\"revive-btn\" data-revive=\"".concat(def.id, "\">\u533B\u7597\u8231\u590D\u82CF \xB7 \u25C7").concat(fmt(UI.reviveCost(save)), "</button>") : '', "\n        </div>");
      card.onclick = function (e) {
        if (e.target.closest('[data-revive]')) {
          UI.reviveWorm(def.id);
          return;
        }
        if (ws.downed) {
          _this3.toastModal('『' + def.name + '』在医疗舱', '先花 ◇' + fmt(_this3.reviveCost(save)) + ' 把它拼回来，才能派它出战。');
          return;
        }
        _this3.selectedWorm = i;
        save.activeWorm = def.id;
        Game.persist();
        _this3.renderHangar(save);
        Audio2.play('ui');
      };
      box.appendChild(card);
    });
    // 头像动画（全局只跑一个循环，避免重复渲染时叠加）
    if (this._portraitRAF) return;
    this._portraitRAF = true;
    var startT = performance.now();
    var _anim = function anim() {
      if (_this3.currentScreen !== 'hangar') {
        _this3._portraitRAF = false;
        return;
      }
      var t = (performance.now() - startT) / 1000;
      var _iterator = _createForOfIteratorHelper($$('[data-portrait]')),
        _step;
      try {
        for (_iterator.s(); !(_step = _iterator.n()).done;) {
          var cv = _step.value;
          var d = WORM_BY_ID[cv.dataset.portrait];
          if (d && cv.isConnected) Render.drawWormPortrait(cv, d, t * 1.2);
        }
      } catch (err) {
        _iterator.e(err);
      } finally {
        _iterator.f();
      }
      requestAnimationFrame(_anim);
    };
    requestAnimationFrame(_anim);
  },
  /** 复活费用：虫币不足时按现有虫币收取（医疗舱不赶尽杀绝） */
  /** 复苏基础价：每次复苏后 ×1.7 */
  reviveBase: function reviveBase(save) {
    return Math.round(BAL.REVIVE_COST * Math.pow(1.7, save.reviveCount || 0));
  },
  /** 实际收取：虫币不足时按现有虫币 */reviveCost: function reviveCost(save) {
    return Math.min(this.reviveBase(save), Math.max(0, save.credits));
  },
  reviveWorm: function reviveWorm(id) {
    var save = Game.save;
    if (!save.worms[id].downed) return;
    var base = this.reviveBase(save);
    var cost = this.reviveCost(save);
    if (save.credits <= 0) {
      this.toastModal('医疗舱', '你连一个虫币都没有了。<br>去随便搜一趟，带点东西回来，医疗舱才肯动手。');
      return;
    }
    save.credits -= cost;
    save.worms[id].downed = false;
    save.reviveCount = (save.reviveCount || 0) + 1;
    Game.persist();
    Audio2.play('rare');
    this.renderHangar(save);
    var d = WORM_BY_ID[id];
    this.toastModal('复苏完成', "\u300C".concat(d.name, "\u300D\u5DF2\u51FA\u8231\uFF0C\u82B1\u8D39 \u25C7").concat(fmtMoney(cost), "\u3002\u4E0B\u6B21 \u25C7").concat(fmtMoney(Math.round(base * 1.7)), "\u3002"));
  },
  renderSquadExtra: function renderSquadExtra(save) {
    var box = $('#squad-extra');
    if (!box) return;
    var d = WORMS[this.selectedWorm] || WORMS[0];
    var downed = save.worms[d.id].downed;
    var knife = this.knifeMode;
    var wid = knife ? 'knife' : save.loadout.weapons[d.id] || d.weapon;
    var wpn = WEAPONS[wid] || WEAPONS[d.weapon];
    var hp = knife ? d.hp : d.hp + (save.loadout.bonusHp && save.loadout.bonusHp[d.id] || 0);
    var eliteA = save.loadout.eliteArmor || 0,
      eliteH = save.loadout.eliteHelmet || 0;
    var armor = knife ? 0 : (eliteA > 0 ? eliteA : d.armor + (save.loadout.bonusArmor && save.loadout.bonusArmor[d.id] || 0)) + eliteH + (window.GearStats ? GearStats.armor(save) : 0);
    var carry = knife ? d.carry : d.carry + (save.loadout.carryBonus || 0);
    var dps = Math.round(wpn.rpm / 60 * wpn.w * (wpn.pellets || 1));
    var tip = this._tip || (this._tip = TIPS[Math.floor(Math.random() * TIPS.length)]);
    var aliveN = WORMS.filter(function (x) {
      return !save.worms[x.id].downed;
    }).length;
    box.innerHTML = "\n      <div class=\"squad-summary\">\n        <div class=\"ss-cell\"><b>".concat(downed ? '—' : hp, "</b><small>\u5E72\u5458\u751F\u547D</small></div>\n        <div class=\"ss-cell\"><b>").concat(downed ? '—' : armor, "</b><small>\u5E72\u5458\u62A4\u7532</small></div>\n        <div class=\"ss-cell\"><b>").concat(downed ? '—' : carry, "</b><small>\u8D1F\u91CD\u4E0A\u9650</small></div>\n        <div class=\"ss-cell\"><b>").concat(downed ? '—' : fmt(dps), "</b><small>\u7406\u8BBADPS</small></div>\n      </div>\n      <div class=\"squad-intel\"><b>\u4ECA\u65E5\u60C5\u62A5 \xB7 \u53EF\u7528 ").concat(aliveN, "/3</b>").concat(tip, "</div>");
  },
  renderMapSelect: function renderMapSelect(save) {
    var _this4 = this;
    var box = $('#map-list');
    box.innerHTML = '';
    var gear = this.gearScore(save, (WORMS[this.selectedWorm] || WORMS[0]).id);
    MAPS.forEach(function (m, i) {
      var locked = !save.unlockedMaps.includes(m.id);
      var gearOk = _this4.knifeMode || gear >= (m.minGear || 0);
      var card = el('div', 'map-card' + (i === _this4.selectedMap ? ' selected' : '') + (locked ? ' locked' : ''));
      card.innerHTML = "\n        <div class=\"map-card-name\">".concat(m.name).concat(locked ? ' <span class="lock">🔒 需累计撤离 ' + m.unlock + ' 次</span>' : '', "</div>\n        <div class=\"map-card-desc\">").concat(m.desc, "</div>\n        <div class=\"map-card-tags\">\n          <span class=\"tag ").concat(m.tagCls, "\">\u5A01\u80C1 ").concat(m.diff, "</span>\n          <span class=\"tag lv\">\u63A8\u8350 Lv.").concat(m.recLv, "</span>\n          <span class=\"tag ").concat(gearOk ? 'gear-ok' : 'gear-bad', "\">").concat(_this4.knifeMode ? '跑刀 · 无视准入' : '准入 ◇' + fmt(m.minGear || 0), "</span>\n        </div>");
      card.onclick = function () {
        if (locked) {
          _this4.toastModal('区域未解锁', '完成更多行动以解锁「' + m.name + '」。');
          return;
        }
        _this4.selectedMap = i;
        _this4.renderMapSelect(save);
        _this4.renderBrief(save);
        _this4.updateDeployBar(save);
        Audio2.play('ui');
      };
      box.appendChild(card);
    });
    this.renderBrief(save);
  },
  renderBrief: function renderBrief(save) {
    var _this5 = this;
    var m = MAPS[this.selectedMap];
    var box = $('#map-brief');
    var diff = DIFFICULTIES[this.selectedDiff];
    var comp = Object.entries(m.enemies).map(function (_ref) {
      var _ref2 = _slicedToArray(_ref, 2),
        k = _ref2[0],
        v = _ref2[1];
      var n = Math.max(1, Math.round(v * diff.enemyMul * .72));
      return {
        k: k,
        name: ENEMIES[k].name,
        n: n,
        color: ENEMIES[k].color
      };
    });
    var maxN = _callSpread(Math.max, Math, _toConsumableArray(comp.map(function (c) {
      return c.n;
    })).concat([1]));
    var bars = comp.map(function (c) {
      return "\n      <div class=\"threat-row\"><span class=\"tn\">".concat(c.name, "</span>\n        <i class=\"tb\"><b style=\"width:").concat(Math.round(c.n / maxN * 100), "%;background:").concat(c.color, "\"></b></i>\n        <em>\xD7").concat(c.n, "</em></div>");
    }).join('');
    var tips = m.tips.map(function (t) {
      return "<li>".concat(t, "</li>");
    }).join('');
    var gear = this.gearScore(save, (WORMS[this.selectedWorm] || WORMS[0]).id);
    var ok = this.knifeMode || gear >= (m.minGear || 0);
    var gearRow = this.knifeMode ? "\u6218\u5907 <b class=\"gear-ok\">\u25C70</b> \xB7 <b class=\"gear-ok\">\u8DD1\u5200\u65E0\u89C6\u51C6\u5165</b> \xB7 \u4EC5\u4E00\u628A\u86C6\u5200 \xB7 \u5E26\u51FA\u7269\u8D44\u4EF7\u503C <b class=\"gear-ok\">+25%</b>" : "\u6218\u5907 <b class=\"".concat(ok ? 'gear-ok' : 'gear-warn', "\">\u25C7").concat(fmt(m.minGear || 0), "</b> \xB7 \u5F53\u524D\u51FA\u6218\u5E72\u5458 <b class=\"").concat(ok ? 'gear-ok' : 'gear-warn', "\">\u25C7").concat(fmt(gear), "</b>").concat(ok ? '' : '<span class="gear-warn">（不足，去军械处强化装备，或切跑刀）</span>');
    box.innerHTML = "\n      <div class=\"brief-row\"><span class=\"brief-k\">\u7B80\u62A5</span><span class=\"brief-v\">".concat(m.brief, "</span></div>\n      <div class=\"brief-row\"><span class=\"brief-k\">\u51C6\u5165</span><span class=\"brief-v\">").concat(gearRow, "</span></div>\n      <div class=\"brief-row\"><span class=\"brief-k\">\u5A01\u80C1\u7EC4\u6210</span><span class=\"brief-v\">\n        <div class=\"threat-list\">").concat(bars).concat(m.boss ? '<div class="threat-row boss"><span class="tn">巢母 · BOSS</span><i class="tb"><b style="width:100%"></b></i><em>×1</em></div>' : '', "</div>\n      </span></div>\n      <div class=\"brief-row\"><span class=\"brief-k\">\u64A4\u79BB</span><span class=\"brief-v\">").concat(m.extractPts, " \u4E2A\u64A4\u79BB\u70B9 \xB7 \u65F6\u9650 ").concat(fmtTime(m.time), " \xB7 \u7269\u8D44\u5BC6\u5EA6 \xD7").concat(m.lootDensity, "</span></div>\n      <div class=\"brief-row\"><span class=\"brief-k\">\u60C5\u62A5</span><span class=\"brief-v\"><ul class=\"tip-list\">").concat(tips, "</ul></span></div>");
    // 难度按钮（只作用于难度行）
    $$('#difficulty-row .diff-btn').forEach(function (b) {
      return b.classList.toggle('active', +b.dataset.diff === _this5.selectedDiff);
    });
  },
  renderPrep: function renderPrep(save) {
    var box = $('#loadout-list');
    box.innerHTML = '';
    var worm = WORMS[this.selectedWorm];
    var knife = this.knifeMode;
    var wid = knife ? 'knife' : save.loadout.weapons[worm.id] || worm.weapon;
    var wpn = WEAPONS[wid];
    var eliteA = save.loadout.eliteArmor || 0,
      eliteH = save.loadout.eliteHelmet || 0;
    var armorRows = eliteA || eliteH ? [].concat(_toConsumableArray(eliteA ? [{
      ico: '🛡',
      nm: '七级甲 · 母巢外壳',
      qty: '耐久 ' + eliteA
    }] : []), _toConsumableArray(eliteH ? [{
      ico: '⛑',
      nm: '七级头 · 巢母颅骨',
      qty: '耐久 ' + eliteH
    }] : [])) : [{
      ico: '🛡',
      nm: '甲壳护甲 · ' + (save.loadout.armorTier && save.loadout.armorTier[worm.id] || 1) + ' 型',
      qty: '甲 ' + (worm.armor + (save.loadout.bonusArmor && save.loadout.bonusArmor[worm.id] || 0))
    }];
    var rows = knife ? [{
      ico: '▮',
      nm: '蛆刀「最后一口」',
      qty: '近战'
    }, {
      ico: '🛡',
      nm: '无护甲（跑刀）',
      qty: '甲 0'
    }, {
      ico: '▣',
      nm: '战备值',
      qty: '◇0'
    }, {
      ico: '◈',
      nm: '安全箱（死亡保护）',
      qty: '3 格'
    }, {
      ico: '✚',
      nm: '无消耗品',
      qty: '× 0'
    }, {
      ico: '✹',
      nm: '无手雷',
      qty: '× 0'
    }, {
      ico: '◌',
      nm: '无烟雾',
      qty: '× 0'
    }] : [{
      ico: '▮',
      nm: wpn.name,
      qty: wpn.short
    }].concat(_toConsumableArray(window.ModSystem && ModSystem.count(save, wid) ? [{
      ico: '✦',
      nm: '改装件 · ' + MOD_SLOTS.map(function (s) {
        return (ModSystem.installed(save, wid, s.id) || {}).name;
      }).filter(Boolean).join(' / ').slice(0, 40),
      qty: '◇' + fmtMoney(ModSystem.value(save, wid))
    }] : []), [{
      ico: '▮',
      nm: '额外备弹（交易行）',
      qty: '× ' + (save.ammo || 0) + ' 发'
    }], _toConsumableArray(armorRows), [{
      ico: '▣',
      nm: '战备值（武器 + 护甲 + 配件）',
      qty: '◇' + fmt(this.gearScore(save, worm.id))
    }, {
      ico: '◈',
      nm: '安全箱（死亡保护）',
      qty: '3 格'
    }, {
      ico: '✚',
      nm: '战地医疗包',
      qty: '× ' + (save.consumables.medkit || 0)
    }, {
      ico: '✹',
      nm: '浓缩手雷',
      qty: '× ' + (save.consumables.grenade || 0)
    }, {
      ico: '◌',
      nm: '菌孢烟雾弹',
      qty: '× ' + (save.consumables.smoke || 0)
    }]);
    var _iterator2 = _createForOfIteratorHelper(rows),
      _step2;
    try {
      for (_iterator2.s(); !(_step2 = _iterator2.n()).done;) {
        var r = _step2.value;
        var d = el('div', 'lo-item');
        d.innerHTML = "<span class=\"lo-ico\">".concat(r.ico, "</span><span class=\"lo-name\">").concat(r.nm, "</span><span class=\"lo-qty\">").concat(r.qty, "</span>");
        box.appendChild(d);
      }
      // 仓库
    } catch (err) {
      _iterator2.e(err);
    } finally {
      _iterator2.f();
    }
    var stash = save.stash || [];
    var cap = save.stashCap || 40;
    var total = stash.reduce(function (a, b) {
      return a + (b.value || ITEMS_BY_ID[b.id] && ITEMS_BY_ID[b.id].value || 0);
    }, 0);
    var sb = $('#stash-list');
    sb.innerHTML = '';
    if (!stash.length) {
      sb.innerHTML = '<div class="stash-empty">仓库空着。<br>带出的物资会自动入库，回来在这儿出售换虫币。</div>';
    } else {
      var sorted = stash.slice().sort(function (a, b) {
        return b.value - a.value;
      });
      sorted.slice(0, 8).forEach(function (it) {
        var def = ITEMS_BY_ID[it.id];
        if (!def) return;
        var row = el('div', 'stash-row');
        row.innerHTML = "<span class=\"dot\" style=\"background:".concat(RARITY[def.rarity].color, ";box-shadow:0 0 6px ").concat(RARITY[def.rarity].color, "\"></span>\n          <span class=\"nm\">").concat(def.name, "</span><span class=\"vl\">\u25C7").concat(fmt(it.value), "</span>");
        sb.appendChild(row);
      });
      if (sorted.length > 8) sb.appendChild(el('div', 'stash-more', '还有 ' + (sorted.length - 8) + ' 件…'));
    }
    var summary = el('div', 'stash-summary');
    summary.innerHTML = "<span>\u4ED3\u5E93 <b>".concat(stash.length, "</b> / ").concat(cap, " \u683C</span><span>\u4F30\u503C <b>\u25C7").concat(fmtMoney(total), "</b></span>");
    sb.appendChild(summary);
    var manage = el('button', 'btn btn-primary stash-manage', '管理仓库 / 出售');
    manage.onclick = function () {
      return UI.openStash(save);
    };
    sb.appendChild(manage);
  },
  /* ---------- 仓库 ---------- */openStash: function openStash(save) {
    var _this6 = this;
    this._sellAllArmed = false;
    var body = $('#modal-body');
    var _render = function render() {
      var items = (save.stash || []).slice().sort(function (a, b) {
        return b.value - a.value;
      });
      var total = items.reduce(function (s, i) {
        return s + i.value;
      }, 0);
      var cap = save.stashCap || 40;
      var html = "<div class=\"stash-hd\">\n        <div>\u4ED3\u5E93 <b>".concat(items.length, "</b> / ").concat(cap, " \u683C</div>\n        <div>\u603B\u4F30\u503C <b>\u25C7").concat(fmtMoney(total), "</b></div>\n      </div>");
      if (!items.length) {
        html += '<div class="stash-empty big">仓库是空的。<br>带物资成功撤离（或安全箱保住）后会自动入库。</div>';
      } else {
        html += '<div class="stash-grid">';
        items.forEach(function (it) {
          var def = ITEMS_BY_ID[it.id] || {
            name: '未知物资',
            rarity: 0
          };
          html += "<div class=\"stash-item\">\n            <span class=\"si-r\" style=\"color:".concat(RARITY[def.rarity].color, "\">").concat(RARITY[def.rarity].name, "</span>\n            <span class=\"si-n\">").concat(def.name, "</span>\n            <span class=\"si-v\">\u25C7").concat(fmt(it.value), "</span>\n            <button class=\"btn btn-ghost si-sell\">\u51FA\u552E</button>\n          </div>");
        });
        html += '</div>';
      }
      if (items.length >= cap) {
        html += "<div class=\"stash-warn\">\u4ED3\u5E93\u5DF2\u6EE1\uFF1A\u518D\u5E26\u51FA\u7684\u7269\u8D44\u4F1A\u76F4\u63A5\u6298\u73B0\u3002\u53EF\u53BB\u519B\u68B0\u5904\u4E70\u300C\u4ED3\u5E93\u6269\u5BB9\u300D\u3002</div>";
      }
      html += "<div class=\"stash-actions\">\n        <button class=\"btn btn-primary\" id=\"stash-sell-all\" ".concat(items.length ? '' : 'disabled', ">").concat(_this6._sellAllArmed ? '再点一次确认出售全部' : '全部出售 ◇' + fmtMoney(total), "</button>\n        <button class=\"btn btn-ghost\" id=\"stash-close\">\u5173\u95ED</button>\n      </div>");
      body.innerHTML = html;
      $$('.si-sell').forEach(function (b, idx) {
        b.onclick = function () {
          var item = items[idx];
          if (!item) return;
          _this6._sellAllArmed = false;
          var pos = save.stash.indexOf(item);
          if (pos < 0) return;
          save.stash.splice(pos, 1);
          var got = Game.addCredits(item.value);
          save.stats.earned += got;
          Game.persist();
          Audio2.play('rare');
          _this6.renderHangar(save);
          _render();
        };
      });
      var all = $('#stash-sell-all');
      if (all) all.onclick = function () {
        if (!items.length) return;
        if (!_this6._sellAllArmed) {
          _this6._sellAllArmed = true;
          _render();
          return;
        }
        var sum = save.stash.reduce(function (s, i) {
          return s + i.value;
        }, 0);
        var got = Game.addCredits(sum);
        save.stats.earned += got;
        save.stash = [];
        _this6._sellAllArmed = false;
        Game.persist();
        Audio2.play('rare');
        _this6.renderHangar(save);
        _render();
      };
      var close = $('#stash-close');
      if (close) close.onclick = function () {
        return _this6.hideModal();
      };
    };
    _render();
    $('#modal-title').textContent = '仓库 · 战利品';
    this.showModal();
  },
  /* ---------- 交易行 ---------- */marketDay: function marketDay() {
    var d = new Date();
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  },
  mkHash: function mkHash(s) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) / 4294967296;
  },
  ensureMarket: function ensureMarket(save) {
    var day = this.marketDay();
    if (!save.market || save.market.day !== day) {
      save.market = {
        day: day,
        seed: 1,
        bought: {}
      };
      Game.persist();
    }
    if (!save.market.bought) save.market.bought = {};
  },
  mkKey: function mkKey(save) {
    return save.market.day + ':' + save.market.seed;
  },
  mkMul: function mkMul(save, id, salt, lo, hi) {
    return lo + this.mkHash(this.mkKey(save) + '|' + salt + '|' + id) * (hi - lo);
  },
  mkPrice: function mkPrice(base, save, id, salt, lo, hi) {
    return Math.max(1, Math.round(base * this.mkMul(save, id, salt, lo, hi) / 5) * 5);
  },
  mkTrend: function mkTrend(mul) {
    if (mul > 1.08) return '<b class="mk-up">▲</b>';
    if (mul < .95) return '<b class="mk-down">▼</b>';
    return '<b class="mk-flat">–</b>';
  },
  mkStock: function mkStock(save, id, max) {
    return 1 + Math.floor(this.mkHash(this.mkKey(save) + '|stock|' + id) * max);
  },
  mkLeft: function mkLeft(save, id, max) {
    return Math.max(0, this.mkStock(save, id, max) - (save.market.bought[id] || 0));
  },
  mkSellPrice: function mkSellPrice(save, item) {
    return Math.max(1, Math.round((item.value || 0) * this.mkMul(save, item.id, 'sell', .85, 1.15) / 5) * 5);
  },
  marketLoot: function marketLoot(save) {
    var pool = ITEMS.filter(function (i) {
      return i.rarity >= 1;
    }).slice().sort(function (a, b) {
      return a.id.localeCompare(b.id);
    });
    if (!pool.length) return [];
    var start = (save.market.seed - 1) % pool.length;
    return Array.from({
      length: Math.min(6, pool.length)
    }, function (_, i) {
      return pool[(start + i) % pool.length];
    });
  },
  marketBuy: function marketBuy(save, kind, id) {
    var _this7 = this;
    var worm = WORMS[this.selectedWorm] || WORMS[0];
    var left = function left(max) {
      return _this7.mkLeft(save, id, max);
    };
    var take = function take() {
      save.market.bought[id] = (save.market.bought[id] || 0) + 1;
    };
    if (kind === 'weapon') {
      var w = WEAPONS[id];
      if (!w) return '未知武器';
      if (save.ownedWeapons.includes(id)) return '这把枪已经在你库里了';
      var price = this.mkPrice(w.price, save, id, 'buy', .9, 1.15);
      if (left(2) <= 0) return '本轮已经售罄，等刷新';
      if (save.credits < price) return '虫币不足';
      save.credits -= price;
      save.ownedWeapons.push(id);
      save.loadout.weapons[worm.id] = id;
      take();
      Game.persist();
      Audio2.play('rare');
      this.renderHangar(save);
      return "\u5DF2\u4E70\u4E0B ".concat(w.name, "\uFF0C\u5E76\u88C5\u5907\u7ED9\u300E").concat(worm.name, "\u300F");
    }
    if (kind === 'armor') {
      var g = SHOP_ITEMS.find(function (x) {
        return x.id === id;
      });
      if (!g) return '未知护甲';
      if ((save.loadout.eliteArmor || 0) > 0) return '已经装备七级甲，不需要再买护甲';
      var tier = id === 'armor3' ? 3 : 2;
      var cur = save.loadout.armorTier[worm.id] || 1;
      if (cur >= tier) return '已经装备同级或更高的护甲';
      var _price = this.mkPrice(g.price, save, id, 'buy', .9, 1.15);
      if (left(2) <= 0) return '本轮已经售罄，等刷新';
      if (save.credits < _price) return '虫币不足';
      save.credits -= _price;
      save.loadout.armorTier[worm.id] = tier;
      save.loadout.bonusArmor[worm.id] = g.effect.armor;
      take();
      Game.persist();
      Audio2.play('rare');
      this.renderHangar(save);
      return "\u300E".concat(worm.name, "\u300F\u6362\u4E0A\u4E86 ").concat(g.name);
    }
    if (kind === 'ammo') {
      var a = MARKET_AMMO.find(function (x) {
        return x.id === id;
      });
      if (!a) return '未知弹药';
      if ((save.ammo || 0) + a.rounds > 600) return '额外弹药上限 600 发';
      var _price2 = this.mkPrice(a.price, save, id, 'buy', .85, 1.15);
      if (left(6) <= 0) return '本轮已经售罄，等刷新';
      if (save.credits < _price2) return '虫币不足';
      save.credits -= _price2;
      save.ammo = (save.ammo || 0) + a.rounds;
      take();
      Game.persist();
      Audio2.play('rare');
      this.renderHangar(save);
      return "\u5F39\u836F +".concat(a.rounds, " \u53D1\uFF08\u5F53\u524D ").concat(save.ammo, " / 600\uFF09");
    }
    if (kind === 'consumable') {
      var _g = SHOP_ITEMS.find(function (x) {
        return x.id === id;
      });
      var key = _g && _g.effect && _g.effect.consumable;
      var cap = {
        medkit: 3,
        grenade: 6,
        smoke: 3
      }[key];
      if (!key || !cap) return '未知消耗品';
      if ((save.consumables[key] || 0) >= cap) return '这类消耗品已经带满了';
      var _price3 = this.mkPrice(_g.price, save, id, 'buy', .85, 1.15);
      if (left(5) <= 0) return '本轮已经售罄，等刷新';
      if (save.credits < _price3) return '虫币不足';
      save.credits -= _price3;
      save.consumables[key] = (save.consumables[key] || 0) + 1;
      take();
      Game.persist();
      Audio2.play('rare');
      this.renderHangar(save);
      return "".concat(_g.name, " +1\uFF08").concat(save.consumables[key], " / ").concat(cap, "\uFF09");
    }
    if (kind === 'loot') {
      var base = ITEMS.find(function (x) {
        return x.id === id;
      });
      if (!base) return '未知物资';
      if ((save.stash || []).length >= (save.stashCap || 40)) return '仓库已满，先卖点东西';
      var _price4 = this.mkPrice(base.value, save, id, 'buy', 1.0, 1.3);
      if (left(4) <= 0) return '本轮已经售罄，等刷新';
      if (save.credits < _price4) return '虫币不足';
      save.credits -= _price4;
      save.stash.push({
        id: base.id,
        value: base.value
      });
      take();
      Game.persist();
      Audio2.play('rare');
      this.renderHangar(save);
      return "".concat(base.name, " \u5DF2\u5B58\u5165\u4ED3\u5E93\uFF08\u4F30\u503C \u25C7").concat(fmt(base.value), "\uFF09");
    }
    return '未知操作';
  },
  openMarket: function openMarket(save) {
    var _this8 = this;
    this.ensureMarket(save);
    if (!this._mkTab) this._mkTab = 'weapon';
    this._mkMsg = '';
    this._mkSellAll = false;
    var body = $('#modal-body');
    var _render2 = function render() {
      var worm = WORMS[_this8.selectedWorm] || WORMS[0];
      var sellItems = [];
      var tabs = [['weapon', '枪械'], ['armor', '护甲'], ['ammo', '弹药'], ['consumable', '消耗品'], ['loot', '变卖物'], ['sell', '出售']];
      var html = "<div class=\"mk-head\">\n        <div class=\"mk-balance\" title=\"\u7CBE\u786E\uFF1A\u25C7".concat(fmt(save.credits), " \xB7 \u70B9\u51FB\u5207\u6362\u7CBE\u786E / \u7F29\u5199\">\u866B\u5E01 <b>\u25C7").concat(_this8.creditText(save.credits), "</b></div>\n        <div class=\"mk-day\">\u884C\u60C5 #").concat(save.market.seed, " \xB7 \u6BCF\u65E5 0 \u70B9\u6362\u4EF7 \xB7 \u5E93\u5B58\u6709\u9650</div>\n        <button class=\"btn btn-ghost\" id=\"mk-refresh\" ").concat(save.credits >= 300 ? '' : 'disabled', ">\u5237\u65B0\u884C\u60C5 \u25C7300</button>\n      </div>");
      html += '<div class="shop-tabs">' + tabs.map(function (_ref3) {
        var _ref4 = _slicedToArray(_ref3, 2),
          id = _ref4[0],
          n = _ref4[1];
        return "<button class=\"shop-tab mk-tab".concat(_this8._mkTab === id ? ' active' : '', "\" data-tab=\"").concat(id, "\">").concat(n, "</button>");
      }).join('') + '</div>';
      if (_this8._mkMsg) html += "<div class=\"mk-msg\">".concat(_this8._mkMsg, "</div>");
      html += '<div class="shop-grid mk-grid">';
      var card = function card(title, sub, desc, base, salt, maxStock, kind, id, disabled, label, extra) {
        var price = _this8.mkPrice(base, save, id, salt, kind === 'loot' ? 1.0 : kind === 'ammo' || kind === 'consumable' ? .85 : .9, kind === 'loot' ? 1.3 : kind === 'ammo' || kind === 'consumable' ? 1.15 : 1.15);
        var mul = _this8.mkMul(save, id, salt, kind === 'loot' ? 1.0 : .85, 1.3);
        var left = _this8.mkLeft(save, id, maxStock);
        var off = disabled || left <= 0 || save.credits < price;
        var lab = disabled ? label : left <= 0 ? '售罄' : save.credits < price ? '虫币不足' : '购买';
        html += "<div class=\"shop-item mk-card\">\n          <div class=\"shop-item-name\">".concat(title, "<small>").concat(sub, "</small></div>\n          <div class=\"shop-item-desc\">").concat(desc).concat(extra || '', "</div>\n          <div class=\"mk-foot\">\n            <span class=\"mk-price\">\u25C7").concat(fmtMoney(price), " ").concat(_this8.mkTrend(mul), "</span>\n            <span class=\"mk-stock\">\u5E93\u5B58 ").concat(left, "</span>\n            <button class=\"btn btn-primary mk-buy\" data-kind=\"").concat(kind, "\" data-id=\"").concat(id, "\" ").concat(off ? 'disabled' : '', ">").concat(lab, "</button>\n          </div>\n        </div>");
      };
      if (_this8._mkTab === 'weapon') {
        for (var id in WEAPONS) {
          var w = WEAPONS[id];
          if (w.hidden) continue;
          var owned = save.ownedWeapons.includes(id);
          card(w.name, w.short, w.desc, w.price, 'buy', 2, 'weapon', id, owned, '已拥有');
        }
      } else if (_this8._mkTab === 'armor') {
        var _iterator3 = _createForOfIteratorHelper(SHOP_ITEMS.filter(function (x) {
            return x.id === 'armor2' || x.id === 'armor3';
          })),
          _step3;
        try {
          for (_iterator3.s(); !(_step3 = _iterator3.n()).done;) {
            var g = _step3.value;
            var tier = g.id === 'armor3' ? 3 : 2;
            var cur = save.loadout.armorTier[worm.id] || 1;
            var elite = (save.loadout.eliteArmor || 0) > 0;
            card(g.name, '甲 +' + g.effect.armor, g.desc, g.price, 'buy', 2, 'armor', g.id, cur >= tier || elite, elite ? '七级甲已装备' : '已装备');
          }
        } catch (err) {
          _iterator3.e(err);
        } finally {
          _iterator3.f();
        }
      } else if (_this8._mkTab === 'ammo') {
        var _iterator4 = _createForOfIteratorHelper(MARKET_AMMO),
          _step4;
        try {
          for (_iterator4.s(); !(_step4 = _iterator4.n()).done;) {
            var a = _step4.value;
            var full = (save.ammo || 0) + a.rounds > 600;
            card(a.name, a.rounds + ' 发', a.desc, a.price, 'buy', 6, 'ammo', a.id, full, '已达上限', "<br><span class=\"mk-sub\">\u5F53\u524D\u989D\u5916\u5907\u5F39 ".concat(save.ammo || 0, " / 600 \u53D1</span>"));
          }
        } catch (err) {
          _iterator4.e(err);
        } finally {
          _iterator4.f();
        }
      } else if (_this8._mkTab === 'consumable') {
        var caps = {
          medkit: 3,
          grenade: 6,
          smoke: 3
        };
        var _iterator5 = _createForOfIteratorHelper(SHOP_ITEMS.filter(function (x) {
            return x.cat === 'consumable' && caps[x.effect && x.effect.consumable];
          })),
          _step5;
        try {
          for (_iterator5.s(); !(_step5 = _iterator5.n()).done;) {
            var _g2 = _step5.value;
            var key = _g2.effect.consumable;
            var _cur = save.consumables[key] || 0;
            card(_g2.name, '持有 ' + _cur + ' / ' + caps[key], _g2.desc, _g2.price, 'buy', 5, 'consumable', _g2.id, _cur >= caps[key], '已带满');
          }
        } catch (err) {
          _iterator5.e(err);
        } finally {
          _iterator5.f();
        }
      } else if (_this8._mkTab === 'loot') {
        var _iterator6 = _createForOfIteratorHelper(_this8.marketLoot(save)),
          _step6;
        try {
          for (_iterator6.s(); !(_step6 = _iterator6.n()).done;) {
            var it = _step6.value;
            var r = RARITY[it.rarity];
            card(it.name, r.name + ' · 变卖物', it.desc, it.value, 'buy', 4, 'loot', it.id, false, '购买', "<br><span class=\"mk-sub\">\u4E70\u4E0B\u540E\u5B58\u5165\u4ED3\u5E93\uFF0C\u53EF\u7B49\u884C\u60C5\u518D\u5356</span>");
          }
        } catch (err) {
          _iterator6.e(err);
        } finally {
          _iterator6.f();
        }
      } else {
        var items = (save.stash || []).slice().sort(function (a, b) {
          return _this8.mkSellPrice(save, b) - _this8.mkSellPrice(save, a);
        });
        sellItems = items;
        if (!items.length) {
          html += '<div class="stash-empty big">仓库里没有可卖的东西。<br>先带点物资回来，或者等行情好的时候。</div>';
        } else {
          html += '<div class="mk-sell-list">';
          items.forEach(function (it, idx) {
            var def = ITEMS_BY_ID[it.id] || {
              name: '未知物资',
              rarity: 0
            };
            var price = _this8.mkSellPrice(save, it);
            html += "<div class=\"mk-sell-row\">\n              <span class=\"r\" style=\"color:".concat(RARITY[def.rarity].color, "\">").concat(RARITY[def.rarity].name, "</span>\n              <span class=\"nm\">").concat(def.name, "</span>\n              <span class=\"mk-price\">\u25C7").concat(fmtMoney(price), "</span>\n              <button class=\"btn btn-ghost mk-sell\" data-idx=\"").concat(idx, "\">\u51FA\u552E</button>\n            </div>");
          });
          html += '</div>';
          var total = items.reduce(function (s, it) {
            return s + _this8.mkSellPrice(save, it);
          }, 0);
          html += "<div class=\"mk-actions\"><button class=\"btn btn-primary\" id=\"mk-sell-all\">".concat(_this8._mkSellAll ? '再点一次确认全部出售' : '全部按行情出售 ◇' + fmtMoney(total), "</button></div>");
        }
      }
      html += '</div>';
      body.innerHTML = html;
      $$('.mk-tab').forEach(function (b) {
        return b.onclick = function () {
          _this8._mkTab = b.dataset.tab;
          _this8._mkMsg = '';
          _this8._mkSellAll = false;
          _render2();
        };
      });
      var rf = $('#mk-refresh');
      if (rf) rf.onclick = function () {
        if (save.credits < 300) return;
        save.credits -= 300;
        save.market.seed++;
        save.market.bought = {};
        _this8._mkSellAll = false;
        _this8._mkMsg = '行情已刷新，库存重新上架。';
        Game.persist();
        Audio2.play('ui_big');
        _this8.renderHangar(save);
        _render2();
      };
      $$('.mk-buy').forEach(function (b) {
        return b.onclick = function () {
          _this8._mkMsg = _this8.marketBuy(save, b.dataset.kind, b.dataset.id);
          _render2();
        };
      });
      var bal = document.querySelector('.mk-balance');
      if (bal) bal.onclick = function () {
        _this8.exactCredits = !_this8.exactCredits;
        Audio2.play('ui');
        _this8.renderHangar(save);
        _render2();
      };
      $$('.mk-sell').forEach(function (b, idx) {
        return b.onclick = function () {
          var item = sellItems[idx];
          if (!item) return;
          var price = _this8.mkSellPrice(save, item);
          var pos = save.stash.indexOf(item);
          if (pos < 0) return;
          save.stash.splice(pos, 1);
          var got = Game.addCredits(price);
          save.stats.earned += got;
          _this8._mkMsg = "\u5DF2\u6309\u884C\u60C5\u51FA\u552E\uFF0C+\u25C7".concat(fmtMoney(got));
          _this8._mkSellAll = false;
          Game.persist();
          Audio2.play('rare');
          _this8.renderHangar(save);
          _render2();
        };
      });
      var all = $('#mk-sell-all');
      if (all) all.onclick = function () {
        if (!sellItems.length) return;
        if (!_this8._mkSellAll) {
          _this8._mkSellAll = true;
          _render2();
          return;
        }
        var sum = sellItems.reduce(function (s, it) {
          return s + _this8.mkSellPrice(save, it);
        }, 0);
        var got = Game.addCredits(sum);
        save.stats.earned += got;
        save.stash = [];
        _this8._mkSellAll = false;
        _this8._mkMsg = "\u6E05\u7A7A\u4ED3\u5E93\uFF0C+\u25C7".concat(fmtMoney(sum));
        Game.persist();
        Audio2.play('rare');
        _this8.renderHangar(save);
        _render2();
      };
    };
    _render2();
    $('#modal-title').textContent = '交易行 · 黑市菌毯';
    this.showModal();
  },
  /* ---------- 兑换码 ---------- */codeHash: function codeHash(s) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16);
  },
  redeem: function redeem(save, raw) {
    var _this9 = this;
    var code = (raw || '').trim().toLowerCase();
    if (!code) return {
      ok: false,
      msg: '请输入兑换码'
    };
    if (code === '11key') {
      if (window.Auth) {
        Auth.openAdmin((raw || '').trim());
        this.hideModal();
      }
      return {
        ok: true,
        rewards: ['管理员模式已打开']
      };
    }
    var hash = this.codeHash(code);
    var def = REDEEM_CODES[hash];
    if (!def) return {
      ok: false,
      msg: '兑换码无效'
    };
    save.redeemed = save.redeemed || [];
    if (save.redeemed.includes(hash)) return {
      ok: false,
      msg: '这个兑换码已经用过了'
    };
    var creditOnly = def.kind === 'amount' || def.kind === 'mega' || def.kind === 'million';
    if (creditOnly && save.credits >= BAL.CREDIT_CAP) {
      return {
        ok: false,
        msg: '虫币已达上限（' + this.capLabel() + '），先花一点再兑换'
      };
    }
    save.redeemed.push(hash);
    var rewards = [];
    var grant = function grant(amount) {
      var got = Game.addCredits(amount);
      return got < amount ? "\u866B\u5E01 \u25C7".concat(fmtMoney(amount), "\uFF08\u4E0A\u9650 ").concat(_this9.capLabel(), "\uFF0C\u5B9E\u6536 \u25C7").concat(fmtMoney(got), "\uFF09") : "\u866B\u5E01 \u25C7".concat(fmtMoney(amount));
    };
    if (def.kind === 'amount') {
      rewards.push(grant(def.amount));
      Game.persist();
      Audio2.play('rare');
      this.renderHangar(save);
      return {
        ok: true,
        rewards: rewards
      };
    }
    if (def.kind === 'million' || def.kind === 'mega') {
      // 只发虫币：百万码面额 ×100；999M 码直接 9.99 亿
      var amount = def.kind === 'mega' ? 999000000 : 1000000 * REDEEM_CREDIT_MUL;
      rewards.push(grant(amount));
      Game.persist();
      Audio2.play('rare');
      this.renderHangar(save);
      return {
        ok: true,
        rewards: rewards
      };
    }
    rewards.push(grant(99999 * REDEEM_CREDIT_MUL));
    save.loadout.eliteArmor = 1150;
    save.loadout.eliteHelmet = 750;
    rewards.push('七级甲 · 耐久 1150');
    rewards.push('七级头 · 耐久 750');
    save.stashCap = Math.max(save.stashCap || 40, 99);
    rewards.push('超级背包 · 仓库 99 格');
    var pool = Object.keys(WEAPONS).filter(function (id) {
      return !WEAPONS[id].hidden && !save.ownedWeapons.includes(id);
    });
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var _ref5 = [pool[j], pool[i]];
      pool[i] = _ref5[0];
      pool[j] = _ref5[1];
    }
    var got = pool.slice(0, 5);
    var _iterator7 = _createForOfIteratorHelper(got),
      _step7;
    try {
      for (_iterator7.s(); !(_step7 = _iterator7.n()).done;) {
        var id = _step7.value;
        save.ownedWeapons.push(id);
      }
    } catch (err) {
      _iterator7.e(err);
    } finally {
      _iterator7.f();
    }
    if (got.length) {
      rewards.push('随机枪械 ×' + got.length + '：' + got.map(function (id) {
        return WEAPONS[id].name;
      }).join('、'));
    } else {
      var fallback = 5000 * REDEEM_CREDIT_MUL;
      rewards.push('枪械已全收集，折算 ' + grant(fallback));
    }
    Game.persist();
    Audio2.play('rare');
    this.renderHangar(save);
    return {
      ok: true,
      rewards: rewards
    };
  },
  openRedeem: function openRedeem(save) {
    var _this0 = this;
    var body = $('#modal-body');
    body.innerHTML = "\n      <div class=\"redeem\">\n        <p class=\"redeem-lead\">\u8F93\u5165\u5151\u6362\u7801\u9886\u53D6\u8865\u7ED9\u3002\u6BCF\u4E2A\u7801\u6BCF\u4EFD\u5B58\u6863\u9650\u7528\u4E00\u6B21\u3002</p>\n        <div class=\"redeem-row\">\n          <input id=\"redeem-input\" class=\"redeem-input\" maxlength=\"40\" placeholder=\"\u8F93\u5165\u5151\u6362\u7801\"\n                 autocomplete=\"off\" spellcheck=\"false\">\n          <button id=\"redeem-btn\" class=\"btn btn-primary\">\u5151\u6362</button>\n        </div>\n        <div id=\"redeem-result\" class=\"redeem-result\"></div>\n        <p class=\"redeem-note\">\u5151\u6362\u7801\u7531\u6D3B\u52A8 / \u53D1\u653E\u6E20\u9053\u63D0\u4F9B\uFF0C\u6E38\u620F\u5185\u4E0D\u5C55\u793A\u3002</p>\n      </div>";
    $('#modal-title').textContent = '兑换码';
    this.showModal();
    var input = $('#redeem-input');
    var box = $('#redeem-result');
    if (input) setTimeout(function () {
      return input.focus();
    }, 30);
    var doRedeem = function doRedeem() {
      var r = _this0.redeem(save, input.value);
      if (r.ok) {
        box.className = 'redeem-result ok';
        box.innerHTML = '<div class="redeem-ok">兑换成功</div><ul>' + r.rewards.map(function (x) {
          return "<li>".concat(x, "</li>");
        }).join('') + '</ul>';
        input.value = '';
      } else {
        box.className = 'redeem-result bad';
        box.textContent = r.msg;
      }
    };
    $('#redeem-btn').onclick = doRedeem;
    input.onkeydown = function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        doRedeem();
      }
    };
  },
  updateDeployBar: function updateDeployBar(save) {
    var m = MAPS[this.selectedMap];
    var d = DIFFICULTIES[this.selectedDiff];
    setText('#deploy-map-name', m.name);
    var op = WORMS[this.selectedWorm] || WORMS[0];
    var opDown = save.worms[op.id].downed;
    var aliveN = WORMS.filter(function (x) {
      return !save.worms[x.id].downed;
    }).length;
    var gear = this.gearScore(save, op.id); // 跑刀模式为 0
    var gearOk = this.knifeMode || gear >= (m.minGear || 0);
    if (this.knifeMode) {
      $('#deploy-meta').innerHTML = "\u8DD1\u5200\u6A21\u5F0F \xB7 \u51FA\u6218 <b style=\"color:".concat(op.color, "\">\u300E").concat(op.name, "\u300F</b> \xB7 ") + "\u6218\u5907 <b class=\"gear-ok\">\u25C70</b> \xB7 <b class=\"gear-ok\">\u65E0\u89C6\u51C6\u5165</b> \xB7 \u4EC5\u4E00\u628A\u86C6\u5200 \xB7 \u7269\u8D44 <b class=\"gear-ok\">+25%</b>" + " \xB7 \u53EF\u7528 ".concat(aliveN, "/3") + (opDown && aliveN > 0 ? ' · <b style="color:#ff8a7d">该干员在医疗舱，请换一条</b>' : '');
    } else {
      $('#deploy-meta').innerHTML = "\u5355\u4EBA\u6E17\u900F \xB7 \u51FA\u6218 <b style=\"color:".concat(op.color, "\">\u300E").concat(op.name, "\u300F</b> \xB7 ") + "\u6218\u5907 <b class=\"".concat(gearOk ? 'gear-ok' : 'gear-warn', "\">\u25C7").concat(fmt(gear), "</b>") + "<span style=\"color:#59615a\"> / \u51C6\u5165 </span><b class=\"".concat(gearOk ? 'gear-ok' : 'gear-warn', "\">\u25C7").concat(fmt(m.minGear || 0), "</b>") + " \xB7 \u53EF\u7528 ".concat(aliveN, "/3 \xB7 \u9884\u8BA1\u56DE\u6536 <b>\u25C7").concat(fmt(Math.round(2800 * m.lootDensity * d.lootMul)), "</b>") + (gearOk ? '' : ' · <b class="gear-warn">战备不足，可去军械处强化或切跑刀</b>') + (opDown && aliveN > 0 ? ' · <b style="color:#ff8a7d">该干员在医疗舱，请换一条</b>' : '');
    }
    $('#btn-deploy').disabled = aliveN === 0 || opDown;
    $('#btn-deploy').classList.toggle('warn', !gearOk);
  },
  /* ---------- 军械处（原军械库，只保留装备强化 / 消耗品；换枪在改枪台） ---------- */openShop: function openShop(save, onBuy) {
    var _this1 = this;
    this._shopTab = 'gear';
    var body = $('#modal-body');
    var _render3 = function render() {
      var tabs = [['gear', '装备 / 强化'], ['consumable', '消耗品']];
      var html = '<div class="shop-tabs">' + tabs.map(function (_ref6) {
        var _ref7 = _slicedToArray(_ref6, 2),
          id = _ref7[0],
          n = _ref7[1];
        return "<button class=\"shop-tab".concat(_this1._shopTab === id ? ' active' : '', "\" data-tab=\"").concat(id, "\">").concat(n, "</button>");
      }).join('') + '</div>';
      html += '<div class="shop-grid">';
      html += "<div class=\"shop-note\">\u5F53\u524D\u88C5\u914D\u5BF9\u8C61\uFF1A<b style=\"color:".concat(WORMS[_this1.selectedWorm].color, "\">\u300E").concat(WORMS[_this1.selectedWorm].name, "\u300F</b> \xB7 \u62A4\u7532/\u751F\u547D\u7C7B\u5F3A\u5316\u4F5C\u7528\u4E8E\u8BE5\u5E72\u5458\uFF1B\u4ED3\u5E93\u6269\u5BB9\u4E3A\u8D26\u53F7\u901A\u7528\uFF1B\u6D88\u8017\u54C1\u5728\u884C\u52A8\u4E2D\u6309 1 / 2 / G \u4F7F\u7528<br><span style=\"color:var(--acid)\">\u6362\u67AA\u3001\u4E70\u67AA\u3001\u88C5\u914D\u4EF6\u8BF7\u53BB\u300C\u6539\u67AA\u53F0\u300D</span></div>");
      var _iterator8 = _createForOfIteratorHelper(SHOP_ITEMS.filter(function (s) {
          return s.cat === _this1._shopTab;
        })),
        _step8;
      try {
        for (_iterator8.s(); !(_step8 = _iterator8.n()).done;) {
          var it = _step8.value;
          var price = it.price,
            note = '',
            owned = false;
          if ((save.ownedGear || []).includes(it.id)) {
            owned = true;
            note = '已获得';
          }
          if (it.effect && it.effect.armor && (save.loadout.eliteArmor || 0) > 0) {
            owned = true;
            note = '七级甲已装备';
          }
          if (it.cat === 'consumable') {
            var own = save.consumables[it.effect.consumable] || 0;
            if (own >= 5) {
              owned = true;
              note = '已满';
            } else note = '持有 ×' + own;
          }
          html += "<div class=\"shop-item".concat(owned ? ' owned' : '', "\">\n          <div class=\"shop-item-name\">").concat(it.ico, " ").concat(it.name, "<small>").concat(note, "</small></div>\n          <div class=\"shop-item-desc\">").concat(it.desc).concat(it.effect && it.effect.stashCap ? "<br><span style=\"color:#8fb2ff\">\u5F53\u524D\u5BB9\u91CF ".concat(save.stashCap || 40, " \u683C</span>") : '', "</div>\n          <div class=\"shop-buy\">\n            <span class=\"shop-price\">").concat(owned ? '—' : '◇ ' + fmtMoney(price), "</span>\n            <button class=\"btn btn-primary shop-act\" data-act=\"buy\" data-id=\"").concat(it.id, "\" ").concat(owned ? 'disabled' : '', ">").concat(owned ? '已持有' : '购买', "</button>\n          </div></div>");
        }
      } catch (err) {
        _iterator8.e(err);
      } finally {
        _iterator8.f();
      }
      html += '</div>';
      body.innerHTML = html;
      $$('.shop-tab').forEach(function (t) {
        return t.onclick = function () {
          _this1._shopTab = t.dataset.tab;
          _render3();
          Audio2.play('ui');
        };
      });
      $$('.shop-act').forEach(function (b) {
        return b.onclick = function () {
          var act = b.dataset.act,
            id = b.dataset.id;
          if (!act) return;
          if (act === 'buy') {
            if (buyItem(save, id, onBuy)) _render3();
          }
        };
      });
    };
    _render3();
    $('#modal-title').textContent = '军械处 · 特勤处物资处';
    this.showModal();
    function buyItem(save, id, onBuy) {
      var it = SHOP_ITEMS.find(function (s) {
        return s.id === id;
      });
      if (!it) return false;
      if (it.effect && it.effect.armor && (save.loadout.eliteArmor || 0) > 0) {
        UI.toastModal('已经够硬了', '七级甲已经穿在身上，再买普通护甲没有意义。');
        return false;
      }
      if (save.credits < it.price) {
        UI.toastModal('虫币不足', "\u9700\u8981 \u25C7".concat(fmt(it.price), "\uFF0C\u5F53\u524D \u25C7").concat(fmtMoney(save.credits), "\u3002"));
        return false;
      }
      save.credits -= it.price;
      if (it.cat === 'consumable') {
        save.consumables[it.effect.consumable] = (save.consumables[it.effect.consumable] || 0) + 1;
      } else {
        applyGear(save, it);
        save.ownedGear = save.ownedGear || [];
        if (!save.ownedGear.includes(it.id)) save.ownedGear.push(it.id);
      }
      Audio2.play('rare');
      onBuy();
      return true;
    }
    function applyGear(save, it) {
      var worm = WORMS[UI.selectedWorm];
      if (it.effect.armor) {
        var cur = save.loadout.bonusArmor[worm.id] || 0;
        if (cur >= it.effect.armor) return;
        save.loadout.bonusArmor[worm.id] = it.effect.armor;
        save.loadout.armorTier[worm.id] = it.id === 'armor3' ? 3 : 2;
      }
      if (it.effect.hp) save.loadout.bonusHp[worm.id] = (save.loadout.bonusHp[worm.id] || 0) + it.effect.hp;
      if (it.effect.carry) save.loadout.carryBonus = (save.loadout.carryBonus || 0) + it.effect.carry;
      if (it.effect.ammoMul) save.loadout.ammoBonus = Math.min(.6, (save.loadout.ammoBonus || 0) + it.effect.ammoMul);
      if (it.effect.acidResist) save.loadout.acidResist = (save.loadout.acidResist || 0) + it.effect.acidResist;
      if (it.effect.radar) save.loadout.radar = true;
      if (it.effect.accuracy) save.loadout.accuracy = (save.loadout.accuracy || 0) + it.effect.accuracy;
      if (it.effect.stashCap) save.stashCap = (save.stashCap || 40) + it.effect.stashCap;
    }
  },
  /* ---------- 结算 ---------- */renderResult: function renderResult(data) {
    var card = $('.result-card');
    var banner = $('#result-banner');
    card.classList.toggle('fail', !data.success);
    banner.textContent = data.success ? '撤离成功' : data.reason === 'timeout' ? '行动超时' : '渗透失败';
    $('#result-sub').textContent = data.success ? 'OPERATION COMPLETE · 物资已入库' : data.reason === 'timeout' ? 'OPERATION TIMEOUT · 物资已遗失' : 'OPERATOR DOWN · 物资已遗失';
    var s = data.stats;
    $('#result-stats').innerHTML = "\n      <div class=\"rs-row\"><span>\u884C\u52A8\u533A\u57DF</span><b>".concat(data.mapName, "</b></div>\n      <div class=\"rs-row\"><span>\u5A01\u80C1\u7B49\u7EA7</span><b>").concat(data.diffName, "</b></div>\n      <div class=\"rs-row\"><span>\u884C\u52A8\u7528\u65F6</span><b>").concat(fmtTime(s.duration), "</b></div>\n      <div class=\"rs-row\"><span>\u51FB\u6740</span><b>").concat(s.kills, "</b></div>\n      <div class=\"rs-row\"><span>\u9020\u6210\u4F24\u5BB3</span><b>").concat(fmt(s.dmg), "</b></div>\n      <div class=\"rs-row\"><span>\u641C\u522E\u5BB9\u5668</span><b>").concat(s.containers, "</b></div>\n      ").concat(data.knife ? '<div class="rs-row"><span>跑刀模式</span><b>战备 0 · 物资 +25%</b></div>' : '', "\n      ").concat(data.contract ? "<div class=\"rs-row ".concat(data.contract.done ? 'good' : '', "\"><span>\u5951\u7EA6 \xB7 ").concat(data.contract.name, "</span><b>").concat(data.contract.done ? '+ ◇' + fmt(data.contract.got) : '未完成', "</b></div>") : '', "\n      <div class=\"rs-row\"><span>").concat(data.success ? '带出物资' : '安全箱带出', "</span><b>\u25C7 ").concat(fmt(s.lootValue), "</b></div>\n      <div class=\"rs-row good\"><span>\u5DF2\u5165\u5E93</span><b>\u25C7 ").concat(fmt(s.storedValue || 0), " \xB7 ").concat(s.storedCount || 0, " \u4EF6</b></div>\n      ").concat(s.overflow ? "<div class=\"rs-row\"><span>\u4ED3\u5E93\u5DF2\u6EE1 \xB7 \u81EA\u52A8\u51FA\u552E</span><b>\u25C7 ".concat(fmt(s.overflow), "</b></div>") : '', "\n      ").concat(data.success ? '' : "<div class=\"rs-row bad\"><span>\u9057\u7559\u5728\u6218\u533A</span><b>- \u25C7 ".concat(fmt(s.lost || 0), "</b></div>"), "\n      <div class=\"rs-row hl\"><span>\u672C\u6B21\u5165\u8D26</span><b>+ \u25C7 ").concat(fmtMoney(s.earned), "</b></div>\n      <div class=\"rs-row\"><span>\u4ED3\u5E93\u73B0\u51B5</span><b>").concat(s.stashCount || 0, " / ").concat(s.stashCap || 40, " \u683C</b></div>\n      <div class=\"rs-row\"><span>\u5269\u4F59\u866B\u5E01</span><b>\u25C7 ").concat(fmtMoney(s.credits), "</b></div>");
    var list = $('#result-loot-list');
    list.innerHTML = '';
    var head = document.querySelector('.rl-head');
    if (head) head.innerHTML = "".concat(data.success ? '战利品清单' : '安全箱清单', " <span id=\"rl-total\"></span>");
    if (!data.loot.length) list.innerHTML = data.success ? '<div class="stash-empty" style="padding:4px">什么都没带回来。<br>至少人还在。</div>' : '<div class="stash-empty" style="padding:4px">什么都没带回来。<br>人也没回来。</div>';
    data.loot.forEach(function (it) {
      var def = ITEMS_BY_ID[it.id] || {
        name: it.name || '未知物资',
        rarity: 0,
        value: it.value || 0
      };
      var row = el('div', 'rl-row');
      row.innerHTML = "<span><span class=\"r\" style=\"color:".concat(RARITY[def.rarity].color, "\">").concat(RARITY[def.rarity].name, "</span>").concat(def.name, "</span><span class=\"v\">\u25C7").concat(fmt(it.value || def.value), "</span>");
      list.appendChild(row);
    });
    $('#rl-total').textContent = '◇ ' + fmt(s.lootValue);
    // 小队状态
    var oldSq = $('.result-squad');
    if (oldSq) oldSq.remove();
    if (data.squad) {
      var sq = data.squad.map(function (m) {
        return "<span class=\"sq-chip".concat(m.alive ? '' : ' dead', "\" style=\"--c:").concat(m.color, "\">\n        <i class=\"sq-dot\"></i>").concat(m.name, "<em>").concat(m.alive ? '存活' : '阵亡', " \xB7 ").concat(m.kills, "\u6740</em></span>");
      }).join('');
      var wrap = el('div', 'result-squad', sq);
      $('#result-flavor').parentNode.insertBefore(wrap, $('#result-flavor'));
    }
    var flavor = data.success ? pick(LINES.extract_ok) + ' 物资已进仓库，回大厅点「仓库」出售换虫币。' : (data.reason === 'timeout' ? '时限到了，你留在原地。腐殖层不埋葬尸体，它消化。' : pick(LINES.death) + ' 白蛆会来处理剩下的部分。') + (data.safeKept ? " \u5B89\u5168\u7BB1\u4FDD\u4F4F\u4E86 ".concat(data.safeKept, " \u4EF6\u7269\u8D44\uFF0C\u5DF2\u653E\u8FDB\u4ED3\u5E93\u3002") : ' 安全箱被撬开了，什么都没剩。');
    $('#result-flavor').textContent = flavor;
    var note = $('#result-medbay');
    if (note) note.remove();
    if (data.medbay) {
      var n = el('div', 'result-medbay', '✚ 医疗舱：' + data.medbay);
      $('#result-flavor').parentNode.insertBefore(n, $('#result-flavor').nextSibling);
    }
  },
  /* ---------- HUD ---------- */initHud: function initHud(g) {
    setText('#hud-map', g.mapCfg.short);
    setText('#hud-diff', DIFFICULTIES[g.diffIdx].name);
    setText('#hud-mode', g.knife ? ' · 跑刀' : '');
    this.applyKeyHints(Game.save);
    setText('#hud-objective', g.knife ? '跑刀：只带蛆刀，搜刮后撤离。' : g.mapCfg.boss ? '搜刮物资，或击杀巢母，撤离。' : '搜刮物资，撤离。');
    $('#hud-timer').className = 'hud-timer';
    // 单人渗透：隐藏小队条
    var strip = $('#hud-squad');
    if (strip) strip.innerHTML = '';
    this._hudCache = {};
  },
  updateHud: function updateHud(g) {
    var w = g.active;
    if (!w) return;
    // 准星每帧跟随
    var ch = $('#crosshair');
    ch.style.left = g.mouseScreen.x + 'px';
    ch.style.top = g.mouseScreen.y + 'px';
    ch.classList.toggle('hit', g.hitMarkerT > 0);
    // 其余 HUD 节流到 ~16Hz
    if (g.time - (this._hudT || 0) < .06) return;
    this._hudT = g.time;
    var C = this._hudCache;
    // 计时
    var tStr = fmtTime(g.timeLeft);
    if (C.t !== tStr) {
      C.t = tStr;
      setText('#hud-timer', tStr);
      $('#hud-timer').classList.toggle('warn', g.timeLeft < 60);
      $('#hud-timer').classList.toggle('crit', g.timeLeft < 20);
    }
    $('#hud-timer-bar').style.width = clamp(g.timeLeft / g.mapCfg.time * 100, 0, 100) + '%';
    // 生命护甲
    var hpPct = clamp(w.hp / w.maxHp * 100, 0, 100);
    $('#hud-hp').style.width = hpPct + '%';
    $('#hud-hp').className = 'hp-fill' + (hpPct < 30 ? ' low' : hpPct < 60 ? ' mid' : '');
    $('#hud-armor').style.width = clamp(w.armor / Math.max(1, w.maxArmor) * 100, 0, 100) + '%';
    setText('#hud-hp-text', Math.ceil(w.hp) + ' / ' + w.maxHp);
    setText('#hud-worm-name', w.def.name + ' · ' + w.def.title);
    // 弹药（跑刀模式 / 切刀时显示 ∞）
    var isKnife = w.weapon.type === 'knife';
    setText('#hud-mag', isKnife ? '∞' : w.mag);
    setText('#hud-reserve', isKnife ? '近战' : w.reserve);
    $('#hud-mag').classList.toggle('empty', !isKnife && w.mag === 0);
    var knifeKey = ((Game.save.keys || {}).knife || 'v').toUpperCase();
    setText('#hud-weapon', isKnife ? w.weapon.name + ' · 按 ' + knifeKey + ' 收刀' : w.weapon.name + (w.weapon.modded && window.ModSystem && ModSystem.count(g.meta, w.weapon.id) ? ' · 改装' : ''));
    var rh = $('#hud-reload');
    if (isKnife) {
      rh.textContent = w.knifeMode ? '蛆刀 · 无需换弹' : '近战 · 按 ' + knifeKey + ' 切回枪';
      rh.classList.remove('active');
    } else if (w.reloading) {
      rh.textContent = '换弹中… ' + w.reloadT.toFixed(1) + 's';
      rh.classList.add('active');
    } else if (w.mag === 0 && w.reserve === 0) {
      rh.textContent = '弹药耗尽';
      rh.classList.add('active');
    } else {
      rh.textContent = w.mag <= w.magMax * .25 ? '按 R 换弹' : '';
      rh.classList.toggle('active', w.mag <= w.magMax * .25);
    }
    // 技能
    var ab = $('#hud-ability');
    var cdPct = w.abilityCd / w.def.ability.cd;
    $('#hud-ability-cd').style.transform = 'scaleX(' + clamp(cdPct, 0, 1) + ')';
    $('#hud-ability-name').textContent = (w.abilityCd > 0 ? w.def.ability.cd.toFixed(0) + 's · ' : '') + w.def.ability.name;
    ab.style.borderColor = w.abilityCd > 0 ? '' : w.def.color;
    setText('#hud-grenade-n', g.consumables.grenade || 0);
    // 搜刮价值
    setText('#hud-loot', '◇ ' + fmt(g.lootValue));
    setText('#hud-loot-count', g.lootList.length + ' 件物资 · ' + g.squadWeight.toFixed(1) + ' kg');
    // 小队条
    // 小队条（单人渗透时为隐藏的空条）
    var _iterator9 = _createForOfIteratorHelper($$('#hud-squad .squad-chip')),
      _step9;
    try {
      var _loop = function _loop() {
        var chip = _step9.value;
        var ww = g.worms.find(function (x) {
          return x.id === chip.dataset.wid;
        });
        if (!ww) return 1; // continue
        chip.classList.toggle('active', ww === w);
        chip.classList.toggle('downed', !ww.alive);
        var bar = chip.querySelector('.sc-hp i');
        if (bar) {
          bar.style.width = clamp(ww.hp / ww.maxHp * 100, 0, 100) + '%';
          bar.style.background = ww === w ? w.def.color : ww.hp / ww.maxHp < .3 ? '#ff4a3d' : '#9aa392';
        }
      };
      for (_iterator9.s(); !(_step9 = _iterator9.n()).done;) {
        if (_loop()) continue;
      }
      // 准星
    } catch (err) {
      _iterator9.e(err);
    } finally {
      _iterator9.f();
    }
    var chEl = $('#crosshair');
    chEl.classList.toggle('hit', g.hitMarkerT > 0);
    // 撤离
    var z = g.nearestExtract;
    var ex = $('#extract-box');
    if (z) {
      var d = Math.round(dist(w.x, w.y, z.x, z.y) / 10);
      setText('#extract-dist', z.paid && !z.active ? '需支付 ◇' + fmt(z.cost) + ' · ' + d + 'm' : d + 'm · ' + z.label);
      var ready = g.inExtract != null;
      ex.classList.toggle('ready', ready);
      $('#extract-progress').style.width = z.progress * 100 + '%';
      setText('#extract-hint', ready ? g.channeling ? '撤离中…保持位置' : '按住 F 开始撤离' : '抵达撤离区后按住 F');
    } else {
      $('#extract-box').classList.remove('ready');
      setText('#extract-dist', '—');
      $('#extract-progress').style.width = '0%';
    }

    // —— 交互提示 ——
    var hint = $('#interact-hint');
    var hintText = null;
    var nearC = null,
      nearD = 78;
    var _iterator0 = _createForOfIteratorHelper(g.containers),
      _step0;
    try {
      for (_iterator0.s(); !(_step0 = _iterator0.n()).done;) {
        var c = _step0.value;
        if (c.done) continue;
        var _d2 = dist(w.x, w.y, c.x, c.y);
        if (_d2 < nearD) {
          nearD = _d2;
          nearC = c;
        }
      }
    } catch (err) {
      _iterator0.e(err);
    } finally {
      _iterator0.f();
    }
    if (nearC) {
      var def = CONTAINERS.find(function (x) {
        return x.id === nearC.id;
      });
      var cname = def ? def.name : '容器';
      if (nearC.lock) {
        if (nearC.cracking) {
          var pct = Math.min(100, Math.round(nearC.crackT / nearC.crack * 100));
          hintText = '撬锁中 ' + pct + '% · 别走开';
        } else {
          hintText = '撬开 ' + cname + '（需 ' + nearC.crack.toFixed(1) + ' 秒）';
        }
      } else {
        hintText = '搜刮 ' + cname;
      }
    } else if (z && dist(w.x, w.y, z.x, z.y) < z.r + 24 && !g.channeling) {
      hintText = '按住 F 开始撤离读秒';
    } else {
      var nearI = null,
        ndI = 56;
      var _iterator1 = _createForOfIteratorHelper(g.groundItems),
        _step1;
      try {
        for (_iterator1.s(); !(_step1 = _iterator1.n()).done;) {
          var it = _step1.value;
          var _d = dist(w.x, w.y, it.x, it.y);
          if (_d < ndI) {
            ndI = _d;
            nearI = it;
          }
        }
      } catch (err) {
        _iterator1.e(err);
      } finally {
        _iterator1.f();
      }
      if (nearI) {
        var idef = ITEMS_BY_ID[nearI.id];
        hintText = '拾取 ' + (idef ? idef.name : '物资') + ' ◇' + fmt(nearI.value);
      }
    }
    hint.classList.toggle('show', !!hintText);
    if (hintText) setText('#interact-text', hintText);

    // —— 撤离大倒计时（跟随角色上方，而不是固定在屏幕中央） ——
    var cu = $('#channel-ui');
    if (g.channeling && z) {
      cu.classList.add('show');
      var rem = Math.max(1, Math.ceil((1 - z.progress) * BAL.CHANNEL_TIME));
      setText('#channel-num', rem);
      $('#cr-fg').style.strokeDashoffset = (1 - z.progress) * 276.5;
      var sp = g.camera.worldToScreen(w.x, w.y - 46);
      cu.style.left = clamp(sp.x, 90, Render.W - 90) + 'px';
      cu.style.top = clamp(sp.y - 90, 120, Render.H - 160) + 'px';
    } else cu.classList.remove('show');

    // —— 行动契约 ——
    if (g.contract) {
      var pr = this.contractProgress(g, g.contract);
      var el2 = $('#hud-contract');
      var txt = "<span class=\"ct-tag\">\u5951\u7EA6</span>".concat(g.contract.name, " \xB7 ").concat(g.contract.desc, "<span class=\"ct-prog\">").concat(pr.cur, "/").concat(pr.max, "</span><span class=\"ct-bonus\">\u25C7").concat(fmt(g.contract.bonus), "</span>");
      if (C.contract !== txt) {
        C.contract = txt;
        el2.innerHTML = txt;
      }
      el2.classList.toggle('done', pr.done);
    }

    // —— 目标统计 ——
    var stat = (g.kills || 0) + ' 击杀 / ' + (g.containersOpened || 0) + ' 容器';
    if (C.stat !== stat) {
      C.stat = stat;
      setText('#hud-stat', '· ' + stat);
    }
  },
  contractProgress: function contractProgress(g, c) {
    switch (c.id) {
      case 'epic':
        return {
          cur: Math.min(1, g.lootList.filter(function (i) {
            return i.rarity >= 3;
          }).length),
          max: 1,
          done: g.lootList.some(function (i) {
            return i.rarity === 2;
          })
        };
      case 'kill':
        return {
          cur: Math.min(g.kills, 8),
          max: 8,
          done: g.kills >= 8
        };
      case 'search':
        return {
          cur: Math.min(g.containersOpened, 10),
          max: 10,
          done: g.containersOpened >= 10
        };
      case 'intact':
        {
          var w = g.active;
          var ok = !!(w && w.alive && w.hp >= w.maxHp * .6);
          return {
            cur: ok ? 1 : 0,
            max: 1,
            done: ok
          };
        }
      case 'boss':
        return {
          cur: g.boss && !g.boss.alive ? 1 : 0,
          max: 1,
          done: !!(g.boss && !g.boss.alive)
        };
      case 'greedy':
        return {
          cur: Math.min(g.lootValue, 5000),
          max: 5000,
          done: g.lootValue >= 5000
        };
    }
    return {
      cur: 0,
      max: 1,
      done: false
    };
  },
  /* ---------- 消息 ---------- */feed: function feed(g, text) {
    var kind = arguments.length > 2 && arguments[2] !== undefined ? arguments[2] : '';
    var box = $('#event-feed');
    var d = el('div', 'feed-item ' + kind, esc(text));
    box.appendChild(d);
    while (box.children.length > 6) box.removeChild(box.firstChild);
    setTimeout(function () {
      d.style.transition = 'opacity .4s,transform .4s';
      d.style.opacity = '0';
      d.style.transform = 'translateY(-6px)';
      setTimeout(function () {
        return d.remove();
      }, 450);
    }, 4200);
  },
  toast: function toast(g, text) {
    var size = arguments.length > 2 && arguments[2] !== undefined ? arguments[2] : '';
    var t = $('#center-toast');
    t.textContent = text;
    t.className = 'center-toast show ' + size;
    clearTimeout(this._toastT);
    this._toastT = setTimeout(function () {
      t.classList.remove('show');
    }, 1600);
  },
  subtitle: function subtitle(text) {
    var dur = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : 3800;
    var s = $('#subtitle');
    s.textContent = text;
    s.classList.add('show');
    clearTimeout(this._subT);
    this._subT = setTimeout(function () {
      return s.classList.remove('show');
    }, dur);
  },
  /* ---------- 模型预览 ---------- */openModel: function openModel() {
    var _this10 = this;
    var def = WORMS[this.selectedWorm] || WORMS[0];
    var wid = Game.save.loadout.weapons[def.id] || def.weapon;
    var wpn = WEAPONS[wid] || WEAPONS[def.weapon];
    $('#modal-title').textContent = '模型预览';
    $('#modal-body').innerHTML = "\n      <div class=\"model-wrap\">\n        <canvas id=\"model-canvas\" width=\"720\" height=\"420\"></canvas>\n        <div class=\"model-cap\">\u300E".concat(def.name, "\u300F \xB7 ").concat(wpn.name, "</div>\n        <div class=\"model-note\">\u62D6\u52A8\u65CB\u8F6C \xB7 2.5D \u6A21\u578B</div>\n      </div>");
    this.showModal();
    var cv = $('#model-canvas');
    var ctx = cv.getContext('2d');
    var W = cv.width,
      H = cv.height;
    var ang = .6,
      drag = false,
      lastX = 0,
      raf = 0;
    var color = def.color,
      color2 = def.color2,
      dark = def.colorDark;
    var _draw = function draw() {
      ctx.clearRect(0, 0, W, H);
      // 背景网格
      ctx.strokeStyle = 'rgba(255,255,255,.045)';
      for (var x = 0; x < W; x += 30) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (var y = 0; y < H; y += 30) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      // 地面
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.beginPath();
      ctx.ellipse(W / 2, H * .78, 190, 42, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(184,242,74,.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(W / 2, H * .78, 190, 42, 0, 0, TAU);
      ctx.stroke();
      var segs = 10,
        R = 120;
      // 身体从尾到头
      for (var i = segs; i >= 0; i--) {
        var a = ang - i * .27;
        var _x = Math.cos(a),
          z = Math.sin(a);
        var depth = (z + 1) / 2;
        var scale = .55 + depth * .6;
        var px = W / 2 + _x * R * 1.15;
        var py = H * .56 + i * 2.4 - depth * 26;
        var r = 19 * scale;
        ctx.fillStyle = color2;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "rgba(0,0,0,".concat((1 - depth) * .45, ")");
        ctx.beginPath();
        ctx.arc(px, py, r, 0, TAU);
        ctx.fill();
        // 高光
        ctx.fillStyle = "rgba(255,255,255,".concat(.10 + depth * .18, ")");
        ctx.beginPath();
        ctx.arc(px - r * .3, py - r * .35, r * .35, 0, TAU);
        ctx.fill();
      }
      // 头
      var ha = ang,
        hx0 = Math.cos(ha),
        hz = Math.sin(ha);
      var hd = (hz + 1) / 2;
      var hx = W / 2 + hx0 * R * 1.15;
      var hy = H * .56 - hd * 26 - 18;
      var hr = 34 * (.6 + hd * .5);
      var g = ctx.createRadialGradient(hx - hr * .35, hy - hr * .4, hr * .15, hx, hy, hr);
      g.addColorStop(0, color);
      g.addColorStop(.72, color2);
      g.addColorStop(1, dark);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(hx, hy, hr, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = dark;
      ctx.lineWidth = 3;
      ctx.stroke();
      // 眼睛（随旋转偏移）
      var eyeShift = hx0 * 8;
      for (var _i = 0, _arr = [-1, 1]; _i < _arr.length; _i++) {
        var s = _arr[_i];
        ctx.fillStyle = '#f6f9ea';
        ctx.beginPath();
        ctx.arc(hx + eyeShift + s * 10, hy - 4 + s * 5, 8, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#101208';
        ctx.beginPath();
        ctx.arc(hx + eyeShift + 2 + s * 10, hy - 3 + s * 5, 4, 0, TAU);
        ctx.fill();
      }
      // 武器剪影
      ctx.save();
      ctx.translate(hx + 26, hy + 22);
      ctx.rotate(-.35);
      ctx.fillStyle = 'rgba(20,25,20,.9)';
      ctx.fillRect(0, -4, 86, 8);
      ctx.fillStyle = 'rgba(60,72,52,.9)';
      ctx.fillRect(18, 4, 16, 14);
      ctx.fillStyle = 'rgba(184,242,74,.8)';
      ctx.fillRect(70, -2, 12, 4);
      ctx.restore();
      // 标签线
      ctx.fillStyle = 'rgba(184,242,74,.7)';
      ctx.font = '12px monospace';
      ctx.fillText('MODEL / ' + def.id.toUpperCase(), 22, 30);
      _this10._modelRAF = requestAnimationFrame(_draw);
    };
    _draw();
    cv.onmousedown = function (e) {
      drag = true;
      lastX = e.clientX;
    };
    window.addEventListener('mouseup', function () {
      drag = false;
    }, {
      once: true
    });
    cv.onmousemove = function (e) {
      if (!drag) return;
      ang += (e.clientX - lastX) * .01;
      lastX = e.clientX;
    };
    cv.onmouseleave = function () {
      drag = false;
    };
  },
  /* ---------- 新手引导 ---------- */
  tutorialSteps: [{
    sel: '.squad-panel',
    title: '选出战蛆',
    text: '点一张卡。只带一条，倒下就进医疗舱。'
  }, {
    sel: '.map-panel',
    title: '选战区',
    text: '地图和难度决定敌人与收益。'
  }, {
    sel: '.prep-panel',
    title: '看战备',
    text: '战备低于准入不能进；不够就强化或切跑刀。'
  }, {
    sel: '#btn-deploy',
    title: '出发',
    text: '点开始行动，再按确认。'
  }],
  maybeTutorial: function maybeTutorial() {
    if (this._tutActive) return;
    if (Game.state !== 'hangar' || Game.save.tutorialDone) return;
    if ($('#modal').classList.contains('show')) return;
    this.startTutorial();
  },
  startTutorial: function startTutorial() {
    this._tutStep = 0;
    this._tutActive = true;
    $('#tutorial').classList.add('show');
    this.renderTutorial();
  },
  renderTutorial: function renderTutorial() {
    var steps = this.tutorialSteps;
    var i = this._tutStep;
    var st = steps[i];
    setText('#tut-step', i + 1 + '/' + steps.length);
    setText('#tut-title', st.title);
    setText('#tut-text', st.text);
    $('#tut-next').textContent = i === steps.length - 1 ? '开始' : '下一步';
    $$('.tut-focus').forEach(function (x) {
      return x.classList.remove('tut-focus');
    });
    var t = document.querySelector(st.sel);
    if (t) t.classList.add('tut-focus');
  },
  nextTutorial: function nextTutorial() {
    this._tutStep++;
    if (this._tutStep >= this.tutorialSteps.length) this.endTutorial();else {
      this.renderTutorial();
      Audio2.play('ui');
    }
  },
  endTutorial: function endTutorial() {
    this._tutActive = false;
    $('#tutorial').classList.remove('show');
    $$('.tut-focus').forEach(function (x) {
      return x.classList.remove('tut-focus');
    });
    Game.save.tutorialDone = true;
    Game.persist();
    Audio2.play('ui');
  },
  /* ---------- 弹层 ---------- */showModal: function showModal() {
    $('#modal').classList.add('show');
  },
  showModalHtml: function showModalHtml(title, html) {
    $('#modal-title').textContent = title;
    $('#modal-body').innerHTML = html;
    this.showModal();
  },
  hideModal: function hideModal() {
    var _this11 = this;
    $('#modal').classList.remove('show');
    if (this._modelRAF) {
      cancelAnimationFrame(this._modelRAF);
      this._modelRAF = 0;
    }
    setTimeout(function () {
      return _this11.maybeTutorial();
    }, 300);
  },
  toastModal: function toastModal(title, body) {
    $('#modal-title').textContent = title;
    $('#modal-body').innerHTML = "<div style=\"font-family:var(--font-cn);font-size:13px;line-height:2;color:#a7b09f\">".concat(body, "</div>\n      <div style=\"text-align:right;margin-top:18px\"><button class=\"btn btn-primary\" onclick=\"UI.hideModal()\">\u77E5\u9053\u4E86</button></div>");
    this.showModal();
  },
  showHelp: function showHelp() {
    var _this12 = this;
    $('#modal-title').textContent = '操作手册 · 特勤处';
    $('#modal-body').innerHTML = "\n      <div class=\"help-section\">\n        <h3>\u884C\u52A8\u76EE\u6807\uFF08\u5355\u4EBA\u6E17\u900F\uFF09</h3>\n        <p>\u5728\u5927\u5385\u9009\u4E00\u6761\u86C6 \u2192 \u8FDB\u5165\u6218\u533A \u2192 \u641C\u522E\u7269\u8D44 \u2192 \u5728\u65F6\u9650\u5185\u62B5\u8FBE\u64A4\u79BB\u70B9\u5E76\u6309\u4F4F <kbd>F</kbd> \u8BFB\u79D2 \u2192 \u5E26\u51FA\u7684\u7269\u8D44\u6298\u7B97\u6210\u866B\u5E01\u3002<br>\n        \u6CA1\u6709\u961F\u53CB\uFF0C\u9635\u4EA1\u5373\u672C\u6B21\u884C\u52A8\u7ED3\u675F\uFF1B\u9664\u5B89\u5168\u7BB1\u5185\u7684\u7269\u8D44\u5916\u5168\u90E8\u4E22\u5931\u3002</p>\n        <div class=\"help-grid\">\n          <div><b>WASD</b>\u79FB\u52A8\u3002Shift \u662F\u6280\u80FD\uFF0C\u4E0D\u662F\u51B2\u523A\u3002</div>\n          <div><b>\u9F20\u6807 / \u5DE6\u952E</b>\u7784\u51C6\u4E0E\u5C04\u51FB\uFF0C\u53F3\u952E\u4E0D\u4F7F\u7528\u3002</div>\n          <div><b>E</b>\u641C\u522E\u5BB9\u5668 / \u62FE\u53D6\u5730\u9762\u7269\u8D44 / \u62C9\u95F8\u3002</div>\n          <div><b>F</b>\u5728\u64A4\u79BB\u533A\u6309\u4F4F\u8BFB\u79D2\uFF0C\u79BB\u5F00\u6216\u88AB\u6253\u65AD\u90FD\u4F1A\u91CD\u7F6E\u3002</div>\n          <div><b>R</b>\u6362\u5F39\uFF0C<b>G</b>\u6295\u63B7\u624B\u96F7\uFF0C<b>1</b>\u533B\u7597\u5305\uFF0C<b>2</b>\u70DF\u96FE\u3002</div>\n          <div><b>V</b>\u5207\u5200 / \u6536\u5200\uFF1A\u8D34\u8138\u6DF7\u6218\u4E0D\u8017\u5B50\u5F39\uFF0C\u5207\u56DE\u67AA\u65F6\u5F39\u5323\u72B6\u6001\u539F\u6837\u4FDD\u7559\u3002</div>\n          <div><b>Tab</b>\u67E5\u770B\u7269\u8D44\u6E05\u5355\uFF0C<b>ESC</b>\u6682\u505C\u3002</div>\n          <div><b>Alt+Enter</b>\u5168\u5C4F / \u9000\u51FA\u5168\u5C4F\uFF0C<b>M</b>\u9759\u97F3\u3002</div>\n          <div><b>\u5355\u4EBA</b>\uFF1A\u6B7B\u4EA1\u540E\u8BE5\u86C6\u8FDB\u533B\u7597\u8231\uFF0C\u6362\u4E00\u6761\u6216\u4ED8\u8D39\u590D\u82CF\u3002</div>\n        </div>\n        <h3>\u4E09\u6761\u86C6\uFF08\u6BCF\u6B21\u53EA\u6D3E\u4E00\u6761\uFF09</h3>\n        <ul>\n          <li><b>\u8001\u7EFF \xB7 \u7A81\u51FB\u624B</b>\uFF1AAR-77 \u7A81\u51FB\u6B65\u67AA\u3002\u6280\u80FD\u300C\u6218\u5730\u6025\u6551\u300D\u56DE\u590D 38 \u751F\u547D\u5E76\u8865\u7532\u3002\u6700\u7A33\u7684\u4E00\u6761\uFF0C\u9002\u5408\u6B63\u9762\u63A8\u8FDB\u3002</li>\n          <li><b>\u5C0F\u9EC4 \xB7 \u4FA6\u5BDF\u5175</b>\uFF1AS-9 \u51B2\u950B\u67AA\uFF0C\u79FB\u901F\u6700\u5FEB\u3001\u8D1F\u91CD\u6700\u4F4E\u3002\u6280\u80FD\u300C\u75BE\u884C\u300D\u77ED\u8DDD\u52A0\u901F\uFF0C\u9002\u5408\u62A2\u70B9\u3001\u7ED5\u540E\u3001\u9003\u8DD1\u3002</li>\n          <li><b>\u5927\u7D2B \xB7 \u91CD\u88C5\u5175</b>\uFF1ASG-12 \u9730\u5F39\u67AA\uFF0C\u8840\u539A\u7532\u539A\u3002\u6280\u80FD\u300C\u786C\u58F3\u300D6 \u79D2\u51CF\u4F24 55%\uFF0C\u9002\u5408\u5835\u95E8\u548C\u62C6\u5DE2\u6BCD\u3002</li>\n        </ul>\n        <h3>\u5F00\u59CB\u884C\u52A8</h3>\n        <p>\u70B9\u300C\u5F00\u59CB\u884C\u52A8\u300D\u6216\u6309\u56DE\u8F66\u4F1A\u5148\u5F39\u51FA<b>\u786E\u8BA4\u51FA\u53D1</b>\uFF1A\u6838\u5BF9\u5730\u56FE\u3001\u5E72\u5458\u3001\u6A21\u5F0F\u3001\u6218\u5907\u3001\u989D\u5916\u5907\u5F39\u4E0E\u6D88\u8017\u54C1\uFF0C\u786E\u8BA4\u540E\u624D\u8FDB\u56FE\u3002\n        \u5728\u786E\u8BA4\u5C42\u91CC\u518D\u6309\u4E00\u6B21\u56DE\u8F66\u4E5F\u53EF\u4EE5\u786E\u8BA4\uFF1B\u300C\u518D\u60F3\u60F3\u300D\u6216 ESC \u53D6\u6D88\u3002</p>\n        <h3>\u6218\u5907\u4E0E\u51C6\u5165</h3>\n        <p>\u6218\u5907 = \u6B66\u5668 + \u62A4\u7532 + \u6218\u672F\u914D\u4EF6\u7684\u4EF7\u503C\u603B\u548C\uFF0C\u663E\u793A\u5728\u5927\u5385\u9876\u680F\u3002\u6BCF\u5F20\u5730\u56FE\u6709<b>\u51C6\u5165\u6218\u5907</b>\uFF0C\n        \u4E0D\u591F\u5C31\u65E0\u6CD5\u8FDB\u573A\uFF08\u4F8B\u5982\u866B\u5DE2\u6838\u5FC3\u9700\u8981 \u25C74200\uFF09\u3002\u60F3\u8FDB\u66F4\u5371\u9669\u7684\u533A\u57DF\uFF0C\u5148\u53BB\u6539\u67AA\u53F0\u6362\u66F4\u597D\u7684\u6B66\u5668\u3001\u6216\u53BB\u519B\u68B0\u5904\u5F3A\u5316\u62A4\u7532\uFF0C\n        \u6216\u8005\u6362\u4E00\u6761\u6218\u5907\u66F4\u9AD8\u7684\u86C6\u3002</p>\n        <h3>\u8DD1\u5200\u6A21\u5F0F</h3>\n        <p>\u5728\u6218\u533A\u9762\u677F\u5207\u5230\u300C\u8DD1\u5200\u300D\uFF1A<b>\u6218\u5907\u6309 0 \u8BA1</b>\uFF0C\u65E0\u89C6\u6240\u6709\u5730\u56FE\u7684\u51C6\u5165\u6218\u5907\uFF1B\u53EA\u5E26\u4E00\u628A\u86C6\u5200\uFF0C\n        \u65E0\u62A4\u7532\u3001\u65E0\u6D88\u8017\u54C1\u3001\u4E0D\u4EAB\u53D7\u5DF2\u8D2D\u88C5\u5907\u52A0\u6210\uFF0C\u4F46\u5E26\u51FA\u7684\u7269\u8D44\u4EF7\u503C <b>+25%</b>\u3002\n        \u9002\u5408\u6CA1\u94B1\u7684\u65F6\u5019\u7FFB\u672C\uFF0C\u4E5F\u9002\u5408\u7EC3\u80C6\u5B50\u3002</p>\n        <h3>\u641C\u522E\u4E0E\u8D1F\u91CD</h3>\n        <p>\u7269\u8D44\u5206\u4E09\u6863\u7A00\u6709\u5EA6\uFF0C\u8D8A\u7A00\u6709\u8D8A\u503C\u94B1\u3002\u8D1F\u91CD\u8D85\u8FC7\u4E0A\u9650\u65F6\u79FB\u52A8\u901F\u5EA6\u4E0B\u964D\u3002\u5730\u9762\u4E0A\u7684\u53D1\u5149\u70B9\u662F\u6563\u843D\u7269\u8D44\uFF0C\u9760\u8FD1\u81EA\u52A8\u62FE\u53D6\u3002</p>\n        <h3>\u4FDD\u9669\u7BB1\u4E0E\u533B\u7597\u8231</h3>\n        <p>\u4FDD\u9669\u7BB1\u662F\u9AD8\u4EF7\u503C\u5BB9\u5668\uFF0C\u6309 <b>E</b> \u5F00\u59CB\u64AC\u9501\uFF0C\u9700\u8981\u4FDD\u6301\u4E0D\u52A8 2.6 \u79D2\uFF1B\u64AC\u9501\u4F1A\u53D1\u51FA\u566A\u97F3\u60CA\u52A8\u9644\u8FD1\u654C\u4EBA\uFF0C\n        \u8D70\u5F00\u4F1A\u4E2D\u65AD\u91CD\u6765\u3002\u9635\u4EA1\u65F6\u7A00\u6709\u5EA6\u6700\u9AD8\u7684 3 \u4EF6\u7269\u8D44\u4F1A\u8FDB\u5165\u5B89\u5168\u7BB1\u4FDD\u4F4F\uFF0C\u5176\u4F59\u5168\u90E8\u4E22\u5931\u3002\n        \u9635\u4EA1\u7684\u86C6\u9700\u8981\u56DE\u5927\u5385\u82B1\u866B\u5E01\u590D\u82CF\uFF1B\u4E09\u6761\u5168\u8EBA\u65F6\u7279\u52E4\u5904\u4F1A\u57AB\u4ED8\u4E00\u6B21\u533B\u7597\u8D39\u3002</p>\n        <h3>\u4ED3\u5E93\u4E0E\u51FA\u552E</h3>\n        <p>\u5E26\u51FA\u7684\u7269\u8D44\uFF08\u5305\u62EC\u5B89\u5168\u7BB1\u4FDD\u4F4F\u7684\uFF09\u4F1A\u8FDB\u5165\u4ED3\u5E93\uFF0C\u6BCF\u4EF6\u5360 1 \u683C\uFF0C\u521D\u59CB 40 \u683C\u3002\u56DE\u5927\u5385\u70B9\u9876\u680F\u300C\u4ED3\u5E93\u300D\u6216\u53F3\u4FA7\u300C\u7BA1\u7406\u4ED3\u5E93 / \u51FA\u552E\u300D\uFF0C\n        \u53EF\u4EE5\u5355\u4EF6\u51FA\u552E\u6216\u4E00\u952E\u51FA\u552E\u6362\u866B\u5E01\u3002\u4ED3\u5E93\u6EE1\u4E86\u4EE5\u540E\u518D\u5E26\u51FA\u7684\u7269\u8D44\u4F1A\u81EA\u52A8\u6298\u73B0\uFF1B\u519B\u68B0\u5904\u6709\u300C\u4ED3\u5E93\u6269\u5BB9\u300D\u3002</p>\n        <h3>\u4EA4\u6613\u884C</h3>\n        <p>\u9876\u680F\u300C\u4EA4\u6613\u884C\u300D\uFF1A\u4E70\u67AA\u68B0\u3001\u62A4\u7532\u3001\u5F39\u836F\u3001\u6D88\u8017\u54C1\u3001\u53D8\u5356\u7269\uFF1B\u4E5F\u53EF\u4EE5\u6309\u884C\u60C5\u51FA\u552E\u4ED3\u5E93\u7269\u8D44\u3002\n        \u4EF7\u683C\u6BCF\u5929 0 \u70B9\u81EA\u52A8\u6362\uFF0C\u5E93\u5B58\u6709\u9650\uFF1B\u82B1 \u25C7300 \u53EF\u624B\u52A8\u5237\u65B0\u4E00\u8F6E\u884C\u60C5\u3002\n        \u5F39\u836F\u662F\u989D\u5916\u5907\u5F39\uFF08\u4E0A\u9650 600 \u53D1\uFF09\uFF0C\u90E8\u7F72\u65F6\u4E00\u6B21\u6027\u5E26\u5165\uFF0C\u64A4\u79BB\u6216\u9635\u4EA1\u90FD\u4E0D\u8FD4\u8FD8\u3002</p>\n        <h3>\u7269\u4EF7</h3>\n        <p>\u88C5\u5907\u3001\u6D88\u8017\u54C1\u3001\u5F39\u836F\u4EF7\u683C <b>\xD7100</b>\uFF1B\u65B0\u6863\u6CE8\u518C <b>\u25C799 \u4E07</b>\uFF0C\u65E7\u6863\u9996\u6B21\u542F\u52A8\u4E00\u6B21\u6027\u8865 99 \u4E07\u3002\n        \u6218\u5907\u503C\u4E0E\u5730\u56FE\u51C6\u5165\u4E0D\u53D8\uFF0C\u7269\u8D44\u56DE\u6536\u4EF7\u4E5F\u4FDD\u6301\u539F\u6837\u3002</p>\n        <h3>\u866B\u5E01\u663E\u793A</h3>\n        <p>\u866B\u5E01\u5230\u8FBE <b>10 \u4E07</b> \u8D77\u7528 <b>K</b>\uFF08\u5982 100K\uFF09\uFF0C<b>100 \u4E07</b> \u8D77\u7528 <b>M</b>\uFF08\u5982 1.23M\uFF09\uFF0C<b>10 \u4EBF</b> \u8D77\u7528 <b>B</b>\uFF08\u5982 1B\uFF09\u3002\n        \u53EA\u5F71\u54CD\u663E\u793A\uFF0C\u5B9E\u9645\u6570\u503C\u4E0D\u53D8\u3002\u866B\u5E01\u4E0A\u9650 <b>2.199B</b>\uFF082199M\uFF09\u3002</p>\n        <h3>\u5151\u6362\u7801</h3>\n        <p>\u9876\u680F\u300C\u5151\u6362\u7801\u300D\u8F93\u5165\u6D3B\u52A8\u53D1\u653E\u7684\u5151\u6362\u7801\uFF0C\u53EF\u9886\u53D6\u8865\u7ED9\u3002\u6BCF\u4E2A\u7801\u6BCF\u4EFD\u5B58\u6863\u9650\u7528\u4E00\u6B21\uFF1B\u6E38\u620F\u5185\u4E0D\u5C55\u793A\u53EF\u7528\u7801\u3002\n        \u866B\u5E01\u5956\u52B1\u4EE5\u5151\u6362\u7ED3\u679C\u4E3A\u51C6\uFF08\u8865\u7ED9\u7801 / \u767E\u4E07\u7801\u6309 100 \u500D\u53D1\u653E\uFF0C999M \u7279\u522B\u7801\u76F4\u63A5\u53D1\u653E 999M\uFF09\u3002</p>\n        <h3>\u5FEB\u6377\u952E</h3>\n        <div class=\"key-grid\">\n          ".concat(KEY_ACTIONS.map(function (a) {
      return "<div class=\"key-row\"><span>".concat(a.name, "</span><button class=\"key-btn\" data-keybind=\"").concat(a.id, "\">").concat(_this12.keyLabel(Game.save.keys[a.id]), "</button></div>");
    }).join(''), "\n        </div>\n        <div id=\"key-msg\" class=\"key-msg\"></div>\n        <button class=\"btn btn-ghost\" id=\"keys-reset\">\u6062\u590D\u9ED8\u8BA4</button>\n        <h3>\u80CC\u666F\u989C\u8272</h3>\n        <p>\u9009\u4E00\u4E2A\u9884\u8BBE\uFF0C\u6216\u8005\u70B9\u300C\u81EA\u5B9A\u4E49\u300D\u6311\u4EFB\u610F\u989C\u8272\u3002\u8BBE\u7F6E\u4F1A\u5199\u8FDB\u5B58\u6863\uFF0C\u4E0B\u6B21\u542F\u52A8\u4ECD\u751F\u6548\uFF1B\u81EA\u5B9A\u4E49\u5EFA\u8BAE\u9009\u6DF1\u8272\uFF0C\u6D45\u8272\u4F1A\u964D\u4F4E\u6587\u5B57\u5BF9\u6BD4\u5EA6\u3002</p>\n        <div class=\"bg-row\">\n          ").concat(BG_THEMES.map(function (t) {
      return "<button class=\"bg-swatch".concat(Game.save.bgTheme === t.id ? ' active' : '', "\" data-bg=\"").concat(t.id, "\" style=\"--c:").concat(t.bg, "\">").concat(t.name, "</button>");
    }).join(''), "\n          <label class=\"bg-swatch").concat(Game.save.bgTheme === 'custom' ? ' active' : '', "\" style=\"--c:").concat(Game.save.bgColor || '#08090a', "\">\u81EA\u5B9A\u4E49\n            <input type=\"color\" id=\"bg-custom\" value=\"").concat(Game.save.bgColor || '#08090a', "\">\n          </label>\n          <button class=\"bg-swatch\" id=\"bg-reset\">\u6062\u590D\u9ED8\u8BA4</button>\n        </div>\n        <h3>\u5B58\u6863</h3>\n        <p>\u5B58\u6863\u5728 exe \u65C1\u7684 <b>ThreeGrubs-data</b>\uFF0C\u5DF2\u52A0\u5BC6\uFF08\u4E0D\u662F\u660E\u6587 JSON\uFF09\u3002\u6362\u76EE\u5F55\u65F6\u6574\u4E2A\u6587\u4EF6\u5939\u62F7\u8D70\u3002</p>\n        <div class=\"save-actions\">\n          <button class=\"btn btn-ghost\" id=\"save-export\">\u5BFC\u51FA\u5B58\u6863</button>\n          <label class=\"btn btn-ghost\" for=\"save-import-file\">\u5BFC\u5165\u5B58\u6863</label>\n          <input type=\"file\" id=\"save-import-file\" accept=\"application/json,.json\" style=\"display:none\">\n          <button class=\"btn btn-ghost\" id=\"tut-replay\">\u65B0\u624B\u5F15\u5BFC</button>\n        </div>\n      </div>");
    this.showModal();
    this.applyKeyHints(Game.save);
    $$('.key-btn').forEach(function (btn) {
      return btn.onclick = function () {
        var action = btn.dataset.keybind;
        var msg = $('#key-msg');
        if (msg) msg.textContent = '按新键…（ESC 取消）';
        btn.textContent = '按…';
        var _handler = function handler(e) {
          e.preventDefault();
          e.stopImmediatePropagation();
          window.removeEventListener('keydown', _handler, true);
          if (e.key === 'Escape') {
            btn.textContent = _this12.keyLabel(Game.save.keys[action]);
            if (msg) msg.textContent = '';
            return;
          }
          if (e.key === 'Enter') {
            btn.textContent = _this12.keyLabel(Game.save.keys[action]);
            if (msg) msg.textContent = 'Enter 用于确认，换一个键。';
            return;
          }
          var k = e.key.toLowerCase();
          var used = KEY_ACTIONS.find(function (a) {
            return a.id !== action && Game.save.keys[a.id] === k;
          });
          if (used) {
            btn.textContent = _this12.keyLabel(Game.save.keys[action]);
            if (msg) msg.textContent = "\u300C".concat(used.name, "\u300D\u5DF2\u7ECF\u7528\u4E86 ").concat(_this12.keyLabel(k), "\u3002");
            return;
          }
          Game.save.keys[action] = k;
          Game.persist();
          btn.textContent = _this12.keyLabel(k);
          _this12.applyKeyHints(Game.save);
          if (msg) msg.textContent = '已保存。';
          Audio2.play('ui');
        };
        window.addEventListener('keydown', _handler, true);
      };
    });
    var keysReset = $('#keys-reset');
    if (keysReset) keysReset.onclick = function () {
      Game.save.keys = Object.assign({}, SAVE_DEFAULT().keys);
      Game.persist();
      _this12.applyKeyHints(Game.save);
      Audio2.play('ui');
      _this12.showHelp();
    };
    $$('.bg-swatch[data-bg]').forEach(function (b) {
      return b.onclick = function () {
        Game.save.bgTheme = b.dataset.bg;
        Game.save.bgColor = null;
        Game.persist();
        _this12.applyBgTheme(Game.save);
        _this12.syncBgSwatches();
        Audio2.play('ui');
      };
    });
    var bgc = $('#bg-custom');
    if (bgc) {
      bgc.oninput = function () {
        Game.save.bgTheme = 'custom';
        Game.save.bgColor = bgc.value;
        Game.persist();
        _this12.applyBgTheme(Game.save);
        var p = bgc.closest('.bg-swatch');
        if (p) p.style.setProperty('--c', bgc.value);
        _this12.syncBgSwatches();
      };
    }
    var bgReset = $('#bg-reset');
    if (bgReset) bgReset.onclick = function () {
      Game.save.bgTheme = 'default';
      Game.save.bgColor = null;
      Game.persist();
      _this12.applyBgTheme(Game.save);
      _this12.syncBgSwatches();
      Audio2.play('ui');
    };
    var ex = $('#save-export');
    if (ex) ex.onclick = function () {
      return _this12.exportSave();
    };
    var tutReplay = $('#tut-replay');
    if (tutReplay) tutReplay.onclick = function () {
      _this12.hideModal();
      setTimeout(function () {
        return _this12.startTutorial();
      }, 120);
    };
    var im = $('#save-import-file');
    if (im) im.onchange = function (e) {
      var f = e.target.files && e.target.files[0];
      if (f) _this12.importSave(f);
    };
  },
  exportSave: function exportSave() {
    try {
      var blob = new Blob([JSON.stringify(Game.save, null, 2)], {
        type: 'application/json'
      });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'three-grubs-save-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () {
        return URL.revokeObjectURL(a.href);
      }, 1500);
      this.toastModal('存档已导出', 'JSON 文件在下载目录。换电脑后在「操作 → 存档」里导入即可。');
    } catch (e) {
      this.toastModal('导出失败', '浏览器阻止了下载：' + e.message);
    }
  },
  importSave: function importSave(file) {
    var _this13 = this;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(reader.result);
        if (!data || !data.stats || !data.worms) throw new Error('不是有效的存档文件');
        var def = SAVE_DEFAULT();
        var s = Object.assign(def, data);
        s.stats = Object.assign(def.stats, data.stats || {});
        s.loadout = Object.assign(def.loadout, data.loadout || {});
        s.consumables = Object.assign(def.consumables, data.consumables || {});
        s.worms = Object.assign(def.worms, data.worms || {});
        if (!s.market) s.market = {
          day: 0,
          seed: 1,
          bought: {}
        };
        if (s.credits > BAL.CREDIT_CAP) s.credits = BAL.CREDIT_CAP;
        Game.save = s;
        Game.persist();
        _this13.hideModal();
        _this13.renderHangar(Game.save);
        _this13.toastModal('存档已导入', "\u866B\u5E01 \u25C7".concat(fmtMoney(s.credits), " \xB7 \u884C\u52A8 ").concat(s.stats.raids, " \u6B21 \xB7 \u4ED3\u5E93 ").concat((s.stash || []).length, " \u4EF6\u3002"));
      } catch (e) {
        _this13.toastModal('导入失败', '文件不是有效的《三个蛆行动》存档：' + e.message);
      }
    };
    reader.onerror = function () {
      return _this13.toastModal('导入失败', '读不了这个文件。');
    };
    reader.readAsText(file);
  },
  showDeath: function showDeath(g) {}
};