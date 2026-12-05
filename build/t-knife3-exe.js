const run = require('./cdp.js');
const fs = require('fs'); const os = require('os'); const path = require('path');
const script = `
(async () => {
  const out = {}; const wait = ms => new Promise(r => setTimeout(r, ms));
  const press = k => window.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
  const release = k => window.dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true }));
  try {
    localStorage.clear(); Auth.guest(); Game.gotoHangar(); await wait(300);
    Game.save.ownedWeapons = Object.keys(WEAPONS).filter(id=>id!=='knife');
    Game.save.loadout.weapons.green = 'rifle77';
    UI.selectedWorm = 0; UI.knifeMode = false;
    UI.selectedMap = 0; UI.selectedDiff = 0;
    Game.startRaid();
    await wait(1500);
    const g = Game.g, w = g.active;

    // ---- 1 普通切刀往返 ----
    press('v'); release('v'); await wait(120);
    out.t1_knife = w.weapon.type === 'knife';
    await wait(400);
    press('v'); release('v'); await wait(120);
    out.t1_gun = w.weapon.type === 'rifle';

    // ---- 2 打空一半再切刀，弹匣保留 ----
    w.mag = 10; w.swapT = 0;
    press('v'); release('v'); await wait(120);
    out.t2_whileKnifeMag = w.mag;
    await wait(400);
    press('v'); release('v'); await wait(120);
    out.t2_restoredMag = w.mag;

    // ---- 3 切刀时按 R 不换弹 ----
    w.mag = 5; w.swapT = 0;
    press('v'); release('v'); await wait(400);
    const before = w.reloading;
    press('r'); release('r'); await wait(120);
    out.t3_reloadBlocked = before === false && w.reloading === false;

    // ---- 4 刀能砍死敌人（把敌人挪到面前） ----
    const e = g.enemies[0];
    if (e) {
      e.x = w.x + 20; e.y = w.y; w.aim = 0;
      const hp0 = e.hp;
      w.fireCd = 0; w.swapT = 0;
      for (let i = 0; i < 12 && e.alive; i++) { w.fireCd = 0; w.tryFire(g); }
      out.t4_enemyHp = { from: hp0, to: e.hp, alive: e.alive };
    }

    // ---- 5 收刀后能开枪 ----
    await wait(400);
    press('v'); release('v'); await wait(400);
    const mag0 = w.mag;
    w.fireCd = 0; w.mag = 10;
    const ok = w.tryFire(g);
    out.t5_fireOk = ok && w.mag === 9;

    // ---- 6 跑刀模式：V 无效 ----
    Game.abandonRaid(); await wait(300);
    UI.knifeMode = true;
    Game.startRaid(); await wait(1200);
    const g2 = Game.g, w2 = g2.active;
    out.t6_startType = w2.weapon.type;
    w2.swapT = 0;
    const r = w2.toggleKnife(g2);
    out.t6_blocked = r.ok === false;
    out.t6_stillKnife = w2.weapon.type === 'knife';

    // ---- 7 键位设置里有 切刀 / 收刀 ----
    out.t7_keyAction = KEY_ACTIONS.some(a => a.id === 'knife' && a.name.includes('切刀'));
    out.t7_default = Game.save.keys.knife;

    return JSON.stringify(out, null, 1);
  } catch(e) { return JSON.stringify({fatal: String(e && e.stack || e)}); }
})()`;
fs.writeFileSync(path.join(os.tmpdir(), 'knife-reg.js'), script);
run('file:///D:/Games（FFFFFFF）/ThreeGrubs/ThreeGrubs-data/app/index.html', path.join(os.tmpdir(), 'knife-reg.js'), null, { w: 1280, h: 800, wait: 2500 })
  .then(r => { console.log(r.out); console.log('LOGS:', r.logs.slice(0,10).join('\n')); })
  .catch(e => { console.error('ERR', e); process.exit(1); });
