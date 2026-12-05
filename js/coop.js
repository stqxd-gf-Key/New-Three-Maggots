/* =========================================================
   coop.js — 联机合作：房间创建/加入、状态同步、队友渲染
   ========================================================= */
'use strict';

const Coop = {
  room: null,        // { id, code, seed, mapIndex, difficulty, knifeMode }
  players: {},       // username -> { wormId, x, y, aim, hp, alive, loot, kills, extracted }
  me: null,
  joined: false,
  _syncTimer: 0,
  _lastSync: 0,
  _overlay: null,

  isActive() { return !!this.room && this.joined; },

  restUrl(path) {
    return CLOUD_CONFIG.url.replace(/\/+$/, '') + '/rest/v1/' + path;
  },

  headers(extra) {
    const key = CLOUD_CONFIG.anonKey;
    const h = { apikey: key, 'Content-Type': 'application/json' };
    if (!key.startsWith('sb_publishable_')) h.Authorization = 'Bearer ' + key;
    return Object.assign(h, extra || {});
  },

  async rpc(fn, body) {
    if (!Cloud.isCloud) return { ok: false, msg: '联机需要云端账号（Supabase）' };
    const res = await fetch(this.restUrl('rpc/' + fn), {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(body || {})
    });
    let data = null;
    try { data = await res.json(); } catch (e) { }
    if (!res.ok) return { ok: false, msg: (data && (data.message || data.hint)) || ('HTTP ' + res.status) };
    return data;
  },

  async rest(path, opts) {
    if (!Cloud.isCloud) return null;
    const res = await fetch(this.restUrl(path), Object.assign({
      headers: this.headers()
    }, opts || {}));
    if (!res.ok) return null;
    try { return await res.json(); } catch (e) { return null; }
  },

  currentUser() {
    return window.Auth && Auth.user ? Auth.user : null;
  },

  get wormId() {
    return (WORMS && WORMS[Game.selectedWorm] ? WORMS[Game.selectedWorm].id : 'green');
  },

  async createRoom(mapIndex, diff, knife) {
    const u = this.currentUser();
    if (!u) return { ok: false, msg: '请先登录账号再建房' };
    const seed = (Math.random() * 2 ** 31) | 0;
    const r = await this.rpc('create_room', {
      p_username: u.username, p_hash: u.hash,
      p_map: mapIndex, p_diff: diff, p_knife: !!knife,
      p_seed: seed, p_worm: this.wormId
    });
    if (!r || !r.ok) return r || { ok: false, msg: '建房失败' };
    this.room = {
      id: r.room_id, code: r.code, seed: Number(r.seed) || seed,
      mapIndex, difficulty: diff, knifeMode: !!knife
    };
    this.me = u.username;
    this.joined = true;
    this.players[this.me] = { wormId: this.wormId, x: 0, y: 0, aim: 0, hp: 130, alive: true, loot: 0, kills: 0, extracted: false };
    this.startPolling();
    this.showOverlay();
    return r;
  },

  async joinRoom(code) {
    const u = this.currentUser();
    if (!u) return { ok: false, msg: '请先登录账号再加入' };
    const r = await this.rpc('join_room', {
      p_code: code, p_username: u.username, p_hash: u.hash, p_worm: this.wormId
    });
    if (!r || !r.ok) return r || { ok: false, msg: '加入失败' };
    this.room = {
      id: r.room_id, code: r.code, seed: Number(r.seed) || 0,
      mapIndex: r.map_index || 0, difficulty: r.difficulty || 0, knifeMode: !!r.knife_mode
    };
    this.me = u.username;
    this.joined = true;
    this.startPolling();
    this.showOverlay();
    return r;
  },

  async startRaid() {
    const u = this.currentUser();
    if (!u || !this.room) return;
    await this.rpc('start_room', { p_code: this.room.code, p_host_hash: u.hash });
  },

  async leave() {
    clearInterval(this._syncTimer);
    clearInterval(this._matchTimer);
    this.stopMatch();
    const u = this.currentUser();
    if (u && this.room) await this.rpc('leave_room', { p_code: this.room.code, p_username: u.username });
    this.room = null;
    this.players = {};
    this.joined = false;
    this.me = null;
    this.hideOverlay();
  },

  /* ---------- 快速匹配 ---------- */
  matching: false,
  _matchTimer: 0,
  _matchStarted: 0,
  _matchBody: '',

  async startMatch() {
    const u = this.currentUser();
    if (!u) return { ok: false, msg: '请先登录账号再匹配' };
    const r = await this.rpc('match_enqueue', {
      p_username: u.username, p_hash: u.hash,
      p_map: UI.selectedMap, p_diff: UI.selectedDiff,
      p_knife: !!UI.knifeMode, p_worm: this.wormId
    });
    if (!r || !r.ok) return r || { ok: false, msg: '匹配失败' };
    if (r.matched && r.code) return this._finishMatch(r.code);
    this.matching = true;
    this._matchStarted = Date.now();
    this.showMatching();
    clearInterval(this._matchTimer);
    this._matchTimer = setInterval(() => this.pollMatch(), 1500);
    return r;
  },

  stopMatch() {
    this.matching = false;
    clearInterval(this._matchTimer);
    this._matchTimer = 0;
  },

  async pollMatch() {
    if (!this.matching) return;
    const u = this.currentUser();
    if (!u) return this.stopMatch();
    const r = await this.rpc('match_status', { p_username: u.username }).catch(() => null);
    if (!r || !r.ok) return;
    if (r.state === 'matched' && r.code) {
      this.stopMatch();
      await this._finishMatch(r.code);
      return;
    }
    this.renderMatching(r);
  },

  async cancelMatch() {
    this.stopMatch();
    const u = this.currentUser();
    if (u) await this.rpc('match_cancel', { p_username: u.username }).catch(() => { });
    this._matchBody = '';
    this.openPanel();
  },

  async _finishMatch(code) {
    const u = this.currentUser();
    const r = await this.rpc('join_room', {
      p_code: code, p_username: u ? u.username : '', p_hash: u ? u.hash : '', p_worm: this.wormId
    });
    if (!r || !r.ok) {
      this._matchBody = '';
      UI.toastModal('匹配失败', (r && r.msg) || '加入房间失败');
      return;
    }
    this.room = {
      id: r.room_id, code: r.code, seed: Number(r.seed) || 0,
      mapIndex: r.map_index || 0, difficulty: r.difficulty || 0, knifeMode: !!r.knife_mode
    };
    this.me = u ? u.username : null;
    this.joined = true;
    this.startPolling();
    this.showOverlay();
    Audio2.play('rare');
    this.openPanel();
  },

  showMatching() {
    this._matchBody = '';
    this.openPanel();
  },

  renderMatching(st) {
    const secs = Math.floor((Date.now() - this._matchStarted) / 1000);
    const html = `
      <div class="coop-match">
        <div class="coop-spinner"></div>
        <div class="coop-match-text">正在匹配同图队友…</div>
        <div class="coop-match-sub">已等待 ${secs}s · 池中 ${(st && st.waiting) || 1} 人</div>
        <div class="coop-match-sub">地图与难度必须一致才会拼到一起</div>
        <button class="btn btn-ghost" id="coop-cancel-match">取消匹配</button>
      </div>`;
    const body = document.querySelector('#modal-body');
    if (body && this._matchBody !== html) {
      this._matchBody = html;
      body.innerHTML = html;
      const cancel = document.querySelector('#coop-cancel-match');
      if (cancel) cancel.onclick = () => this.cancelMatch();
    }
  },

  async pushState(g) {
    const u = this.currentUser();
    if (!u || !this.room || !g || !g.active) return;
    const w = g.active;
    const now = performance.now();
    if (now - this._lastSync < 120) return;
    this._lastSync = now;
    await this.rpc('sync_room_player', {
      p_code: this.room.code, p_username: u.username,
      p_x: w.x, p_y: w.y, p_aim: w.aim,
      p_hp: Math.round(w.hp), p_alive: !!w.alive,
      p_loot: Math.round(g.lootValue || 0), p_kills: (g.kills || 0),
      p_extracted: false
    }).catch(() => { });
  },

  startPolling() {
    clearInterval(this._syncTimer);
    this._syncTimer = setInterval(() => this.poll(), 700);
    this.poll();
  },

  async poll() {
    if (!this.room) return;
    const rows = await this.rest(
      'room_players?room_id=eq.' + encodeURIComponent(this.room.id) +
      '&select=username,worm_id,x,y,aim,hp,alive,loot,kills,extracted,last_seen'
    );
    if (!Array.isArray(rows)) return;
    const now = Date.now();
    const next = {};
    for (const r of rows) {
      if (!r.username) continue;
      const seen = r.last_seen ? Date.parse(r.last_seen) : now;
      if (now - seen > 30000 && r.username !== this.me) continue;
      next[r.username] = {
        wormId: r.worm_id, x: r.x, y: r.y, aim: r.aim,
        hp: r.hp, alive: r.alive, loot: r.loot, kills: r.kills, extracted: r.extracted
      };
    }
    this.players = next;
    this.renderOverlayList();
  },

  /* ---------- 队友在战场上的渲染 ---------- */
  drawTeammates(ctx, cam) {
    if (!this.isActive() || !Game.g) return;
    for (const name of Object.keys(this.players)) {
      if (name === this.me) continue;
      const p = this.players[name];
      if (!p || !p.alive) continue;
      const def = WORMS.find(w => w.id === p.wormId) || WORMS[1];
      const sx = p.x - cam.x, sy = p.y - cam.y;
      if (sx < -200 || sy < -200 || sx > Render.W + 200 || sy > Render.H + 200) continue;
      // 身体
      for (let i = 4; i >= 0; i--) {
        ctx.globalAlpha = .9;
        ctx.fillStyle = def.color2;
        ctx.beginPath(); ctx.arc(sx - i * 6, sy + i * 3, 13 - i * 1.6, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = def.color;
      ctx.beginPath(); ctx.arc(sx, sy, 15, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f6f9ea';
      ctx.beginPath(); ctx.arc(sx + 6, sy - 4, 5, 0, TAU); ctx.fill();
      // 朝向
      ctx.strokeStyle = 'rgba(184,242,74,.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(p.aim) * 40, sy + Math.sin(p.aim) * 40); ctx.stroke();
      // 名牌 + 血条
      ctx.font = 'bold 11px "Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,.6)';
      ctx.fillRect(sx - 34, sy - 42, 68, 15);
      ctx.fillStyle = '#d9ffa0';
      ctx.fillText(name, sx, sy - 30);
      const hpPct = clamp((p.hp || 0) / 130, 0, 1);
      ctx.fillStyle = 'rgba(0,0,0,.55)';
      ctx.fillRect(sx - 26, sy - 26, 52, 4);
      ctx.fillStyle = hpPct > .35 ? '#7fd84a' : '#ff5a45';
      ctx.fillRect(sx - 26, sy - 26, 52 * hpPct, 4);
      ctx.textAlign = 'left';
    }
  },

  /* ---------- 大厅里的联机面板 ---------- */
  openPanel() {
    const u = this.currentUser();
    UI.showModalHtml('联机 · 合作行动', `
      <div class="coop">
        ${this.isActive() ? `
          <div class="coop-room">
            <div class="coop-code">房间码 <b>${this.room.code}</b></div>
            <div class="coop-idtip">${Cloud.isCloud ? '队友输入此房间码即可加入' : '当前为本地演示，联机需配置 Supabase'}</div>
            <div class="coop-players" id="coop-players"></div>
            <div class="coop-actions">
              <button class="btn btn-primary" id="coop-start">开始行动</button>
              <button class="btn btn-ghost" id="coop-leave">离开房间</button>
            </div>
          </div>` : `
          <div class="coop-input-row">
            <input id="coop-code" class="coop-input" maxlength="6" placeholder="输入房间码（4 位）" autocomplete="off">
            <button class="btn btn-primary" id="coop-join">加入</button>
          </div>
          <div class="coop-actions">
            <button class="btn btn-primary" id="coop-match">快速匹配</button>
            <button class="btn btn-ghost" id="coop-create">创建房间</button>
          </div>
          <p class="coop-note">快速匹配会把同地图、同难度的玩家拼到一个房间（最多 4 人）。你也可以创建房间，把房号发给朋友。${u ? '已登录：' + u.username : '请先登录账号。'}</p>`}
      </div>`);
    const start = document.querySelector('#coop-start');
    if (start) start.onclick = async () => { await this.startRaid(); };
    const leave = document.querySelector('#coop-leave');
    if (leave) leave.onclick = async () => { await this.leave(); UI.hideModal(); };
    const create = document.querySelector('#coop-create');
    if (create) create.onclick = async () => {
      const r = await this.createRoom(UI.selectedMap, UI.selectedDiff, UI.knifeMode);
      if (!r.ok) { UI.toastModal('建房失败', r.msg || '请稍后重试'); return; }
      this.openPanel();
    };
    const match = document.querySelector('#coop-match');
    if (match) match.onclick = async () => {
      const r = await this.startMatch();
      if (!r.ok) { UI.toastModal('匹配失败', r.msg || '请稍后重试'); return; }
      if (!r.matched) this.renderMatching({ waiting: 1 });
    };
    const join = document.querySelector('#coop-join');
    if (join) join.onclick = async () => {
      const code = (document.querySelector('#coop-code') || {}).value || '';
      const r = await this.joinRoom(code.trim());
      if (!r.ok) { alert(r.msg || '加入失败'); return; }
      this.openPanel();
    };
    this.renderOverlayList();
  },

  showOverlay() {
    if (!this._overlay) {
      const el = document.createElement('div');
      el.id = 'coop-hud';
      el.className = 'coop-hud';
      document.body.appendChild(el);
      this._overlay = el;
    }
    this._overlay.classList.add('show');
    this.renderOverlayList();
  },

  hideOverlay() {
    if (this._overlay) this._overlay.classList.remove('show');
  },

  renderOverlayList() {
    const box = document.querySelector('#coop-players');
    if (box) {
      const names = Object.keys(this.players);
      box.innerHTML = names.length ? names.map(n => {
        const p = this.players[n];
        const def = WORMS.find(w => w.id === p.wormId) || WORMS[0];
        return `<div class="coop-player ${p.alive ? '' : 'down'}">
          <i style="background:${def.color}"></i>
          <b>${n}</b>${n === this.me ? '<span class="coop-me">我</span>' : ''}
          <span>HP ${p.hp}</span><span>击杀 ${p.kills}</span></div>`;
      }).join('') : '<div class="coop-empty">等待队友加入…</div>';
    }
    if (this._overlay && this.isActive()) {
      const names = Object.keys(this.players);
      this._overlay.innerHTML = `<div class="coop-hud-top"><span class="coop-hud-code">房间 ${this.room.code}</span>
        <span class="coop-hud-count">${names.length}/4</span></div>`;
    }
  }
};

window.Coop = Coop;
