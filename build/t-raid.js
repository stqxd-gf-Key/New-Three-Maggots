const run = require('../build/cdp.js');
const fs = require('fs');
const os = require('os');
const path = require('path');

const script = `
(async () => {
  const out = {};
  try {
    try { localStorage.clear(); } catch(e){}
    const wait = ms => new Promise(r => setTimeout(r, ms));
    Auth.guest();
    Game.gotoHangar();
    await wait(400);
    Game.save.credits = 9000000;
    Game.save.ownedWeapons = Object.keys(WEAPONS).filter(id=>id!=='knife');
    Game.save.loadout.weapons.green = 'lmg9';
    UI.selectedWorm = 0;
    // 弹鼓 + 快拔 + 4倍镜
    ['mag_drum','comp2','sight_4x','stock_hv'].forEach(m => ModSystem.install(Game.save, 'lmg9', m));
    out.modCount = ModSystem.count(Game.save, 'lmg9');
    // 开一把
    UI.selectedMap = 0;
    UI.selectedDiff = 0;
    Game.startRaid();
    await wait(1200);
    const g = Game.g;
    out.state = Game.state;
    const w = g.active;
    out.weaponName = w.weapon.name;
    out.magMax = w.magMax;
    out.isModded = !!w.weapon.modded;
    out.baseMag = WEAPONS.lmg9.mag;
    out.moveMul = w.moveMul;
    out.reload = w.weapon.reload;
    out.hudWeapon = document.querySelector('#hud-weapon') ? document.querySelector('#hud-weapon').textContent : null;
    out.hudMag = document.querySelector('#hud-mag') ? document.querySelector('#hud-mag').textContent : null;
    // 打几枪
    const mag0 = w.mag;
    g.inputState.fire = true;
    // 把相机目标拉到一个空方向
    w.aim = 0;
    for (let i=0;i<40;i++) { w.fireCd = 0; w.tryFire(g); }
    g.inputState.fire = false;
    out.magAfter = w.mag;
    out.fired = mag0 - w.mag;
    out.bullets = g.bullets.length;
    // 换弹时间
    w.mag = 1; w.startReload();
    out.reloadT = w.reloadT;
    // 截一张战斗画面
    return JSON.stringify(out);
  } catch (e) { out.fatal = String(e && e.stack || e); return JSON.stringify(out); }
})()
`;
fs.writeFileSync(path.join(os.tmpdir(), 'mod-raid.js'), script);
run('file:///D:/FFFFFFF/index.html', path.join(os.tmpdir(), 'mod-raid.js'), process.argv[2] || null, { w: 1280, h: 800, wait: 2500 })
  .then(r => { console.log(r.out); console.log('LOGS:', r.logs.slice(0, 20).join('\n')); })
  .catch(e => { console.error('ERR', e); process.exit(1); });
