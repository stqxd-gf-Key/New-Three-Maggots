/* =========================================================
   render.js — 所有绘制：场景、虫体、敌人、武器、特效、小地图
   ========================================================= */
'use strict';

function _createForOfIteratorHelper(e, t) { var _n = "undefined" != typeof Symbol && e[Symbol.iterator] || e["@@iterator"]; if (!_n) { if (Array.isArray(e) || (_n = _unsupportedIterableToArray(e)) || t && e && "number" == typeof e.length) { _n && (e = _n); var o = 0, F = function F() {}; return { s: F, n: function n() { return o >= e.length ? { done: !0 } : { done: !1, value: e[o++] }; }, e: function e(r) { throw r; }, f: F }; } throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); } var a, u, i = !0; return { s: function s() { _n = _n.call(e); }, n: function n() { i = !0; var r = _n.next(); return r.done ? { done: !0 } : { value: r.value, done: i = !1 }; }, e: function e(r) { a = !0, u = r; }, f: function f() { try { i || null == _n.return || _n.return(); } finally { if (a) throw u; } } }; }
function _unsupportedIterableToArray(t, e) { if (t) { if ("string" == typeof t) return _arrayLikeToArray(t, e); var o = {}.toString.call(t).slice(8, -1); return "Object" === o && t.constructor && (o = t.constructor.name), "Map" === o || "Set" === o ? Array.from(t) : "Arguments" === o || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(o) ? _arrayLikeToArray(t, e) : void 0; } }
function _arrayLikeToArray(r, a) { (null == a || a > r.length) && (a = r.length); for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e]; return n; }
var Render = {
  ctx: null,
  canvas: null,
  dpr: 1,
  lightCanvas: null,
  lightCtx: null,
  vignette: null,
  init: function init(canvas) {
    var _this = this;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.lightCanvas = document.createElement('canvas');
    this.lightCtx = this.lightCanvas.getContext('2d');
    this.resize(true);
    window.addEventListener('resize', function () {
      return _this.resize();
    });
    document.addEventListener('fullscreenchange', function () {
      return _this.resize(true);
    });
    document.addEventListener('webkitfullscreenchange', function () {
      return _this.resize(true);
    });
    window.addEventListener('orientationchange', function () {
      return setTimeout(function () {
        return _this.resize(true);
      }, 150);
    });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', function () {
        return _this.resize();
      });
    }
  },
  /** 每帧调用：窗口尺寸 / DPR 变了就重建画布，避免全屏切换时画面被拉伸 */ensureSize: function ensureSize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(320, window.innerWidth | 0);
    var h = Math.max(240, window.innerHeight | 0);
    if (w !== this.W || h !== this.H || dpr !== this.dpr) this.resize();
  },
  resize: function resize(force) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(320, window.innerWidth | 0);
    var h = Math.max(240, window.innerHeight | 0);
    if (!force && w === this.W && h === this.H && dpr === this.dpr) return;
    this.dpr = dpr;
    this.W = w;
    this.H = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    // CSS 交给样式表（width/height:100%），避免内联尺寸把窗口变化“锁死”
    this.canvas.style.width = '';
    this.canvas.style.height = '';
    this.lightCanvas.width = Math.max(1, Math.ceil(w / 3));
    this.lightCanvas.height = Math.max(1, Math.ceil(h / 3));

    // 立刻清空，防止浏览器把上一帧的旧内容拉伸显示
    var ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (typeof Game !== 'undefined' && Game.g) {
      Game.g.camera.w = w;
      Game.g.camera.h = h;
    }
  },
  /* ---------- 场景 ---------- */drawWorld: function drawWorld(g) {
    var ctx = this.ctx,
      cam = g.camera;
    // 按 DPR 缩放：高分屏（125%/150%/200%）下画布缓冲区更大，
    // 不缩放就只画左上角一块，右侧会残留旧帧（全屏时表现为拉伸拖影）
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = g.map.palette.fog || '#080a08';
    ctx.fillRect(0, 0, this.W, this.H);
    ctx.save();
    ctx.translate(Shake.x, Shake.y);
    cam.apply(ctx);
    this.drawFloor(g, cam);
    this.drawWalls(g, cam);

    // 地面贴花：撤离点、菌毯
    var _iterator = _createForOfIteratorHelper(g.extracts),
      _step;
    try {
      for (_iterator.s(); !(_step = _iterator.n()).done;) {
        var z = _step.value;
        if (cam.visible(z.x, z.y, z.r + 60)) this.drawExtract(ctx, z, g.time);
      }
    } catch (err) {
      _iterator.e(err);
    } finally {
      _iterator.f();
    }
    var _iterator2 = _createForOfIteratorHelper(g.puddles),
      _step2;
    try {
      for (_iterator2.s(); !(_step2 = _iterator2.n()).done;) {
        var p = _step2.value;
        if (cam.visible(p.x, p.y, p.r + 20)) this.drawPuddle(ctx, p, g.time);
      }
    } catch (err) {
      _iterator2.e(err);
    } finally {
      _iterator2.f();
    }
    var _iterator3 = _createForOfIteratorHelper(g.props),
      _step3;
    try {
      for (_iterator3.s(); !(_step3 = _iterator3.n()).done;) {
        var pr = _step3.value;
        if (cam.visible(pr.x, pr.y, 70)) this.drawProp(ctx, pr);
      }

      // 物资容器
    } catch (err) {
      _iterator3.e(err);
    } finally {
      _iterator3.f();
    }
    var _iterator4 = _createForOfIteratorHelper(g.containers),
      _step4;
    try {
      for (_iterator4.s(); !(_step4 = _iterator4.n()).done;) {
        var c = _step4.value;
        if (!c.done && cam.visible(c.x, c.y, 70)) this.drawContainer(ctx, c, g.time);
      }
      // 掉落物
    } catch (err) {
      _iterator4.e(err);
    } finally {
      _iterator4.f();
    }
    var _iterator5 = _createForOfIteratorHelper(g.groundItems),
      _step5;
    try {
      for (_iterator5.s(); !(_step5 = _iterator5.n()).done;) {
        var it = _step5.value;
        if (cam.visible(it.x, it.y, 40)) this.drawGroundItem(ctx, it, g.time);
      }

      // 敌人
    } catch (err) {
      _iterator5.e(err);
    } finally {
      _iterator5.f();
    }
    var _iterator6 = _createForOfIteratorHelper(g.enemies),
      _step6;
    try {
      for (_iterator6.s(); !(_step6 = _iterator6.n()).done;) {
        var e = _step6.value;
        if (e.alive && cam.visible(e.x, e.y, 140)) this.drawEnemy(ctx, e, g.time);
      }
      // 蛆虫（队友 -> 玩家，玩家在最上层）
    } catch (err) {
      _iterator6.e(err);
    } finally {
      _iterator6.f();
    }
    var _iterator7 = _createForOfIteratorHelper(g.worms),
      _step7;
    try {
      for (_iterator7.s(); !(_step7 = _iterator7.n()).done;) {
        var w = _step7.value;
        if (w.alive && w !== g.active) this.drawWorm(ctx, w, g);
      }
      // 联机队友（云端位置）
    } catch (err) {
      _iterator7.e(err);
    } finally {
      _iterator7.f();
    }
    if (window.Coop && Coop.isActive()) Coop.drawTeammates(ctx, cam);
    if (g.active && g.active.alive) this.drawWorm(ctx, g.active, g);

    // 弹道 / 手雷 / 酸液
    var _iterator8 = _createForOfIteratorHelper(g.bullets),
      _step8;
    try {
      for (_iterator8.s(); !(_step8 = _iterator8.n()).done;) {
        var b = _step8.value;
        if (cam.visible(b.x, b.y, 60)) this.drawBullet(ctx, b);
      }
    } catch (err) {
      _iterator8.e(err);
    } finally {
      _iterator8.f();
    }
    var _iterator9 = _createForOfIteratorHelper(g.acids),
      _step9;
    try {
      for (_iterator9.s(); !(_step9 = _iterator9.n()).done;) {
        var _b = _step9.value;
        if (cam.visible(_b.x, _b.y, _b.r + 20)) this.drawAcid(ctx, _b, g.time);
      }
    } catch (err) {
      _iterator9.e(err);
    } finally {
      _iterator9.f();
    }
    var _iterator0 = _createForOfIteratorHelper(g.grenades),
      _step0;
    try {
      for (_iterator0.s(); !(_step0 = _iterator0.n()).done;) {
        var gr = _step0.value;
        if (cam.visible(gr.x, gr.y, 40)) this.drawGrenade(ctx, gr);
      }
    } catch (err) {
      _iterator0.e(err);
    } finally {
      _iterator0.f();
    }
    var _iterator1 = _createForOfIteratorHelper(g.smokes),
      _step1;
    try {
      for (_iterator1.s(); !(_step1 = _iterator1.n()).done;) {
        var s = _step1.value;
        if (cam.visible(s.x, s.y, s.r + 40)) this.drawSmoke(ctx, s, g.time);
      }

      // 粒子
    } catch (err) {
      _iterator1.e(err);
    } finally {
      _iterator1.f();
    }
    g.particles.draw(ctx);

    // 伤害数字
    this.drawPopups(ctx, g.popups);
    ctx.restore();
    this.drawLighting(g);
    this.drawScreenEffects(g);
  },
  drawFloor: function drawFloor(g, cam) {
    var ctx = this.ctx,
      TS = BAL.TILE,
      map = g.map,
      tex = map.floorTex;
    var z = cam.zoom;
    var vx = cam.x - this.W / 2 / z - 80,
      vy = cam.y - this.H / 2 / z - 80;
    var vw = this.W / z + 160,
      vh = this.H / z + 160;
    vx = clamp(vx, 0, map.px - 1);
    vy = clamp(vy, 0, map.py - 1);
    vw = Math.min(vw, map.px - vx);
    vh = Math.min(vh, map.py - vy);
    if (vw <= 0 || vh <= 0) return;
    ctx.drawImage(tex, vx, vy, vw, vh, vx, vy, vw, vh);
  },
  drawWalls: function drawWalls(g, cam) {
    // 墙体已烘焙进 map.floorTex，这里保留空实现（供旧调用）
  },
  drawPuddle: function drawPuddle(ctx, p, time) {
    var wob = Math.sin(time * .8 + p.ph) * 2;
    ctx.fillStyle = p.color;
    ctx.globalAlpha = .28;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.r + wob, p.r * .68 + wob * .5, p.rot, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
  },
  drawProp: function drawProp(ctx, pr) {
    ctx.save();
    ctx.translate(pr.x, pr.y);
    ctx.rotate(pr.rot);
    if (pr.type === 'pipe') {
      ctx.fillStyle = '#2b3227';
      ctx.fillRect(-pr.w / 2, -pr.h / 2, pr.w, pr.h);
      ctx.fillStyle = '#3c4535';
      ctx.fillRect(-pr.w / 2, -pr.h / 2, pr.w, 4);
      ctx.fillStyle = '#1d221b';
      ctx.fillRect(-pr.w / 2, pr.h / 2 - 3, pr.w, 3);
      for (var i = 0; i < 3; i++) {
        ctx.fillStyle = '#4a5440';
        ctx.fillRect(-pr.w / 2 + i * pr.w / 3 + 3, -pr.h / 2 - 2, 5, pr.h + 4);
      }
    } else if (pr.type === 'bone') {
      ctx.strokeStyle = '#8b8672';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-pr.w / 2, 0);
      ctx.lineTo(pr.w / 2, 0);
      ctx.stroke();
      ctx.fillStyle = '#a09a84';
      ctx.beginPath();
      ctx.arc(-pr.w / 2, 0, 3.5, 0, TAU);
      ctx.arc(pr.w / 2, 0, 3.5, 0, TAU);
      ctx.fill();
    } else if (pr.type === 'moss') {
      ctx.fillStyle = 'rgba(110,150,80,.16)';
      ctx.beginPath();
      for (var _i = 0; _i < 9; _i++) {
        var a = _i / 9 * TAU,
          rr = pr.w * (0.6 + hash2(_i, pr.seed, 3) * .5);
        ctx[_i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr * .7);
      }
      ctx.closePath();
      ctx.fill();
    } else if (pr.type === 'skull') {
      ctx.fillStyle = '#b8b29a';
      ctx.beginPath();
      ctx.arc(0, 0, pr.w * .35, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#2a261e';
      ctx.beginPath();
      ctx.arc(-pr.w * .12, -2, 2.6, 0, TAU);
      ctx.arc(pr.w * .12, -2, 2.6, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#b8b29a';
      ctx.fillRect(-pr.w * .18, pr.w * .22, pr.w * .36, pr.h * .3);
    } else if (pr.type === 'cable') {
      ctx.strokeStyle = 'rgba(0,0,0,.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-pr.w / 2, 0);
      for (var _i2 = 1; _i2 <= 6; _i2++) ctx.lineTo(-pr.w / 2 + pr.w * _i2 / 6, Math.sin(_i2 * 1.7 + pr.seed) * 5);
      ctx.stroke();
    }
    ctx.restore();
  },
  drawExtract: function drawExtract(ctx, z, time) {
    var pulse = .5 + .5 * Math.sin(time * 2.2);
    ctx.save();
    ctx.translate(z.x, z.y);
    ctx.globalAlpha = .18 + pulse * .12;
    ctx.fillStyle = z.active ? '#b8f24a' : '#ffb02e';
    ctx.beginPath();
    ctx.arc(0, 0, z.r, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = .8;
    ctx.strokeStyle = z.active ? '#b8f24a' : '#ffb02e';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -time * 24;
    ctx.beginPath();
    ctx.arc(0, 0, z.r - 4, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    // 内部方向标记
    ctx.globalAlpha = .5 + pulse * .3;
    ctx.beginPath();
    ctx.arc(0, 0, z.r * .4, 0, TAU);
    ctx.stroke();
    // 顶部箭头
    ctx.fillStyle = z.active ? '#b8f24a' : '#ffb02e';
    ctx.globalAlpha = .85;
    ctx.beginPath();
    var bob = Math.sin(time * 3) * 4;
    ctx.moveTo(0, -z.r * .55 + bob);
    ctx.lineTo(-14, -z.r * .55 - 16 + bob);
    ctx.lineTo(14, -z.r * .55 - 16 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = .9;
    ctx.font = 'bold 12px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = z.active ? '#d7ffa0' : '#ffd27a';
    ctx.fillText(z.label || '撤离点', 0, z.r + 20);
    if (z.cost) ctx.fillText('◇ ' + fmt(z.cost), 0, z.r + 36);
    ctx.restore();
  },
  drawContainer: function drawContainer(ctx, c, time) {
    var bob = Math.sin(time * 1.8 + c.ph) * 1.2;
    var r = c.r || 15;
    ctx.save();
    ctx.translate(c.x, c.y + bob);
    // 地面光环
    var glow = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.6);
    glow.addColorStop(0, RARITY[c.maxRarity || 0].glow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.6, 0, TAU);
    ctx.fill();
    // 影子
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.beginPath();
    ctx.ellipse(2, r * .7, r * 1.05, r * .42, 0, 0, TAU);
    ctx.fill();
    // 箱体
    ctx.fillStyle = '#141813';
    ctx.strokeStyle = c.color || '#8ea25a';
    ctx.lineWidth = 1.6;
    this.roundRect(ctx, -r, -r * .85, r * 2, r * 1.7, 2.5);
    ctx.fill();
    ctx.stroke();
    // 箱盖
    ctx.fillStyle = c.color || '#8ea25a';
    ctx.globalAlpha = .8;
    this.roundRect(ctx, -r, -r * .85, r * 2, r * .55, 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // 金属条
    ctx.fillStyle = 'rgba(0,0,0,.4)';
    ctx.fillRect(-r * .55, -r * .3, 2.5, r * 1.1);
    ctx.fillRect(r * .45, -r * .3, 2.5, r * 1.1);
    // 锁扣
    ctx.fillStyle = c.color || '#8ea25a';
    ctx.fillRect(-2.5, -r * .32, 5, 5);
    // 保险箱：挂锁 + 撬锁进度环
    if (c.lock) {
      var pulse = c.cracking ? 0.55 + Math.sin(time * 14) * 0.45 : 0.8;
      ctx.strokeStyle = 'rgba(255,217,61,' + pulse + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, r * .18, 5.5, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,217,61,' + pulse + ')';
      ctx.fillRect(-6, r * .18, 12, 8);
      ctx.fillStyle = 'rgba(20,24,19,.9)';
      ctx.fillRect(-1.2, r * .18 + 2.5, 2.4, 3.5);
      if (c.cracking && c.crack > 0) {
        var p = Math.min(1, c.crackT / c.crack);
        ctx.strokeStyle = 'rgba(0,0,0,.55)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, r + 6, -Math.PI / 2, Math.PI * 1.5);
        ctx.stroke();
        ctx.strokeStyle = '#ffd93d';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
        ctx.stroke();
      }
    }
    // 已搜
    if (c.opened) {
      ctx.strokeStyle = 'rgba(150,160,140,.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-r * .45, -r * .25);
      ctx.lineTo(r * .45, r * .35);
      ctx.moveTo(r * .45, -r * .25);
      ctx.lineTo(-r * .45, r * .35);
      ctx.stroke();
    }
    ctx.restore();
  },
  drawGroundItem: function drawGroundItem(ctx, it, time) {
    var bob = Math.sin(time * 3 + (it.ph || 0)) * 3;
    var col = RARITY[it.rarity].color;
    ctx.save();
    ctx.translate(it.x, it.y + bob);
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, 22);
    g.addColorStop(0, RARITY[it.rarity].glow);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, TAU);
    ctx.fill();
    ctx.fillStyle = col;
    ctx.shadowColor = col;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, TAU);
    ctx.stroke();
    ctx.restore();
  },
  /* ---------- 蛆虫 ---------- */drawWorm: function drawWorm(ctx, w, g) {
    var S = w.segs;
    if (!S || S.length < 2) return;
    var baseR = w.radius || 14;
    var flash = w.hurtT > 0 ? Math.sin(w.hurtT * 60) > 0 ? 1 : 0 : 0;
    var active = w === g.active;

    // 地面影子
    ctx.save();
    ctx.globalAlpha = .3;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    for (var i = S.length - 1; i >= 0; i--) {
      var s = S[i];
      ctx.moveTo(s.x + baseR * .8, s.y + baseR * .7);
      ctx.arc(s.x + baseR * .3, s.y + baseR * .6, baseR * .75 * (1 - i / S.length * .45), 0, TAU);
    }
    ctx.fill();
    ctx.restore();

    // 角色光晕（让主角在黑暗中可读）
    ctx.save();
    var tint = w.def.color;
    var halo = ctx.createRadialGradient(w.x, w.y, baseR * .4, w.x, w.y, baseR * 3.6);
    halo.addColorStop(0, 'rgba(255,255,255,.10)');
    halo.addColorStop(.45, w.def.id === 'green' ? 'rgba(184,242,74,.10)' : w.def.id === 'yellow' ? 'rgba(255,210,74,.10)' : 'rgba(185,139,255,.10)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(w.x, w.y, baseR * 3.6, 0, TAU);
    ctx.fill();
    ctx.restore();

    // 选择环
    if (active) {
      ctx.save();
      ctx.strokeStyle = w.def.color;
      ctx.globalAlpha = .35 + .15 * Math.sin(g.time * 4);
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.lineDashOffset = -g.time * 30;
      ctx.beginPath();
      ctx.arc(w.x, w.y, baseR + 12, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // 身体：从尾到头
    var bodyCol = flash ? '#ffffff' : w.def.color;
    var bodyCol2 = flash ? '#ffffff' : w.def.color2;
    var dark = w.def.colorDark;
    for (var _i3 = S.length - 1; _i3 >= 1; _i3--) {
      var _s = S[_i3];
      var t = _i3 / (S.length - 1);
      var r = baseR * (1 - t * .62);
      // 外圈深色
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.arc(_s.x, _s.y, r + 1.6, 0, TAU);
      ctx.fill();
      // 主体双层
      ctx.fillStyle = bodyCol2;
      ctx.beginPath();
      ctx.arc(_s.x, _s.y, r, 0, TAU);
      ctx.fill();
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.arc(_s.x - r * .22, _s.y - r * .26, r * .7, 0, TAU);
      ctx.fill();
      // 环节
      if (_i3 % 2 === 0) {
        ctx.strokeStyle = 'rgba(0,0,0,.22)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(_s.x, _s.y, r * .82, w.aim - 1.4, w.aim + 1.4);
        ctx.stroke();
      }
      // 高光
      ctx.fillStyle = 'rgba(255,255,255,.30)';
      ctx.beginPath();
      ctx.ellipse(_s.x - r * .32, _s.y - r * .36, r * .3, r * .16, -0.6 + w.aim, 0, TAU);
      ctx.fill();
    }

    // 头部
    var h = S[0];
    var hr = baseR * 1.06;
    var ex = Math.cos(w.aim),
      ey = Math.sin(w.aim);
    var px = -ey,
      py = ex;
    var hg = ctx.createRadialGradient(h.x - hr * .4, h.y - hr * .45, hr * .2, h.x, h.y, hr);
    hg.addColorStop(0, flash ? '#fff' : w.def.color);
    hg.addColorStop(.7, flash ? '#fff' : w.def.color2);
    hg.addColorStop(1, dark);
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(h.x, h.y, hr, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(h.x, h.y, hr, 0, TAU);
    ctx.stroke();

    // 装备（先画，避免遮住眼睛）
    this.drawWormGear(ctx, w, h, hr, ex, ey, px, py);

    // 眼睛（朝瞄准方向）
    var eyeD = hr * .5;
    for (var _i4 = 0, _arr = [-1, 1]; _i4 < _arr.length; _i4++) {
      var side = _arr[_i4];
      var exx = h.x + ex * eyeD * .7 + px * side * hr * .38;
      var eyy = h.y + ey * eyeD * .7 + py * side * hr * .38;
      ctx.fillStyle = '#f4f7e8';
      ctx.beginPath();
      ctx.arc(exx, eyy, hr * .24, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#12140f';
      ctx.beginPath();
      ctx.arc(exx + ex * 1.6, eyy + ey * 1.6, hr * .12, 0, TAU);
      ctx.fill();
    }
    // 嘴
    ctx.strokeStyle = 'rgba(30,20,10,.6)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(h.x + ex * hr * .5, h.y + ey * hr * .5, hr * .3, w.aim - .5, w.aim + .5);
    ctx.stroke();

    // 武器
    this.drawWormWeapon(ctx, w, h, hr, ex, ey, px, py);

    // 姓名（仅队友）
    if (!active) {
      ctx.save();
      ctx.font = '10px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = w.def.color;
      ctx.globalAlpha = .9;
      ctx.fillText('『' + w.def.name + '』', w.x, w.y - baseR - 16);
      ctx.restore();
    }
    // 低血量提示
    if (w.hp < w.maxHp * .3 && w.alive) {
      ctx.save();
      ctx.globalAlpha = .6 + .4 * Math.sin(g.time * 8);
      ctx.fillStyle = '#ff4a3d';
      ctx.font = 'bold 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('!', w.x, w.y - baseR - 22);
      ctx.restore();
    }
  },
  drawWormGear: function drawWormGear(ctx, w, h, hr, ex, ey, px, py) {
    var id = w.def.id;
    ctx.save();
    if (id === 'green') {
      // 军需官：头盔 + 天线 + 腰包
      ctx.fillStyle = '#55673c';
      ctx.beginPath();
      ctx.arc(h.x - ex * hr * .1, h.y - ey * hr * .1, hr * .8, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#6b7f4a';
      ctx.beginPath();
      ctx.arc(h.x - ex * hr * .22, h.y - ey * hr * .22, hr * .56, 0, TAU);
      ctx.fill();
      // 头盔高光边
      ctx.strokeStyle = 'rgba(200,240,150,.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(h.x - ex * hr * .1, h.y - ey * hr * .1, hr * .8, w.aim - 2.4, w.aim - .9);
      ctx.stroke();
      ctx.strokeStyle = '#9fb46a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(h.x + px * hr * .7, h.y + py * hr * .7);
      ctx.lineTo(h.x + px * hr * .7 - ex * 2, h.y + py * hr * .7 - ey * 2 - 14);
      ctx.stroke();
      ctx.fillStyle = '#b8f24a';
      ctx.beginPath();
      ctx.arc(h.x + px * hr * .7 - ex * 2, h.y + py * hr * .7 - ey * 2 - 15, 2.2, 0, TAU);
      ctx.fill();
      // 战术眼镜（朝向侧）
      ctx.fillStyle = 'rgba(150,255,220,.35)';
      ctx.fillRect(h.x + ex * hr * .32 - px * hr * .5, h.y + ey * hr * .32 - py * hr * .5, 8, 7);
    } else if (id === 'yellow') {
      // 侦察兵：头巾 + 单目镜 + 小旗
      ctx.fillStyle = '#b8890e';
      ctx.beginPath();
      ctx.arc(h.x - ex * hr * .25, h.y - ey * hr * .25, hr * .9, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#ffd24a';
      ctx.beginPath();
      ctx.arc(h.x - ex * hr * .3, h.y - ey * hr * .3, hr * .72, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#222';
      ctx.beginPath();
      ctx.arc(h.x + ex * hr * .5 + px * hr * .32, h.y + ey * hr * .5 + py * hr * .32, hr * .26, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(120,255,200,.8)';
      ctx.beginPath();
      ctx.arc(h.x + ex * hr * .5 + px * hr * .32, h.y + ey * hr * .5 + py * hr * .32, hr * .16, 0, TAU);
      ctx.fill();
      // 尾巴飘带
      var t = w.segs[w.segs.length - 1];
      ctx.strokeStyle = '#ffb02e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(t.x, t.y);
      ctx.quadraticCurveTo(t.x + Math.sin(performance.now() / 200) * 10, t.y + 10, t.x + Math.sin(performance.now() / 160) * 16, t.y + 22);
      ctx.stroke();
    } else {
      // 重装：厚重甲片 + 肩甲 + 铆钉
      ctx.fillStyle = '#4a3570';
      ctx.beginPath();
      ctx.arc(h.x - ex * hr * .1, h.y - ey * hr * .1, hr * .95, 0, TAU);
      ctx.fill();
      for (var i = 0; i < 4; i++) {
        var a = i / 4 * TAU + .5;
        ctx.fillStyle = '#7c5ab8';
        ctx.beginPath();
        ctx.arc(h.x + Math.cos(a) * hr * .9, h.y + Math.sin(a) * hr * .9, hr * .28, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#2a1d40';
        ctx.beginPath();
        ctx.arc(h.x + Math.cos(a) * hr * .9, h.y + Math.sin(a) * hr * .9, hr * .12, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(220,180,255,.5)';
      ctx.fillRect(h.x + ex * hr * .4 - px * hr * .45, h.y + ey * hr * .4 - py * hr * .45, 9, 5);
    }
    // 护盾特效
    if (w.shieldT > 0) {
      ctx.strokeStyle = 'rgba(190,150,255,' + (.35 + .25 * Math.sin(performance.now() / 90)) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(w.x, w.y, (w.radius || 14) + 11, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(190,150,255,.15)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(w.x, w.y, (w.radius || 14) + 11, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  },
  drawWormWeapon: function drawWormWeapon(ctx, w, h, hr, ex, ey, px, py) {
    if (!w.weapon) return;
    var type = w.weapon.type;
    var kick = w.recoilKick || 0;
    var gx = h.x + ex * (hr * .6 - kick * 3),
      gy = h.y + ey * (hr * .6 - kick * 3);
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(w.aim);
    ctx.fillStyle = '#20241d';
    ctx.strokeStyle = '#3d4536';
    ctx.lineWidth = 1;
    if (type === 'knife') {
      // 刀柄
      ctx.fillStyle = '#3a3326';
      ctx.fillRect(-7, -2.2, 8, 4.4);
      ctx.fillStyle = '#6b5a3a';
      ctx.fillRect(-7, -3, 2, 6);
      // 刀身
      ctx.fillStyle = '#d8e0c8';
      ctx.beginPath();
      ctx.moveTo(1, -2.6);
      ctx.lineTo(20, -1.3);
      ctx.lineTo(25, 0);
      ctx.lineTo(20, 1.3);
      ctx.lineTo(1, 2.6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.55)';
      ctx.lineWidth = .8;
      ctx.beginPath();
      ctx.moveTo(2, -1.2);
      ctx.lineTo(19, -.4);
      ctx.stroke();
      ctx.restore();
      return;
    }
    if (type === 'shotgun') {
      ctx.fillRect(-6, -4, 26, 8);
      ctx.fillStyle = '#333b2c';
      ctx.fillRect(4, -5.5, 16, 3);
      ctx.fillStyle = '#5a4630';
      ctx.fillRect(-10, -3, 6, 6);
    } else if (type === 'rifle' || type === 'dmr') {
      ctx.fillRect(-6, -3, 28, 6);
      ctx.fillStyle = '#333b2c';
      ctx.fillRect(6, -2, 14, 2);
      ctx.fillStyle = '#2b3225';
      ctx.fillRect(-2, 2, 5, 7);
      if (type === 'dmr') {
        ctx.fillStyle = '#333';
        ctx.fillRect(2, -8, 12, 4);
      }
    } else if (type === 'smg') {
      ctx.fillRect(-5, -3, 18, 6);
      ctx.fillStyle = '#333b2c';
      ctx.fillRect(2, 2, 4, 6);
    } else {
      ctx.fillRect(-4, -2.5, 14, 5);
    }
    // 枪口火光
    if (kick > .5) {
      var l = 8 + kick * 12;
      ctx.fillStyle = 'rgba(255,230,140,' + (.5 + kick * .5) + ')';
      ctx.beginPath();
      ctx.moveTo(20, -4 * kick);
      ctx.lineTo(20 + l, 0);
      ctx.lineTo(20, 4 * kick);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,220,.9)';
      ctx.beginPath();
      ctx.arc(20, 0, 2.5 * kick, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  },
  /* ---------- 敌人 ---------- */drawEnemy: function drawEnemy(ctx, e, time) {
    if (!isFinite(e.x) || !isFinite(e.y)) return;
    var d = e.def;
    var r = d.radius;
    var flash = e.hurtT > 0;
    var S = e.segs || [];
    var _iterator10 = _createForOfIteratorHelper(S),
      _step10;
    try {
      for (_iterator10.s(); !(_step10 = _iterator10.n()).done;) {
        var _s2 = _step10.value;
        if (!isFinite(_s2.x) || !isFinite(_s2.y)) {
          _s2.x = e.x;
          _s2.y = e.y;
        }
      }
    } catch (err) {
      _iterator10.e(err);
    } finally {
      _iterator10.f();
    }
    ctx.save();
    // 影子
    ctx.globalAlpha = .3;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(e.x + 3, e.y + 5, r * .9, r * .6, 0, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;

    // 身体节段（白蛆也一样是蛆）——纯色双层填充，避免逐段渐变开销
    for (var i = S.length - 1; i >= 1; i--) {
      var s = S[i],
        t = i / S.length;
      var rr = r * (1 - t * .5);
      ctx.fillStyle = flash ? '#ffffff' : d.colorDark;
      ctx.beginPath();
      ctx.arc(s.x, s.y, rr + 1.2, 0, TAU);
      ctx.fill();
      ctx.fillStyle = flash ? '#ffffff' : d.color2;
      ctx.beginPath();
      ctx.arc(s.x, s.y, rr, 0, TAU);
      ctx.fill();
      ctx.fillStyle = flash ? '#ffffff' : d.color;
      ctx.beginPath();
      ctx.arc(s.x - rr * .2, s.y - rr * .26, rr * .68, 0, TAU);
      ctx.fill();
    }
    var hr = r;
    ctx.fillStyle = flash ? '#ffffff' : d.colorDark;
    ctx.beginPath();
    ctx.arc(e.x, e.y, hr + 1.5, 0, TAU);
    ctx.fill();
    var hg = ctx.createRadialGradient(e.x - hr * .35, e.y - hr * .4, hr * .15, e.x, e.y, hr);
    hg.addColorStop(0, flash ? '#fff' : d.color);
    hg.addColorStop(.7, flash ? '#fff' : d.color2);
    hg.addColorStop(1, d.colorDark);
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(e.x, e.y, hr, 0, TAU);
    ctx.fill();

    // 甲壳冲撞兽：背甲
    if (d.id === 'brute') {
      ctx.strokeStyle = '#6b573e';
      ctx.lineWidth = 3;
      for (var _i5 = 0; _i5 < 3; _i5++) {
        ctx.beginPath();
        ctx.arc(e.x, e.y, hr * (.9 - _i5 * .22), e.aim - 1.1, e.aim + 1.1);
        ctx.stroke();
      }
      ctx.fillStyle = '#8e7a60';
      for (var _i6 = 0; _i6 < 5; _i6++) {
        var a = e.aim - .8 + _i6 * .4;
        ctx.beginPath();
        ctx.moveTo(e.x + Math.cos(a) * hr * .8, e.y + Math.sin(a) * hr * .8);
        ctx.lineTo(e.x + Math.cos(a) * (hr + 8), e.y + Math.sin(a) * (hr + 8));
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#b09a7c';
        ctx.stroke();
      }
    }
    // 喷吐者：背囊
    if (d.id === 'spitter') {
      var pu = 1 + Math.sin(time * 3 + e.seed) * .08;
      ctx.fillStyle = 'rgba(190,255,70,.5)';
      ctx.beginPath();
      ctx.arc(e.x - Math.cos(e.aim) * hr * .4, e.y - Math.sin(e.aim) * hr * .4, hr * .7 * pu, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(230,255,140,.8)';
      ctx.beginPath();
      ctx.arc(e.x - Math.cos(e.aim) * hr * .4, e.y - Math.sin(e.aim) * hr * .4, hr * .35 * pu, 0, TAU);
      ctx.fill();
    }
    // 侍从：光环
    if (d.healAura) {
      ctx.strokeStyle = 'rgba(220,150,255,.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(e.x, e.y, hr + 9 + Math.sin(time * 2) * 3, 0, TAU);
      ctx.stroke();
    }
    // 眼睛
    var ex = Math.cos(e.aim),
      ey = Math.sin(e.aim),
      px = -ey,
      py = ex;
    for (var _i7 = 0, _arr2 = [-1, 1]; _i7 < _arr2.length; _i7++) {
      var side = _arr2[_i7];
      var exx = e.x + ex * hr * .5 + px * side * hr * .34;
      var eyy = e.y + ey * hr * .5 + py * side * hr * .34;
      ctx.fillStyle = '#1a1a14';
      ctx.beginPath();
      ctx.arc(exx, eyy, hr * .22, 0, TAU);
      ctx.fill();
      ctx.fillStyle = d.colorEye || '#ff4a3d';
      ctx.shadowColor = d.colorEye || '#ff4a3d';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(exx, eyy, hr * .11, 0, TAU);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // 血条
    if (e.hp < e.maxHp) {
      var wbar = r * 2.2;
      ctx.fillStyle = 'rgba(0,0,0,.6)';
      ctx.fillRect(e.x - wbar / 2, e.y - r - 13, wbar, 4);
      ctx.fillStyle = d.boss ? '#ff5a8a' : '#ff6a4a';
      ctx.fillRect(e.x - wbar / 2, e.y - r - 13, wbar * clamp(e.hp / e.maxHp, 0, 1), 4);
    }
    // 警觉标记
    if (e.state === 'chase' && e.alertT > 0) {
      ctx.fillStyle = '#ff4a3d';
      ctx.font = 'bold 14px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('!', e.x, e.y - r - 20);
    }
    if (e.state === 'search') {
      ctx.fillStyle = 'rgba(255,176,46,.85)';
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('?', e.x, e.y - r - 20);
    }
    ctx.restore();
  },
  /* ---------- 弹药 ---------- */drawBullet: function drawBullet(ctx, b) {
    if (b.kind === 'enemy' || b.kind === 'acid') {
      var col = b.kind === 'acid' ? '#c8f24a' : '#ff8a5a';
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = b.kind === 'acid' ? 5 : 2.5;
      ctx.shadowColor = col;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(b.x - b.vx * .012, b.y - b.vy * .012);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.kind === 'acid' ? 4 : 2, 0, TAU);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.save();
      ctx.strokeStyle = b.color || 'rgba(255,240,170,.9)';
      ctx.lineWidth = 1.8;
      ctx.shadowColor = b.color || 'rgba(255,230,150,.8)';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(b.x - b.vx * .018, b.y - b.vy * .018);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.restore();
    }
  },
  drawAcid: function drawAcid(ctx, b, time) {
    var fade = clamp(b.life / 2.5, 0, 1);
    ctx.save();
    ctx.globalAlpha = .55 * fade;
    // 有机形状的三团重叠液面
    for (var i = 0; i < 3; i++) {
      var a = b.ph + i * 2.1 + Math.sin(time * 1.3 + i) * .18;
      var rr = b.r * (0.68 + i * .12);
      var ox = Math.cos(a) * b.r * .28,
        oy = Math.sin(a) * b.r * .2;
      var g = ctx.createRadialGradient(b.x + ox, b.y + oy, 0, b.x + ox, b.y + oy, rr);
      g.addColorStop(0, 'rgba(160,230,50,.5)');
      g.addColorStop(.7, 'rgba(120,190,40,.30)');
      g.addColorStop(1, 'rgba(90,150,30,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x + ox, b.y + oy, rr, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = .3 * fade;
    ctx.strokeStyle = 'rgba(200,255,90,.9)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * .95, 0, TAU);
    ctx.stroke();
    // 冒泡
    ctx.globalAlpha = .5 * fade;
    ctx.fillStyle = 'rgba(210,255,120,.8)';
    for (var _i8 = 0; _i8 < 3; _i8++) {
      var bp = (time * .5 + _i8 * .37) % 1;
      var bx = b.x + Math.cos(b.ph + _i8 * 2.4) * b.r * .5;
      var by = b.y + Math.sin(b.ph + _i8 * 2.4) * b.r * .35 - bp * 6;
      ctx.beginPath();
      ctx.arc(bx, by, 1.4 * (1 - bp), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  },
  drawGrenade: function drawGrenade(ctx, gr) {
    var t = gr.fuse / gr.fuseMax;
    ctx.save();
    ctx.translate(gr.x, gr.y - (gr.height || 0));
    // 落点指示
    ctx.strokeStyle = 'rgba(255,120,90,.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, gr.height || 0, 7, 0, TAU);
    ctx.stroke();
    ctx.rotate(gr.spin || 0);
    ctx.fillStyle = t < .33 ? '#ff6a4a' : '#3c4a2a';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.fillRect(-2, -7, 4, 4);
    if (t < .33 && Math.sin(t * 90) > 0) {
      ctx.fillStyle = '#ff4a3d';
      ctx.shadowColor = '#ff4a3d';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, TAU);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  },
  drawSmoke: function drawSmoke(ctx, s, time) {
    var a = clamp(s.life / s.maxLife, 0, 1) * .5;
    for (var i = 0; i < 7; i++) {
      var off = hash2(i, s.seed, 5);
      var px = s.x + Math.cos(off * TAU + time * .3) * s.r * .55;
      var py = s.y + Math.sin(off * TAU + time * .24) * s.r * .4;
      ctx.fillStyle = 'rgba(120,150,110,' + a * (.5 + off * .5) + ')';
      ctx.beginPath();
      ctx.arc(px, py, s.r * (.35 + off * .35), 0, TAU);
      ctx.fill();
    }
  },
  /* ---------- 光照与屏幕效果 ---------- */drawLighting: function drawLighting(g) {
    var _this2 = this;
    var lc = this.lightCtx,
      lw = this.lightCanvas.width,
      lh = this.lightCanvas.height;
    var cam = g.camera;
    var dark = g.map.palette.deco === 'flesh' ? .82 : .76;
    lc.setTransform(1, 0, 0, 1, 0, 0);
    lc.globalCompositeOperation = 'source-over';
    lc.fillStyle = 'rgba(3,5,4,' + dark + ')';
    lc.fillRect(0, 0, lw, lh);

    // 挖出光照区域
    lc.globalCompositeOperation = 'destination-out';
    var drawLight = function drawLight(wx, wy, radius, strength) {
      var sx = (wx - cam.x) * cam.zoom + _this2.W / 2;
      var sy = (wy - cam.y) * cam.zoom + _this2.H / 2;
      var r = radius * cam.zoom / 3;
      var x = sx / 3,
        y = sy / 3;
      var grd = lc.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, 'rgba(0,0,0,' + strength + ')');
      grd.addColorStop(.55, 'rgba(0,0,0,' + strength * .75 + ')');
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      lc.fillStyle = grd;
      lc.beginPath();
      lc.arc(x, y, r, 0, TAU);
      lc.fill();
    };
    // 手电筒锥形（朝向鼠标）
    var w = g.active;
    if (w && w.alive) {
      drawLight(w.x, w.y, 430, 1);
      // 锥形
      var sx = (w.x - cam.x) * cam.zoom + this.W / 2,
        sy = (w.y - cam.y) * cam.zoom + this.H / 2;
      lc.save();
      lc.translate(sx / 3, sy / 3);
      lc.rotate(w.aim);
      var coneLen = 680 * cam.zoom / 3,
        coneW = 560 * cam.zoom / 3;
      var cg = lc.createLinearGradient(0, 0, coneLen, 0);
      cg.addColorStop(0, 'rgba(0,0,0,.9)');
      cg.addColorStop(.6, 'rgba(0,0,0,.5)');
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      lc.fillStyle = cg;
      lc.beginPath();
      lc.moveTo(0, 0);
      lc.lineTo(coneLen, -coneW * .5);
      lc.lineTo(coneLen, coneW * .5);
      lc.closePath();
      lc.fill();
      lc.restore();
    }
    // 其他光源：撤离点、掉落物、爆炸、燃烧
    var _iterator11 = _createForOfIteratorHelper(g.extracts),
      _step11;
    try {
      for (_iterator11.s(); !(_step11 = _iterator11.n()).done;) {
        var z = _step11.value;
        drawLight(z.x, z.y, z.r * 1.8, .6);
      }
    } catch (err) {
      _iterator11.e(err);
    } finally {
      _iterator11.f();
    }
    var _iterator12 = _createForOfIteratorHelper(g.groundItems),
      _step12;
    try {
      for (_iterator12.s(); !(_step12 = _iterator12.n()).done;) {
        var it = _step12.value;
        drawLight(it.x, it.y, 90, .35);
      }
    } catch (err) {
      _iterator12.e(err);
    } finally {
      _iterator12.f();
    }
    var _iterator13 = _createForOfIteratorHelper(g.containers),
      _step13;
    try {
      for (_iterator13.s(); !(_step13 = _iterator13.n()).done;) {
        var c = _step13.value;
        if (!c.done) drawLight(c.x, c.y, 120, .28);
      }
    } catch (err) {
      _iterator13.e(err);
    } finally {
      _iterator13.f();
    }
    var _iterator14 = _createForOfIteratorHelper(g.enemies),
      _step14;
    try {
      for (_iterator14.s(); !(_step14 = _iterator14.n()).done;) {
        var e = _step14.value;
        if (e.alive && e.state === 'chase') drawLight(e.x, e.y, 60, .18);
      }
    } catch (err) {
      _iterator14.e(err);
    } finally {
      _iterator14.f();
    }
    var _iterator15 = _createForOfIteratorHelper(g.flashes),
      _step15;
    try {
      for (_iterator15.s(); !(_step15 = _iterator15.n()).done;) {
        var f = _step15.value;
        drawLight(f.x, f.y, f.r * (f.life / f.maxLife), .9);
      }
    } catch (err) {
      _iterator15.e(err);
    } finally {
      _iterator15.f();
    }
    lc.globalCompositeOperation = 'source-over';
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.globalAlpha = 1;
    this.ctx.drawImage(this.lightCanvas, 0, 0, this.W, this.H);
  },
  drawScreenEffects: function drawScreenEffects(g) {
    var ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    // 手电筒的暖色叠加
    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = .1;
    var w = g.active;
    if (w && w.alive) {
      var s = g.camera.worldToScreen(w.x, w.y);
      var grd = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, 380);
      grd.addColorStop(0, 'rgba(220,255,170,.8)');
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, this.W, this.H);
    }
    ctx.restore();
    // 低血屏幕边缘
    if (w && w.alive && w.hp / w.maxHp < .3) {
      ctx.save();
      ctx.globalAlpha = .18 + .1 * Math.sin(g.time * 6);
      var _grd = ctx.createRadialGradient(this.W / 2, this.H / 2, this.H * .25, this.W / 2, this.H / 2, this.H * .75);
      _grd.addColorStop(0, 'rgba(0,0,0,0)');
      _grd.addColorStop(1, 'rgba(180,20,10,.9)');
      ctx.fillStyle = _grd;
      ctx.fillRect(0, 0, this.W, this.H);
      ctx.restore();
    }
    // 伤害闪红
    if (g.hurtFlash > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(g.hurtFlash * .8, 0, .28);
      var _grd2 = ctx.createRadialGradient(this.W / 2, this.H / 2, this.H * .25, this.W / 2, this.H / 2, this.H * .8);
      _grd2.addColorStop(0, 'rgba(0,0,0,0)');
      _grd2.addColorStop(1, 'rgba(255,30,20,.95)');
      ctx.fillStyle = _grd2;
      ctx.fillRect(0, 0, this.W, this.H);
      ctx.restore();
    }
    // 采集白闪
    if (g.collectFlash > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(g.collectFlash * .5, 0, .35);
      ctx.fillStyle = 'rgba(200,255,160,1)';
      ctx.fillRect(0, 0, this.W, this.H);
      ctx.restore();
    }
  },
  drawPopups: function drawPopups(ctx, pops) {
    ctx.save();
    ctx.textAlign = 'center';
    var _iterator16 = _createForOfIteratorHelper(pops),
      _step16;
    try {
      for (_iterator16.s(); !(_step16 = _iterator16.n()).done;) {
        var p = _step16.value;
        var a = clamp(p.life / p.maxLife, 0, 1);
        ctx.globalAlpha = a;
        ctx.font = 'bold ' + (p.size || 13) + 'px "JetBrains Mono", Consolas, monospace';
        ctx.fillStyle = p.color;
        ctx.strokeStyle = 'rgba(0,0,0,.75)';
        ctx.lineWidth = 3;
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillText(p.text, p.x, p.y);
      }
    } catch (err) {
      _iterator16.e(err);
    } finally {
      _iterator16.f();
    }
    ctx.restore();
  },
  /* ---------- 小地图 ---------- */drawMinimap: function drawMinimap(mctx, g, W, H) {
    var map = g.map;
    var s = Math.min(W / (map.w * BAL.TILE), H / (map.h * BAL.TILE));
    var ox = (W - map.w * BAL.TILE * s) / 2,
      oy = (H - map.h * BAL.TILE * s) / 2;
    var TS = BAL.TILE;
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.fillStyle = 'rgba(4,6,4,.9)';
    mctx.fillRect(0, 0, W, H);
    // 静态层缓存（探索进度变化时重建）
    var key = 'mm_' + (g.exploredV || 0);
    if (this._mmKey !== key) {
      this._mmKey = key;
      if (!this._mmTex) this._mmTex = document.createElement('canvas');
      var c = this._mmTex;
      if (c.width !== W || c.height !== H) {
        c.width = W;
        c.height = H;
      }
      var mc = c.getContext('2d');
      mc.clearRect(0, 0, W, H);
      // 地面
      for (var y = 0; y < map.h; y++) {
        for (var x = 0; x < map.w; x++) {
          if (map.tiles[y * map.w + x] === 0) continue;
          if (!g.explored[y * map.w + x]) continue;
          mc.fillStyle = 'rgba(96,112,82,.30)';
          mc.fillRect(ox + x * TS * s, oy + y * TS * s, TS * s + .6, TS * s + .6);
        }
      }
      // 墙体轮廓（提高可读性）
      for (var _y = 0; _y < map.h; _y++) {
        for (var _x = 0; _x < map.w; _x++) {
          if (map.tiles[_y * map.w + _x] !== 0) continue;
          if (!g.explored[_y * map.w + _x]) continue;
          var nearFloor = map.get(_x + 1, _y) !== 0 || map.get(_x - 1, _y) !== 0 || map.get(_x, _y + 1) !== 0 || map.get(_x, _y - 1) !== 0;
          if (!nearFloor) continue;
          mc.fillStyle = 'rgba(18,24,16,.92)';
          mc.fillRect(ox + _x * TS * s, oy + _y * TS * s, TS * s + .6, TS * s + .6);
        }
      }
    }
    mctx.drawImage(this._mmTex, 0, 0);
    // 撤离点
    var _iterator17 = _createForOfIteratorHelper(g.extracts),
      _step17;
    try {
      for (_iterator17.s(); !(_step17 = _iterator17.n()).done;) {
        var _z = _step17.value;
        var zx = ox + _z.x * s,
          zy = oy + _z.y * s;
        mctx.fillStyle = _z.done ? '#5ee08a' : _z.active ? '#b8f24a' : '#ffb02e';
        mctx.beginPath();
        mctx.arc(zx, zy, 3.4, 0, TAU);
        mctx.fill();
        mctx.strokeStyle = mctx.fillStyle;
        mctx.globalAlpha = .4 + .5 * Math.sin(g.time * 3);
        mctx.beginPath();
        mctx.arc(zx, zy, 6.5, 0, TAU);
        mctx.stroke();
        mctx.globalAlpha = 1;
      }
      // 未探索容器不显示；已探索显示
    } catch (err) {
      _iterator17.e(err);
    } finally {
      _iterator17.f();
    }
    var _iterator18 = _createForOfIteratorHelper(g.containers),
      _step18;
    try {
      for (_iterator18.s(); !(_step18 = _iterator18.n()).done;) {
        var _c = _step18.value;
        if (_c.done) continue;
        var tx = Math.floor(_c.x / TS),
          ty = Math.floor(_c.y / TS);
        if (!g.explored[ty * map.w + tx]) continue;
        mctx.fillStyle = 'rgba(255,215,90,.55)';
        mctx.fillRect(ox + _c.x * s - 1, oy + _c.y * s - 1, 2, 2);
      }
      // 敌人
    } catch (err) {
      _iterator18.e(err);
    } finally {
      _iterator18.f();
    }
    var _iterator19 = _createForOfIteratorHelper(g.enemies),
      _step19;
    try {
      for (_iterator19.s(); !(_step19 = _iterator19.n()).done;) {
        var e = _step19.value;
        if (!e.alive || !e.marked) continue;
        mctx.fillStyle = e.def.boss ? '#ff4a8a' : '#ff4a3d';
        mctx.beginPath();
        mctx.arc(ox + e.x * s, oy + e.y * s, e.def.boss ? 4 : 2.2, 0, TAU);
        mctx.fill();
      }
      // 队友
    } catch (err) {
      _iterator19.e(err);
    } finally {
      _iterator19.f();
    }
    var _iterator20 = _createForOfIteratorHelper(g.worms),
      _step20;
    try {
      for (_iterator20.s(); !(_step20 = _iterator20.n()).done;) {
        var w = _step20.value;
        if (!w.alive) continue;
        mctx.fillStyle = w === g.active ? '#ffffff' : w.def.color;
        mctx.beginPath();
        mctx.arc(ox + w.x * s, oy + w.y * s, w === g.active ? 3 : 2.2, 0, TAU);
        mctx.fill();
        if (w === g.active) {
          mctx.strokeStyle = 'rgba(255,255,255,.6)';
          mctx.lineWidth = 1;
          mctx.beginPath();
          mctx.arc(ox + w.x * s, oy + w.y * s, 6, 0, TAU);
          mctx.stroke();
        }
      }
      // 视野矩形
    } catch (err) {
      _iterator20.e(err);
    } finally {
      _iterator20.f();
    }
    mctx.strokeStyle = 'rgba(200,255,160,.25)';
    mctx.lineWidth = 1;
    var vw = this.W / g.camera.zoom * s,
      vh = this.H / g.camera.zoom * s;
    mctx.strokeRect(ox + g.camera.x * s - vw / 2, oy + g.camera.y * s - vh / 2, vw, vh);
    // 最近撤离点方位箭头
    var a = g.active;
    if (a && a.alive && g.nearestExtract) {
      var z = g.nearestExtract;
      var sx = ox + a.x * s,
        sy = oy + a.y * s;
      var ang = Math.atan2(z.y - a.y, z.x - a.x);
      var px = sx + Math.cos(ang) * 20,
        py = sy + Math.sin(ang) * 20;
      mctx.save();
      mctx.translate(px, py);
      mctx.rotate(ang);
      mctx.fillStyle = 'rgba(184,242,74,.85)';
      mctx.beginPath();
      mctx.moveTo(5, 0);
      mctx.lineTo(-3, 3);
      mctx.lineTo(-3, -3);
      mctx.closePath();
      mctx.fill();
      mctx.restore();
      mctx.fillStyle = 'rgba(184,242,74,.75)';
      mctx.font = '9px "JetBrains Mono", monospace';
      mctx.textAlign = 'center';
      mctx.fillText(Math.round(dist(a.x, a.y, z.x, z.y) / 10) + 'm', px, py - 8);
    }
    // 边框
    mctx.strokeStyle = 'rgba(184,242,74,.2)';
    mctx.strokeRect(.5, .5, W - 1, H - 1);
  },
  /* ---------- 角色头像（大厅用） ---------- */drawWormPortrait: function drawWormPortrait(canvas, def, t) {
    var ctx = canvas.getContext('2d');
    var w = canvas.width,
      h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    // 背景网纹
    ctx.strokeStyle = 'rgba(255,255,255,.05)';
    for (var i = 0; i < w; i += 8) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, h);
      ctx.stroke();
    }
    var cx = w / 2 - 6,
      cy = h / 2 + 4;
    var wig = Math.sin(t * 2.5) * .35;
    // 身体
    for (var _i9 = 6; _i9 >= 1; _i9--) {
      var p = _i9 / 6;
      var px = cx - 20 - p * 22,
        py = cy + 10 + Math.sin(t * 2.2 + _i9) * 5 + p * 3;
      var r = 13 * (1 - p * .5);
      ctx.fillStyle = def.colorDark;
      ctx.beginPath();
      ctx.arc(px, py, r + 2, 0, TAU);
      ctx.fill();
      var gr = ctx.createRadialGradient(px - r * .3, py - r * .35, r * .1, px, py, r);
      gr.addColorStop(0, def.color);
      gr.addColorStop(.7, def.color2);
      gr.addColorStop(1, def.colorDark);
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, TAU);
      ctx.fill();
    }
    // 头
    var hr = 23;
    var ay = Math.sin(t * 2.5) * .2 + .2;
    var hx = cx + Math.cos(ay) * 4,
      hy = cy + Math.sin(ay) * 4;
    var hg = ctx.createRadialGradient(hx - hr * .4, hy - hr * .45, hr * .2, hx, hy, hr);
    hg.addColorStop(0, def.color);
    hg.addColorStop(.7, def.color2);
    hg.addColorStop(1, def.colorDark);
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = def.colorDark;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // 眼睛
    for (var _i0 = 0, _arr3 = [-1, 1]; _i0 < _arr3.length; _i0++) {
      var s = _arr3[_i0];
      ctx.fillStyle = '#f6f9ea';
      ctx.beginPath();
      ctx.arc(hx + 10 + s * 3, hy - 3 + s * 6, 6, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#101208';
      ctx.beginPath();
      ctx.arc(hx + 12 + s * 3, hy - 2 + s * 6, 3, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.7)';
      ctx.beginPath();
      ctx.arc(hx + 11 + s * 3, hy - 3 + s * 6, 1.2, 0, TAU);
      ctx.fill();
    }
    // 装备点缀
    if (def.id === 'green') {
      ctx.fillStyle = '#46583a';
      ctx.beginPath();
      ctx.arc(hx - 5, hy - 6, hr * .8, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#8fa05e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hx + 6, hy - 16);
      ctx.lineTo(hx + 12, hy - 34);
      ctx.stroke();
      ctx.fillStyle = '#b8f24a';
      ctx.beginPath();
      ctx.arc(hx + 12, hy - 35, 3, 0, TAU);
      ctx.fill();
    } else if (def.id === 'yellow') {
      ctx.fillStyle = '#c99a12';
      ctx.beginPath();
      ctx.arc(hx - 4, hy - 8, hr * .85, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#ffd24a';
      ctx.beginPath();
      ctx.arc(hx - 6, hy - 10, hr * .68, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#1c1c14';
      ctx.beginPath();
      ctx.arc(hx + 12, hy - 8, 6, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(110,255,200,.9)';
      ctx.beginPath();
      ctx.arc(hx + 12, hy - 8, 3.2, 0, TAU);
      ctx.fill();
    } else {
      ctx.fillStyle = '#4d3574';
      ctx.beginPath();
      ctx.arc(hx - 4, hy - 5, hr * .95, 0, TAU);
      ctx.fill();
      for (var _i1 = 0; _i1 < 4; _i1++) {
        var a = _i1 / 4 * TAU + .6;
        ctx.fillStyle = '#7c5ab8';
        ctx.beginPath();
        ctx.arc(hx + Math.cos(a) * hr * .95, hy + Math.sin(a) * hr * .95, 5.5, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(230,200,255,.6)';
      ctx.fillRect(hx + 8, hy - 9, 12, 6);
    }
  },
  /* ---------- 标题画面背景 ---------- */drawTitleScene: function drawTitleScene(tctx, W, H, t, worms) {
    tctx.setTransform(1, 0, 0, 1, 0, 0);
    // 背景
    var bg = tctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#060a07');
    bg.addColorStop(.5, '#0a100b');
    bg.addColorStop(1, '#040604');
    tctx.fillStyle = bg;
    tctx.fillRect(0, 0, W, H);
    // 光柱
    tctx.save();
    tctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 3; i++) {
      var x = W * (.25 + i * .25) + Math.sin(t * .3 + i) * 40;
      var g = tctx.createLinearGradient(x, 0, x, H);
      g.addColorStop(0, 'rgba(120,200,80,.06)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      tctx.fillStyle = g;
      tctx.beginPath();
      tctx.moveTo(x - 60, 0);
      tctx.lineTo(x + 60, 0);
      tctx.lineTo(x + 180, H);
      tctx.lineTo(x - 180, H);
      tctx.closePath();
      tctx.fill();
    }
    tctx.restore();
    // 地面网格
    tctx.save();
    tctx.strokeStyle = 'rgba(120,160,80,.06)';
    tctx.lineWidth = 1;
    var horizon = H * .62;
    for (var _i10 = 0; _i10 < 14; _i10++) {
      var y = horizon + Math.pow(_i10 / 14, 1.8) * (H - horizon);
      tctx.beginPath();
      tctx.moveTo(0, y);
      tctx.lineTo(W, y);
      tctx.stroke();
    }
    for (var _i11 = -10; _i11 <= 10; _i11++) {
      tctx.beginPath();
      tctx.moveTo(W / 2 + _i11 * 40, horizon);
      tctx.lineTo(W / 2 + _i11 * 220, H);
      tctx.stroke();
    }
    tctx.restore();
    // 三条巨型蛆影
    for (var _i12 = 0; _i12 < worms.length; _i12++) {
      var def = worms[_i12];
      var bx = W * (.18 + _i12 * .3),
        by = horizon + 120 + _i12 % 2 * 40;
      tctx.save();
      tctx.globalAlpha = .13;
      tctx.translate(bx, by);
      var wob = Math.sin(t * 1.4 + _i12 * 2) * 8;
      tctx.fillStyle = def.color;
      for (var k = 7; k >= 0; k--) {
        var p = k / 7;
        var rx = Math.sin(t * 1.2 + k * .7 + _i12) * (10 + p * 26);
        var ry = -p * 120 + wob * p;
        tctx.beginPath();
        tctx.arc(rx, ry, 26 * (1 - p * .6), 0, TAU);
        tctx.fill();
      }
      tctx.restore();
    }
    // 浮尘
    tctx.save();
    for (var _i13 = 0; _i13 < 60; _i13++) {
      var hx = hash2(_i13, 1, 11),
        hy = hash2(_i13, 2, 11);
      var px = (hx * W + t * (6 + hx * 10)) % W;
      var py = (hy * H + Math.sin(t * .5 + _i13) * 20 + t * 4) % H;
      tctx.globalAlpha = .08 + hx * .2;
      tctx.fillStyle = def2(hy);
      tctx.fillRect(px, py, 1.6, 1.6);
    }
    tctx.restore();
    function def2(h) {
      return h > .7 ? '#c8e87a' : '#6f8a5a';
    }
    // 扫描线
    tctx.save();
    tctx.globalAlpha = .05;
    for (var _y2 = 0; _y2 < H; _y2 += 4) {
      tctx.fillStyle = '#000';
      tctx.fillRect(0, _y2, W, 1);
    }
    tctx.restore();
  },
  roundRect: function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
};