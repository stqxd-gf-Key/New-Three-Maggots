/* =========================================================
   ui.js — 界面逻辑：大厅 / 商店 / HUD / 结算 / 弹层
   ========================================================= */
'use strict';

const UI = {
  currentScreen: 'title',
  selectedMap: 0,
  selectedDiff: 0,
  selectedWorm: 0,
  _hudCache: {},
  ARMOR_VALUE: { 1: 600, 2: 1800, 3: 4200 },
  knifeMode: false,
  exactCredits: false,

  /** 虫币显示：默认缩写，点击后精确 */
  creditText(n) {
    return this.exactCredits ? fmt(n) : fmtMoney(n);
  },
  capLabel() { return Math.round(BAL.CREDIT_CAP / 1e6) + 'M'; },

  /* ---------- 快捷键 ---------- */
  keyLabel(k) {
    if (!k) return '—';
    const map = {
      shift: 'Shift', tab: 'Tab', escape: 'ESC', ' ': 'Space', control: 'Ctrl', alt: 'Alt',
      arrowup: '↑', arrowdown: '↓', arrowleft: '←', arrowright: '→'
    };
    if (map[k]) return map[k];
    return k.length === 1 ? k.toUpperCase() : k.charAt(0).toUpperCase() + k.slice(1);
  },
  applyKeyHints(save) {
    const keys = save.keys || {};
    $$('[data-bind]').forEach(el => {
      const id = el.dataset.bind;
      if (id === 'move') {
        el.textContent = [keys.up, keys.left, keys.down, keys.right].map(k => this.keyLabel(k)).join('');
      } else {
        el.textContent = this.keyLabel(keys[id]);
      }
    });
  },

  /* ---------- 背景主题 ---------- */
  shade(hex, amt) {
    const n = parseInt((hex || '#08090a').slice(1), 16);
    const r = clamp((n >> 16) + amt, 0, 255);
    const g = clamp(((n >> 8) & 255) + amt, 0, 255);
    const b = clamp((n & 255) + amt, 0, 255);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  },
  applyBgTheme(save) {
    const root = document.documentElement;
    let bg, bg2;
    if (save.bgTheme === 'custom' && save.bgColor) {
      bg = save.bgColor;
      bg2 = this.shade(bg, 8);
    } else {
      const t = BG_THEMES.find(x => x.id === save.bgTheme) || BG_THEMES[0];
      bg = t.bg; bg2 = t.bg2;
    }
    root.style.setProperty('--bg', bg);
    root.style.setProperty('--bg2', bg2);
    // 自定义浅色时把面板压暗，保证文字对比度
    root.style.setProperty('--panel', this.darkenTo(bg2, .20));
    root.style.setProperty('--panel2', this.darkenTo(bg, .16));
  },
  lum(hex) {
    const n = parseInt((hex || '#08090a').slice(1), 16);
    return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  },
  darkenTo(hex, maxLum) {
    const n = parseInt((hex || '#08090a').slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const L = this.lum(hex);
    if (L <= maxLum) return hex;
    const k = maxLum / L;
    r = Math.round(r * k); g = Math.round(g * k); b = Math.round(b * k);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  },
  cycleBgTheme() {
    const list = BG_THEMES;
    let idx = list.findIndex(t => t.id === Game.save.bgTheme);
    idx = (idx + 1) % list.length;
    const t = list[idx];
    Game.save.bgTheme = t.id;
    Game.save.bgColor = null;
    Game.persist();
    this.applyBgTheme(Game.save);
    this.syncBgSwatches();
    Audio2.play('ui');
    const btn = $('#help-theme');
    if (btn) {
      btn.textContent = t.name;
      clearTimeout(this._themeT);
      this._themeT = setTimeout(() => { btn.textContent = '换色'; }, 1100);
    }
  },
  mix(a, b, t) {
    const n1 = parseInt((a || '#08090a').slice(1), 16);
    const n2 = parseInt((b || '#141815').slice(1), 16);
    const ch = (sh) => Math.round((((n1 >> sh) & 255) * t) + (((n2 >> sh) & 255) * (1 - t)));
    return '#' + ((1 << 24) + (ch(16) << 16) + (ch(8) << 8) + ch(0)).toString(16).slice(1);
  },
  syncBgSwatches() {
    $$('.bg-swatch').forEach(b => {
      if (b.dataset.bg) b.classList.toggle('active', Game.save.bgTheme === b.dataset.bg);
      else b.classList.toggle('active', Game.save.bgTheme === 'custom');
    });
  },

  /** 战备 = 武器 + 护甲 + 战术配件的价值总和（《三角洲行动》式准入指标）；跑刀模式按 0 计 */
  gearScore(save, wormId) {
    if (this.knifeMode) return 0;
    const d = WORM_BY_ID[wormId] || WORMS[0];
    const L = save.loadout || {};
    const wid = (L.weapons && L.weapons[wormId]) || d.weapon;
    const w = WEAPONS[wid] || WEAPONS[d.weapon];
    const tier = (L.armorTier && L.armorTier[wormId]) || 1;
    let s = (w.value || 0) + (this.ARMOR_VALUE[tier] || 600);
    if (window.ModSystem) s += ModSystem.value(save, wid);          // 改枪台配件
    if (window.GearStats) s += GearStats.gearValue(save);          // 头盔 / 护甲 / 胸挂 / 背包
    if (((L.bonusHp && L.bonusHp[wormId]) || 0) > 0) s += 3200;        // 腺体供能核心
    const owned = save.ownedGear || [];
    if (owned.includes('filter_mask')) s += 1500;                     // 菌丝滤面罩
    if (owned.includes('bandolier')) s += 2600;                       // 弹链背带
    if (owned.includes('scope')) s += 2200;                           // 触须瞄准镜
    if (owned.includes('radar')) s += 2000;                           // 地底声呐
    return s;
  },

  /** 战备构成，用于行前准备面板 */
  gearBreakdown(save, wormId) {
    const d = WORM_BY_ID[wormId] || WORMS[0];
    const L = save.loadout || {};
    const wid = (L.weapons && L.weapons[wormId]) || d.weapon;
    const w = WEAPONS[wid] || WEAPONS[d.weapon];
    const tier = (L.armorTier && L.armorTier[wormId]) || 1;
    const parts = [['武器', w.value || 0], ['护甲', this.ARMOR_VALUE[tier] || 600]];
    const modV = window.ModSystem ? ModSystem.value(save, wid) : 0;
    if (modV) parts.push(['配件', modV]);
    if (((L.bonusHp && L.bonusHp[wormId]) || 0) > 0) parts.push(['供能核心', 3200]);
    const owned = save.ownedGear || [];
    if (owned.includes('filter_mask')) parts.push(['滤面罩', 1500]);
    if (owned.includes('bandolier')) parts.push(['弹链', 2600]);
    if (owned.includes('scope')) parts.push(['瞄准镜', 2200]);
    if (owned.includes('radar')) parts.push(['声呐', 2000]);
    return parts;
  },

  canDeploy(save, map, wormId) {
    return this.gearScore(save, wormId) >= (map.minGear || 0);
  },

  gearText(save, wormId) { return '◇' + fmt(this.gearScore(save, wormId)); },

  /* ---------- 屏幕切换 ---------- */
  gotoScreen(id) {
    const cur = $('.screen.active');
    if (cur && cur.id !== 'screen-' + id) { cur.classList.remove('active'); cur.classList.add('leaving'); }
    const next = $('#screen-' + id);
    if (next) {
      next.classList.remove('leaving');
      next.classList.add('active');
    }
    this.currentScreen = id;
  },

  /* ---------- 大厅渲染 ---------- */
  syncModeButtons() {
    $$('.mode-btn').forEach(b => b.classList.toggle('active', (b.dataset.mode === 'knife') === !!this.knifeMode));
  },

  renderHangar(save) {
    this.syncModeButtons();
    this.renderNotice(save);
    setText('#hangar-credits', this.creditText(save.credits));
    const chip = $('#credit-chip') || $('#dh-credits');
    if (chip) chip.title = '精确：◇' + fmt(save.credits) + ' / 上限 ' + this.capLabel() + ' · 点击切换' + (this.exactCredits ? '为缩写' : '为精确数值');
    const op = WORMS[this.selectedWorm] || WORMS[0];
    setText('#hangar-gear', fmt(this.gearScore(save, op.id)));
    setText('#hangar-raids', save.stats.extracts + ' / ' + save.stats.raids);
    setText('#hangar-total', fmtMoney(save.stats.earned));
    const mapNote = $('#dh-map-note');
    if (mapNote) mapNote.textContent = (MAPS[this.selectedMap] || {}).name || '选择战区';
    this.renderWormCards(save);
    this.renderSquadExtra(save);
    this.renderMapSelect(save);
    this.renderPrep(save);
    this.updateDeployBar(save);
    // 地图锁定检查
  },

  /* ---------- 系统公告 ---------- */
  /** 当前应该显示的公告（取最新一条未关闭且未过期的） */
  activeNotice(save) {
    if (typeof NOTICES === 'undefined' || !NOTICES.length) return null;
    const closed = (save && save.noticesClosed) || [];
    const today = new Date().toISOString().slice(0, 10);
    for (const n of NOTICES) {
      if (closed.indexOf(n.id) >= 0) continue;
      if (n.until && today > n.until) continue;
      return n;
    }
    return null;
  },

  renderNotice(save) {
    const bar = $('#notice-bar');
    if (!bar) return;
    const n = this.activeNotice(save);
    if (!n) { bar.hidden = true; return; }
    bar.hidden = false;
    bar.className = 'notice-bar notice-' + (n.level || 'info');
    const body = $('#notice-body');
    if (body) body.textContent = n.text;
    const close = $('#notice-close');
    if (close) close.onclick = () => this.dismissNotice(n.id);
  },

  dismissNotice(id) {
    const save = Game.save;
    if (!save) return;
    save.noticesClosed = save.noticesClosed || [];
    if (save.noticesClosed.indexOf(id) < 0) save.noticesClosed.push(id);
    Game.persist();
    this.renderNotice(save);
  },

  renderWormCards(save) {
    const box = $('#worm-cards');
    box.innerHTML = '';
    WORMS.forEach((def, i) => {
      const ws = save.worms[def.id];
      const isSel = i === this.selectedWorm;
      const card = el('div', 'worm-card' + (isSel ? ' selected' : '') + (ws.downed ? ' downed' : ''));
      card.style.setProperty('--worm-color', def.color);
      const wid = this.knifeMode ? 'knife' : (save.loadout.weapons[def.id] || def.weapon);
      const wpn = WEAPONS[wid] || WEAPONS[def.weapon];
      const maxHp = this.knifeMode ? def.hp : def.hp + ((save.loadout.bonusHp && save.loadout.bonusHp[def.id]) || 0);
      const eliteA = save.loadout.eliteArmor || 0, eliteH = save.loadout.eliteHelmet || 0;
      const gearArmor = (window.GearStats) ? GearStats.armor(save) : 0;
      const maxArmor = this.knifeMode ? 0
        : ((eliteA > 0 ? eliteA : def.armor + ((save.loadout.bonusArmor && save.loadout.bonusArmor[def.id]) || 0)) + eliteH + gearArmor);
      const carry = this.knifeMode ? def.carry : def.carry + (save.loadout.carryBonus || 0);
      card.innerHTML = `
        ${isSel && !ws.downed ? '<span class="deploy-badge">本次出战</span>' : ''}
        <div class="worm-portrait"><canvas width="128" height="128" data-portrait="${def.id}"></canvas></div>
        <div class="worm-info">
          <div class="worm-name">『${def.name}』<span class="role">${def.title}</span>${ws.downed ? '<span class="med-tag">医疗舱</span>' : ''}</div>
          <div class="worm-epithet">${def.epithet}</div>
          <div class="worm-weapon"><span class="wpn-tag">${wpn.short}</span>${wpn.name}</div>
          <div class="worm-bars">
            <div class="mini-bar"><i style="width:${ws.downed ? 0 : 100}%;background:linear-gradient(90deg,${def.color2},${def.color})"></i></div>
            <div class="mini-bar armor"><i style="width:${ws.downed ? 0 : 100}%"></i></div>
          </div>
          <div class="stat-line"><span>HP ${maxHp}</span><span>甲 ${maxArmor}</span><span>负重 ${carry}kg</span><span>战备 ◇${fmt(this.gearScore(save, def.id))}</span></div>
          ${ws.downed ? `<button class="revive-btn" data-revive="${def.id}">医疗舱复苏 · ◇${fmt(UI.reviveCost(save))}</button>` : ''}
        </div>`;
      card.onclick = (e) => {
        if (e.target.closest('[data-revive]')) { UI.reviveWorm(def.id); return; }
        if (ws.downed) { this.toastModal('『' + def.name + '』在医疗舱', '先花 ◇' + fmt(this.reviveCost(save)) + ' 把它拼回来，才能派它出战。'); return; }
        this.selectedWorm = i;
        save.activeWorm = def.id;
        Game.persist();
        this.renderHangar(save);
        Audio2.play('ui');
      };
      box.appendChild(card);
    });
    // 头像动画（全局只跑一个循环，避免重复渲染时叠加）
    if (this._portraitRAF) return;
    this._portraitRAF = true;
    const startT = performance.now();
    const anim = () => {
      if (this.currentScreen !== 'hangar') { this._portraitRAF = false; return; }
      const t = (performance.now() - startT) / 1000;
      for (const cv of $$('[data-portrait]')) {
        const d = WORM_BY_ID[cv.dataset.portrait];
        if (d && cv.isConnected) Render.drawWormPortrait(cv, d, t * 1.2);
      }
      requestAnimationFrame(anim);
    };
    requestAnimationFrame(anim);
  },

  /** 复活费用：虫币不足时按现有虫币收取（医疗舱不赶尽杀绝） */
  /** 复苏基础价：每次复苏后 ×1.7 */
  reviveBase(save) {
    return Math.round(BAL.REVIVE_COST * Math.pow(1.7, save.reviveCount || 0));
  },
  /** 实际收取：虫币不足时按现有虫币 */
  reviveCost(save) { return Math.min(this.reviveBase(save), Math.max(0, save.credits)); },

  reviveWorm(id) {
    const save = Game.save;
    if (!save.worms[id].downed) return;
    const base = this.reviveBase(save);
    const cost = this.reviveCost(save);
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
    const d = WORM_BY_ID[id];
    this.toastModal('复苏完成', `「${d.name}」已出舱，花费 ◇${fmtMoney(cost)}。下次 ◇${fmtMoney(Math.round(base * 1.7))}。`);
  },

  renderSquadExtra(save) {
    const box = $('#squad-extra');
    if (!box) return;
    const d = WORMS[this.selectedWorm] || WORMS[0];
    const downed = save.worms[d.id].downed;
    const knife = this.knifeMode;
    const wid = knife ? 'knife' : (save.loadout.weapons[d.id] || d.weapon);
    const wpn = WEAPONS[wid] || WEAPONS[d.weapon];
    const hp = knife ? d.hp : d.hp + ((save.loadout.bonusHp && save.loadout.bonusHp[d.id]) || 0);
    const eliteA = save.loadout.eliteArmor || 0, eliteH = save.loadout.eliteHelmet || 0;
    const armor = knife ? 0
      : ((eliteA > 0 ? eliteA : d.armor + ((save.loadout.bonusArmor && save.loadout.bonusArmor[d.id]) || 0)) + eliteH
         + (window.GearStats ? GearStats.armor(save) : 0));
    const carry = knife ? d.carry : d.carry + (save.loadout.carryBonus || 0);
    const dps = Math.round(wpn.rpm / 60 * wpn.w * (wpn.pellets || 1));
    const tip = this._tip || (this._tip = TIPS[Math.floor(Math.random() * TIPS.length)]);
    const aliveN = WORMS.filter(x => !save.worms[x.id].downed).length;
    box.innerHTML = `
      <div class="squad-summary">
        <div class="ss-cell"><b>${downed ? '—' : hp}</b><small>干员生命</small></div>
        <div class="ss-cell"><b>${downed ? '—' : armor}</b><small>干员护甲</small></div>
        <div class="ss-cell"><b>${downed ? '—' : carry}</b><small>负重上限</small></div>
        <div class="ss-cell"><b>${downed ? '—' : fmt(dps)}</b><small>理论DPS</small></div>
      </div>
      <div class="squad-intel"><b>今日情报 · 可用 ${aliveN}/3</b>${tip}</div>`;
  },

  renderMapSelect(save) {
    const box = $('#map-list');
    box.innerHTML = '';
    const gear = this.gearScore(save, (WORMS[this.selectedWorm] || WORMS[0]).id);
    MAPS.forEach((m, i) => {
      const locked = !save.unlockedMaps.includes(m.id);
      const gearOk = this.knifeMode || gear >= (m.minGear || 0);
      const card = el('div', 'map-card' + (i === this.selectedMap ? ' selected' : '') + (locked ? ' locked' : ''));
      card.innerHTML = `
        <div class="map-card-name">${m.name}${locked ? ' <span class="lock">🔒 需累计撤离 ' + m.unlock + ' 次</span>' : ''}</div>
        <div class="map-card-desc">${m.desc}</div>
        <div class="map-card-tags">
          <span class="tag ${m.tagCls}">威胁 ${m.diff}</span>
          <span class="tag lv">推荐 Lv.${m.recLv}</span>
          <span class="tag ${gearOk ? 'gear-ok' : 'gear-bad'}">${this.knifeMode ? '跑刀 · 无视准入' : '准入 ◇' + fmt(m.minGear || 0)}</span>
        </div>`;
      card.onclick = () => {
        if (locked) { this.toastModal('区域未解锁', '完成更多行动以解锁「' + m.name + '」。'); return; }
        this.selectedMap = i;
        this.renderMapSelect(save);
        this.renderBrief(save);
        this.updateDeployBar(save);
        Audio2.play('ui');
      };
      box.appendChild(card);
    });
    this.renderBrief(save);
  },

  renderBrief(save) {
    const m = MAPS[this.selectedMap];
    const box = $('#map-brief');
    const diff = DIFFICULTIES[this.selectedDiff];
    const comp = Object.entries(m.enemies).map(([k, v]) => {
      const n = Math.max(1, Math.round(v * diff.enemyMul * .72));
      return { k, name: ENEMIES[k].name, n, color: ENEMIES[k].color };
    });
    const maxN = Math.max(...comp.map(c => c.n), 1);
    const bars = comp.map(c => `
      <div class="threat-row"><span class="tn">${c.name}</span>
        <i class="tb"><b style="width:${Math.round(c.n / maxN * 100)}%;background:${c.color}"></b></i>
        <em>×${c.n}</em></div>`).join('');
    const tips = m.tips.map(t => `<li>${t}</li>`).join('');
    const gear = this.gearScore(save, (WORMS[this.selectedWorm] || WORMS[0]).id);
    const ok = this.knifeMode || gear >= (m.minGear || 0);
    const gearRow = this.knifeMode
      ? `战备 <b class="gear-ok">◇0</b> · <b class="gear-ok">跑刀无视准入</b> · 仅一把蛆刀 · 带出物资价值 <b class="gear-ok">+25%</b>`
      : `战备 <b class="${ok ? 'gear-ok' : 'gear-warn'}">◇${fmt(m.minGear || 0)}</b> · 当前出战干员 <b class="${ok ? 'gear-ok' : 'gear-warn'}">◇${fmt(gear)}</b>${ok ? '' : '<span class="gear-warn">（不足，去军械处强化装备，或切跑刀）</span>'}`;
    box.innerHTML = `
      <div class="brief-row"><span class="brief-k">简报</span><span class="brief-v">${m.brief}</span></div>
      <div class="brief-row"><span class="brief-k">准入</span><span class="brief-v">${gearRow}</span></div>
      <div class="brief-row"><span class="brief-k">威胁组成</span><span class="brief-v">
        <div class="threat-list">${bars}${m.boss ? '<div class="threat-row boss"><span class="tn">巢母 · BOSS</span><i class="tb"><b style="width:100%"></b></i><em>×1</em></div>' : ''}</div>
      </span></div>
      <div class="brief-row"><span class="brief-k">撤离</span><span class="brief-v">${m.extractPts} 个撤离点 · 时限 ${fmtTime(m.time)} · 物资密度 ×${m.lootDensity}</span></div>
      <div class="brief-row"><span class="brief-k">情报</span><span class="brief-v"><ul class="tip-list">${tips}</ul></span></div>`;
    // 难度按钮（只作用于难度行）
    $$('#difficulty-row .diff-btn').forEach(b => b.classList.toggle('active', +b.dataset.diff === this.selectedDiff));
  },

  renderPrep(save) {
    const box = $('#loadout-list');
    box.innerHTML = '';
    const worm = WORMS[this.selectedWorm];
    const knife = this.knifeMode;
    const wid = knife ? 'knife' : (save.loadout.weapons[worm.id] || worm.weapon);
    const wpn = WEAPONS[wid];
    const eliteA = save.loadout.eliteArmor || 0, eliteH = save.loadout.eliteHelmet || 0;
    const armorRows = (eliteA || eliteH) ? [
      ...(eliteA ? [{ ico: '🛡', nm: '七级甲 · 母巢外壳', qty: '耐久 ' + eliteA }] : []),
      ...(eliteH ? [{ ico: '⛑', nm: '七级头 · 巢母颅骨', qty: '耐久 ' + eliteH }] : [])
    ] : [{
      ico: '🛡', nm: '甲壳护甲 · ' + ((save.loadout.armorTier && save.loadout.armorTier[worm.id]) || 1) + ' 型',
      qty: '甲 ' + (worm.armor + ((save.loadout.bonusArmor && save.loadout.bonusArmor[worm.id]) || 0))
    }];
    const rows = knife ? [
      { ico: '▮', nm: '蛆刀「最后一口」', qty: '近战' },
      { ico: '🛡', nm: '无护甲（跑刀）', qty: '甲 0' },
      { ico: '▣', nm: '战备值', qty: '◇0' },
      { ico: '◈', nm: '安全箱（死亡保护）', qty: '3 格' },
      { ico: '✚', nm: '无消耗品', qty: '× 0' },
      { ico: '✹', nm: '无手雷', qty: '× 0' },
      { ico: '◌', nm: '无烟雾', qty: '× 0' }
    ] : [
      { ico: '▮', nm: wpn.name, qty: wpn.short },
      ...(window.ModSystem && ModSystem.count(save, wid) ? [{
        ico: '✦', nm: '改装件 · ' + MOD_SLOTS.map(s => (ModSystem.installed(save, wid, s.id) || {}).name).filter(Boolean).join(' / ').slice(0, 40),
        qty: '◇' + fmtMoney(ModSystem.value(save, wid))
      }] : []),
      { ico: '▮', nm: '额外备弹（交易行）', qty: '× ' + (save.ammo || 0) + ' 发' },
      ...armorRows,
      { ico: '▣', nm: '战备值（武器 + 护甲 + 配件）', qty: '◇' + fmt(this.gearScore(save, worm.id)) },
      { ico: '◈', nm: '安全箱（死亡保护）', qty: '3 格' },
      { ico: '✚', nm: '战地医疗包', qty: '× ' + (save.consumables.medkit || 0) },
      { ico: '✹', nm: '浓缩手雷', qty: '× ' + (save.consumables.grenade || 0) },
      { ico: '◌', nm: '菌孢烟雾弹', qty: '× ' + (save.consumables.smoke || 0) }
    ];
    for (const r of rows) {
      const d = el('div', 'lo-item');
      d.innerHTML = `<span class="lo-ico">${r.ico}</span><span class="lo-name">${r.nm}</span><span class="lo-qty">${r.qty}</span>`;
      box.appendChild(d);
    }
    // 仓库
    const stash = save.stash || [];
    const cap = save.stashCap || 40;
    const total = stash.reduce((a, b) => a + (b.value || (ITEMS_BY_ID[b.id] && ITEMS_BY_ID[b.id].value) || 0), 0);
    const sb = $('#stash-list');
    sb.innerHTML = '';
    if (!stash.length) {
      sb.innerHTML = '<div class="stash-empty">仓库空着。<br>带出的物资会自动入库，回来在这儿出售换虫币。</div>';
    } else {
      const sorted = stash.slice().sort((a, b) => b.value - a.value);
      sorted.slice(0, 8).forEach(it => {
        const def = ITEMS_BY_ID[it.id];
        if (!def) return;
        const row = el('div', 'stash-row');
        row.innerHTML = `<span class="dot" style="background:${RARITY[def.rarity].color};box-shadow:0 0 6px ${RARITY[def.rarity].color}"></span>
          <span class="nm">${def.name}</span><span class="vl">◇${fmt(it.value)}</span>`;
        sb.appendChild(row);
      });
      if (sorted.length > 8) sb.appendChild(el('div', 'stash-more', '还有 ' + (sorted.length - 8) + ' 件…'));
    }
    const summary = el('div', 'stash-summary');
    summary.innerHTML = `<span>仓库 <b>${stash.length}</b> / ${cap} 格</span><span>估值 <b>◇${fmtMoney(total)}</b></span>`;
    sb.appendChild(summary);
    const manage = el('button', 'btn btn-primary stash-manage', '管理仓库 / 出售');
    manage.onclick = () => UI.openStash(save);
    sb.appendChild(manage);
  },

  /* ---------- 仓库 ---------- */
  openStash(save) {
    this._sellAllArmed = false;
    const body = $('#modal-body');
    const render = () => {
      const items = (save.stash || []).slice().sort((a, b) => b.value - a.value);
      const total = items.reduce((s, i) => s + i.value, 0);
      const cap = save.stashCap || 40;
      let html = `<div class="stash-hd">
        <div>仓库 <b>${items.length}</b> / ${cap} 格</div>
        <div>总估值 <b>◇${fmtMoney(total)}</b></div>
      </div>`;
      if (!items.length) {
        html += '<div class="stash-empty big">仓库是空的。<br>带物资成功撤离（或安全箱保住）后会自动入库。</div>';
      } else {
        html += '<div class="stash-grid">';
        items.forEach(it => {
          const def = ITEMS_BY_ID[it.id] || { name: '未知物资', rarity: 0 };
          html += `<div class="stash-item">
            <span class="si-r" style="color:${RARITY[def.rarity].color}">${RARITY[def.rarity].name}</span>
            <span class="si-n">${def.name}</span>
            <span class="si-v">◇${fmt(it.value)}</span>
            <button class="btn btn-ghost si-sell">出售</button>
          </div>`;
        });
        html += '</div>';
      }
      if (items.length >= cap) {
        html += `<div class="stash-warn">仓库已满：再带出的物资会直接折现。可去军械处买「仓库扩容」。</div>`;
      }
      html += `<div class="stash-actions">
        <button class="btn btn-primary" id="stash-sell-all" ${items.length ? '' : 'disabled'}>${this._sellAllArmed ? '再点一次确认出售全部' : '全部出售 ◇' + fmtMoney(total)}</button>
        <button class="btn btn-ghost" id="stash-close">关闭</button>
      </div>`;
      body.innerHTML = html;

      $$('.si-sell').forEach((b, idx) => {
        b.onclick = () => {
          const item = items[idx];
          if (!item) return;
          this._sellAllArmed = false;
          const pos = save.stash.indexOf(item);
          if (pos < 0) return;
          save.stash.splice(pos, 1);
          const got = Game.addCredits(item.value);
          save.stats.earned += got;
          Game.persist();
          Audio2.play('rare');
          this.renderHangar(save);
          render();
        };
      });
      const all = $('#stash-sell-all');
      if (all) all.onclick = () => {
        if (!items.length) return;
        if (!this._sellAllArmed) { this._sellAllArmed = true; render(); return; }
        const sum = save.stash.reduce((s, i) => s + i.value, 0);
        const got = Game.addCredits(sum);
        save.stats.earned += got;
        save.stash = [];
        this._sellAllArmed = false;
        Game.persist();
        Audio2.play('rare');
        this.renderHangar(save);
        render();
      };
      const close = $('#stash-close');
      if (close) close.onclick = () => this.hideModal();
    };
    render();
    $('#modal-title').textContent = '仓库 · 战利品';
    this.showModal();
  },

  /* ---------- 交易行 ---------- */
  marketDay() {
    const d = new Date();
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  },
  mkHash(s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0) / 4294967296;
  },
  ensureMarket(save) {
    const day = this.marketDay();
    if (!save.market || save.market.day !== day) {
      save.market = { day, seed: 1, bought: {} };
      Game.persist();
    }
    if (!save.market.bought) save.market.bought = {};
  },
  mkKey(save) { return save.market.day + ':' + save.market.seed; },
  mkMul(save, id, salt, lo, hi) {
    return lo + this.mkHash(this.mkKey(save) + '|' + salt + '|' + id) * (hi - lo);
  },
  mkPrice(base, save, id, salt, lo, hi) {
    return Math.max(1, Math.round(base * this.mkMul(save, id, salt, lo, hi) / 5) * 5);
  },
  mkTrend(mul) {
    if (mul > 1.08) return '<b class="mk-up">▲</b>';
    if (mul < .95) return '<b class="mk-down">▼</b>';
    return '<b class="mk-flat">–</b>';
  },
  mkStock(save, id, max) {
    return 1 + Math.floor(this.mkHash(this.mkKey(save) + '|stock|' + id) * max);
  },
  mkLeft(save, id, max) {
    return Math.max(0, this.mkStock(save, id, max) - (save.market.bought[id] || 0));
  },
  mkSellPrice(save, item) {
    return Math.max(1, Math.round((item.value || 0) * this.mkMul(save, item.id, 'sell', .85, 1.15) / 5) * 5);
  },
  marketLoot(save) {
    const pool = ITEMS.filter(i => i.rarity >= 1).slice().sort((a, b) => a.id.localeCompare(b.id));
    if (!pool.length) return [];
    const start = (save.market.seed - 1) % pool.length;
    return Array.from({ length: Math.min(6, pool.length) }, (_, i) => pool[(start + i) % pool.length]);
  },

  marketBuy(save, kind, id) {
    const worm = WORMS[this.selectedWorm] || WORMS[0];
    const left = (max) => this.mkLeft(save, id, max);
    const take = () => { save.market.bought[id] = (save.market.bought[id] || 0) + 1; };
    if (kind === 'weapon') {
      const w = WEAPONS[id];
      if (!w) return '未知武器';
      if (save.ownedWeapons.includes(id)) return '这把枪已经在你库里了';
      const price = this.mkPrice(w.price, save, id, 'buy', .9, 1.15);
      if (left(2) <= 0) return '本轮已经售罄，等刷新';
      if (save.credits < price) return '虫币不足';
      save.credits -= price;
      save.ownedWeapons.push(id);
      save.loadout.weapons[worm.id] = id;
      take();
      Game.persist(); Audio2.play('rare');
      this.renderHangar(save);
      return `已买下 ${w.name}，并装备给『${worm.name}』`;
    }
    if (kind === 'armor') {
      const g = SHOP_ITEMS.find(x => x.id === id);
      if (!g) return '未知护甲';
      if ((save.loadout.eliteArmor || 0) > 0) return '已经装备七级甲，不需要再买护甲';
      const tier = id === 'armor3' ? 3 : 2;
      const cur = save.loadout.armorTier[worm.id] || 1;
      if (cur >= tier) return '已经装备同级或更高的护甲';
      const price = this.mkPrice(g.price, save, id, 'buy', .9, 1.15);
      if (left(2) <= 0) return '本轮已经售罄，等刷新';
      if (save.credits < price) return '虫币不足';
      save.credits -= price;
      save.loadout.armorTier[worm.id] = tier;
      save.loadout.bonusArmor[worm.id] = g.effect.armor;
      take();
      Game.persist(); Audio2.play('rare');
      this.renderHangar(save);
      return `『${worm.name}』换上了 ${g.name}`;
    }
    if (kind === 'ammo') {
      const a = MARKET_AMMO.find(x => x.id === id);
      if (!a) return '未知弹药';
      if ((save.ammo || 0) + a.rounds > 600) return '额外弹药上限 600 发';
      const price = this.mkPrice(a.price, save, id, 'buy', .85, 1.15);
      if (left(6) <= 0) return '本轮已经售罄，等刷新';
      if (save.credits < price) return '虫币不足';
      save.credits -= price;
      save.ammo = (save.ammo || 0) + a.rounds;
      take();
      Game.persist(); Audio2.play('rare');
      this.renderHangar(save);
      return `弹药 +${a.rounds} 发（当前 ${save.ammo} / 600）`;
    }
    if (kind === 'consumable') {
      const g = SHOP_ITEMS.find(x => x.id === id);
      const key = g && g.effect && g.effect.consumable;
      const cap = { medkit: 3, grenade: 6, smoke: 3 }[key];
      if (!key || !cap) return '未知消耗品';
      if ((save.consumables[key] || 0) >= cap) return '这类消耗品已经带满了';
      const price = this.mkPrice(g.price, save, id, 'buy', .85, 1.15);
      if (left(5) <= 0) return '本轮已经售罄，等刷新';
      if (save.credits < price) return '虫币不足';
      save.credits -= price;
      save.consumables[key] = (save.consumables[key] || 0) + 1;
      take();
      Game.persist(); Audio2.play('rare');
      this.renderHangar(save);
      return `${g.name} +1（${save.consumables[key]} / ${cap}）`;
    }
    if (kind === 'loot') {
      const base = ITEMS.find(x => x.id === id);
      if (!base) return '未知物资';
      if ((save.stash || []).length >= (save.stashCap || 40)) return '仓库已满，先卖点东西';
      const price = this.mkPrice(base.value, save, id, 'buy', 1.0, 1.3);
      if (left(4) <= 0) return '本轮已经售罄，等刷新';
      if (save.credits < price) return '虫币不足';
      save.credits -= price;
      save.stash.push({ id: base.id, value: base.value });
      take();
      Game.persist(); Audio2.play('rare');
      this.renderHangar(save);
      return `${base.name} 已存入仓库（估值 ◇${fmt(base.value)}）`;
    }
    return '未知操作';
  },

  openMarket(save) {
    this.ensureMarket(save);
    if (!this._mkTab) this._mkTab = 'weapon';
    this._mkMsg = '';
    this._mkSellAll = false;
    const body = $('#modal-body');
    const render = () => {
      const worm = WORMS[this.selectedWorm] || WORMS[0];
      let sellItems = [];
      const tabs = [
        ['weapon', '枪械'], ['armor', '护甲'], ['ammo', '弹药'],
        ['consumable', '消耗品'], ['loot', '变卖物'], ['sell', '出售']
      ];
      let html = `<div class="mk-head">
        <div class="mk-balance" title="精确：◇${fmt(save.credits)} · 点击切换精确 / 缩写">虫币 <b>◇${this.creditText(save.credits)}</b></div>
        <div class="mk-day">行情 #${save.market.seed} · 每日 0 点换价 · 库存有限</div>
        <button class="btn btn-ghost" id="mk-refresh" ${save.credits >= 300 ? '' : 'disabled'}>刷新行情 ◇300</button>
      </div>`;
      html += '<div class="shop-tabs">' + tabs.map(([id, n]) =>
        `<button class="shop-tab mk-tab${this._mkTab === id ? ' active' : ''}" data-tab="${id}">${n}</button>`).join('') + '</div>';
      if (this._mkMsg) html += `<div class="mk-msg">${this._mkMsg}</div>`;
      html += '<div class="shop-grid mk-grid">';

      const card = (title, sub, desc, base, salt, maxStock, kind, id, disabled, label, extra) => {        const price = this.mkPrice(base, save, id, salt, kind === 'loot' ? 1.0 : (kind === 'ammo' || kind === 'consumable' ? .85 : .9), kind === 'loot' ? 1.3 : (kind === 'ammo' || kind === 'consumable' ? 1.15 : 1.15));
        const mul = this.mkMul(save, id, salt, kind === 'loot' ? 1.0 : .85, 1.3);
        const left = this.mkLeft(save, id, maxStock);
        const off = disabled || left <= 0 || save.credits < price;
        const lab = disabled ? label : left <= 0 ? '售罄' : save.credits < price ? '虫币不足' : '购买';
        html += `<div class="shop-item mk-card">
          <div class="shop-item-name">${title}<small>${sub}</small></div>
          <div class="shop-item-desc">${desc}${extra || ''}</div>
          <div class="mk-foot">
            <span class="mk-price">◇${fmtMoney(price)} ${this.mkTrend(mul)}</span>
            <span class="mk-stock">库存 ${left}</span>
            <button class="btn btn-primary mk-buy" data-kind="${kind}" data-id="${id}" ${off ? 'disabled' : ''}>${lab}</button>
          </div>
        </div>`;
      };

      if (this._mkTab === 'weapon') {
        for (const id in WEAPONS) {
          const w = WEAPONS[id];
          if (w.hidden) continue;
          const owned = save.ownedWeapons.includes(id);
          card(w.name, w.short, w.desc, w.price, 'buy', 2, 'weapon', id, owned, '已拥有');
        }
      } else if (this._mkTab === 'armor') {
        for (const g of SHOP_ITEMS.filter(x => x.id === 'armor2' || x.id === 'armor3')) {
          const tier = g.id === 'armor3' ? 3 : 2;
          const cur = save.loadout.armorTier[worm.id] || 1;
          const elite = (save.loadout.eliteArmor || 0) > 0;
          card(g.name, '甲 +' + g.effect.armor, g.desc, g.price, 'buy', 2, 'armor', g.id, cur >= tier || elite, elite ? '七级甲已装备' : '已装备');
        }
      } else if (this._mkTab === 'ammo') {
        for (const a of MARKET_AMMO) {
          const full = (save.ammo || 0) + a.rounds > 600;
          card(a.name, a.rounds + ' 发', a.desc, a.price, 'buy', 6, 'ammo', a.id, full, '已达上限',
            `<br><span class="mk-sub">当前额外备弹 ${save.ammo || 0} / 600 发</span>`);
        }
      } else if (this._mkTab === 'consumable') {
        const caps = { medkit: 3, grenade: 6, smoke: 3 };
        for (const g of SHOP_ITEMS.filter(x => x.cat === 'consumable' && caps[x.effect && x.effect.consumable])) {
          const key = g.effect.consumable;
          const cur = save.consumables[key] || 0;
          card(g.name, '持有 ' + cur + ' / ' + caps[key], g.desc, g.price, 'buy', 5, 'consumable', g.id, cur >= caps[key], '已带满');
        }
      } else if (this._mkTab === 'loot') {
        for (const it of this.marketLoot(save)) {
          const r = RARITY[it.rarity];
          card(it.name, r.name + ' · 变卖物', it.desc, it.value, 'buy', 4, 'loot', it.id, false, '购买',
            `<br><span class="mk-sub">买下后存入仓库，可等行情再卖</span>`);
        }
      } else {
        const items = (save.stash || []).slice().sort((a, b) => this.mkSellPrice(save, b) - this.mkSellPrice(save, a));
        sellItems = items;
        if (!items.length) {
          html += '<div class="stash-empty big">仓库里没有可卖的东西。<br>先带点物资回来，或者等行情好的时候。</div>';
        } else {
          html += '<div class="mk-sell-list">';
          items.forEach((it, idx) => {
            const def = ITEMS_BY_ID[it.id] || { name: '未知物资', rarity: 0 };
            const price = this.mkSellPrice(save, it);
            html += `<div class="mk-sell-row">
              <span class="r" style="color:${RARITY[def.rarity].color}">${RARITY[def.rarity].name}</span>
              <span class="nm">${def.name}</span>
              <span class="mk-price">◇${fmtMoney(price)}</span>
              <button class="btn btn-ghost mk-sell" data-idx="${idx}">出售</button>
            </div>`;
          });
          html += '</div>';
          const total = items.reduce((s, it) => s + this.mkSellPrice(save, it), 0);
          html += `<div class="mk-actions"><button class="btn btn-primary" id="mk-sell-all">${this._mkSellAll ? '再点一次确认全部出售' : '全部按行情出售 ◇' + fmtMoney(total)}</button></div>`;
        }
      }
      html += '</div>';
      body.innerHTML = html;

      $$('.mk-tab').forEach(b => b.onclick = () => { this._mkTab = b.dataset.tab; this._mkMsg = ''; this._mkSellAll = false; render(); });
      const rf = $('#mk-refresh');
      if (rf) rf.onclick = () => {
        if (save.credits < 300) return;
        save.credits -= 300;
        save.market.seed++;
        save.market.bought = {};
        this._mkSellAll = false;
        this._mkMsg = '行情已刷新，库存重新上架。';
        Game.persist(); Audio2.play('ui_big');
        this.renderHangar(save);
        render();
      };
      $$('.mk-buy').forEach(b => b.onclick = () => {
        this._mkMsg = this.marketBuy(save, b.dataset.kind, b.dataset.id);
        render();
      });
      const bal = document.querySelector('.mk-balance');
      if (bal) bal.onclick = () => {
        this.exactCredits = !this.exactCredits;
        Audio2.play('ui');
        this.renderHangar(save);
        render();
      };
      $$('.mk-sell').forEach((b, idx) => b.onclick = () => {
        const item = sellItems[idx];
        if (!item) return;
        const price = this.mkSellPrice(save, item);
        const pos = save.stash.indexOf(item);
        if (pos < 0) return;
        save.stash.splice(pos, 1);
        const got = Game.addCredits(price);
        save.stats.earned += got;
        this._mkMsg = `已按行情出售，+◇${fmtMoney(got)}`;
        this._mkSellAll = false;
        Game.persist(); Audio2.play('rare');
        this.renderHangar(save);
        render();
      });
      const all = $('#mk-sell-all');
      if (all) all.onclick = () => {
        if (!sellItems.length) return;
        if (!this._mkSellAll) { this._mkSellAll = true; render(); return; }
        const sum = sellItems.reduce((s, it) => s + this.mkSellPrice(save, it), 0);
        const got = Game.addCredits(sum);
        save.stats.earned += got;
        save.stash = [];
        this._mkSellAll = false;
        this._mkMsg = `清空仓库，+◇${fmtMoney(sum)}`;
        Game.persist(); Audio2.play('rare');
        this.renderHangar(save);
        render();
      };
    };
    render();
    $('#modal-title').textContent = '交易行 · 黑市菌毯';
    this.showModal();
  },

  /* ---------- 兑换码 ---------- */
  codeHash(s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(16);
  },

  redeem(save, raw) {
    const code = (raw || '').trim().toLowerCase();
    if (!code) return { ok: false, msg: '请输入兑换码' };
    if (code === '11key') {
      if (window.Auth) {
        Auth.openAdmin((raw || '').trim());
        this.hideModal();
      }
      return { ok: true, rewards: ['管理员模式已打开'] };
    }
    const hash = this.codeHash(code);
    const def = REDEEM_CODES[hash];
    if (!def) return { ok: false, msg: '兑换码无效' };
    save.redeemed = save.redeemed || [];
    if (save.redeemed.includes(hash)) return { ok: false, msg: '这个兑换码已经用过了' };
    const creditOnly = def.kind === 'amount' || def.kind === 'mega' || def.kind === 'million';
    if (creditOnly && save.credits >= BAL.CREDIT_CAP) {
      return { ok: false, msg: '虫币已达上限（' + this.capLabel() + '），先花一点再兑换' };
    }

    save.redeemed.push(hash);
    const rewards = [];
    const grant = (amount) => {
      const got = Game.addCredits(amount);
      return got < amount
        ? `虫币 ◇${fmtMoney(amount)}（上限 ${this.capLabel()}，实收 ◇${fmtMoney(got)}）`
        : `虫币 ◇${fmtMoney(amount)}`;
    };
    if (def.kind === 'amount') {
      rewards.push(grant(def.amount));
      Game.persist();
      Audio2.play('rare');
      this.renderHangar(save);
      return { ok: true, rewards };
    }
    if (def.kind === 'million' || def.kind === 'mega') {
      // 只发虫币：百万码面额 ×100；999M 码直接 9.99 亿
      const amount = def.kind === 'mega' ? 999000000 : 1000000 * REDEEM_CREDIT_MUL;
      rewards.push(grant(amount));
      Game.persist();
      Audio2.play('rare');
      this.renderHangar(save);
      return { ok: true, rewards };
    }

    rewards.push(grant(99999 * REDEEM_CREDIT_MUL));

    save.loadout.eliteArmor = 1150;
    save.loadout.eliteHelmet = 750;
    rewards.push('七级甲 · 耐久 1150');
    rewards.push('七级头 · 耐久 750');

    save.stashCap = Math.max(save.stashCap || 40, 99);
    rewards.push('超级背包 · 仓库 99 格');

    const pool = Object.keys(WEAPONS).filter(id => !WEAPONS[id].hidden && !save.ownedWeapons.includes(id));
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const got = pool.slice(0, 5);
    for (const id of got) save.ownedWeapons.push(id);
    if (got.length) {
      rewards.push('随机枪械 ×' + got.length + '：' + got.map(id => WEAPONS[id].name).join('、'));
    } else {
      const fallback = 5000 * REDEEM_CREDIT_MUL;
      rewards.push('枪械已全收集，折算 ' + grant(fallback));
    }

    Game.persist();
    Audio2.play('rare');
    this.renderHangar(save);
    return { ok: true, rewards };
  },

  openRedeem(save) {
    const body = $('#modal-body');
    body.innerHTML = `
      <div class="redeem">
        <p class="redeem-lead">输入兑换码领取补给。每个码每份存档限用一次。</p>
        <div class="redeem-row">
          <input id="redeem-input" class="redeem-input" maxlength="40" placeholder="输入兑换码"
                 autocomplete="off" spellcheck="false">
          <button id="redeem-btn" class="btn btn-primary">兑换</button>
        </div>
        <div id="redeem-result" class="redeem-result"></div>
        <p class="redeem-note">兑换码由活动 / 发放渠道提供，游戏内不展示。</p>
      </div>`;
    $('#modal-title').textContent = '兑换码';
    this.showModal();

    const input = $('#redeem-input');
    const box = $('#redeem-result');
    if (input) setTimeout(() => input.focus(), 30);
    const doRedeem = () => {
      const r = this.redeem(save, input.value);
      if (r.ok) {
        box.className = 'redeem-result ok';
        box.innerHTML = '<div class="redeem-ok">兑换成功</div><ul>' +
          r.rewards.map(x => `<li>${x}</li>`).join('') + '</ul>';
        input.value = '';
      } else {
        box.className = 'redeem-result bad';
        box.textContent = r.msg;
      }
    };
    $('#redeem-btn').onclick = doRedeem;
    input.onkeydown = (e) => {
      if (e.key === 'Enter') { e.preventDefault(); doRedeem(); }
    };
  },

  updateDeployBar(save) {
    const m = MAPS[this.selectedMap];
    const d = DIFFICULTIES[this.selectedDiff];
    setText('#deploy-map-name', m.name);
    const op = WORMS[this.selectedWorm] || WORMS[0];
    const opDown = save.worms[op.id].downed;
    const aliveN = WORMS.filter(x => !save.worms[x.id].downed).length;
    const gear = this.gearScore(save, op.id); // 跑刀模式为 0
    const gearOk = this.knifeMode || gear >= (m.minGear || 0);
    if (this.knifeMode) {
      $('#deploy-meta').innerHTML =
        `跑刀模式 · 出战 <b style="color:${op.color}">『${op.name}』</b> · ` +
        `战备 <b class="gear-ok">◇0</b> · <b class="gear-ok">无视准入</b> · 仅一把蛆刀 · 物资 <b class="gear-ok">+25%</b>` +
        ` · 可用 ${aliveN}/3` +
        (opDown && aliveN > 0 ? ' · <b style="color:#ff8a7d">该干员在医疗舱，请换一条</b>' : '');
    } else {
      $('#deploy-meta').innerHTML =
        `单人渗透 · 出战 <b style="color:${op.color}">『${op.name}』</b> · ` +
        `战备 <b class="${gearOk ? 'gear-ok' : 'gear-warn'}">◇${fmt(gear)}</b>` +
        `<span style="color:#59615a"> / 准入 </span><b class="${gearOk ? 'gear-ok' : 'gear-warn'}">◇${fmt(m.minGear || 0)}</b>` +
        ` · 可用 ${aliveN}/3 · 预计回收 <b>◇${fmt(Math.round(2800 * m.lootDensity * d.lootMul))}</b>` +
        (gearOk ? '' : ' · <b class="gear-warn">战备不足，可去军械处强化或切跑刀</b>') +
        (opDown && aliveN > 0 ? ' · <b style="color:#ff8a7d">该干员在医疗舱，请换一条</b>' : '');
    }
    $('#btn-deploy').disabled = aliveN === 0 || opDown;
    $('#btn-deploy').classList.toggle('warn', !gearOk);
  },

  /* ---------- 军械处（原军械库，只保留装备强化 / 消耗品；换枪在改枪台） ---------- */
  openShop(save, onBuy) {
    this._shopTab = 'gear';
    const body = $('#modal-body');
    const render = () => {
      const tabs = [['gear', '装备 / 强化'], ['consumable', '消耗品']];
      let html = '<div class="shop-tabs">' + tabs.map(([id, n]) => `<button class="shop-tab${this._shopTab === id ? ' active' : ''}" data-tab="${id}">${n}</button>`).join('') + '</div>';
      html += '<div class="shop-grid">';
      html += `<div class="shop-note">当前装配对象：<b style="color:${WORMS[this.selectedWorm].color}">『${WORMS[this.selectedWorm].name}』</b> · 护甲/生命类强化作用于该干员；仓库扩容为账号通用；消耗品在行动中按 1 / 2 / G 使用<br><span style="color:var(--acid)">换枪、买枪、装配件请去「改枪台」</span></div>`;
      for (const it of SHOP_ITEMS.filter(s => s.cat === this._shopTab)) {
        let price = it.price, note = '', owned = false;
        if ((save.ownedGear || []).includes(it.id)) { owned = true; note = '已获得'; }
        if (it.effect && it.effect.armor && (save.loadout.eliteArmor || 0) > 0) { owned = true; note = '七级甲已装备'; }
        if (it.cat === 'consumable') {
          const own = save.consumables[it.effect.consumable] || 0;
          if (own >= 5) { owned = true; note = '已满'; }
          else note = '持有 ×' + own;
        }
        html += `<div class="shop-item${owned ? ' owned' : ''}">
          <div class="shop-item-name">${it.ico} ${it.name}<small>${note}</small></div>
          <div class="shop-item-desc">${it.desc}${it.effect && it.effect.stashCap ? `<br><span style="color:#8fb2ff">当前容量 ${save.stashCap || 40} 格</span>` : ''}</div>
          <div class="shop-buy">
            <span class="shop-price">${owned ? '—' : '◇ ' + fmtMoney(price)}</span>
            <button class="btn btn-primary shop-act" data-act="buy" data-id="${it.id}" ${owned ? 'disabled' : ''}>${owned ? '已持有' : '购买'}</button>
          </div></div>`;
      }
      html += '</div>';
      body.innerHTML = html;
      $$('.shop-tab').forEach(t => t.onclick = () => { this._shopTab = t.dataset.tab; render(); Audio2.play('ui'); });
      $$('.shop-act').forEach(b => b.onclick = () => {
        const act = b.dataset.act, id = b.dataset.id;
        if (!act) return;
        if (act === 'buy') { if (buyItem(save, id, onBuy)) render(); }
      });
    };
    render();
    $('#modal-title').textContent = '军械处 · 特勤处物资处';
    this.showModal();

    function buyItem(save, id, onBuy) {
      const it = SHOP_ITEMS.find(s => s.id === id);
      if (!it) return false;
      if (it.effect && it.effect.armor && (save.loadout.eliteArmor || 0) > 0) {
        UI.toastModal('已经够硬了', '七级甲已经穿在身上，再买普通护甲没有意义。');
        return false;
      }
      if (save.credits < it.price) { UI.toastModal('虫币不足', `需要 ◇${fmt(it.price)}，当前 ◇${fmtMoney(save.credits)}。`); return false; }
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
      const worm = WORMS[UI.selectedWorm];
      if (it.effect.armor) {
        const cur = save.loadout.bonusArmor[worm.id] || 0;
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

  /* ---------- 结算 ---------- */
  renderResult(data) {
    const card = $('.result-card');
    const banner = $('#result-banner');
    card.classList.toggle('fail', !data.success);
    banner.textContent = data.success ? '撤离成功' : (data.reason === 'timeout' ? '行动超时' : '渗透失败');
    $('#result-sub').textContent = data.success ? 'OPERATION COMPLETE · 物资已入库' : (data.reason === 'timeout' ? 'OPERATION TIMEOUT · 物资已遗失' : 'OPERATOR DOWN · 物资已遗失');
    const s = data.stats;
    $('#result-stats').innerHTML = `
      <div class="rs-row"><span>行动区域</span><b>${data.mapName}</b></div>
      <div class="rs-row"><span>威胁等级</span><b>${data.diffName}</b></div>
      <div class="rs-row"><span>行动用时</span><b>${fmtTime(s.duration)}</b></div>
      <div class="rs-row"><span>击杀</span><b>${s.kills}</b></div>
      <div class="rs-row"><span>造成伤害</span><b>${fmt(s.dmg)}</b></div>
      <div class="rs-row"><span>搜刮容器</span><b>${s.containers}</b></div>
      ${data.knife ? '<div class="rs-row"><span>跑刀模式</span><b>战备 0 · 物资 +25%</b></div>' : ''}
      ${data.contract ? `<div class="rs-row ${data.contract.done ? 'good' : ''}"><span>契约 · ${data.contract.name}</span><b>${data.contract.done ? '+ ◇' + fmt(data.contract.got) : '未完成'}</b></div>` : ''}
      <div class="rs-row"><span>${data.success ? '带出物资' : '安全箱带出'}</span><b>◇ ${fmt(s.lootValue)}</b></div>
      <div class="rs-row good"><span>已入库</span><b>◇ ${fmt(s.storedValue || 0)} · ${s.storedCount || 0} 件</b></div>
      ${s.overflow ? `<div class="rs-row"><span>仓库已满 · 自动出售</span><b>◇ ${fmt(s.overflow)}</b></div>` : ''}
      ${data.success ? '' : `<div class="rs-row bad"><span>遗留在战区</span><b>- ◇ ${fmt(s.lost || 0)}</b></div>`}
      <div class="rs-row hl"><span>本次入账</span><b>+ ◇ ${fmtMoney(s.earned)}</b></div>
      <div class="rs-row"><span>仓库现况</span><b>${s.stashCount || 0} / ${s.stashCap || 40} 格</b></div>
      <div class="rs-row"><span>剩余虫币</span><b>◇ ${fmtMoney(s.credits)}</b></div>`;
    const list = $('#result-loot-list');
    list.innerHTML = '';
    const head = document.querySelector('.rl-head');
    if (head) head.innerHTML = `${data.success ? '战利品清单' : '安全箱清单'} <span id="rl-total"></span>`;
    if (!data.loot.length) list.innerHTML = data.success
      ? '<div class="stash-empty" style="padding:4px">什么都没带回来。<br>至少人还在。</div>'
      : '<div class="stash-empty" style="padding:4px">什么都没带回来。<br>人也没回来。</div>';
    data.loot.forEach(it => {
      const def = ITEMS_BY_ID[it.id] || { name: it.name || '未知物资', rarity: 0, value: it.value || 0 };
      const row = el('div', 'rl-row');
      row.innerHTML = `<span><span class="r" style="color:${RARITY[def.rarity].color}">${RARITY[def.rarity].name}</span>${def.name}</span><span class="v">◇${fmt(it.value || def.value)}</span>`;
      list.appendChild(row);
    });
    $('#rl-total').textContent = '◇ ' + fmt(s.lootValue);
    // 小队状态
    const oldSq = $('.result-squad');
    if (oldSq) oldSq.remove();
    if (data.squad) {
      const sq = data.squad.map(m => `<span class="sq-chip${m.alive ? '' : ' dead'}" style="--c:${m.color}">
        <i class="sq-dot"></i>${m.name}<em>${m.alive ? '存活' : '阵亡'} · ${m.kills}杀</em></span>`).join('');
      const wrap = el('div', 'result-squad', sq);
      $('#result-flavor').parentNode.insertBefore(wrap, $('#result-flavor'));
    }
    const flavor = data.success
      ? pick(LINES.extract_ok) + ' 物资已进仓库，回大厅点「仓库」出售换虫币。'
      : (data.reason === 'timeout' ? '时限到了，你留在原地。腐殖层不埋葬尸体，它消化。' : pick(LINES.death) + ' 白蛆会来处理剩下的部分。')
        + (data.safeKept ? ` 安全箱保住了 ${data.safeKept} 件物资，已放进仓库。` : ' 安全箱被撬开了，什么都没剩。');
    $('#result-flavor').textContent = flavor;
    const note = $('#result-medbay');
    if (note) note.remove();
    if (data.medbay) {
      const n = el('div', 'result-medbay', '✚ 医疗舱：' + data.medbay);
      $('#result-flavor').parentNode.insertBefore(n, $('#result-flavor').nextSibling);
    }
  },

  /* ---------- HUD ---------- */
  initHud(g) {
    setText('#hud-map', g.mapCfg.short);
    setText('#hud-diff', DIFFICULTIES[g.diffIdx].name);
    setText('#hud-mode', g.knife ? ' · 跑刀' : '');
    this.applyKeyHints(Game.save);
    setText('#hud-objective', g.knife
      ? '跑刀：只带蛆刀，搜刮后撤离。'
      : (g.mapCfg.boss ? '搜刮物资，或击杀巢母，撤离。' : '搜刮物资，撤离。'));
    $('#hud-timer').className = 'hud-timer';
    // 单人渗透：隐藏小队条
    const strip = $('#hud-squad');
    if (strip) strip.innerHTML = '';
    this._hudCache = {};
  },

  updateHud(g) {
    const w = g.active;
    if (!w) return;
    // 准星每帧跟随
    const ch = $('#crosshair');
    ch.style.left = g.mouseScreen.x + 'px';
    ch.style.top = g.mouseScreen.y + 'px';
    ch.classList.toggle('hit', g.hitMarkerT > 0);
    // 其余 HUD 节流到 ~16Hz
    if (g.time - (this._hudT || 0) < .06) return;
    this._hudT = g.time;
    const C = this._hudCache;
    // 计时
    const tStr = fmtTime(g.timeLeft);
    if (C.t !== tStr) {
      C.t = tStr;
      setText('#hud-timer', tStr);
      $('#hud-timer').classList.toggle('warn', g.timeLeft < 60);
      $('#hud-timer').classList.toggle('crit', g.timeLeft < 20);
    }
    $('#hud-timer-bar').style.width = clamp(g.timeLeft / g.mapCfg.time * 100, 0, 100) + '%';
    // 生命护甲
    const hpPct = clamp(w.hp / w.maxHp * 100, 0, 100);
    $('#hud-hp').style.width = hpPct + '%';
    $('#hud-hp').className = 'hp-fill' + (hpPct < 30 ? ' low' : hpPct < 60 ? ' mid' : '');
    $('#hud-armor').style.width = clamp(w.armor / Math.max(1, w.maxArmor) * 100, 0, 100) + '%';
    setText('#hud-hp-text', Math.ceil(w.hp) + ' / ' + w.maxHp);
    setText('#hud-worm-name', w.def.name + ' · ' + w.def.title);
    // 弹药（跑刀模式 / 切刀时显示 ∞）
    const isKnife = w.weapon.type === 'knife';
    setText('#hud-mag', isKnife ? '∞' : w.mag);
    setText('#hud-reserve', isKnife ? '近战' : w.reserve);
    $('#hud-mag').classList.toggle('empty', !isKnife && w.mag === 0);
    const knifeKey = ((Game.save.keys || {}).knife || 'v').toUpperCase();
    setText('#hud-weapon', isKnife
      ? w.weapon.name + ' · 按 ' + knifeKey + ' 收刀'
      : w.weapon.name + (w.weapon.modded && window.ModSystem && ModSystem.count(g.meta, w.weapon.id) ? ' · 改装' : ''));
    const rh = $('#hud-reload');
    if (isKnife) { rh.textContent = w.knifeMode ? '蛆刀 · 无需换弹' : '近战 · 按 ' + knifeKey + ' 切回枪'; rh.classList.remove('active'); }
    else if (w.reloading) { rh.textContent = '换弹中… ' + w.reloadT.toFixed(1) + 's'; rh.classList.add('active'); }
    else if (w.mag === 0 && w.reserve === 0) { rh.textContent = '弹药耗尽'; rh.classList.add('active'); }
    else { rh.textContent = w.mag <= w.magMax * .25 ? '按 R 换弹' : ''; rh.classList.toggle('active', w.mag <= w.magMax * .25); }
    // 技能
    const ab = $('#hud-ability');
    const cdPct = w.abilityCd / w.def.ability.cd;
    $('#hud-ability-cd').style.transform = 'scaleX(' + clamp(cdPct, 0, 1) + ')';
    $('#hud-ability-name').textContent = (w.abilityCd > 0 ? w.def.ability.cd.toFixed(0) + 's · ' : '') + w.def.ability.name;
    ab.style.borderColor = w.abilityCd > 0 ? '' : w.def.color;
    setText('#hud-grenade-n', g.consumables.grenade || 0);
    // 搜刮价值
    setText('#hud-loot', '◇ ' + fmt(g.lootValue));
    setText('#hud-loot-count', g.lootList.length + ' 件物资 · ' + g.squadWeight.toFixed(1) + ' kg');
    // 小队条
    // 小队条（单人渗透时为隐藏的空条）
    for (const chip of $$('#hud-squad .squad-chip')) {
      const ww = g.worms.find(x => x.id === chip.dataset.wid);
      if (!ww) continue;
      chip.classList.toggle('active', ww === w);
      chip.classList.toggle('downed', !ww.alive);
      const bar = chip.querySelector('.sc-hp i');
      if (bar) {
        bar.style.width = clamp(ww.hp / ww.maxHp * 100, 0, 100) + '%';
        bar.style.background = ww === w ? w.def.color : (ww.hp / ww.maxHp < .3 ? '#ff4a3d' : '#9aa392');
      }
    }
    // 准星
    const chEl = $('#crosshair');
    chEl.classList.toggle('hit', g.hitMarkerT > 0);
    // 撤离
    const z = g.nearestExtract;
    const ex = $('#extract-box');
    if (z) {
      const d = Math.round(dist(w.x, w.y, z.x, z.y) / 10);
      setText('#extract-dist', z.paid && !z.active ? '需支付 ◇' + fmt(z.cost) + ' · ' + d + 'm' : d + 'm · ' + z.label);
      const ready = g.inExtract != null;
      ex.classList.toggle('ready', ready);
      $('#extract-progress').style.width = (z.progress * 100) + '%';
      setText('#extract-hint', ready ? (g.channeling ? '撤离中…保持位置' : '按住 F 开始撤离') : '抵达撤离区后按住 F');
    } else {
      $('#extract-box').classList.remove('ready');
      setText('#extract-dist', '—');
      $('#extract-progress').style.width = '0%';
    }

    // —— 交互提示 ——
    const hint = $('#interact-hint');
    let hintText = null;
    let nearC = null, nearD = 78;
    for (const c of g.containers) {
      if (c.done) continue;
      const d = dist(w.x, w.y, c.x, c.y);
      if (d < nearD) { nearD = d; nearC = c; }
    }
    if (nearC) {
      const def = CONTAINERS.find(x => x.id === nearC.id);
      const cname = def ? def.name : '容器';
      if (nearC.lock) {
        if (nearC.cracking) {
          const pct = Math.min(100, Math.round(nearC.crackT / nearC.crack * 100));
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
      let nearI = null, ndI = 56;
      for (const it of g.groundItems) {
        const d = dist(w.x, w.y, it.x, it.y);
        if (d < ndI) { ndI = d; nearI = it; }
      }
      if (nearI) {
        const idef = ITEMS_BY_ID[nearI.id];
        hintText = '拾取 ' + (idef ? idef.name : '物资') + ' ◇' + fmt(nearI.value);
      }
    }
    hint.classList.toggle('show', !!hintText);
    if (hintText) setText('#interact-text', hintText);

    // —— 撤离大倒计时（跟随角色上方，而不是固定在屏幕中央） ——
    const cu = $('#channel-ui');
    if (g.channeling && z) {
      cu.classList.add('show');
      const rem = Math.max(1, Math.ceil((1 - z.progress) * BAL.CHANNEL_TIME));
      setText('#channel-num', rem);
      $('#cr-fg').style.strokeDashoffset = (1 - z.progress) * 276.5;
      const sp = g.camera.worldToScreen(w.x, w.y - 46);
      cu.style.left = clamp(sp.x, 90, Render.W - 90) + 'px';
      cu.style.top = clamp(sp.y - 90, 120, Render.H - 160) + 'px';
    } else cu.classList.remove('show');

    // —— 行动契约 ——
    if (g.contract) {
      const pr = this.contractProgress(g, g.contract);
      const el2 = $('#hud-contract');
      const txt = `<span class="ct-tag">契约</span>${g.contract.name} · ${g.contract.desc}<span class="ct-prog">${pr.cur}/${pr.max}</span><span class="ct-bonus">◇${fmt(g.contract.bonus)}</span>`;
      if (C.contract !== txt) { C.contract = txt; el2.innerHTML = txt; }
      el2.classList.toggle('done', pr.done);
    }

    // —— 目标统计 ——
    const stat = (g.kills || 0) + ' 击杀 / ' + (g.containersOpened || 0) + ' 容器';
    if (C.stat !== stat) { C.stat = stat; setText('#hud-stat', '· ' + stat); }
  },

  contractProgress(g, c) {
    switch (c.id) {
      case 'epic': return { cur: Math.min(1, g.lootList.filter(i => i.rarity >= 3).length), max: 1, done: g.lootList.some(i => i.rarity === 2) };
      case 'kill': return { cur: Math.min(g.kills, 8), max: 8, done: g.kills >= 8 };
      case 'search': return { cur: Math.min(g.containersOpened, 10), max: 10, done: g.containersOpened >= 10 };
      case 'intact': { const w = g.active; const ok = !!(w && w.alive && w.hp >= w.maxHp * .6); return { cur: ok ? 1 : 0, max: 1, done: ok }; }
      case 'boss': return { cur: g.boss && !g.boss.alive ? 1 : 0, max: 1, done: !!(g.boss && !g.boss.alive) };
      case 'greedy': return { cur: Math.min(g.lootValue, 5000), max: 5000, done: g.lootValue >= 5000 };
    }
    return { cur: 0, max: 1, done: false };
  },

  /* ---------- 消息 ---------- */
  feed(g, text, kind = '') {
    const box = $('#event-feed');
    const d = el('div', 'feed-item ' + kind, esc(text));
    box.appendChild(d);
    while (box.children.length > 6) box.removeChild(box.firstChild);
    setTimeout(() => { d.style.transition = 'opacity .4s,transform .4s'; d.style.opacity = '0'; d.style.transform = 'translateY(-6px)'; setTimeout(() => d.remove(), 450); }, 4200);
  },
  toast(g, text, size = '') {
    const t = $('#center-toast');
    t.textContent = text;
    t.className = 'center-toast show ' + size;
    clearTimeout(this._toastT);
    this._toastT = setTimeout(() => { t.classList.remove('show'); }, 1600);
  },
  subtitle(text, dur = 3800) {
    const s = $('#subtitle');
    s.textContent = text;
    s.classList.add('show');
    clearTimeout(this._subT);
    this._subT = setTimeout(() => s.classList.remove('show'), dur);
  },

  /* ---------- 模型预览 ---------- */
  openModel() {
    const def = WORMS[this.selectedWorm] || WORMS[0];
    const wid = Game.save.loadout.weapons[def.id] || def.weapon;
    const wpn = WEAPONS[wid] || WEAPONS[def.weapon];
    $('#modal-title').textContent = '模型预览';
    $('#modal-body').innerHTML = `
      <div class="model-wrap">
        <canvas id="model-canvas" width="720" height="420"></canvas>
        <div class="model-cap">『${def.name}』 · ${wpn.name}</div>
        <div class="model-note">拖动旋转 · 2.5D 模型</div>
      </div>`;
    this.showModal();
    const cv = $('#model-canvas');
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    let ang = .6, drag = false, lastX = 0, raf = 0;
    const color = def.color, color2 = def.color2, dark = def.colorDark;
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      // 背景网格
      ctx.strokeStyle = 'rgba(255,255,255,.045)';
      for (let x = 0; x < W; x += 30) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      // 地面
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.beginPath(); ctx.ellipse(W / 2, H * .78, 190, 42, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(184,242,74,.18)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(W / 2, H * .78, 190, 42, 0, 0, TAU); ctx.stroke();

      const segs = 10, R = 120;
      // 身体从尾到头
      for (let i = segs; i >= 0; i--) {
        const a = ang - i * .27;
        const x = Math.cos(a), z = Math.sin(a);
        const depth = (z + 1) / 2;
        const scale = .55 + depth * .6;
        const px = W / 2 + x * R * 1.15;
        const py = H * .56 + i * 2.4 - depth * 26;
        const r = 19 * scale;
        ctx.fillStyle = color2;
        ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
        ctx.fillStyle = `rgba(0,0,0,${(1 - depth) * .45})`;
        ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
        // 高光
        ctx.fillStyle = `rgba(255,255,255,${.10 + depth * .18})`;
        ctx.beginPath(); ctx.arc(px - r * .3, py - r * .35, r * .35, 0, TAU); ctx.fill();
      }
      // 头
      const ha = ang, hx0 = Math.cos(ha), hz = Math.sin(ha);
      const hd = (hz + 1) / 2;
      const hx = W / 2 + hx0 * R * 1.15;
      const hy = H * .56 - hd * 26 - 18;
      const hr = 34 * (.6 + hd * .5);
      const g = ctx.createRadialGradient(hx - hr * .35, hy - hr * .4, hr * .15, hx, hy, hr);
      g.addColorStop(0, color); g.addColorStop(.72, color2); g.addColorStop(1, dark);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(hx, hy, hr, 0, TAU); ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.stroke();
      // 眼睛（随旋转偏移）
      const eyeShift = hx0 * 8;
      for (const s of [-1, 1]) {
        ctx.fillStyle = '#f6f9ea';
        ctx.beginPath(); ctx.arc(hx + eyeShift + s * 10, hy - 4 + s * 5, 8, 0, TAU); ctx.fill();
        ctx.fillStyle = '#101208';
        ctx.beginPath(); ctx.arc(hx + eyeShift + 2 + s * 10, hy - 3 + s * 5, 4, 0, TAU); ctx.fill();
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
      this._modelRAF = requestAnimationFrame(draw);
    };
    draw();
    cv.onmousedown = (e) => { drag = true; lastX = e.clientX; };
    window.addEventListener('mouseup', () => { drag = false; }, { once: true });
    cv.onmousemove = (e) => { if (!drag) return; ang += (e.clientX - lastX) * .01; lastX = e.clientX; };
    cv.onmouseleave = () => { drag = false; };
  },

  /* ---------- 新手引导 ---------- */
  tutorialSteps: [
    { sel: '.squad-panel', title: '选出战蛆', text: '点一张卡。只带一条，倒下就进医疗舱。' },
    { sel: '.map-panel', title: '选战区', text: '地图和难度决定敌人与收益。' },
    { sel: '.prep-panel', title: '看战备', text: '战备低于准入不能进；不够就强化或切跑刀。' },
    { sel: '#btn-deploy', title: '出发', text: '点开始行动，再按确认。' }
  ],
  maybeTutorial() {
    if (this._tutActive) return;
    if (Game.state !== 'hangar' || Game.save.tutorialDone) return;
    if ($('#modal').classList.contains('show')) return;
    this.startTutorial();
  },
  startTutorial() {
    this._tutStep = 0;
    this._tutActive = true;
    $('#tutorial').classList.add('show');
    this.renderTutorial();
  },
  renderTutorial() {
    const steps = this.tutorialSteps;
    const i = this._tutStep;
    const st = steps[i];
    setText('#tut-step', (i + 1) + '/' + steps.length);
    setText('#tut-title', st.title);
    setText('#tut-text', st.text);
    $('#tut-next').textContent = i === steps.length - 1 ? '开始' : '下一步';
    $$('.tut-focus').forEach(x => x.classList.remove('tut-focus'));
    const t = document.querySelector(st.sel);
    if (t) t.classList.add('tut-focus');
  },
  nextTutorial() {
    this._tutStep++;
    if (this._tutStep >= this.tutorialSteps.length) this.endTutorial();
    else { this.renderTutorial(); Audio2.play('ui'); }
  },
  endTutorial() {
    this._tutActive = false;
    $('#tutorial').classList.remove('show');
    $$('.tut-focus').forEach(x => x.classList.remove('tut-focus'));
    Game.save.tutorialDone = true;
    Game.persist();
    Audio2.play('ui');
  },

  /* ---------- 弹层 ---------- */
  showModal() { $('#modal').classList.add('show'); },
  showModalHtml(title, html) {
    $('#modal-title').textContent = title;
    $('#modal-body').innerHTML = html;
    this.showModal();
  },
  hideModal() {
    $('#modal').classList.remove('show');
    if (this._modelRAF) { cancelAnimationFrame(this._modelRAF); this._modelRAF = 0; }
    setTimeout(() => this.maybeTutorial(), 300);
  },
  /**
   * 通用提示框。
   * action 可选：{ text, onClick } —— 渲染成一个额外的强调按钮。
   * 用来承载「去找这条视频」之类的跳转入口，跳转必须在点击回调里同步执行。
   */
  toastModal(title, body, action) {
    $('#modal-title').textContent = title;
    const act = action && action.text
      ? `<button class="btn btn-primary" id="modal-action-btn" style="margin-right:8px">${action.text}</button>`
      : '';
    $('#modal-body').innerHTML = `<div style="font-family:var(--font-cn);font-size:13px;line-height:2;color:#a7b09f">${body}</div>
      <div style="text-align:right;margin-top:18px">${act}<button class="btn btn-ghost" onclick="UI.hideModal()">知道了</button></div>`;
    this.showModal();
    if (action && action.text && typeof action.onClick === 'function') {
      const btn = $('#modal-action-btn');
      if (btn) {
        btn.addEventListener('click', () => {
          // 同步调用，保住用户手势
          try { action.onClick(); } catch (e) { }
        });
      }
    }
  },

  showHelp() {
    $('#modal-title').textContent = '操作手册 · 特勤处';
    $('#modal-body').innerHTML = `
      <div class="help-section">
        <h3>设置</h3>
        <div class="help-grid">
          <div><b>音效</b><button class="btn btn-ghost" id="help-mute" type="button">音效 ${Audio2.enabled ? '开' : '关'}</button><p>点击切换全部音效与音乐，也可按 <kbd>M</kbd>。</p></div>
          <div><b>联机</b><button class="btn btn-ghost" id="help-coop" type="button">联机</button><p>创建 / 加入房间，和队友合作行动。</p></div>
          <div><b>换色</b><button class="btn btn-ghost" id="help-theme" type="button">换色</button><p>一键切换下一套背景配色；更多配色见下方「背景颜色」。</p></div>
        </div>
        <h3>行动目标（单人渗透）</h3>
        <p>在大厅选一条蛆 → 进入战区 → 搜刮物资 → 在时限内抵达撤离点并按住 <kbd>F</kbd> 读秒 → 带出的物资折算成虫币。<br>
        没有队友，阵亡即本次行动结束；除安全箱内的物资外全部丢失。</p>
        <div class="help-grid">
          <div><b>WASD</b>移动。Shift 是技能，不是冲刺。</div>
          <div><b>鼠标 / 左键</b>瞄准与射击，右键不使用。</div>
          <div><b>E</b>搜刮容器 / 拾取地面物资 / 拉闸。</div>
          <div><b>F</b>在撤离区按住读秒，离开或被打断都会重置。</div>
          <div><b>R</b>换弹，<b>G</b>投掷手雷，<b>1</b>医疗包，<b>2</b>烟雾。</div>
          <div><b>V</b>切刀 / 收刀：贴脸混战不耗子弹，切回枪时弹匣状态原样保留。</div>
          <div><b>Tab</b>查看物资清单，<b>ESC</b>暂停。</div>
          <div><b>Alt+Enter</b>全屏 / 退出全屏，<b>M</b>静音。</div>
          <div><b>单人</b>：死亡后该蛆进医疗舱，换一条或付费复苏。</div>
        </div>
        <h3>三条蛆（每次只派一条）</h3>
        <ul>
          <li><b>老绿 · 突击手</b>：AR-77 突击步枪。技能「战地急救」回复 38 生命并补甲。最稳的一条，适合正面推进。</li>
          <li><b>小黄 · 侦察兵</b>：S-9 冲锋枪，移速最快、负重最低。技能「疾行」短距加速，适合抢点、绕后、逃跑。</li>
          <li><b>大紫 · 重装兵</b>：SG-12 霰弹枪，血厚甲厚。技能「硬壳」6 秒减伤 55%，适合堵门和拆巢母。</li>
        </ul>
        <h3>开始行动</h3>
        <p>点「开始行动」或按回车会先弹出<b>确认出发</b>：核对地图、干员、模式、战备、额外备弹与消耗品，确认后才进图。
        在确认层里再按一次回车也可以确认；「再想想」或 ESC 取消。</p>
        <h3>战备与准入</h3>
        <p>战备 = 武器 + 护甲 + 战术配件的价值总和，显示在大厅顶栏。每张地图有<b>准入战备</b>，
        不够就无法进场（例如虫巢核心需要 ◇4200）。想进更危险的区域，先去改枪台换更好的武器、或去军械处强化护甲，
        或者换一条战备更高的蛆。</p>
        <h3>跑刀模式</h3>
        <p>在战区面板切到「跑刀」：<b>战备按 0 计</b>，无视所有地图的准入战备；只带一把蛆刀，
        无护甲、无消耗品、不享受已购装备加成，但带出的物资价值 <b>+25%</b>。
        适合没钱的时候翻本，也适合练胆子。</p>
        <h3>搜刮与负重</h3>
        <p>物资分三档稀有度，越稀有越值钱。负重超过上限时移动速度下降。地面上的发光点是散落物资，靠近自动拾取。</p>
        <h3>保险箱与医疗舱</h3>
        <p>保险箱是高价值容器，按 <b>E</b> 开始撬锁，需要保持不动 2.6 秒；撬锁会发出噪音惊动附近敌人，
        走开会中断重来。阵亡时稀有度最高的 3 件物资会进入安全箱保住，其余全部丢失。
        阵亡的蛆需要回大厅花虫币复苏；三条全躺时特勤处会垫付一次医疗费。</p>
        <h3>仓库与出售</h3>
        <p>带出的物资（包括安全箱保住的）会进入仓库，每件占 1 格，初始 40 格。回大厅点顶栏「仓库」或右侧「管理仓库 / 出售」，
        可以单件出售或一键出售换虫币。仓库满了以后再带出的物资会自动折现；军械处有「仓库扩容」。</p>
        <h3>交易行</h3>
        <p>顶栏「交易行」：买枪械、护甲、弹药、消耗品、变卖物；也可以按行情出售仓库物资。
        价格每天 0 点自动换，库存有限；花 ◇300 可手动刷新一轮行情。
        弹药是额外备弹（上限 600 发），部署时一次性带入，撤离或阵亡都不返还。</p>
        <h3>物价</h3>
        <p>装备、消耗品、弹药价格 <b>×100</b>；新档注册 <b>◇99 万</b>，旧档首次启动一次性补 99 万。
        战备值与地图准入不变，物资回收价也保持原样。</p>
        <h3>虫币显示</h3>
        <p>虫币到达 <b>10 万</b> 起用 <b>K</b>（如 100K），<b>100 万</b> 起用 <b>M</b>（如 1.23M），<b>10 亿</b> 起用 <b>B</b>（如 1B）。
        只影响显示，实际数值不变。虫币上限 <b>2.199B</b>（2199M）。</p>
        <h3>兑换码</h3>
        <p>顶栏「兑换码」输入活动发放的兑换码，可领取补给。每个码每份存档限用一次；游戏内不展示可用码。
        虫币奖励以兑换结果为准（补给码 / 百万码按 100 倍发放，999M 特别码直接发放 999M）。</p>
        <h3>快捷键</h3>
        <div class="key-grid">
          ${KEY_ACTIONS.map(a => `<div class="key-row"><span>${a.name}</span><button class="key-btn" data-keybind="${a.id}">${this.keyLabel(Game.save.keys[a.id])}</button></div>`).join('')}
        </div>
        <div id="key-msg" class="key-msg"></div>
        <button class="btn btn-ghost" id="keys-reset">恢复默认</button>
        <h3>背景颜色</h3>
        <p>选一个预设，或者点「自定义」挑任意颜色。设置会写进存档，下次启动仍生效；自定义建议选深色，浅色会降低文字对比度。</p>
        <div class="bg-row">
          ${BG_THEMES.map(t => `<button class="bg-swatch${Game.save.bgTheme === t.id ? ' active' : ''}" data-bg="${t.id}" style="--c:${t.bg}">${t.name}</button>`).join('')}
          <label class="bg-swatch${Game.save.bgTheme === 'custom' ? ' active' : ''}" style="--c:${Game.save.bgColor || '#08090a'}">自定义
            <input type="color" id="bg-custom" value="${Game.save.bgColor || '#08090a'}">
          </label>
          <button class="bg-swatch" id="bg-reset">恢复默认</button>
        </div>
        <h3>存档</h3>
        <p>存档在 exe 旁的 <b>ThreeGrubs-data</b>，已加密（不是明文 JSON）。换目录时整个文件夹拷走。</p>
        <div class="save-actions">
          <button class="btn btn-ghost" id="save-export">导出存档</button>
          <label class="btn btn-ghost" for="save-import-file">导入存档</label>
          <input type="file" id="save-import-file" accept="application/json,.json" style="display:none">
          <button class="btn btn-ghost" id="tut-replay">新手引导</button>
        </div>
      </div>`;
    this.showModal();
    this.applyKeyHints(Game.save);
    const helpMute = $('#help-mute');
    if (helpMute) helpMute.onclick = () => Game.toggleMute();
    const helpCoop = $('#help-coop');
    if (helpCoop) helpCoop.onclick = () => Coop.openPanel();
    const helpTheme = $('#help-theme');
    if (helpTheme) helpTheme.onclick = () => this.cycleBgTheme();
    $$('.key-btn').forEach(btn => btn.onclick = () => {
      const action = btn.dataset.keybind;
      const msg = $('#key-msg');
      if (msg) msg.textContent = '按新键…（ESC 取消）';
      btn.textContent = '按…';
      const handler = (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        window.removeEventListener('keydown', handler, true);
        if (e.key === 'Escape') {
          btn.textContent = this.keyLabel(Game.save.keys[action]);
          if (msg) msg.textContent = '';
          return;
        }
        if (e.key === 'Enter') {
          btn.textContent = this.keyLabel(Game.save.keys[action]);
          if (msg) msg.textContent = 'Enter 用于确认，换一个键。';
          return;
        }
        const k = e.key.toLowerCase();
        const used = KEY_ACTIONS.find(a => a.id !== action && Game.save.keys[a.id] === k);
        if (used) {
          btn.textContent = this.keyLabel(Game.save.keys[action]);
          if (msg) msg.textContent = `「${used.name}」已经用了 ${this.keyLabel(k)}。`;
          return;
        }
        Game.save.keys[action] = k;
        Game.persist();
        btn.textContent = this.keyLabel(k);
        this.applyKeyHints(Game.save);
        if (msg) msg.textContent = '已保存。';
        Audio2.play('ui');
      };
      window.addEventListener('keydown', handler, true);
    });
    const keysReset = $('#keys-reset');
    if (keysReset) keysReset.onclick = () => {
      Game.save.keys = Object.assign({}, SAVE_DEFAULT().keys);
      Game.persist();
      this.applyKeyHints(Game.save);
      Audio2.play('ui');
      this.showHelp();
    };
    $$('.bg-swatch[data-bg]').forEach(b => b.onclick = () => {
      Game.save.bgTheme = b.dataset.bg;
      Game.save.bgColor = null;
      Game.persist();
      this.applyBgTheme(Game.save);
      this.syncBgSwatches();
      Audio2.play('ui');
    });
    const bgc = $('#bg-custom');
    if (bgc) {
      bgc.oninput = () => {
        Game.save.bgTheme = 'custom';
        Game.save.bgColor = bgc.value;
        Game.persist();
        this.applyBgTheme(Game.save);
        const p = bgc.closest('.bg-swatch');
        if (p) p.style.setProperty('--c', bgc.value);
        this.syncBgSwatches();
      };
    }
    const bgReset = $('#bg-reset');
    if (bgReset) bgReset.onclick = () => {
      Game.save.bgTheme = 'default';
      Game.save.bgColor = null;
      Game.persist();
      this.applyBgTheme(Game.save);
      this.syncBgSwatches();
      Audio2.play('ui');
    };
    const ex = $('#save-export');
    if (ex) ex.onclick = () => this.exportSave();
    const tutReplay = $('#tut-replay');
    if (tutReplay) tutReplay.onclick = () => {
      this.hideModal();
      setTimeout(() => this.startTutorial(), 120);
    };
    const im = $('#save-import-file');
    if (im) im.onchange = (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) this.importSave(f);
    };
  },

  exportSave() {
    try {
      const blob = new Blob([JSON.stringify(Game.save, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'three-grubs-save-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      this.toastModal('存档已导出', 'JSON 文件在下载目录。换电脑后在「操作 → 存档」里导入即可。');
    } catch (e) {
      this.toastModal('导出失败', '浏览器阻止了下载：' + e.message);
    }
  },

  importSave(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!data || !data.stats || !data.worms) throw new Error('不是有效的存档文件');
        const def = SAVE_DEFAULT();
        const s = Object.assign(def, data);
        s.stats = Object.assign(def.stats, data.stats || {});
        s.loadout = Object.assign(def.loadout, data.loadout || {});
        s.consumables = Object.assign(def.consumables, data.consumables || {});
        s.worms = Object.assign(def.worms, data.worms || {});
        if (!s.market) s.market = { day: 0, seed: 1, bought: {} };
        if (s.credits > BAL.CREDIT_CAP) s.credits = BAL.CREDIT_CAP;
        Game.save = s;
        Game.persist();
        this.hideModal();
        this.renderHangar(Game.save);
        this.toastModal('存档已导入', `虫币 ◇${fmtMoney(s.credits)} · 行动 ${s.stats.raids} 次 · 仓库 ${(s.stash || []).length} 件。`);
      } catch (e) {
        this.toastModal('导入失败', '文件不是有效的《三条蛆行动》存档：' + e.message);
      }
    };
    reader.onerror = () => this.toastModal('导入失败', '读不了这个文件。');
    reader.readAsText(file);
  },

  showDeath(g) { }
};
