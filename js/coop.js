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
  _rt: null,
  _rtReady: false,
  _rtLastMsg: 0,
  _rtRef: 0,
  _rtTopic: '',
  _rtHeartbeat: 0,
  _rtRetry: 0,
  _lastSync: 0,
  _lastBroadcast: 0,
  _pushesPending: 0,
  // 聊天
  CHAT_MAX: 80,          // 单条最多字数
  CHAT_MAX_LOG: 60,      // 本地保留条数
  CHAT_SHOW: 20,         // 面板显示条数
  chatLog: [],
  _chatBadgeT: 0,
  _outbox: [],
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
    await this.waitRealtime(4000);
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
    // 等 Realtime 握手完成再返回：否则刚加入的人收不到队友刚发的消息
    await this.waitRealtime(4000);
    this.showOverlay();
    return r;
  },

  /** 等待 Realtime 就绪，最多等 timeout 毫秒 */
  waitRealtime(timeout) {
    timeout = timeout || 4000;
    return new Promise((resolve) => {
      if (this._rtReady) return resolve(true);
      const t0 = Date.now();
      const iv = setInterval(() => {
        if (this._rtReady) { clearInterval(iv); resolve(true); return; }
        if (Date.now() - t0 > timeout) { clearInterval(iv); resolve(false); }
      }, 100);
    });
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
    // 先把 joined 置 false，避免 onclose 里又触发重连
    this.joined = false;
    this.disconnectRealtime();
    this.room = null;
    this.players = {};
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
    // 1.5 秒轮询一次：40 人中凑 4 人，需要更快地发现队友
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
    const waiting = (st && st.waiting) || 1;
    const need = (st && st.need) || 4;
    // 4 人槽位：已有 / 空缺
    let slots = '';
    for (let i = 0; i < need; i++) {
      slots += `<i class="match-slot ${i < waiting ? 'filled' : ''}"></i>`;
    }
    // 满 45 秒后提示「可能提前开局」
    const rush = secs >= 45;
    const html = `
      <div class="coop-match">
        <div class="coop-spinner"></div>
        <div class="coop-match-text">正在匹配队友…</div>
        <div class="match-slots" id="match-slots">${slots}</div>
        <div class="coop-match-sub">${waiting} / ${need} 人 · 已等待 ${secs}s</div>
        <div class="coop-match-sub">${rush
          ? '人未凑齐，将按当前人数开局'
          : '凑满 4 人开局，最长等 45 秒'}</div>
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
    // Realtime 广播：50ms 一次，走 WebSocket，延迟最低
    if (now - this._lastBroadcast >= 50) {
      this._lastBroadcast = now;
      this.broadcastPosition(w, g);
    }
    // 数据库落盘：1 秒一次（用于断线重连 / 新加入者补数据）
    if (now - this._lastSync < 1000) return;
    this._lastSync = now;
    if (this._pushesPending > 2) return;
    this._pushesPending = (this._pushesPending || 0) + 1;
    this.rpc('sync_room_player', {
      p_code: this.room.code, p_username: u.username,
      p_x: Math.round(w.x), p_y: Math.round(w.y), p_aim: Number((w.aim || 0).toFixed(2)),
      p_hp: Math.round(w.hp), p_alive: !!w.alive,
      p_loot: Math.round(g.lootValue || 0), p_kills: (g.kills || 0),
      p_extracted: false
    }).catch(() => { }).then(() => { this._pushesPending--; });
  },

  /** 通过 Realtime Broadcast 把本机状态推给同房间队友 */
  broadcastPosition(w, g) {
    const u = this.currentUser();
    if (!u || !this._rt || this._rt.readyState !== 1 || !this._rtReady) return;
    this._rtRef++;
    try {
      this._rt.send(JSON.stringify({
        topic: this._rtTopic,
        event: 'broadcast',
        payload: {
          type: 'broadcast',
          event: 'pos',
          payload: {
            room: this.room ? this.room.id : '',
            username: u.username,
            worm_id: this.wormId,
            x: Math.round(w.x), y: Math.round(w.y),
            aim: Number((w.aim || 0).toFixed(3)),
            hp: Math.round(w.hp), alive: !!w.alive,
            loot: Math.round(g.lootValue || 0), kills: (g.kills || 0),
            extracted: false,
            spawnX: Math.round(g.spawn ? g.spawn.x : w.x),
            spawnY: Math.round(g.spawn ? g.spawn.y : w.y),
            last_seen: new Date().toISOString()
          }
        },
        ref: String(this._rtRef)
      }));
    } catch (e) { }
  },

  startPolling() {
    // 优先用 Realtime（WebSocket 推送，延迟 50~150ms）
    // 失败时自动降级为 HTTP 轮询（700ms），保证不会因为实时连不上而完全看不到队友
    clearInterval(this._syncTimer);
    this.connectRealtime();
    // 兜底轮询：实时通道正常时拉长到 3 秒（只做校验/补漏），异常时回到 700ms
    this._syncTimer = setInterval(() => {
      if (!this._rtReady) this.poll();
      else if (Date.now() - this._rtLastMsg > 8000) this.poll();
    }, 700);
    this.poll();
  },

  /* ---------- Supabase Realtime ---------- */
  /** 建立 WebSocket 订阅 room_players 表变更 */
  connectRealtime() {
    if (!Cloud.isCloud || !this.room) return;
    this.disconnectRealtime();
    const key = CLOUD_CONFIG.anonKey;
    const base = CLOUD_CONFIG.url.replace(/^http/, 'ws').replace(/\/+$/, '');
    const url = base + '/realtime/v1/websocket?apikey=' + encodeURIComponent(key) + '&vsn=1.0.0';
    const topic = 'realtime:room_players_' + this.room.id;
    this._rtTopic = topic;
    this._rtReady = false;
    this._rtLastMsg = Date.now();
    this._rtRef = 0;

    let ws;
    try { ws = new WebSocket(url); } catch (e) { return; }
    this._rt = ws;

    ws.onopen = () => {
      this._rtRef++;
      ws.send(JSON.stringify({
        topic,
        event: 'phx_join',
        payload: {
          config: {
            // 用 Broadcast 而不是 postgres_changes：
            // postgres_changes 需要把表加入 supabase_realtime publication，
            // 而 Broadcast 走 WebSocket 广播通道，不需要任何数据库配置。
            broadcast: { self: false, ack: false },
            presence: { key: this.me || '' },
            private: false
          },
          access_token: key
        },
        ref: String(this._rtRef),
        join_ref: String(this._rtRef)
      }));
      // 心跳，防止被服务端断开
      clearInterval(this._rtHeartbeat);
      this._rtHeartbeat = setInterval(() => {
        if (!this._rt || this._rt.readyState !== 1) return;
        this._rtRef++;
        ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(this._rtRef) }));
      }, 25000);
    };

    ws.onmessage = (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch (e) { return; }
      this._rtLastMsg = Date.now();
      if (msg.event === 'phx_reply' && msg.payload && msg.payload.status === 'ok') {
        this._rtReady = true;
        // 补发连接期间排队的消息
        this.flushOutbox();
        return;
      }
      // Broadcast 推送：{ event: 'broadcast', payload: { event: 'pos'|'chat', payload: {...} } }
      if (msg.event === 'broadcast' && msg.payload) {
        const kind = msg.payload.event;
        const inner = msg.payload.payload;
        if (!inner) return;
        // 聊天消息
        if (kind === 'chat') {
          if (inner.room && this.room && inner.room !== this.room.id) return;
          if (inner.username === this.me) return;
          this.receiveChat(inner);
          return;
        }
        // 位置同步
        if (!inner.username) return;
        if (inner.username === this.me) return;
        if (inner.room && this.room && inner.room !== this.room.id) return;
        this.applyPlayerRow(inner, 'UPDATE');
      }
    };

    ws.onclose = () => {
      this._rtReady = false;
      clearInterval(this._rtHeartbeat);
      this._rt = null;
      // 房间还在就重连（退避 2 秒）
      if (this.joined && this.room) {
        clearTimeout(this._rtRetry);
        this._rtRetry = setTimeout(() => this.connectRealtime(), 2000);
      }
    };

    ws.onerror = () => { this._rtReady = false; };
  },

  disconnectRealtime() {
    clearInterval(this._rtHeartbeat);
    clearTimeout(this._rtRetry);
    if (this._rt) {
      try { this._rt.onclose = null; this._rt.close(); } catch (e) { }
      this._rt = null;
    }
    this._rtReady = false;
  },

  /** 把一行 room_players 应用到本地玩家表 */
  applyPlayerRow(r, type) {
    if (type === 'DELETE') { delete this.players[r.username]; return; }
    const now = Date.now();
    const seen = r.last_seen ? Date.parse(r.last_seen) : now;
    if (now - seen > 30000) return;
    const prev = this.players[r.username];
    // 队友还在出生点且本机也刚出生时，直接对齐到同一出生点
    let tx = r.x, ty = r.y;
    if ((tx === 0 && ty === 0) && r.spawnX !== undefined) { tx = r.spawnX; ty = r.spawnY; }
    // 保留上一帧位置用于插值
    const fromX = prev ? (prev.renderX !== undefined ? prev.renderX : prev.x) : tx;
    const fromY = prev ? (prev.renderY !== undefined ? prev.renderY : prev.y) : ty;
    this.players[r.username] = {
      wormId: r.worm_id, x: tx, y: ty, aim: r.aim,
      hp: r.hp, alive: r.alive, loot: r.loot, kills: r.kills, extracted: r.extracted,
      renderX: fromX, renderY: fromY, fromX, fromY, fromAim: prev ? prev.aim : r.aim,
      lerpT: 0
    };
    this.renderOverlayList();
  },

  /**
   * 队友还没有真实坐标时（刚进场、数据还没到），
   * 用本地玩家的出生点作为临时位置，让他们出现在身边而不是地图角落。
   * 一旦收到第一份真实位置就会被覆盖。
   */
  seedTeammatePositions(g) {
    if (!g || !g.active) return;
    const a = g.active;
    const alive = Object.keys(this.players).filter(n => n !== this.me);
    let idx = 0;
    for (const name of alive) {
      const p = this.players[name];
      if (!p) continue;
      // 已经有过真实位置就不动（x/y 不是初始的 0,0）
      const hasReal = (p.x !== 0 || p.y !== 0);
      if (hasReal) { idx++; continue; }
      const ang = (idx / Math.max(1, alive.length)) * TAU;
      p.x = a.x + Math.cos(ang) * 34;
      p.y = a.y + Math.sin(ang) * 34;
      p.renderX = p.x; p.renderY = p.y;
      idx++;
    }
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
    // 队友还没传位置时，先按出生点摆好，避免出现在地图角落
    this.seedTeammatePositions(Game.g);
    // 插值步长：dt 由渲染层传入；缺省回退到 1/60
    const step = Math.min(0.1, (Game.g && Game.g._lastDt) || 1 / 60);
    const LERP_RATE = 14;   // 越大越跟手，越小越平滑
    const k = 1 - Math.exp(-LERP_RATE * step);

    for (const name of Object.keys(this.players)) {
      if (name === this.me) continue;
      const p = this.players[name];
      if (!p || !p.alive) continue;
      // 朝目标位置插值，消除 100ms 级同步带来的跳变
      if (p.renderX === undefined) { p.renderX = p.x; p.renderY = p.y; }
      p.renderX += (p.x - p.renderX) * k;
      p.renderY += (p.y - p.renderY) * k;
      // 朝向往最近方向插值，避免 ±π 处抽动
      let da = (p.aim || 0) - (p.renderAim === undefined ? p.aim || 0 : p.renderAim);
      while (da > Math.PI) da -= TAU;
      while (da < -Math.PI) da += TAU;
      p.renderAim = (p.renderAim === undefined ? p.aim || 0 : p.renderAim) + da * k;

      const def = WORMS.find(w => w.id === p.wormId) || WORMS[1];
      // 相机已经通过 cam.apply(ctx) 变换过坐标系，这里直接用世界坐标绘制即可，
      // 只需做屏幕外剔除。原来手写的 (renderX - cam.x) 少了 zoom/偏移，导致队友画不出来。
      const wx = p.renderX, wy = p.renderY;
      if (!cam.visible(wx, wy, 220)) continue;

      // 构造一份与 Worm 同形状的临时对象，直接复用玩家的 drawWorm，
      // 这样队友和玩家长得完全一样（分节身体 / 头 / 眼睛 / 阴影）
      const segs = this.teammateSegs(p, wx, wy);
      const ghost = {
        x: wx, y: wy, aim: p.renderAim, def,
        segs, radius: 14, hurtT: 0, moving: 0,
        hp: p.hp, maxHp: 130,
        isCoopGhost: true, name
      };
      Render.drawWorm(ctx, ghost, Game.g);

      // 名牌 + 血条（画在世界坐标上，跟随相机缩放）
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = 'bold 11px "Microsoft YaHei",sans-serif';
      ctx.fillStyle = 'rgba(0,0,0,.65)';
      ctx.fillRect(wx - 38, wy - 52, 76, 16);
      ctx.fillStyle = '#d9ffa0';
      ctx.fillText(name, wx, wy - 40);
      const hpPct = Math.max(0, Math.min(1, (p.hp || 0) / 130));
      ctx.fillStyle = 'rgba(0,0,0,.6)';
      ctx.fillRect(wx - 26, wy - 33, 52, 4);
      ctx.fillStyle = hpPct > .35 ? '#7fd84a' : '#ff5a45';
      ctx.fillRect(wx - 26, wy - 33, 52 * hpPct, 4);
      ctx.restore();
    }
  },

  /**
   * 按朝向铺一条从尾到头的分节链条，供 drawWorm 复用。
   * 位置来自插值后的 renderX/renderY，所以队友移动是平滑的。
   */
  teammateSegs(p, wx, wy) {
    const N = 7;
    const ang = p.renderAim || 0;
    if (!p._segCache) p._segCache = [];
    const segs = p._segCache;
    for (let i = 0; i < N; i++) {
      // i=0 是头，往后是尾巴
      const d = i * 8;
      const wig = Math.sin((Date.now() / 120) - i * 0.9) * 2.2 * (i / N);
      const px = wx - Math.cos(ang) * d + Math.cos(ang + Math.PI / 2) * wig;
      const py = wy - Math.sin(ang) * d + Math.sin(ang + Math.PI / 2) * wig;
      if (!segs[i]) segs[i] = { x: px, y: py };
      else { segs[i].x = px; segs[i].y = py; }
    }
    segs.length = N;
    return segs;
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
          </div>
          <div class="coop-chat">
            <div class="coop-chat-head">队伍聊天 <em>回车发送</em></div>
            <div class="coop-chat-log" id="coop-chat-log"></div>
            <div class="coop-chat-quick" id="coop-chat-quick">
              <button data-quick="集合">集合</button>
              <button data-quick="有敌人">有敌人</button>
              <button data-quick="我在这">我在这</button>
              <button data-quick="掩护我">掩护我</button>
              <button data-quick="撤了">撤了</button>
              <button data-quick="我需要治疗">需要治疗</button>
            </div>
            <div class="coop-chat-row">
              <input id="coop-chat-input" class="coop-chat-input" maxlength="80" placeholder="说点什么…" autocomplete="off">
              <button class="btn btn-primary" id="coop-chat-send">发送</button>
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
    if (start) start.onclick = () => {
      // 用房间的地图 / 难度 / 跑刀模式进场（Game.startRaid 内部会读 Coop.room.seed 保证同图）
      if (this.room) {
        UI.selectedMap = this.room.mapIndex != null ? this.room.mapIndex : UI.selectedMap;
        UI.selectedDiff = this.room.difficulty != null ? this.room.difficulty : UI.selectedDiff;
        UI.knifeMode = !!this.room.knifeMode;
      }
      // 先关掉联机面板，否则 askDeploy 会因为「已有弹层」直接返回
      UI.hideModal();
      // 复用大厅的出发流程（含战备检查 / 二次确认）——必须同步调用，
      // 不能放在 await 之后，否则 RPC 一慢玩家就永远进不去
      Game.askDeploy();
      // 通知服务端开房（非房主会静默失败），不阻塞进场
      this.startRaid().catch(() => { });
    };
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
    this.bindChat();
  },

  /* ---------- 聊天 ---------- */
  /** 发送聊天消息 */
  sendChat(text) {
    const u = this.currentUser();
    if (!u || !this.room) return false;
    text = String(text || '').trim().slice(0, this.CHAT_MAX);
    if (!text) return false;
    const item = {
      room: this.room.id, username: u.username,
      text, at: Date.now()
    };
    // 本地先上屏，自己的消息不走服务端回环
    this.pushChat({ ...item, mine: true });
    // 广播给队友（连接未就绪时先入队，连上后补发）
    this.queueBroadcast('chat', item);
    return true;
  },

  /**
   * 发广播。Realtime 还没 ready 时先进队，等 phx_reply 回来再统一补发。
   * 之前直接在 readyState 判断后丢弃，刚加入房间的头一两秒消息会丢。
   */
  queueBroadcast(event, payload) {
    if (this._rt && this._rt.readyState === 1 && this._rtReady) {
      this._sendBroadcast(event, payload);
      return;
    }
    this._outbox = this._outbox || [];
    this._outbox.push({ event, payload });
    // 上限保护，避免断线期间无限堆积
    if (this._outbox.length > 50) this._outbox.shift();
  },

  _sendBroadcast(event, payload) {
    if (!this._rt || this._rt.readyState !== 1) return false;
    this._rtRef++;
    try {
      this._rt.send(JSON.stringify({
        topic: this._rtTopic,
        event: 'broadcast',
        payload: { type: 'broadcast', event, payload },
        ref: String(this._rtRef)
      }));
      return true;
    } catch (e) { return false; }
  },

  /** 连接就绪后把排队的消息补发出去 */
  flushOutbox() {
    if (!this._outbox || !this._outbox.length) return;
    const q = this._outbox.splice(0, this._outbox.length);
    for (const m of q) {
      // 聊天消息超过 10 秒就没意义了，丢弃
      if (m.event === 'chat' && m.payload && m.payload.at && Date.now() - m.payload.at > 10000) continue;
      this._sendBroadcast(m.event, m.payload);
    }
  },

  receiveChat(item) {
    this.pushChat({
      room: item.room, username: item.username, text: item.text,
      at: item.at || Date.now(), mine: false
    });
  },

  /** 消息入本地列表并刷新界面 */
  pushChat(msg) {
    this.chatLog = this.chatLog || [];
    this.chatLog.push(msg);
    if (this.chatLog.length > this.CHAT_MAX_LOG) this.chatLog.shift();
    this.renderChat();
    // 局内：消息浮窗自动淡出
    if (Game.state === 'raid') this.pingChatBadge();
  },

  renderChat() {
    const box = document.querySelector('#coop-chat-log');
    if (box) {
      const log = (this.chatLog || []).slice(-this.CHAT_SHOW);
      box.innerHTML = log.length ? log.map(m => {
        const t = new Date(m.at);
        const hh = String(t.getHours()).padStart(2, '0');
        const mm = String(t.getMinutes()).padStart(2, '0');
        return `<div class="chat-line ${m.mine ? 'mine' : ''}">
          <span class="chat-time">${hh}:${mm}</span>
          <b class="chat-name">${esc(m.username)}</b>
          <span class="chat-text">${esc(m.text)}</span></div>`;
      }).join('') : '<div class="chat-empty">还没有消息</div>';
      box.scrollTop = box.scrollHeight;
    }
    // 局内浮窗同步刷新
    if (this._overlay) this.renderHudChat();
  },

  /** 局内新消息提示 */
  pingChatBadge() {
    const badge = document.querySelector('#coop-chat-badge');
    if (badge) {
      badge.classList.add('show');
      clearTimeout(this._chatBadgeT);
      this._chatBadgeT = setTimeout(() => badge.classList.remove('show'), 4000);
    }
  },

  /** 绑定聊天输入框 */
  bindChat() {
    const input = document.querySelector('#coop-chat-input');
    const send = document.querySelector('#coop-chat-send');
    if (!input) return;
    const doSend = () => {
      if (this.sendChat(input.value)) input.value = '';
      input.focus();
    };
    if (send) send.onclick = doSend;
    input.onkeydown = (e) => {
      e.stopPropagation();   // 别让游戏吃掉按键
      if (e.key === 'Enter') { e.preventDefault(); doSend(); }
      if (e.key === 'Escape') { input.blur(); }
    };
    input.onkeyup = (e) => e.stopPropagation();
    input.onkeypress = (e) => e.stopPropagation();
    // 快捷短语
    document.querySelectorAll('#coop-chat-quick [data-quick]').forEach(btn => {
      btn.onclick = () => {
        const q = btn.dataset.quick;
        if (q === '__custom__') { input.focus(); return; }
        this.sendChat(q);
        input.focus();
      };
    });
    this.renderChat();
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
      this._overlay.innerHTML =
        `<div class="coop-hud-top">
           <span class="coop-hud-code">房间 ${this.room.code}</span>
           <span class="coop-hud-count">${names.length}/4</span>
         </div>
         <div class="coop-hud-msg" id="coop-chat-badge">
           <div class="coop-hud-msg-list" id="coop-hud-chat"></div>
         </div>`;
      // 局内聊天浮窗：最近 4 条，自动淡出
      this.renderHudChat();
    }
  },

  /** 局内左下角的消息浮窗（只显示最近几条，几秒后淡出） */
  renderHudChat() {
    const box = document.querySelector('#coop-hud-chat');
    if (!box) return;
    const log = (this.chatLog || []).slice(-4);
    box.innerHTML = log.map(m => {
      return `<div class="hud-chat-line ${m.mine ? 'mine' : ''}">
        <b>${esc(m.username)}</b> ${esc(m.text)}</div>`;
    }).join('');
  }
};

window.Coop = Coop;
