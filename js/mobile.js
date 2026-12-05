/* =========================================================
   mobile.js — 手机端虚拟摇杆 / 触控按钮 / 自定义布局
   ?mobile=1 可强制在桌面预览
   ========================================================= */
'use strict';

const MobileControls = {
  active: false,
  editing: false,
  container: null,
  layout: {},
  autoFire: true,
  fireHeld: false,
  aimActive: false,
  movePointer: null,
  aimPointer: null,
  wasPaused: false,
  _toastT: 0,

  defaults: {
    move: { x: 14, y: 72 },
    aim: { x: 86, y: 72 },
    fire: { x: 74, y: 50 },
    reload: { x: 90, y: 42 },
    knife: { x: 80, y: 38 },
    interact: { x: 90, y: 26 },
    extract: { x: 74, y: 26 },
    grenade: { x: 62, y: 44 },
    ability: { x: 54, y: 32 },
    medkit: { x: 54, y: 50 },
    smoke: { x: 64, y: 32 },
    inventory: { x: 44, y: 62 }
  },
  keyDefaults: {
    reload: 'r', interact: 'e', extract: 'f', grenade: 'g', knife: 'v',
    ability: 'shift', medkit: '1', smoke: '2', inventory: 'tab', pause: 'escape'
  },

  init() {
    const q = new URLSearchParams(location.search).get('mobile');
    const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    const small = Math.min(innerWidth, innerHeight) < 900;
    const touch = navigator.maxTouchPoints > 0;
    const force = q === '1';
    if (q === '0') return;
    if (!force && !((coarse || touch) && small)) return;

    this.active = true;
    document.body.classList.add('mobile-mode');
    this.build();
    this.load();
    this.bind();
    this.loop();
    Input.mouse.x = innerWidth / 2;
    Input.mouse.y = innerHeight / 2 - 120;
    const pauseText = document.querySelector('#raid-paused p');
    if (pauseText) pauseText.textContent = '点「继续行动」返回 · 数据不会保存，直到撤离成功。';
  },

  build() {
    const w = document.createElement('div');
    w.id = 'mobile-controls';
    w.className = 'mobile-controls';
    w.innerHTML = `
      <button class="m-top m-edit" id="m-edit" type="button">改键位</button>
      <button class="m-top m-pause" id="m-pause" type="button">暂停</button>
      <div class="m-hud">
        <div class="m-hud-row">
          <div class="m-hp">
            <span>HP</span>
            <div class="m-bars">
              <i id="m-hp-fill"></i>
              <i id="m-armor-fill" class="armor"></i>
            </div>
            <b id="m-hp-text">—</b>
          </div>
          <div class="m-timer-wrap">
            <div id="m-timer">05:00</div>
            <div class="m-timerbar"><i id="m-timer-fill"></i></div>
          </div>
          <div class="m-ammo" id="m-ammo">— / —</div>
        </div>
        <div class="m-hud-sub">
          <span id="m-map" class="m-map">—</span>
          <span id="m-loot" class="m-loot">◇0</span>
          <span id="m-sync" class="m-sync">游客</span>
        </div>
      </div>
      <div class="m-joy" data-mid="move"><div class="m-knob"></div><span>移动</span></div>
      <div class="m-joy" data-mid="aim"><div class="m-knob"></div><span>瞄准</span></div>
      <button class="m-btn m-fire" data-mid="fire" data-action="fire" type="button">开火</button>
      <button class="m-btn" data-mid="reload" data-action="reload" type="button">换弹</button>
      <button class="m-btn" data-mid="knife" data-action="knife" type="button">切刀</button>
      <button class="m-btn" data-mid="interact" data-action="interact" type="button">搜刮</button>
      <button class="m-btn" data-mid="extract" data-action="extract" type="button">撤离</button>
      <button class="m-btn" data-mid="grenade" data-action="grenade" type="button">手雷</button>
      <button class="m-btn" data-mid="ability" data-action="ability" type="button">技能</button>
      <button class="m-btn" data-mid="medkit" data-action="medkit" type="button">医疗</button>
      <button class="m-btn" data-mid="smoke" data-action="smoke" type="button">烟雾</button>
      <button class="m-btn" data-mid="inventory" data-action="inventory" type="button">背包</button>
      <div class="m-editbar" id="m-editbar">
        <span>拖动按钮调整位置</span>
        <button id="m-autofire" type="button">自动开火：开</button>
        <button id="m-reset" type="button">重置</button>
        <button id="m-done" type="button">完成</button>
      </div>
      <div class="m-tip" id="m-tip">左摇杆移动 · 右摇杆瞄准</div>`;
    document.body.appendChild(w);
    this.container = w;

    this.$ = s => w.querySelector(s);
    this.$$ = s => Array.from(w.querySelectorAll(s));
    this.apply();
  },

  load() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem('three_grubs_mobile_layout_v1') || '{}'); } catch (e) { }
    this.layout = {};
    for (const k of Object.keys(this.defaults)) {
      const p = saved[k] || this.defaults[k];
      this.layout[k] = {
        x: Math.max(4, Math.min(96, Number(p.x) || this.defaults[k].x)),
        y: Math.max(4, Math.min(96, Number(p.y) || this.defaults[k].y))
      };
    }
    if (saved.autoFire === false) this.autoFire = false;
    this.apply();
  },

  save() {
    localStorage.setItem('three_grubs_mobile_layout_v1', JSON.stringify(
      Object.assign({ autoFire: this.autoFire }, this.layout)
    ));
  },

  apply() {
    if (!this.container) return;
    for (const mid of Object.keys(this.defaults)) {
      const el = this.container.querySelector(`[data-mid="${mid}"]`);
      const p = this.layout[mid];
      if (!el || !p) continue;
      el.style.left = p.x + '%';
      el.style.top = p.y + '%';
    }
    const af = this.$('#m-autofire');
    if (af) af.textContent = '自动开火：' + (this.autoFire ? '开' : '关');
  },

  bind() {
    this.bindStick(this.container.querySelector('[data-mid="move"]'), 'move');
    this.bindStick(this.container.querySelector('[data-mid="aim"]'), 'aim');

    this.$$('.m-btn').forEach(el => {
      const action = el.dataset.action;
      el.addEventListener('pointerdown', e => {
        if (this.editing) return;
        e.preventDefault(); e.stopPropagation();
        el.setPointerCapture(e.pointerId);
        el.classList.add('active');
        if (action === 'fire') this.setFire(true);
        else this.press(action, true);
      });
      const up = e => {
        if (this.editing) return;
        el.classList.remove('active');
        if (action === 'fire') this.setFire(false);
        else this.press(action, false);
      };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
    });

    const pause = this.$('#m-pause');
    pause.addEventListener('pointerdown', e => {
      if (this.editing) return;
      e.preventDefault();
      this.press('pause', true);
      setTimeout(() => this.press('pause', false), 30);
    });

    this.$('#m-edit').addEventListener('click', () => this.enterEdit());
    this.$('#m-done').addEventListener('click', () => this.exitEdit());
    this.$('#m-reset').addEventListener('click', () => {
      for (const k of Object.keys(this.defaults)) this.layout[k] = Object.assign({}, this.defaults[k]);
      this.apply(); this.save();
    });
    this.$('#m-autofire').addEventListener('click', () => {
      this.autoFire = !this.autoFire;
      this.apply();
      if (this.aimActive) this.setFire(this.autoFire);
      this.save();
    });

    // 编辑模式：拖动任意控件
    this.$$('[data-mid]').forEach(el => {
      el.addEventListener('pointerdown', e => {
        if (!this.editing) return;
        e.preventDefault(); e.stopPropagation();
        const mid = el.dataset.mid;
        const start = Object.assign({}, this.layout[mid]);
        const sx = e.clientX, sy = e.clientY;
        const move = ev => {
          const x = Math.max(4, Math.min(96, start.x + (ev.clientX - sx) / innerWidth * 100));
          const y = Math.max(4, Math.min(96, start.y + (ev.clientY - sy) / innerHeight * 100));
          this.layout[mid] = { x, y };
          el.style.left = x + '%';
          el.style.top = y + '%';
        };
        const up = () => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          this.save();
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up, { once: true });
      });
    });

    window.addEventListener('contextmenu', e => {
      if (e.target.closest && e.target.closest('#mobile-controls')) e.preventDefault();
    });
  },

  bindStick(el, kind) {
    if (!el) return;
    let pid = null;
    const reset = () => {
      pid = null;
      el.classList.remove('active');
      const knob = el.querySelector('.m-knob');
      if (knob) knob.style.transform = 'translate(0,0)';
      if (kind === 'move') {
        Input.touchMove.x = 0; Input.touchMove.y = 0;
      } else {
        this.aimActive = false;
        if (!this.fireHeld) Input.mouse.down = false;
      }
    };
    el.addEventListener('pointerdown', e => {
      if (this.editing) return;
      e.preventDefault(); e.stopPropagation();
      pid = e.pointerId;
      el.setPointerCapture(pid);
      el.classList.add('active');
      this.stickMove(el, kind, e);
    });
    el.addEventListener('pointermove', e => {
      if (pid !== e.pointerId) return;
      e.preventDefault();
      this.stickMove(el, kind, e);
    });
    el.addEventListener('pointerup', e => { if (pid === e.pointerId) reset(); });
    el.addEventListener('pointercancel', e => { if (pid === e.pointerId) reset(); });
  },

  stickMove(el, kind, e) {
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const rad = r.width * 0.36;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const len = Math.hypot(dx, dy);
    if (len > rad) { dx = dx / len * rad; dy = dy / len * rad; }
    const nx = dx / rad, ny = dy / rad;
    const knob = el.querySelector('.m-knob');
    if (knob) knob.style.transform = `translate(${dx}px,${dy}px)`;
    const dead = 0.18;
    const ox = Math.abs(nx) < dead ? 0 : nx;
    const oy = Math.abs(ny) < dead ? 0 : ny;
    if (kind === 'move') {
      Input.touchMove.x = ox;
      Input.touchMove.y = oy;
    } else {
      if (ox || oy) {
        this.aimActive = true;
        const scale = Math.min(innerWidth, innerHeight) * 0.45;
        Input.mouse.x = innerWidth / 2 + ox * scale;
        Input.mouse.y = innerHeight / 2 + oy * scale;
        Input.mouse.down = this.autoFire || this.fireHeld;
      } else {
        this.aimActive = false;
        if (!this.fireHeld) Input.mouse.down = false;
      }
    }
  },

  setFire(on) {
    this.fireHeld = !!on;
    if (on) {
      Input.mouse.down = true;
      Input.mouse.clicked = true;
    } else if (!this.aimActive) {
      Input.mouse.down = false;
    }
  },

  press(action, on) {
    if (action === 'fire') return this.setFire(on);
    if (action === 'pause') {
      const k = this.keyDefaults.pause;
      if (on) { Input.pressed[k] = true; Input.keys[k] = true; }
      else Input.keys[k] = false;
      return;
    }
    const k = (Game.save && Game.save.keys && Game.save.keys[action]) || this.keyDefaults[action];
    if (!k) return;
    if (on) {
      if (!Input.keys[k]) Input.pressed[k] = true;
      Input.keys[k] = true;
    } else {
      Input.keys[k] = false;
    }
  },

  enterEdit() {
    this.editing = true;
    document.body.classList.add('mobile-edit');
    this.container.classList.add('editing');
    this.wasPaused = !!(Game.g && Game.g.paused);
    if (Game.g) Game.g.paused = true;
    this.$('#m-editbar').classList.add('show');
    this.showTip('拖动任意按钮/摇杆调整位置');
  },

  exitEdit() {
    this.editing = false;
    document.body.classList.remove('mobile-edit');
    this.container.classList.remove('editing');
    this.$('#m-editbar').classList.remove('show');
    this.save();
    if (Game.g) Game.g.paused = this.wasPaused;
  },

  showTip(text) {
    const tip = this.$('#m-tip');
    if (!tip) return;
    tip.textContent = text;
    tip.classList.add('show');
    clearTimeout(this._toastT);
    this._toastT = setTimeout(() => tip.classList.remove('show'), 2200);
  },

  loop() {
    let lastStatus = 0;
    const tick = () => {
      requestAnimationFrame(tick);
      if (!this.container) return;
      const overlayOpen = !!document.querySelector('.inventory-overlay.show, .raid-paused-overlay.show, #modal.show');
      const show = (Game.state === 'raid' || this.editing) && !overlayOpen;
      this.container.classList.toggle('show', show);
      this.container.classList.toggle('hidden', overlayOpen);
      if (!show && this.editing) this.exitEdit();
      const now = performance.now();
      if (show && now - lastStatus > 200) {
        lastStatus = now;
        const q = s => document.querySelector(s);
        const hpFill = q('#hud-hp'), armorFill = q('#hud-armor'), hpText = q('#hud-hp-text');
        const timer = q('#hud-timer'), timerBar = q('#hud-timer-bar');
        const mag = q('#hud-mag'), reserve = q('#hud-reserve'), loot = q('#hud-loot');
        const map = q('#hud-map');
        const set = (id, v) => { const e = this.$(id); if (e) e.textContent = v; };
        if (hpFill) { const e = this.$('#m-hp-fill'); if (e) e.style.width = hpFill.style.width || '0%'; }
        if (armorFill) { const e = this.$('#m-armor-fill'); if (e) e.style.width = armorFill.style.width || '0%'; }
        if (hpText) set('#m-hp-text', hpText.textContent);
        if (timer) set('#m-timer', timer.textContent);
        if (timerBar) { const e = this.$('#m-timer-fill'); if (e) e.style.width = timerBar.style.width || '0%'; }
        if (mag && reserve) set('#m-ammo', mag.textContent + ' / ' + reserve.textContent);
        if (loot) set('#m-loot', loot.textContent);
        if (map) set('#m-map', map.textContent || '—');
        const sync = this.$('#m-sync');
        if (sync) {
          if (window.Auth && Auth.user) {
            sync.textContent = Cloud.isCloud ? '云同步' : '本地账号';
            sync.className = 'm-sync ' + (Cloud.isCloud ? 'online' : 'local');
          } else {
            sync.textContent = '游客';
            sync.className = 'm-sync guest';
          }
        }
      }
    };
    requestAnimationFrame(tick);
  }
};

window.MobileControls = MobileControls;
