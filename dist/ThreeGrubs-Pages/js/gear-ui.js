/* =========================================================
   gear-ui.js — 装备槽界面 + 网格背包（拖动整理）
   ========================================================= */
'use strict';

function _createForOfIteratorHelper(e, t) { var _n = "undefined" != typeof Symbol && e[Symbol.iterator] || e["@@iterator"]; if (!_n) { if (Array.isArray(e) || (_n = _unsupportedIterableToArray(e)) || t && e && "number" == typeof e.length) { _n && (e = _n); var o = 0, F = function F() {}; return { s: F, n: function n() { return o >= e.length ? { done: !0 } : { done: !1, value: e[o++] }; }, e: function e(r) { throw r; }, f: F }; } throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); } var a, u, i = !0; return { s: function s() { _n = _n.call(e); }, n: function n() { i = !0; var r = _n.next(); return r.done ? { done: !0 } : { value: r.value, done: i = !1 }; }, e: function e(r) { a = !0, u = r; }, f: function f() { try { i || null == _n.return || _n.return(); } finally { if (a) throw u; } } }; }
function _unsupportedIterableToArray(t, e) { if (t) { if ("string" == typeof t) return _arrayLikeToArray(t, e); var o = {}.toString.call(t).slice(8, -1); return "Object" === o && t.constructor && (o = t.constructor.name), "Map" === o || "Set" === o ? Array.from(t) : "Arguments" === o || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(o) ? _arrayLikeToArray(t, e) : void 0; } }
function _arrayLikeToArray(r, a) { (null == a || a > r.length) && (a = r.length); for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e]; return n; }
var GearUI = {
  _drag: null,
  /* ---------- 装备 / 背包 面板 ---------- */open: function open(save) {
    var _this = this;
    GearStats.ensure(save);
    var _render = function render() {
      var g = save.gear;
      var stats = {
        armor: GearStats.armor(save),
        ammo: GearStats.ammoBonus(save),
        slots: GearStats.bagSlots(save),
        value: GearStats.gearValue(save)
      };
      var slotHtml = GEAR_SLOTS.map(function (s) {
        var def = g[s.id] ? GEAR_DEFS[g[s.id]] : null;
        return "\n          <button class=\"gs-slot ".concat(def ? 'on' : '', "\" data-slot=\"").concat(s.id, "\">\n            <span class=\"gs-ico\">").concat(s.ico, "</span>\n            <span class=\"gs-name\">").concat(def ? def.name : s.name + ' · 空', "</span>\n            <span class=\"gs-sub\">").concat(def ? _this.describe(def) : '点击装备', "</span>\n          </button>");
      }).join('');
      var rows = BagGrid.rows(save),
        cols = BagGrid.COLS;
      var cells = [];
      for (var y = 0; y < rows; y++) {
        for (var x = 0; x < cols; x++) {
          cells.push("<div class=\"bg-cell\" data-x=\"".concat(x, "\" data-y=\"").concat(y, "\"></div>"));
        }
      }
      var items = (g.grid || []).map(function (it) {
        var def = ITEMS_BY_ID[it.id] || {
          name: '未知',
          rarity: 0
        };
        var color = RARITY[def.rarity] ? RARITY[def.rarity].color : '#999';
        return "<div class=\"bg-item\" data-uid=\"".concat(it.uid, "\" data-w=\"").concat(it.w, "\" data-h=\"").concat(it.h, "\"\n             style=\"grid-column:").concat(it.x + 1, "/span ").concat(it.w, ";grid-row:").concat(it.y + 1, "/span ").concat(it.h, ";border-color:").concat(color, "\">\n            <i style=\"background:").concat(color, "\"></i>\n            <b>").concat(def.name, "</b>\n            <span>\u25C7").concat(fmt(it.value), "</span>\n          </div>");
      }).join('');
      document.querySelector('#modal-body').innerHTML = "\n        <div class=\"gear-panel\">\n          <div class=\"gs-stats\">\n            <div><b>".concat(stats.armor, "</b><small>\u62A4\u7532</small></div>\n            <div><b>").concat(stats.ammo >= 0 ? '+' + Math.round(stats.ammo) : stats.ammo, "</b><small>\u5907\u5F39%</small></div>\n            <div><b>").concat(stats.slots, "</b><small>\u80CC\u5305\u683C</small></div>\n            <div><b>\u25C7").concat(fmtMoney(stats.value), "</b><small>\u88C5\u5907\u4EF7\u503C</small></div>\n          </div>\n          <div class=\"gs-slots\">").concat(slotHtml, "</div>\n          <div class=\"bg-head\">\n            <span>\u80CC\u5305 <b>").concat((g.grid || []).length, "</b> / ").concat(stats.slots, " \u683C</span>\n            <span>\u4EF7\u503C <b>\u25C7").concat(fmtMoney(BagGrid.total(save)), "</b></span>\n            <button class=\"btn btn-ghost\" id=\"bg-compact\">\u6574\u7406</button>\n          </div>\n          <div class=\"bg-grid\" style=\"grid-template-columns:repeat(").concat(cols, ",1fr)\">").concat(cells.join('')).concat(items, "</div>\n          <p class=\"bg-tip\">\u62D6\u52A8\u7269\u54C1\u53EF\u6362\u4F4D\u7F6E\uFF1B\u7269\u8D44\u4ECE\u6218\u573A\u5E26\u56DE\u5148\u8FDB\u80CC\u5305\uFF0C\u80CC\u5305\u6EE1\u4E86\u4F1A\u8FDB\u4ED3\u5E93\u3002</p>\n        </div>");
      document.querySelectorAll('.gs-slot').forEach(function (b) {
        b.onclick = function () {
          Audio2.play('ui');
          _this.openSlotPicker(save, b.dataset.slot);
        };
      });
      var compact = document.querySelector('#bg-compact');
      if (compact) compact.onclick = function () {
        BagGrid.compact(save);
        Game.persist();
        Audio2.play('ui');
        _render();
      };
      _this.bindDrag(save, _render);
    };
    _render();
    this._title = '装备 · 背包';
    $('#modal-title').textContent = this._title;
    UI.showModal();
  },
  describe: function describe(def) {
    if (def.slot === 'helmet' || def.slot === 'vest') return '护甲 +' + def.armor;
    if (def.slot === 'rig') return '备弹 +' + def.ammoBonus + '%';
    if (def.slot === 'bag') return def.slots + ' 格';
    return '';
  },
  openSlotPicker: function openSlotPicker(save, slot) {
    var _this2 = this;
    GearStats.ensure(save);
    var list = GEAR_BY_SLOT(slot);
    var cur = save.gear[slot];
    var body = "\n      <div class=\"gear-picker\">\n        ".concat(list.map(function (def) {
      return "\n          <div class=\"gp-row ".concat(cur === def.id ? 'on' : '', "\" data-id=\"").concat(def.id, "\">\n            <span class=\"gp-ico\">").concat(def.ico, "</span>\n            <div class=\"gp-main\">\n              <b>").concat(def.name, "</b>\n              <small>").concat(def.desc, "</small>\n            </div>\n            <div class=\"gp-side\">\n              <span>").concat(_this2.describe(def), "</span>\n              <em>\u25C7").concat(fmtMoney(def.price), "</em>\n            </div>\n            <button class=\"btn btn-primary gp-buy\" data-id=\"").concat(def.id, "\">").concat(cur === def.id ? '已装备' : '买下并装备', "</button>\n          </div>");
    }).join(''), "\n        ").concat(cur ? "<button class=\"btn btn-ghost gp-off\" data-slot=\"".concat(slot, "\">\u5378\u4E0B\u5F53\u524D\u88C5\u5907</button>") : '', "\n      </div>");
    document.querySelector('#modal-body').innerHTML = body;
    document.querySelectorAll('.gp-buy').forEach(function (b) {
      b.onclick = function () {
        // 优先读按钮上的 id，读不到就退回行的 id（防止模板漏写属性）
        var row = b.closest('.gp-row');
        var id = b.dataset.id || row && row.dataset.id;
        var def = window.gearById ? gearById(id) : GEAR_DEFS[id];
        if (!def) {
          UI.toastModal('装备数据异常', '这件装备没有 id，无法装配。请刷新页面重试。');
          return;
        }
        if (save.gear[def.slot] === def.id) return;
        if (save.credits < def.price) {
          UI.toastModal('虫币不足', '需要 ◇' + fmtMoney(def.price) + '，当前 ◇' + fmtMoney(save.credits) + '。');
          return;
        }
        save.credits -= def.price;
        save.stats.earned = save.stats.earned || 0;
        GearStats.equip(save, def.id);
        Game.persist();
        Audio2.play('rare');
        UI.renderHangar(save);
        _this2.open(save);
      };
    });
    var off = document.querySelector('.gp-off');
    if (off) off.onclick = function () {
      GearStats.unequip(save, off.dataset.slot);
      Game.persist();
      UI.renderHangar(save);
      Audio2.play('ui');
      _this2.open(save);
    };
  },
  /* ---------- 拖拽换位 ---------- */bindDrag: function bindDrag(save, rerender) {
    var grid = document.querySelector('.bg-grid');
    if (!grid) return;
    grid.querySelectorAll('.bg-item').forEach(function (el) {
      el.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        var uid = el.dataset.uid;
        var rect = grid.getBoundingClientRect();
        var cs = rect.width / BagGrid.COLS;
        var cellW = rect.width / BagGrid.COLS;
        var cellH = cellW;
        var it = (save.gear.grid || []).find(function (a) {
          return a.uid === uid;
        });
        if (!it) return;
        el.setPointerCapture(e.pointerId);
        el.classList.add('dragging');
        var startX = e.clientX,
          startY = e.clientY;
        var moved = false;
        var move = function move(ev) {
          var dx = ev.clientX - startX,
            dy = ev.clientY - startY;
          if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
          el.style.transform = "translate(".concat(dx, "px,").concat(dy, "px)");
          el.style.zIndex = 30;
        };
        var _up = function up(ev) {
          el.removeEventListener('pointermove', move);
          el.removeEventListener('pointerup', _up);
          el.classList.remove('dragging');
          el.style.transform = '';
          el.style.zIndex = '';
          if (!moved) return;
          var dx = ev.clientX - startX,
            dy = ev.clientY - startY;
          var nx = it.x + Math.round(dx / cellW);
          var ny = it.y + Math.round(dy / cellH);
          if (BagGrid.move(save, uid, nx, ny)) {
            Game.persist();
            Audio2.play('ui');
          } else {
            Audio2.play('hit_wall', {
              vol: .3
            });
          }
          rerender();
        };
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerup', _up, {
          once: true
        });
      });
    });
  },
  /* ---------- 战场：把捡到的物资放进背包 ---------- */tryCarry: function tryCarry(save, it) {
    GearStats.ensure(save);
    return BagGrid.add(save, it);
  },
  /* ---------- 撤离结算：背包里的物资清空并入仓库 ---------- */flushBagToStash: function flushBagToStash(save) {
    GearStats.ensure(save);
    var grid = save.gear.grid || [];
    var value = 0;
    var _iterator = _createForOfIteratorHelper(grid),
      _step;
    try {
      for (_iterator.s(); !(_step = _iterator.n()).done;) {
        var it = _step.value;
        var def = ITEMS_BY_ID[it.id] || {
          name: '未知物资',
          rarity: 0
        };
        save.stash.push({
          id: it.id,
          value: it.value,
          rarity: def.rarity,
          name: def.name
        });
        value += it.value;
      }
    } catch (err) {
      _iterator.e(err);
    } finally {
      _iterator.f();
    }
    save.gear.grid = [];
    return {
      count: grid.length,
      value: value
    };
  }
};
window.GearUI = GearUI;