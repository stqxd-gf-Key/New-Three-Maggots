const run = require('../build/cdp.js');
const fs = require('fs');
const os = require('os');
const path = require('path');

// 在 exe 解包出来的目录里跑一遍，确认 exe 内嵌版本可用
const script = `
(async () => {
  const out = {};
  try {
    try { localStorage.clear(); } catch(e){}
    const wait = ms => new Promise(r => setTimeout(r, ms));
    Auth.guest();
    Game.gotoHangar();
    await wait(400);
    Game.save.credits = 3000000;
    Game.save.ownedWeapons = Object.keys(WEAPONS);
    UI.selectedWorm = 0;
    Game.save.loadout.weapons.green = 'ak_grub';
    // 用 UI 点击流程：打开改枪台 → 选弹匣槽 → 点“购买并装配”
    document.querySelector('#btn-hangar-mod').click();
    await wait(400);
    out.opened = document.querySelector('#modal').classList.contains('show');
    out.guns = [...document.querySelectorAll('.mt-gun')].map(b => b.textContent.split('\\n')[0].trim());
    const magSlot = [...document.querySelectorAll('.mt-slot')].find(b => b.dataset.slot === 'mag');
    magSlot.click(); await wait(200);
    out.items = [...document.querySelectorAll('.mt-item b')].map(b => b.textContent.trim());
    const drum = [...document.querySelectorAll('.mt-item')].find(d => d.textContent.includes('大容量弹鼓'));
    out.drumFound = !!drum;
    if (drum && drum.querySelector('.mt-act')) { drum.querySelector('.mt-act').click(); await wait(300); }
    out.magInstalled = (ModSystem.installed(Game.save, 'ak_grub', 'mag') || {}).name;
    out.akMag = ModSystem.effective(Game.save, 'ak_grub').mag;
    // 卸下
    const drum2 = [...document.querySelectorAll('.mt-item')].find(d => d.dataset === undefined && d.textContent.includes('大容量弹鼓'));
    const btn = drum2 && drum2.querySelector('.mt-act');
    out.unloadLabel = btn ? btn.textContent.trim() : null;
    if (btn) { btn.click(); await wait(300); }
    out.akMagAfterUnload = ModSystem.effective(Game.save, 'ak_grub').mag;
    // 平台切换
    const sgBtn = [...document.querySelectorAll('.mt-plat')].find(b => b.dataset.plat === 'sg');
    sgBtn.click(); await wait(300);
    out.sgGuns = [...document.querySelectorAll('.mt-gun')].map(b => b.textContent.split('\\n')[0].trim());
    out.sgSlots = [...document.querySelectorAll('.mt-slot b')].map(b => b.textContent.trim());
    // 买 SG 缩口器
    const sgMuzzle = [...document.querySelectorAll('.mt-slot')].find(b => b.dataset.slot === 'muzzle');
    sgMuzzle.click(); await wait(200);
    const choke = [...document.querySelectorAll('.mt-item')].find(d => d.textContent.includes('缩口器'));
    out.chokeAvail = !!choke;
    // 检查 AR 配件库里没有缩口器
    const arBtn = [...document.querySelectorAll('.mt-plat')].find(b => b.dataset.plat === 'ar');
    arBtn.click(); await wait(300);
    out.arHasChoke = [...document.querySelectorAll('.mt-item b')].some(b => b.textContent.includes('缩口器'));
    out.credits = Game.save.credits;
    // 统计与战备
    out.score = UI.gearScore(Game.save, 'green');
    out.prepModRow = [...document.querySelectorAll('#loadout-list .lo-item')].map(x=>x.textContent.trim()).filter(t=>t.includes('改装')).join(' | ');
  } catch (e) { out.fatal = String(e && e.stack || e); }
  return JSON.stringify(out);
})()
`;
fs.writeFileSync(path.join(os.tmpdir(), 'mod-e2e.js'), script);
const target = process.argv[2];
run(target, path.join(os.tmpdir(), 'mod-e2e.js'), process.argv[3] || null, { w: 1366, h: 880, wait: 2500 })
  .then(r => { console.log(r.out); console.log('LOGS:', r.logs.slice(0, 20).join('\n')); })
  .catch(e => { console.error('ERR', e); process.exit(1); });
