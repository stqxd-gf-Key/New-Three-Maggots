/* =========================================================
   mod-ui.js — 改枪台界面（参考《三角洲行动》的枪械改装台）
   左侧枪械预览 + 属性对比，右侧槽位与配件列表
   ========================================================= */
'use strict';

function _slicedToArray(e, i) { return _iterableToArrayLimit(e, i) || _unsupportedIterableToArray(e, i) || _nonIterableRest(); }
function _nonIterableRest() { throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); }
function _iterableToArrayLimit(r, t) { var e = null == r ? null : "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"]; if (Array.isArray(r) && (null == e || e === ("undefined" != typeof Symbol && [][Symbol.iterator]) || e === []["@@iterator"])) return r; if (null != e) { var l, n, i, a, u = [], o = !0, f = !1; try { if (i = (e = e.call(r)).next, 0 === t) { if (Object(e) !== e) return; o = !1; } else for (; !(o = (l = i.call(e)).done) && (u.push(l.value), u.length !== t); o = !0); } catch (r) { f = !0, n = r; } finally { try { if (!o && null != e.return && (a = e.return(), Object(a) !== a)) return; } finally { if (f) throw n; } } return u; } }
function _createForOfIteratorHelper(e, t) { var _n = "undefined" != typeof Symbol && e[Symbol.iterator] || e["@@iterator"]; if (!_n) { if (Array.isArray(e) || (_n = _unsupportedIterableToArray(e)) || t && e && "number" == typeof e.length) { _n && (e = _n); var o = 0, F = function F() {}; return { s: F, n: function n() { return o >= e.length ? { done: !0 } : { done: !1, value: e[o++] }; }, e: function e(r) { throw r; }, f: F }; } throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); } var a, u, i = !0; return { s: function s() { _n = _n.call(e); }, n: function n() { i = !0; var r = _n.next(); return r.done ? { done: !0 } : { value: r.value, done: i = !1 }; }, e: function e(r) { a = !0, u = r; }, f: function f() { try { i || null == _n.return || _n.return(); } finally { if (a) throw u; } } }; }
function _unsupportedIterableToArray(t, e) { if (t) { if ("string" == typeof t) return _arrayLikeToArray(t, e); var o = {}.toString.call(t).slice(8, -1); return "Object" === o && t.constructor && (o = t.constructor.name), "Map" === o || "Set" === o ? Array.from(t) : "Arguments" === o || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(o) ? _arrayLikeToArray(t, e) : void 0; } }
function _arrayLikeToArray(r, a) { (null == a || a > r.length) && (a = r.length); for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e]; return n; }
var ModUI = {
  _wid: null,
  _slot: 'muzzle',
  _mode: 'list',
  // list | pick
  /** 从大厅进入 */
  open: function open(save) {
    ModSystem.ensure(save);
    var cur = this.currentWeapon(save);
    // 跑刀模式 / 没有枪时，退回本平台第一把已拥有的枪，保证界面能开（可以买枪）
    if (cur) this._wid = cur;
    if (!this._wid || !WEAPONS[this._wid]) {
      var owned = Object.keys(WEAPONS).filter(function (id) {
        return WEAPONS[id] && !WEAPONS[id].hidden && ((save.ownedWeapons || []).includes(id) || id === 'pistol');
      });
      this._wid = owned[0] || 'pistol';
    }
    this._mode = 'list';
    this._slot = (slotsOf(this._wid)[0] || MOD_SLOTS[0]).id;
    this.render(save);
    $('#modal-title').textContent = '改枪台 · 特勤处工坊';
    UI.showModal();
  },
  /** 当前改装的武器：选中的干员手上的枪 */currentWeapon: function currentWeapon(save) {
    var worm = WORMS[UI.selectedWorm] || WORMS[0];
    if (UI.knifeMode) return null;
    var wid = save.loadout && save.loadout.weapons && save.loadout.weapons[worm.id] || worm.weapon;
    return WEAPONS[wid] ? wid : null;
  },
  render: function render(save) {
    var _this = this;
    ModSystem.ensure(save);
    if (!this._wid || !WEAPONS[this._wid]) this._wid = 'pistol';
    var wid = this._wid;
    var platforms = Object.keys(PLATFORM_WEAPONS);
    var widList = PLATFORM_WEAPONS[platformOf(wid)] || [];
    var eff = ModSystem.effective(save, wid);
    var base = ModSystem.base(wid);
    var modsV = ModSystem.value(save, wid);
    var nMods = ModSystem.count(save, wid);

    /* ----- 所有装上的配件合计增减（给槽位行展示） ----- */
    var slotDelta = {};
    var _iterator = _createForOfIteratorHelper(slotsOf(wid)),
      _step;
    try {
      for (_iterator.s(); !(_step = _iterator.n()).done;) {
        var s = _step.value;
        var mod = ModSystem.installed(save, wid, s.id);
        if (!mod) continue;
        var one = {};
        var _iterator2 = _createForOfIteratorHelper(MOD_STAT_ORDER),
          _step2;
        try {
          for (_iterator2.s(); !(_step2 = _iterator2.n()).done;) {
            var k = _step2.value;
            if (mod.eff && mod.eff[k] !== undefined) one[k] = mod.eff[k];
          }
        } catch (err) {
          _iterator2.e(err);
        } finally {
          _iterator2.f();
        }
        slotDelta[s.id] = this.effText(one);
      }

      /* ----- 属性对比 ----- */
    } catch (err) {
      _iterator.e(err);
    } finally {
      _iterator.f();
    }
    var rows = MOD_STAT_ORDER.map(function (k) {
      var bv = base[k],
        ev = eff[k];
      var up = !!MOD_STAT_UP[k];
      var diff = ev - bv;
      var better = Math.abs(diff) < 1e-6 ? 0 : diff > 0 === up ? 1 : -1;
      var _MOD_STAT_RANGE$k = _slicedToArray(MOD_STAT_RANGE[k], 2),
        lo = _MOD_STAT_RANGE$k[0],
        hi = _MOD_STAT_RANGE$k[1];
      var pct = function pct(v) {
        return clamp((v - lo) / (hi - lo) * 100, 2, 100);
      };
      var rel = function rel(v) {
        // 相对满值的比例（精准/后坐/换弹/射速越低越好，取反显示）
        var t = clamp((v - lo) / (hi - lo), 0, 1);
        return k === 'spread' || k === 'recoil' || k === 'reload' ? (1 - t) * 100 : t * 100;
      };
      var fmtV = function fmtV(v) {
        if (k === 'move' || k === 'pen') return '×' + v.toFixed(2);
        if (k === 'spread' || k === 'recoil' || k === 'reload') return v.toFixed(2);
        return String(Math.round(v));
      };
      var dTxt = Math.abs(diff) < 1e-6 ? '' : k === 'mag' ? (diff > 0 ? '+' : '') + Math.round(diff) : k === 'pen' ? (diff > 0 ? '+' : '') + diff.toFixed(2) : (diff > 0 ? '+' : '') + (k === 'spread' || k === 'recoil' || k === 'reload' || k === 'move' ? diff.toFixed(2) : Math.round(diff));
      return "<div class=\"mt-stat ".concat(better > 0 ? 'up' : better < 0 ? 'down' : '', "\">\n        <span class=\"mt-stat-nm\">").concat(MOD_STAT_LABEL[k], "</span>\n        <i class=\"mt-stat-bar\"><b style=\"width:").concat(rel(bv), "%\"></b><u style=\"width:").concat(rel(ev), "%\"></u></i>\n        <em class=\"mt-stat-v\">").concat(fmtV(ev), "</em>\n        <em class=\"mt-stat-d\">").concat(dTxt || '—', "</em>\n      </div>");
    }).join('');

    /* ----- 槽位 ----- */
    var slots = slotsOf(wid);
    var slotHtml = slots.map(function (s) {
      var mod = ModSystem.installed(save, wid, s.id);
      return "<button class=\"mt-slot ".concat(mod ? 'on' : '', " ").concat(s.id === _this._slot ? 'sel' : '', "\" data-slot=\"").concat(s.id, "\">\n        <span class=\"mt-slot-ico\">").concat(s.ico, "</span>\n        <span class=\"mt-slot-main\">\n          <b>").concat(mod ? mod.name : s.name, "</b>\n          <small>").concat(mod ? slotDelta[s.id] || s.desc : s.desc, "</small>\n        </span>\n      </button>");
    }).join('');

    /* ----- 右侧：配件列表 / 已装配件 ----- */
    var curMod = this._slot ? ModSystem.installed(save, wid, this._slot) : null;
    var list = MODS_BY_SLOT(this._slot, wid);
    var items = list.map(function (m) {
      var owned = save.ownedMods.includes(m.id);
      var on = curMod && curMod.id === m.id;
      var afford = owned || save.credits >= m.price;
      return "<div class=\"mt-item ".concat(on ? 'on' : '', "\" style=\"--tc:").concat(MOD_TIER_COLOR[m.tier], "\">\n        <div class=\"mt-item-head\">\n          <b>").concat(m.name, "</b>\n          <em class=\"mt-tier\">").concat(MOD_TIER_NAME[m.tier], "</em>\n        </div>\n        <div class=\"mt-item-eff\">").concat(_this.effText(m.eff, true), "</div>\n        <div class=\"mt-item-desc\">").concat(m.desc, "</div>\n        <div class=\"mt-item-foot\">\n          <span class=\"mt-price\">").concat(owned ? '已拥有' : '◇' + fmtMoney(m.price), "</span>\n          <button class=\"btn ").concat(on ? 'btn-ghost' : 'btn-primary', " mt-act\" data-mod=\"").concat(m.id, "\"\n            ").concat(on ? '' : afford ? '' : 'disabled', ">").concat(on ? '卸下' : owned ? '装配' : '购买并装配', "</button>\n        </div>\n      </div>");
    }).join('');
    var body = "\n      <div class=\"mt-wrap\">\n        <div class=\"mt-left\">\n          <div class=\"mt-gun-head\">\n            <div class=\"mt-gun-pic\"><canvas id=\"mt-gun-canvas\" width=\"420\" height=\"200\"></canvas></div>\n            <div class=\"mt-gun-title\">\n              <b>".concat(eff.name, "</b><small>").concat(GUN_PLATFORMS[platformOf(wid)].name, " \xB7 ").concat(eff.short, "</small>\n            </div>\n          </div>\n          <div class=\"mt-sums\">\n            <div><b>").concat(nMods, "<small>/").concat(slots.length, "</small></b><span>\u5DF2\u88C5\u914D\u4EF6</span></div>\n            <div><b>\u25C7").concat(fmtMoney(modsV), "</b><span>\u914D\u4EF6\u6295\u5165</span></div>\n            <div><b>\u25C7").concat(fmtMoney((WEAPONS[wid].value || 0) + modsV), "</b><span>\u67AA\u68B0\u603B\u503C</span></div>\n          </div>\n          <div class=\"mt-stats\">").concat(rows, "</div>\n          <div class=\"mt-gunsel\">\n            ").concat(platforms.map(function (p) {
      return "<button class=\"mt-plat ".concat(platformOf(wid) === p ? 'active' : '', "\" data-plat=\"").concat(p, "\">").concat(GUN_PLATFORMS[p].ico, " ").concat(GUN_PLATFORMS[p].name, "</button>");
    }).join(''), "\n          </div>\n          <div class=\"mt-gunlist\">\n            ").concat(widList.map(function (id) {
      var w = WEAPONS[id];
      var owned = (save.ownedWeapons || []).includes(id) || id === 'pistol';
      var curWorm = WORMS[UI.selectedWorm] || WORMS[0];
      var equipped = (save.loadout && save.loadout.weapons && save.loadout.weapons[curWorm.id] || curWorm.weapon) === id;
      var n = ModSystem.count(save, id);
      return "<button class=\"mt-gun ".concat(id === wid ? 'on' : '', "\" data-gun=\"").concat(id, "\">\n                <b>").concat(w.name, "</b>\n                <small>").concat(owned ? (equipped ? '已装备' : w.short) + (n ? ' · 改装 ' + n : '') : '未拥有 · ◇' + fmtMoney(w.price), "</small>\n                <em class=\"mt-gunact ").concat(owned ? equipped ? 'is-eq' : 'is-eqable' : save.credits >= w.price ? 'is-buy' : 'is-poor', "\"\n                  data-gunact=\"").concat(owned ? equipped ? '' : 'equip' : 'buy', "\" data-id=\"").concat(id, "\">").concat(owned ? equipped ? '使用中' : '装备' : '购买', "</em>\n              </button>");
    }).join(''), "\n          </div>\n        </div>\n        <div class=\"mt-right\">\n          <div class=\"mt-slots\">").concat(slotHtml, "</div>\n          <div class=\"mt-list-head\">\n            <span>").concat(MOD_SLOTS.find(function (s) {
      return s.id === _this._slot;
    }).name, " \xB7 \u53EF\u7528\u914D\u4EF6</span>\n            <button class=\"btn btn-ghost mt-clear\">\u5168\u90E8\u5378\u4E0B</button>\n          </div>\n          <div class=\"mt-list\">").concat(items || '<div class="mt-empty-sm">这个槽位没有可用配件。</div>', "</div>\n        </div>\n      </div>");
    document.querySelector('#modal-body').innerHTML = body;

    /* ----- 事件 ----- */
    document.querySelectorAll('.mt-slot').forEach(function (b) {
      b.onclick = function () {
        _this._slot = b.dataset.slot;
        Audio2.play('ui');
        _this.render(save);
      };
    });
    document.querySelectorAll('.mt-act').forEach(function (b) {
      b.onclick = function () {
        var modId = b.dataset.mod;
        var cur = ModSystem.installed(save, wid, _this._slot);
        if (cur && cur.id === modId) {
          ModSystem.remove(save, wid, _this._slot);
          Audio2.play('ui');
        } else {
          var r = ModSystem.install(save, wid, modId);
          if (!r.ok) {
            UI.toastModal('装不上', r.msg);
            return;
          }
          Audio2.play(r.mod.tier >= 3 ? 'rare' : 'ui_big');
        }
        Game.persist();
        UI.renderHangar(save);
        _this.render(save);
      };
    });
    var clear = document.querySelector('.mt-clear');
    if (clear) clear.onclick = function () {
      ModSystem.clear(save, wid);
      Game.persist();
      UI.renderHangar(save);
      Audio2.play('ui');
      _this.render(save);
    };
    document.querySelectorAll('.mt-plat').forEach(function (b) {
      b.onclick = function () {
        var ids = PLATFORM_WEAPONS[b.dataset.plat] || [];
        if (!ids.length) return;
        _this._wid = ids.find(function (id) {
          return (save.ownedWeapons || []).includes(id);
        }) || ids[0];
        _this._slot = (slotsOf(_this._wid)[0] || MOD_SLOTS[0]).id;
        Audio2.play('ui');
        _this.render(save);
      };
    });
    document.querySelectorAll('.mt-gun').forEach(function (b) {
      b.onclick = function (ev) {
        // 点“装备 / 购买”标签时先处理交易
        var act = ev.target.closest && ev.target.closest('.mt-gunact');
        if (act && act.dataset.gunact) {
          var id = act.dataset.id;
          if (act.dataset.gunact === 'equip') {
            _this.equipWeapon(save, id);
          } else {
            if (!_this.buyWeapon(save, id)) return;
          }
          _this._wid = id;
          _this._slot = (slotsOf(id)[0] || MOD_SLOTS[0]).id;
          _this.render(save);
          return;
        }
        _this._wid = b.dataset.gun;
        _this._slot = (slotsOf(_this._wid)[0] || MOD_SLOTS[0]).id;
        Audio2.play('ui');
        _this.render(save);
      };
    });
    this.drawGun(save);
  },
  /** 给当前出战干员换上这把枪 */equipWeapon: function equipWeapon(save, id) {
    var w = WEAPONS[id];
    if (!w) return false;
    var curWorm = WORMS[UI.selectedWorm] || WORMS[0];
    save.loadout.weapons = save.loadout.weapons || {};
    if (save.loadout.weapons[curWorm.id] === id) {
      Audio2.play('ui');
      return false;
    }
    save.loadout.weapons[curWorm.id] = id;
    Game.persist();
    Audio2.play('ui_big');
    UI.renderHangar(save);
    return true;
  },
  /** 买枪并直接装上 */buyWeapon: function buyWeapon(save, id) {
    var w = WEAPONS[id];
    if (!w) return false;
    if (save.credits < w.price) {
      UI.toastModal('虫币不足', "\u9700\u8981 \u25C7".concat(fmtMoney(w.price), "\uFF0C\u5F53\u524D \u25C7").concat(fmtMoney(save.credits), "\u3002\u53BB\u884C\u52A8\u91CC\u591A\u522E\u70B9\u56DE\u6765\u3002"));
      return false;
    }
    save.credits -= w.price;
    save.stats.earned = save.stats.earned || 0;
    save.ownedWeapons = save.ownedWeapons || [];
    if (!save.ownedWeapons.includes(id)) save.ownedWeapons.push(id);
    var curWorm = WORMS[UI.selectedWorm] || WORMS[0];
    save.loadout.weapons = save.loadout.weapons || {};
    save.loadout.weapons[curWorm.id] = id;
    Game.persist();
    Audio2.play('rare');
    UI.renderHangar(save);
    return true;
  },
  /** 配件效果文字：+后坐控制、-散布 */effText: function effText(eff, long) {
    if (!eff) return '';
    var out = [];
    var _iterator3 = _createForOfIteratorHelper(MOD_STAT_ORDER),
      _step3;
    try {
      for (_iterator3.s(); !(_step3 = _iterator3.n()).done;) {
        var k = _step3.value;
        var v = eff[k];
        if (v === undefined || v === null) continue;
        var label = MOD_STAT_LABEL[k];
        if (k === 'mag' || k === 'pen') {
          out.push((v > 0 ? '+' : '') + v + ' ' + label);
          continue;
        }
        var pct = Math.round((v - 1) * 100);
        if (!pct) continue;
        var up = !!MOD_STAT_UP[k];
        var good = pct > 0 === up;
        var sign = pct > 0 ? '+' : '';
        out.push("<span class=\"".concat(good ? 'good' : 'bad', "\">").concat(label, " ").concat(sign).concat(pct, "%</span>"));
      }
    } catch (err) {
      _iterator3.e(err);
    } finally {
      _iterator3.f();
    }
    return out.join(long ? '' : ' · ');
  },
  /** 枪械示意图：按配件画出来 */drawGun: function drawGun(save) {
    var cv = document.querySelector('#mt-gun-canvas');
    if (!cv) return;
    var ctx = cv.getContext('2d');
    var W = cv.width,
      H = cv.height;
    ctx.clearRect(0, 0, W, H);
    var wid = this._wid;
    var m = ModSystem.of(save, wid);
    var t = performance.now() / 1000;
    var cy = H / 2;
    var cx = W / 2;

    // 网格背景
    ctx.strokeStyle = 'rgba(90,120,80,.16)';
    ctx.lineWidth = 1;
    for (var x = 0; x < W; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (var y = 0; y < H; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    var steel = '#9aa79a',
      dark = '#3c463a',
      accent = '#b8f24a';
    var barrelLen = m.barrel === 'barrel_l' ? 118 : m.barrel === 'barrel_hb' ? 112 : m.barrel === 'barrel_s' ? 68 : 92;
    ctx.save();
    ctx.translate(cx - 150, cy);
    // 枪托
    if (m.stock) {
      var heavy = m.stock === 'stock_hv' || m.stock === 'stock_t';
      ctx.fillStyle = dark;
      ctx.fillRect(-46, heavy ? -13 : -10, 56, heavy ? 26 : 20);
      ctx.fillStyle = steel;
      ctx.fillRect(-46, heavy ? -13 : -10, 8, heavy ? 26 : 20);
    }
    // 机匣
    ctx.fillStyle = dark;
    ctx.fillRect(10, -14, 96, 28);
    ctx.fillStyle = 'rgba(184,242,74,.35)';
    ctx.fillRect(14, -10, 88, 3);
    // 枪管
    ctx.fillStyle = steel;
    ctx.fillRect(106, -6, barrelLen, 12);
    // 枪口
    if (m.muzzle) {
      ctx.fillStyle = m.muzzle.startsWith('supp') ? '#5e6b5a' : '#7a8a74';
      ctx.fillRect(106 + barrelLen, -10, 34, 20);
    }
    // 握把
    ctx.fillStyle = dark;
    ctx.save();
    ctx.translate(46, 14);
    ctx.rotate(.32);
    var gripH = m.grip === 'grip_f' || m.grip === 'grip_v' ? 34 : 28;
    ctx.fillRect(0, 0, 16, gripH);
    ctx.restore();
    // 弹匣
    var magW = m.mag === 'mag_xx' || m.mag === 'mag_drum' ? 30 : 16;
    ctx.fillStyle = '#6f7d69';
    ctx.fillRect(66, 14, magW, m.mag === 'mag_drum' ? 44 : 32);
    if (m.mag === 'mag_xx' || m.mag === 'mag_drum') {
      ctx.beginPath();
      ctx.arc(66 + magW / 2, 14 + (m.mag === 'mag_drum' ? 44 : 32), magW / 2, 0, Math.PI);
      ctx.fill();
    }
    // 瞄具
    if (m.sight) {
      var big = m.sight === 'sight_4x' || m.sight === 'sight_2x';
      ctx.fillStyle = '#4b5747';
      ctx.fillRect(40, big ? -34 : -26, big ? 62 : 40, big ? 20 : 12);
      ctx.fillStyle = accent;
      ctx.fillRect(big ? 66 : 56, big ? -31 : -24, 4, 4);
    }
    // 战术
    if (m.tactical) {
      ctx.fillStyle = '#4b5747';
      if (m.tactical === 'bipod' || m.tactical === 'grip_fg') {
        ctx.fillRect(120, 6, 12, m.tactical === 'bipod' ? 34 : 22);
      } else {
        ctx.fillRect(120, -16, 26, 10);
        var glow = (Math.sin(t * 3) + 1) / 2;
        ctx.fillStyle = m.tactical === 'laser' ? "rgba(255,60,60,".concat(.5 + glow * .5, ")") : "rgba(255,240,180,".concat(.5 + glow * .5, ")");
        ctx.beginPath();
        ctx.arc(146, -11, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // 枪口激光/火光闪烁
    if (m.tactical === 'laser') {
      ctx.strokeStyle = 'rgba(255,60,60,.35)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(106 + barrelLen + (m.muzzle ? 34 : 0), -2);
      ctx.lineTo(W, cy - 2 + Math.sin(t * 6) * 6);
      ctx.stroke();
    }
    ctx.restore();

    // 平台名
    ctx.fillStyle = 'rgba(140,160,130,.7)';
    ctx.font = '13px monospace';
    var p = GUN_PLATFORMS[platformOf(wid)];
    ctx.fillText(p.name, 14, H - 14);
  },
  /** 给其它面板用的摘要 */summary: function summary(save, weaponId) {
    var n = ModSystem.count(save, weaponId);
    var v = ModSystem.value(save, weaponId);
    return n ? '改装 ' + n + ' 件 · ◇' + fmtMoney(v) : '';
  }
};
window.ModUI = ModUI;