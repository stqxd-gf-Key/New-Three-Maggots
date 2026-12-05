/* =========================================================
   gear-ui.js — 装备槽界面 + 网格背包（拖动整理）
   ========================================================= */
'use strict';

const GearUI = {
  _drag: null,

  /* ---------- 装备 / 背包 面板 ---------- */
  open(save) {
    GearStats.ensure(save);
    const render = () => {
      const g = save.gear;
      const stats = {
        armor: GearStats.armor(save),
        ammo: GearStats.ammoBonus(save),
        slots: GearStats.bagSlots(save),
        value: GearStats.gearValue(save)
      };
      const slotHtml = GEAR_SLOTS.map(s => {
        const def = g[s.id] ? GEAR_DEFS[g[s.id]] : null;
        return `
          <button class="gs-slot ${def ? 'on' : ''}" data-slot="${s.id}">
            <span class="gs-ico">${s.ico}</span>
            <span class="gs-name">${def ? def.name : s.name + ' · 空'}</span>
            <span class="gs-sub">${def ? this.describe(def) : '点击装备'}</span>
          </button>`;
      }).join('');

      const rows = BagGrid.rows(save), cols = BagGrid.COLS;
      const cells = [];
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          cells.push(`<div class="bg-cell" data-x="${x}" data-y="${y}"></div>`);
        }
      }
      const items = (g.grid || []).map(it => {
        const def = ITEMS_BY_ID[it.id] || { name: '未知', rarity: 0 };
        const color = RARITY[def.rarity] ? RARITY[def.rarity].color : '#999';
        return `<div class="bg-item" data-uid="${it.uid}" data-w="${it.w}" data-h="${it.h}"
             style="grid-column:${it.x + 1}/span ${it.w};grid-row:${it.y + 1}/span ${it.h};border-color:${color}">
            <i style="background:${color}"></i>
            <b>${def.name}</b>
            <span>◇${fmt(it.value)}</span>
          </div>`;
      }).join('');

      document.querySelector('#modal-body').innerHTML = `
        <div class="gear-panel">
          <div class="gs-stats">
            <div><b>${stats.armor}</b><small>护甲</small></div>
            <div><b>${stats.ammo >= 0 ? '+' + Math.round(stats.ammo) : stats.ammo}</b><small>备弹%</small></div>
            <div><b>${stats.slots}</b><small>背包格</small></div>
            <div><b>◇${fmtMoney(stats.value)}</b><small>装备价值</small></div>
          </div>
          <div class="gs-slots">${slotHtml}</div>
          <div class="bg-head">
            <span>背包 <b>${(g.grid || []).length}</b> / ${stats.slots} 格</span>
            <span>价值 <b>◇${fmtMoney(BagGrid.total(save))}</b></span>
            <button class="btn btn-ghost" id="bg-compact">整理</button>
          </div>
          <div class="bg-grid" style="grid-template-columns:repeat(${cols},1fr)">${cells.join('')}${items}</div>
          <p class="bg-tip">拖动物品可换位置；物资从战场带回先进背包，背包满了会进仓库。</p>
        </div>`;

      document.querySelectorAll('.gs-slot').forEach(b => {
        b.onclick = () => { Audio2.play('ui'); this.openSlotPicker(save, b.dataset.slot); };
      });
      const compact = document.querySelector('#bg-compact');
      if (compact) compact.onclick = () => {
        BagGrid.compact(save); Game.persist(); Audio2.play('ui'); render();
      };
      this.bindDrag(save, render);
    };
    render();
    this._title = '装备 · 背包';
    $('#modal-title').textContent = this._title;
    UI.showModal();
  },

  describe(def) {
    if (def.slot === 'helmet' || def.slot === 'vest') return '护甲 +' + def.armor;
    if (def.slot === 'rig') return '备弹 +' + def.ammoBonus + '%';
    if (def.slot === 'bag') return def.slots + ' 格';
    return '';
  },

  openSlotPicker(save, slot) {
    GearStats.ensure(save);
    const list = GEAR_BY_SLOT(slot);
    const cur = save.gear[slot];
    const body = `
      <div class="gear-picker">
        ${list.map(def => `
          <div class="gp-row ${cur === def.id ? 'on' : ''}" data-id="${def.id}">
            <span class="gp-ico">${def.ico}</span>
            <div class="gp-main">
              <b>${def.name}</b>
              <small>${def.desc}</small>
            </div>
            <div class="gp-side">
              <span>${this.describe(def)}</span>
              <em>◇${fmtMoney(def.price)}</em>
            </div>
            <button class="btn btn-primary gp-buy" data-id="${def.id}">${cur === def.id ? '已装备' : '买下并装备'}</button>
          </div>`).join('')}
        ${cur ? `<button class="btn btn-ghost gp-off" data-slot="${slot}">卸下当前装备</button>` : ''}
      </div>`;
    document.querySelector('#modal-body').innerHTML = body;
    document.querySelectorAll('.gp-buy').forEach(b => {
      b.onclick = () => {
        // 优先读按钮上的 id，读不到就退回行的 id（防止模板漏写属性）
        const row = b.closest('.gp-row');
        const id = b.dataset.id || (row && row.dataset.id);
        const def = window.gearById ? gearById(id) : GEAR_DEFS[id];
        if (!def) { UI.toastModal('装备数据异常', '这件装备没有 id，无法装配。请刷新页面重试。'); return; }
        if (save.gear[def.slot] === def.id) return;
        if (save.credits < def.price) { UI.toastModal('虫币不足', '需要 ◇' + fmtMoney(def.price) + '，当前 ◇' + fmtMoney(save.credits) + '。'); return; }
        save.credits -= def.price;
        save.stats.earned = save.stats.earned || 0;
        GearStats.equip(save, def.id);
        Game.persist(); Audio2.play('rare');
        UI.renderHangar(save);
        this.open(save);
      };
    });
    const off = document.querySelector('.gp-off');
    if (off) off.onclick = () => {
      GearStats.unequip(save, off.dataset.slot);
      Game.persist(); UI.renderHangar(save); Audio2.play('ui'); this.open(save);
    };
  },

  /* ---------- 拖拽换位 ---------- */
  bindDrag(save, rerender) {
    const grid = document.querySelector('.bg-grid');
    if (!grid) return;
    grid.querySelectorAll('.bg-item').forEach(el => {
      el.addEventListener('pointerdown', e => {
        e.preventDefault();
        const uid = el.dataset.uid;
        const rect = grid.getBoundingClientRect();
        const cs = rect.width / BagGrid.COLS;
        const cellW = rect.width / BagGrid.COLS;
        const cellH = cellW;
        const it = (save.gear.grid || []).find(a => a.uid === uid);
        if (!it) return;
        el.setPointerCapture(e.pointerId);
        el.classList.add('dragging');
        const startX = e.clientX, startY = e.clientY;
        let moved = false;
        const move = ev => {
          const dx = ev.clientX - startX, dy = ev.clientY - startY;
          if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
          el.style.transform = `translate(${dx}px,${dy}px)`;
          el.style.zIndex = 30;
        };
        const up = ev => {
          el.removeEventListener('pointermove', move);
          el.removeEventListener('pointerup', up);
          el.classList.remove('dragging');
          el.style.transform = '';
          el.style.zIndex = '';
          if (!moved) return;
          const dx = ev.clientX - startX, dy = ev.clientY - startY;
          const nx = it.x + Math.round(dx / cellW);
          const ny = it.y + Math.round(dy / cellH);
          if (BagGrid.move(save, uid, nx, ny)) {
            Game.persist();
            Audio2.play('ui');
          } else {
            Audio2.play('hit_wall', { vol: .3 });
          }
          rerender();
        };
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerup', up, { once: true });
      });
    });
  },

  /* ---------- 战场：把捡到的物资放进背包 ---------- */
  tryCarry(save, it) {
    GearStats.ensure(save);
    return BagGrid.add(save, it);
  },

  /* ---------- 撤离结算：背包里的物资清空并入仓库 ---------- */
  flushBagToStash(save) {
    GearStats.ensure(save);
    const grid = save.gear.grid || [];
    let value = 0;
    for (const it of grid) {
      const def = ITEMS_BY_ID[it.id] || { name: '未知物资', rarity: 0 };
      save.stash.push({ id: it.id, value: it.value, rarity: def.rarity, name: def.name });
      value += it.value;
    }
    save.gear.grid = [];
    return { count: grid.length, value };
  }
};

window.GearUI = GearUI;
