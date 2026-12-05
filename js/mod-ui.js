/* =========================================================
   mod-ui.js — 改枪台界面（参考《三角洲行动》的枪械改装台）
   左侧枪械预览 + 属性对比，右侧槽位与配件列表
   ========================================================= */
'use strict';

const ModUI = {
  _wid: null,
  _slot: 'muzzle',
  _mode: 'list',      // list | pick

  /** 从大厅进入 */
  open(save) {
    ModSystem.ensure(save);
    const cur = this.currentWeapon(save);
    // 跑刀模式 / 没有枪时，退回本平台第一把已拥有的枪，保证界面能开（可以买枪）
    if (cur) this._wid = cur;
    if (!this._wid || !WEAPONS[this._wid]) {
      const owned = Object.keys(WEAPONS).filter(id => WEAPONS[id] && !WEAPONS[id].hidden &&
        ((save.ownedWeapons || []).includes(id) || id === 'pistol'));
      this._wid = owned[0] || 'pistol';
    }
    this._mode = 'list';
    this._slot = (slotsOf(this._wid)[0] || MOD_SLOTS[0]).id;
    this.render(save);
    $('#modal-title').textContent = '改枪台 · 特勤处工坊';
    UI.showModal();
  },

  /** 当前改装的武器：选中的干员手上的枪 */
  currentWeapon(save) {
    const worm = WORMS[UI.selectedWorm] || WORMS[0];
    if (UI.knifeMode) return null;
    const wid = ((save.loadout && save.loadout.weapons && save.loadout.weapons[worm.id]) || worm.weapon);
    return WEAPONS[wid] ? wid : null;
  },

  render(save) {
    ModSystem.ensure(save);
    if (!this._wid || !WEAPONS[this._wid]) this._wid = 'pistol';
    const wid = this._wid;
    const platforms = Object.keys(PLATFORM_WEAPONS);
    const widList = PLATFORM_WEAPONS[platformOf(wid)] || [];
    const eff = ModSystem.effective(save, wid);
    const base = ModSystem.base(wid);
    const modsV = ModSystem.value(save, wid);
    const nMods = ModSystem.count(save, wid);

    /* ----- 所有装上的配件合计增减（给槽位行展示） ----- */
    const slotDelta = {};
    for (const s of slotsOf(wid)) {
      const mod = ModSystem.installed(save, wid, s.id);
      if (!mod) continue;
      const one = {};
      for (const k of MOD_STAT_ORDER) if (mod.eff && mod.eff[k] !== undefined) one[k] = mod.eff[k];
      slotDelta[s.id] = this.effText(one);
    }

    /* ----- 属性对比 ----- */
    const rows = MOD_STAT_ORDER.map(k => {
      const bv = base[k], ev = eff[k];
      const up = !!MOD_STAT_UP[k];
      const diff = ev - bv;
      const better = Math.abs(diff) < 1e-6 ? 0 : ((diff > 0) === up ? 1 : -1);
      const [lo, hi] = MOD_STAT_RANGE[k];
      const pct = v => clamp(((v - lo) / (hi - lo)) * 100, 2, 100);
      const rel = (v) => {
        // 相对满值的比例（精准/后坐/换弹/射速越低越好，取反显示）
        const t = clamp((v - lo) / (hi - lo), 0, 1);
        return (k === 'spread' || k === 'recoil' || k === 'reload') ? (1 - t) * 100 : t * 100;
      };
      const fmtV = v => {
        if (k === 'move' || k === 'pen') return '×' + v.toFixed(2);
        if (k === 'spread' || k === 'recoil' || k === 'reload') return v.toFixed(2);
        return String(Math.round(v));
      };
      const dTxt = Math.abs(diff) < 1e-6 ? '' :
        (k === 'mag' ? (diff > 0 ? '+' : '') + Math.round(diff) :
          k === 'pen' ? (diff > 0 ? '+' : '') + diff.toFixed(2) :
            (diff > 0 ? '+' : '') + (k === 'spread' || k === 'recoil' || k === 'reload' || k === 'move'
              ? diff.toFixed(2) : Math.round(diff)));
      return `<div class="mt-stat ${better > 0 ? 'up' : better < 0 ? 'down' : ''}">
        <span class="mt-stat-nm">${MOD_STAT_LABEL[k]}</span>
        <i class="mt-stat-bar"><b style="width:${rel(bv)}%"></b><u style="width:${rel(ev)}%"></u></i>
        <em class="mt-stat-v">${fmtV(ev)}</em>
        <em class="mt-stat-d">${dTxt || '—'}</em>
      </div>`;
    }).join('');

    /* ----- 槽位 ----- */
    const slots = slotsOf(wid);
    const slotHtml = slots.map(s => {
      const mod = ModSystem.installed(save, wid, s.id);
      return `<button class="mt-slot ${mod ? 'on' : ''} ${s.id === this._slot ? 'sel' : ''}" data-slot="${s.id}">
        <span class="mt-slot-ico">${s.ico}</span>
        <span class="mt-slot-main">
          <b>${mod ? mod.name : s.name}</b>
          <small>${mod ? (slotDelta[s.id] || s.desc) : s.desc}</small>
        </span>
      </button>`;
    }).join('');

    /* ----- 右侧：配件列表 / 已装配件 ----- */
    const curMod = this._slot ? ModSystem.installed(save, wid, this._slot) : null;
    const list = MODS_BY_SLOT(this._slot, wid);
    const items = list.map(m => {
      const owned = save.ownedMods.includes(m.id);
      const on = curMod && curMod.id === m.id;
      const afford = owned || save.credits >= m.price;
      return `<div class="mt-item ${on ? 'on' : ''}" style="--tc:${MOD_TIER_COLOR[m.tier]}">
        <div class="mt-item-head">
          <b>${m.name}</b>
          <em class="mt-tier">${MOD_TIER_NAME[m.tier]}</em>
        </div>
        <div class="mt-item-eff">${this.effText(m.eff, true)}</div>
        <div class="mt-item-desc">${m.desc}</div>
        <div class="mt-item-foot">
          <span class="mt-price">${owned ? '已拥有' : '◇' + fmtMoney(m.price)}</span>
          <button class="btn ${on ? 'btn-ghost' : 'btn-primary'} mt-act" data-mod="${m.id}"
            ${on ? '' : (afford ? '' : 'disabled')}>${on ? '卸下' : owned ? '装配' : '购买并装配'}</button>
        </div>
      </div>`;
    }).join('');

    const body = `
      <div class="mt-wrap">
        <div class="mt-left">
          <div class="mt-gun-head">
            <div class="mt-gun-pic"><canvas id="mt-gun-canvas" width="420" height="200"></canvas></div>
            <div class="mt-gun-title">
              <b>${eff.name}</b><small>${GUN_PLATFORMS[platformOf(wid)].name} · ${eff.short}</small>
            </div>
          </div>
          <div class="mt-sums">
            <div><b>${nMods}<small>/${slots.length}</small></b><span>已装配件</span></div>
            <div><b>◇${fmtMoney(modsV)}</b><span>配件投入</span></div>
            <div><b>◇${fmtMoney((WEAPONS[wid].value || 0) + modsV)}</b><span>枪械总值</span></div>
          </div>
          <div class="mt-stats">${rows}</div>
          <div class="mt-gunsel">
            ${platforms.map(p => `<button class="mt-plat ${platformOf(wid) === p ? 'active' : ''}" data-plat="${p}">${GUN_PLATFORMS[p].ico} ${GUN_PLATFORMS[p].name}</button>`).join('')}
          </div>
          <div class="mt-gunlist">
            ${widList.map(id => {
              const w = WEAPONS[id];
              const owned = (save.ownedWeapons || []).includes(id) || id === 'pistol';
              const curWorm = WORMS[UI.selectedWorm] || WORMS[0];
              const equipped = ((save.loadout && save.loadout.weapons && save.loadout.weapons[curWorm.id]) || curWorm.weapon) === id;
              const n = ModSystem.count(save, id);
              return `<button class="mt-gun ${id === wid ? 'on' : ''}" data-gun="${id}">
                <b>${w.name}</b>
                <small>${owned ? (equipped ? '已装备' : w.short) + (n ? ' · 改装 ' + n : '') : '未拥有 · ◇' + fmtMoney(w.price)}</small>
                <em class="mt-gunact ${owned ? (equipped ? 'is-eq' : 'is-eqable') : (save.credits >= w.price ? 'is-buy' : 'is-poor')}"
                  data-gunact="${owned ? (equipped ? '' : 'equip') : 'buy'}" data-id="${id}">${owned ? (equipped ? '使用中' : '装备') : '购买'}</em>
              </button>`;
            }).join('')}
          </div>
        </div>
        <div class="mt-right">
          <div class="mt-slots">${slotHtml}</div>
          <div class="mt-list-head">
            <span>${MOD_SLOTS.find(s => s.id === this._slot).name} · 可用配件</span>
            <button class="btn btn-ghost mt-clear">全部卸下</button>
          </div>
          <div class="mt-list">${items || '<div class="mt-empty-sm">这个槽位没有可用配件。</div>'}</div>
        </div>
      </div>`;

    document.querySelector('#modal-body').innerHTML = body;

    /* ----- 事件 ----- */
    document.querySelectorAll('.mt-slot').forEach(b => {
      b.onclick = () => { this._slot = b.dataset.slot; Audio2.play('ui'); this.render(save); };
    });
    document.querySelectorAll('.mt-act').forEach(b => {
      b.onclick = () => {
        const modId = b.dataset.mod;
        const cur = ModSystem.installed(save, wid, this._slot);
        if (cur && cur.id === modId) {
          ModSystem.remove(save, wid, this._slot);
          Audio2.play('ui');
        } else {
          const r = ModSystem.install(save, wid, modId);
          if (!r.ok) { UI.toastModal('装不上', r.msg); return; }
          Audio2.play(r.mod.tier >= 3 ? 'rare' : 'ui_big');
        }
        Game.persist();
        UI.renderHangar(save);
        this.render(save);
      };
    });
    const clear = document.querySelector('.mt-clear');
    if (clear) clear.onclick = () => {
      ModSystem.clear(save, wid);
      Game.persist(); UI.renderHangar(save); Audio2.play('ui'); this.render(save);
    };
    document.querySelectorAll('.mt-plat').forEach(b => {
      b.onclick = () => {
        const ids = PLATFORM_WEAPONS[b.dataset.plat] || [];
        if (!ids.length) return;
        this._wid = ids.find(id => (save.ownedWeapons || []).includes(id)) || ids[0];
        this._slot = (slotsOf(this._wid)[0] || MOD_SLOTS[0]).id;
        Audio2.play('ui');
        this.render(save);
      };
    });
    document.querySelectorAll('.mt-gun').forEach(b => {
      b.onclick = (ev) => {
        // 点“装备 / 购买”标签时先处理交易
        const act = ev.target.closest && ev.target.closest('.mt-gunact');
        if (act && act.dataset.gunact) {
          const id = act.dataset.id;
          if (act.dataset.gunact === 'equip') {
            this.equipWeapon(save, id);
          } else {
            if (!this.buyWeapon(save, id)) return;
          }
          this._wid = id;
          this._slot = (slotsOf(id)[0] || MOD_SLOTS[0]).id;
          this.render(save);
          return;
        }
        this._wid = b.dataset.gun;
        this._slot = (slotsOf(this._wid)[0] || MOD_SLOTS[0]).id;
        Audio2.play('ui');
        this.render(save);
      };
    });
    this.drawGun(save);
  },

  /** 给当前出战干员换上这把枪 */
  equipWeapon(save, id) {
    const w = WEAPONS[id];
    if (!w) return false;
    const curWorm = WORMS[UI.selectedWorm] || WORMS[0];
    save.loadout.weapons = save.loadout.weapons || {};
    if (save.loadout.weapons[curWorm.id] === id) { Audio2.play('ui'); return false; }
    save.loadout.weapons[curWorm.id] = id;
    Game.persist();
    Audio2.play('ui_big');
    UI.renderHangar(save);
    return true;
  },

  /** 买枪并直接装上 */
  buyWeapon(save, id) {
    const w = WEAPONS[id];
    if (!w) return false;
    if (save.credits < w.price) {
      UI.toastModal('虫币不足', `需要 ◇${fmtMoney(w.price)}，当前 ◇${fmtMoney(save.credits)}。去行动里多刮点回来。`);
      return false;
    }
    save.credits -= w.price;
    save.stats.earned = save.stats.earned || 0;
    save.ownedWeapons = save.ownedWeapons || [];
    if (!save.ownedWeapons.includes(id)) save.ownedWeapons.push(id);
    const curWorm = WORMS[UI.selectedWorm] || WORMS[0];
    save.loadout.weapons = save.loadout.weapons || {};
    save.loadout.weapons[curWorm.id] = id;
    Game.persist();
    Audio2.play('rare');
    UI.renderHangar(save);
    return true;
  },

  /** 配件效果文字：+后坐控制、-散布 */
  effText(eff, long) {
    if (!eff) return '';
    const out = [];
    for (const k of MOD_STAT_ORDER) {
      const v = eff[k];
      if (v === undefined || v === null) continue;
      const label = MOD_STAT_LABEL[k];
      if (k === 'mag' || k === 'pen') {
        out.push((v > 0 ? '+' : '') + v + ' ' + label);
        continue;
      }
      const pct = Math.round((v - 1) * 100);
      if (!pct) continue;
      const up = !!MOD_STAT_UP[k];
      const good = (pct > 0) === up;
      const sign = pct > 0 ? '+' : '';
      out.push(`<span class="${good ? 'good' : 'bad'}">${label} ${sign}${pct}%</span>`);
    }
    return out.join(long ? '' : ' · ');
  },

  /** 枪械示意图：按配件画出来 */
  drawGun(save) {
    const cv = document.querySelector('#mt-gun-canvas');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H);
    const wid = this._wid;
    const m = ModSystem.of(save, wid);
    const t = performance.now() / 1000;
    const cy = H / 2;
    const cx = W / 2;

    // 网格背景
    ctx.strokeStyle = 'rgba(90,120,80,.16)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    const steel = '#9aa79a', dark = '#3c463a', accent = '#b8f24a';
    const barrelLen = m.barrel === 'barrel_l' ? 118 : m.barrel === 'barrel_hb' ? 112 : m.barrel === 'barrel_s' ? 68 : 92;

    ctx.save();
    ctx.translate(cx - 150, cy);
    // 枪托
    if (m.stock) {
      const heavy = m.stock === 'stock_hv' || m.stock === 'stock_t';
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
    ctx.translate(46, 14); ctx.rotate(.32);
    const gripH = m.grip === 'grip_f' || m.grip === 'grip_v' ? 34 : 28;
    ctx.fillRect(0, 0, 16, gripH);
    ctx.restore();
    // 弹匣
    const magW = m.mag === 'mag_xx' || m.mag === 'mag_drum' ? 30 : 16;
    ctx.fillStyle = '#6f7d69';
    ctx.fillRect(66, 14, magW, m.mag === 'mag_drum' ? 44 : 32);
    if (m.mag === 'mag_xx' || m.mag === 'mag_drum') { ctx.beginPath(); ctx.arc(66 + magW / 2, 14 + (m.mag === 'mag_drum' ? 44 : 32), magW / 2, 0, Math.PI); ctx.fill(); }
    // 瞄具
    if (m.sight) {
      const big = m.sight === 'sight_4x' || m.sight === 'sight_2x';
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
        const glow = (Math.sin(t * 3) + 1) / 2;
        ctx.fillStyle = m.tactical === 'laser' ? `rgba(255,60,60,${.5 + glow * .5})` : `rgba(255,240,180,${.5 + glow * .5})`;
        ctx.beginPath(); ctx.arc(146, -11, 3.4, 0, Math.PI * 2); ctx.fill();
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
    const p = GUN_PLATFORMS[platformOf(wid)];
    ctx.fillText(p.name, 14, H - 14);
  },

  /** 给其它面板用的摘要 */
  summary(save, weaponId) {
    const n = ModSystem.count(save, weaponId);
    const v = ModSystem.value(save, weaponId);
    return n ? '改装 ' + n + ' 件 · ◇' + fmtMoney(v) : '';
  }
};

window.ModUI = ModUI;
