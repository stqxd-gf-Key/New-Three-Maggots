const run = require('./cdp.js');
const fs = require('fs'); const os = require('os'); const path = require('path');
const script = `
(async () => {
  const out = {}; const wait = ms => new Promise(r => setTimeout(r, ms));
  try {
    localStorage.clear(); Auth.guest(); Game.gotoHangar(); await wait(300);
    Game.save.credits = 9000000; Game.persist();
    GearUI.open(Game.save); await wait(200);

    // 1) 点槽位 → 列表 → 买第一件
    document.querySelector('.gs-slot[data-slot="vest"]').click(); await wait(250);
    out.ids = [...document.querySelectorAll('.gp-buy')].map(b => b.dataset.id);
    document.querySelectorAll('.gp-row')[1].querySelector('.gp-buy').click(); await wait(300);
    out.vest_equipped = Game.save.gear.vest;
    out.credits1 = Game.save.credits;

    // 2) 再进一次，换成第 4 件（T6）
    document.querySelector('.gs-slot[data-slot="vest"]').click(); await wait(250);
    const rows = [...document.querySelectorAll('.gp-row')];
    out.rowCount = rows.length;
    out.onRow = rows.findIndex(r => r.classList.contains('on'));
    rows[3].querySelector('.gp-buy').click(); await wait(300);
    out.vest_after_swap = Game.save.gear.vest;
    out.credits2 = Game.save.credits;

    // 3) 卸下
    document.querySelector('.gs-slot[data-slot="vest"]').click(); await wait(250);
    const off = document.querySelector('.gp-off');
    out.hasOff = !!off;
    off.click(); await wait(300);
    out.vest_after_off = Game.save.gear.vest;

    // 4) 四个槽位都能开
    const res = {};
    for (const s of ['helmet','vest','rig','bag']) {
      document.querySelector('.gs-slot[data-slot="'+s+'"]').click(); await wait(150);
      res[s] = document.querySelectorAll('.gp-buy').length;
      GearUI.open(Game.save); await wait(120);
    }
    out.slots = res;

    // 5) 背包槽买四级，格子应变 18
    document.querySelector('.gs-slot[data-slot="bag"]').click(); await wait(200);
    document.querySelectorAll('.gp-row')[1].querySelector('.gp-buy').click(); await wait(300);
    out.bag = Game.save.gear.bag;
    out.bagSlots = GearStats.bagSlots(Game.save);
    out.armorNow = GearStats.armor(Game.save);
    out.gearValue = GearStats.gearValue(Game.save);
    out.tainted = GEAR_DEFS.helmet1.id === 'helmet1' && Object.values(GEAR_DEFS).every(d => !!d.id);
    return JSON.stringify(out, null, 1);
  } catch(e) { return JSON.stringify({fatal: String(e && e.stack || e)}); }
})()`;
fs.writeFileSync(path.join(os.tmpdir(), 'gear-swap.js'), script);
run('file:///D:/Games（FFFFFFF）/ThreeGrubs/ThreeGrubs-data/app/index.html', path.join(os.tmpdir(), 'gear-swap.js'), process.argv[2] || null, { w: 1280, h: 860, wait: 2500 })
  .then(r => { console.log(r.out); console.log('LOGS:', r.logs.slice(0,10).join('\n')); })
  .catch(e => { console.error('ERR', e); process.exit(1); });
