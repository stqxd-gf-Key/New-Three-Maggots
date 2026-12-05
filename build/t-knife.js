const run = require('./cdp.js');
const fs = require('fs'); const os = require('os'); const path = require('path');
const script = `
(async () => {
  const out = {}; const wait = ms => new Promise(r => setTimeout(r, ms));
  try {
    localStorage.clear(); Auth.guest(); Game.gotoHangar(); await wait(300);
    Game.save.ownedWeapons = Object.keys(WEAPONS).filter(id=>id!=='knife');
    Game.save.loadout.weapons.green = 'rifle77';
    UI.selectedWorm = 0; UI.knifeMode = false;
    UI.selectedMap = 0; UI.selectedDiff = 0;
    Game.startRaid();
    await wait(1200);
    const g = Game.g, w = g.active;
    out.started = Game.state;
    out.startWeapon = w.weapon.name;
    out.startType = w.weapon.type;
    out.startMag = w.mag;
    out.startReserve = w.reserve;
    out.knifeKey = Game.save.keys.knife;

    // 先打掉几发
    w.fireCd = 0; w.tryFire(g); w.fireCd = 0; w.tryFire(g); w.fireCd = 0; w.tryFire(g);
    out.magAfterShots = w.mag;

    // V 切刀
    w.swapT = 0; w.fireCd = 0;
    const r1 = w.toggleKnife(g);
    out.r1 = r1;
    out.afterKnife_type = w.weapon.type;
    out.afterKnife_name = w.weapon.name;
    out.afterKnife_mag = w.mag;
    out.gunSlot_mag = w.gunSlot.mag;

    // 刀攻击
    w.fireCd = 0; w.swapT = 0;
    const fired = w.tryFire(g);
    out.knifeAttack = fired;
    out.shotsAfterKnife = w.shotsFired;

    // 刀攻击不耗弹
    out.magWhileKnife = w.mag;

    // 再按 V 收刀
    w.swapT = 0;
    const r2 = w.toggleKnife(g);
    out.r2 = r2;
    out.afterGun_type = w.weapon.type;
    out.afterGun_mag = w.mag;
    out.magRestored = w.mag === out.magAfterShots;

    // 动作中不能开火
    w.fireCd = 0; w.swapT = .2;
    out.fireDuringSwap = w.tryFire(g);
    w.swapT = 0;

    // HUD 文本
    out.hudWeapon = document.querySelector('#hud-weapon').textContent;
    w.swapT = 0;
    w.toggleKnife(g);
    UI.updateHud(g);
    out.hudKnife = document.querySelector('#hud-weapon').textContent;
    out.hudReload = document.querySelector('#hud-reload').textContent;
    out.hudMag = document.querySelector('#hud-mag').textContent;

    // 换弹中切刀 → 打断换弹
    w.swapT = 0; w.toggleKnife(g);        // 回枪
    w.swapT = 0; w.startReload();
    out.reloadingBefore = w.reloading;
    // startReload sets reloading only if mag < magMax
    w.mag = 1; w.swapT = 0; w.startReload();
    out.reload2 = w.reloading;
    w.swapT = 0;
    w.toggleKnife(g);
    out.reloadInterrupted = !w.reloading;

    // 跑刀模式不能切
    out.raidKnife = (function(){ const k = new Worm(WORMS[0], 0, 0, true, Object.assign({}, g, {knife:true})); return k.toggleKnife(g); })();

    return JSON.stringify(out, null, 1);
  } catch(e) { return JSON.stringify({fatal: String(e && e.stack || e)}); }
})()`;
fs.writeFileSync(path.join(os.tmpdir(), 'knife-test.js'), script);
run('file:///D:/FFFFFFF/index.html', path.join(os.tmpdir(), 'knife-test.js'), process.argv[2] || null, { w: 1280, h: 800, wait: 2500 })
  .then(r => { console.log(r.out); console.log('LOGS:', r.logs.slice(0,10).join('\n')); })
  .catch(e => { console.error('ERR', e); process.exit(1); });
