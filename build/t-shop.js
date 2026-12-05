const run = require('./cdp.js');
const fs = require('fs'); const os = require('os'); const path = require('path');
const script = `
(async () => {
  const out = {}; const wait = ms => new Promise(r => setTimeout(r, ms));
  try {
    localStorage.clear(); Auth.guest(); Game.gotoHangar(); await wait(400);
    // 只有初始 3 把枪
    Game.save.credits = 900000;
    Game.save.ownedWeapons = ['rifle77','smg9','shot12'];
    Game.save.loadout.weapons.green = 'rifle77';
    UI.selectedWorm = 0; UI.knifeMode = false;
    Game.persist(); UI.renderHangar(Game.save);

    // ---- 军械处：只有两个页签，没有“武器更换” ----
    document.querySelector('#btn-hangar-shop').click(); await wait(400);
    out.shopTitle = document.querySelector('#modal-title').textContent;
    out.shopTabs = [...document.querySelectorAll('.shop-tab')].map(t=>t.textContent.trim());
    out.hasWeaponTab = out.shopTabs.some(t=>t.includes('武器'));
    out.shopItems = document.querySelectorAll('.shop-item').length;
    // 买一个消耗品验证还能用
    document.querySelectorAll('.shop-tab')[1].click(); await wait(200);
    const buy = document.querySelector('.shop-act:not([disabled])');
    const c0 = Game.save.credits;
    if (buy) buy.click(); await wait(200);
    out.consumableBought = Game.save.credits < c0;
    UI.hideModal(); await wait(200);

    // ---- 改枪台：武器列表带购买 ----
    ModUI.open(Game.save); await wait(400);
    out.mtTitle = document.querySelector('#modal-title').textContent;
    out.gunCards = document.querySelectorAll('.mt-gun').length;
    const acts = [...document.querySelectorAll('.mt-gunact')].map(e=>e.dataset.gunact);
    out.gunActs = acts;
    out.hasBuy = acts.includes('buy');
    out.hasEquip = acts.includes('equip');
    out.ar90Label = (() => {
      const card = [...document.querySelectorAll('.mt-gun')].find(c=>c.dataset.gun==='ar90');
      return { small: card.querySelector('small').textContent.trim(), act: card.querySelector('.mt-gunact').textContent.trim() };
    })();

    // ---- 买 AR-90 ----
    const c1 = Game.save.credits;
    const ar90Card = [...document.querySelectorAll('.mt-gun')].find(c=>c.dataset.gun==='ar90');
    ar90Card.querySelector('.mt-gunact').click();
    await wait(400);
    out.boughtAr90 = (Game.save.ownedWeapons||[]).includes('ar90');
    out.equippedAr90 = Game.save.loadout.weapons.green === 'ar90';
    out.spent = c1 - Game.save.credits;
    out.ar90Price = WEAPONS.ar90.price;
    out.titleAfter = document.querySelector('.mt-gun-title b').textContent;

    // ---- 装备另一把已拥有的枪 ----
    const smgCard = [...document.querySelectorAll('.mt-gun')].find(c=>c.dataset.gun==='smg9');
    out.smgAct = smgCard ? smgCard.querySelector('.mt-gunact').textContent.trim() : null;
    if (smgCard) smgCard.querySelector('.mt-gunact').click();
    await wait(300);
    out.equippedSmg = Game.save.loadout.weapons.green === 'smg9';

    // ---- 虫币不足时 ----
    out.debugActs = [...document.querySelectorAll('.mt-gunact')].map(e=>({a:e.dataset.gunact,id:e.dataset.id}));
    Game.save.credits = 10;
    ModUI.render(Game.save); await wait(200);
    const poor = [...document.querySelectorAll('.mt-gunact')].filter(e=>e.dataset.gunact==='buy');
    out.poorLabel = poor.length ? poor[0].className : null;

    // ---- 点卡片本体只是切换查看（不买东西） ----
    const creditsBefore = Game.save.credits;
    ModUI._wid='rifle77'; ModUI.render(Game.save); await wait(200);
    const shotCard = [...document.querySelectorAll('.mt-gun')].find(c=>c.dataset.gun==='rifle77');
    shotCard.click(); await wait(300);
    out.viewOnlyNoSpend = Game.save.credits === creditsBefore;
    out.viewedWeapon = ModUI._wid;
    out.loadoutStillSmg = Game.save.loadout.weapons.green === 'smg9';

    // ---- 大厅顶栏按钮 ----
    out.topbar = [...document.querySelectorAll('.icon-btn')].map(b=>b.textContent.trim());

    return JSON.stringify(out, null, 1);
  } catch(e) { return JSON.stringify({fatal: String(e && e.stack || e)}); }
})()`;
fs.writeFileSync(path.join(os.tmpdir(), 'shop-test.js'), script);
run('file:///D:/FFFFFFF/index.html', path.join(os.tmpdir(), 'shop-test.js'), process.argv[2] || null, { w: 1366, h: 860, wait: 2500 })
  .then(r => { console.log(r.out); console.log('LOGS:', r.logs.slice(0,10).join('\n')); })
  .catch(e => { console.error('ERR', e); process.exit(1); });
