/* =========================================================
   cloud.js — 账号/存档云同步适配器
   配置 Supabase 后自动走云端；未配置时使用本地演示账号。
   ========================================================= */
'use strict';

const CLOUD_CONFIG = {
  url: 'https://hfighghwenywrjwosvul.supabase.co',
  anonKey: 'sb_publishable_-aiiUsXxZiSWFTVkIdZk1w_wSYB4LAO'
};

const Cloud = {
  get isCloud() { return !!(CLOUD_CONFIG.url && CLOUD_CONFIG.anonKey); },
  get mode() { return this.isCloud ? 'cloud' : 'local'; },

  async rpc(fn, body) {
    const url = CLOUD_CONFIG.url.replace(/\/+$/, '') + '/rest/v1/rpc/' + fn;
    const key = CLOUD_CONFIG.anonKey;
    const headers = {
      apikey: key,
      'Content-Type': 'application/json'
    };
    // 新版 sb_publishable_ key 只放 apikey；旧版 anon JWT 才用 Bearer
    if (!key.startsWith('sb_publishable_')) {
      headers.Authorization = 'Bearer ' + key;
    }
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body || {})
    });
    let data = null;
    try { data = await res.json(); } catch (e) { }
    if (!res.ok) {
      return { ok: false, msg: (data && (data.message || data.error_description)) || ('云端 HTTP ' + res.status) };
    }
    return data;
  },

  async register(username, hash) {
    if (!this.isCloud) return this._mockRegister(username, hash);
    try {
      const r = await this.rpc('register_player', { p_username: username, p_hash: hash });
      return this._norm(r);
    } catch (e) { return { ok: false, msg: '云端连接失败：' + e.message }; }
  },

  async login(username, hash) {
    if (!this.isCloud) return this._mockLogin(username, hash);
    try {
      const r = await this.rpc('login_player', { p_username: username, p_hash: hash });
      const out = this._norm(r);
      if (out.ok && out.profile && this.isCloud) {
        const sv = await this.getSave(username, hash);
        if (sv && sv.ok) {
          out.profile.save_data = sv.save_data;
          out.profile.save_updated_at = sv.save_updated_at;
        }
      }
      return out;
    } catch (e) { return { ok: false, msg: '云端连接失败：' + e.message }; }
  },

  async getSave(username, hash) {
    try {
      const r = await this.rpc('get_save', { p_username: username, p_hash: hash });
      return r || { ok: false };
    } catch (e) { return { ok: false, msg: e.message }; }
  },

  async sync(username, hash, data) {
    if (!this.isCloud) return this._mockSync(username, hash, data);
    try {
      const r = await this.rpc('sync_player', {
        p_username: username, p_hash: hash,
        p_credits: data.credits, p_raids: data.raids,
        p_extracts: data.extracts, p_kills: data.kills,
        p_save: data.save || null
      });
      // 未执行新版 SQL 时退回旧 6 参数同步，至少保住虫币/战绩
      if (r && r.ok === false && /Could not find the function|schema cache|does not exist|404/i.test(String(r.msg || ''))) {
        const old = await this.rpc('sync_player', {
          p_username: username, p_hash: hash,
          p_credits: data.credits, p_raids: data.raids,
          p_extracts: data.extracts, p_kills: data.kills
        });
        return this._norm(old);
      }
      return this._norm(r);
    } catch (e) { return { ok: false, msg: e.message }; }
  },

  async adminList(key) {
    if (!this.isCloud) return this._mockAdmin(key);
    try {
      const r = await this.rpc('admin_players', { p_key: key });
      if (Array.isArray(r)) return { ok: true, players: r };
      return r || { ok: false, msg: '云端无响应' };
    } catch (e) { return { ok: false, msg: '云端连接失败：' + e.message }; }
  },

  _norm(r) {
    if (!r) return { ok: false, msg: '云端无响应' };
    if (r.ok === false) return r;
    if (r.profile) return { ok: true, profile: r.profile };
    return r;
  },

  _profile(a) {
    return {
      username: a.username,
      credits: a.credits,
      raids: a.raids,
      extracts: a.extracts,
      kills: a.kills,
      created_at: a.created_at,
      last_login: a.last_login
    };
  },

  _self(a) {
    return Object.assign(this._profile(a), {
      save_data: a.save_data || null,
      save_updated_at: a.save_updated_at || null
    });
  },

  _mockAll() {
    try { return JSON.parse(localStorage.getItem('three_grubs_accounts_v1') || '[]'); }
    catch (e) { return []; }
  },
  _mockSave(all) { localStorage.setItem('three_grubs_accounts_v1', JSON.stringify(all)); },

  _mockRegister(username, hash) {
    const all = this._mockAll();
    if (all.some(a => a.username.toLowerCase() === username.toLowerCase())) {
      return { ok: false, msg: '这个账号已经注册过了' };
    }
    const now = new Date().toISOString();
    const a = {
      username, password_hash: hash, credits: 990000,
      raids: 0, extracts: 0, kills: 0,
      created_at: now, last_login: now
    };
    all.push(a); this._mockSave(all);
    return { ok: true, profile: this._self(a) };
  },

  _mockLogin(username, hash) {
    const all = this._mockAll();
    const a = all.find(x => x.username.toLowerCase() === username.toLowerCase());
    if (!a) return { ok: false, msg: '账号不存在' };
    if (a.password_hash !== hash) return { ok: false, msg: '密码错误' };
    a.last_login = new Date().toISOString();
    this._mockSave(all);
    return { ok: true, profile: this._self(a) };
  },

  _mockSync(username, hash, data) {
    const all = this._mockAll();
    const a = all.find(x => x.username.toLowerCase() === username.toLowerCase());
    if (!a || a.password_hash !== hash) return { ok: false, msg: '账号校验失败' };
    a.credits = Math.max(0, Math.min(2199000000, Number(data.credits) || 0));
    a.raids = Math.max(0, Number(data.raids) || 0);
    a.extracts = Math.max(0, Number(data.extracts) || 0);
    a.kills = Math.max(0, Number(data.kills) || 0);
    if (data.save && typeof data.save === 'object') {
      a.save_data = data.save;
      a.save_updated_at = new Date().toISOString();
    }
    this._mockSave(all);
    return { ok: true, profile: this._self(a) };
  },

  _mockAdmin(key) {
    if (String(key).trim() !== '11Key') return { ok: false, msg: '管理员代码错误' };
    const players = this._mockAll()
      .map(a => this._profile(a))
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    return { ok: true, players };
  }
};

window.Cloud = Cloud;
window.CLOUD_CONFIG = CLOUD_CONFIG;
