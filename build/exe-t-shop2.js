const run = require('./cdp.js');
const fs = require('fs'); const os = require('os'); const path = require('path');
const script = `
(async () => {
  const out = {}; const wait = ms => new Promise(r => setTimeout(r, ms));
  try {
    localStorage.clear(); Auth.guest(); Game.gotoHangar(); await wait(400);
    Game.save.credits = 900000;
    Game.save.ownedWeapons = ['rifle77','smg9','shot12','ak_grub'];
    Game.save.loadout.weapons.green = 'rifle77';
    UI.selectedWorm = 0; UI.knifeMode = false;
    Game.persist(); UI.renderHangar(Game.save);
    ModUI.open(Game.save); await wait(300);

    // AK 已拥有但未装备 → 标签应为 “装备”
    const ak = [...document.querySelectorAll('.mt-gun')].find(c=>c.dataset.gun==='ak_grub');
    out.akLabel = ak.querySelector('.mt-gunact').textContent.trim();
    out.akClass = ak.querySelector('.mt-gunact').className;
    const c0 = Game.save.credits;
    ak.querySelector('.mt-gunact').click(); await wait(350);
    out.akEquipped = Game.save.loadout.weapons.green === 'ak_grub';
    out.noSpend = Game.save.credits === c0;
    out.akNowLabel = [...document.querySelectorAll('.mt-gun')].find(c=>c.dataset.gun==='ak_grub').querySelector('.mt-gunact').textContent.trim();

    // 切到 SG 平台看霰弹枪
    [...document.querySelectorAll('.mt-plat')].find(p=>p.dataset.plat==='sg').click(); await wait(300);
    out.sgGuns = [...document.querySelectorAll('.mt-gun')].map(c=>c.dataset.gun);
    const sg12 = [...document.querySelectorAll('.mt-gun')].find(c=>c.dataset.gun==='shot12');
    out.shot12Label = sg12.querySelector('.mt-gunact').textContent.trim();
    const c1 = Game.save.credits;
    sg12.querySelector('.mt-gunact').click(); await wait(350);
    out.shot12Equipped = Game.save.loadout.weapons.green === 'shot12';
    out.stillNoSpend = Game.save.credits === c1;

    // 买 AS-8
    const as8 = [...document.querySelectorAll('.mt-gun')].find(c=>c.dataset.gun==='auto_shot');
    out.as8Label = as8.querySelector('.mt-gunact').textContent.trim();
    as8.querySelector('.mt-gunact').click(); await wait(400);
    out.boughtAs8 = (Game.save.ownedWeapons||[]).includes('auto_shot');
    out.equippedAs8 = Game.save.loadout.weapons.green === 'auto_shot';

    // 大厅卡片显示新枪
    out.wormCardWeapon = document.querySelector('.worm-weapon') ? document.querySelector('.worm-weapon').textContent.trim() : null;

    // 跑刀模式下能打开改枪台（可以买枪，但不能改）
    UI.knifeMode = true; UI.renderHangar(Game.save);
    ModUI.open(Game.save); await wait(300);
    out.knifeModOpen = document.querySelector('#modal').classList.contains('show');
    out.knifeModGuns = document.querySelectorAll('.mt-gun').length;
    UI.knifeMode = false;

    return JSON.stringify(out, null, 1);
  } catch(e) { return JSON.stringify({fatal: String(e && e.stack || e)}); }
})()`;
fs.writeFileSync(path.join(os.tmpdir(), 'shop2.js'), script);
run('file:///D:/Games（FFFFFFF）/ThreeGrubs/ThreeGrubs-data/app/index.html', path.join(os.tmpdir(), 'shop2.js'), process.argv[2] || null, { w: 1366, h: 860, wait: 2500 })
  .then(r => { console.log(r.out); console.log('LOGS:', r.logs.slice(0,8).join('\n')); })
  .catch(e => { console.error('ERR', e); process.exit(1); });
