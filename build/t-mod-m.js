const run = require('../build/cdp.js');
const fs = require('fs');
const os = require('os');
const path = require('path');

const script = `
(async () => {
  const out = {};
  try {
  // 清空存档，避免旧账号状态
  try { localStorage.clear(); } catch(e){}
  const wait = ms => new Promise(r => setTimeout(r, ms));
  window.addEventListener('error', e => { out.jsErr = String(e.message); });
  // 游客进入，跳过登录
  try { Auth.guest(); } catch(e) { out.guestErr = String(e); }
  try { Game.gotoHangar(); } catch(e) { out.gotoErr = String(e); }
  await wait(500);
  out.screen = UI.currentScreen;
  out.hasBtn = !!document.querySelector('#btn-hangar-mod');
  // 给测试账号一笔钱和几把枪
  Game.save.credits = 5000000;
  Game.save.ownedWeapons = Object.keys(WEAPONS).filter(id=>id!=='knife');
  Game.save.loadout.weapons.green = 'rifle77';
  UI.selectedWorm = 0;
  // 打开改枪台
  ModUI.open(Game.save);
  await wait(400);
  out.modalShown = document.querySelector('#modal').classList.contains('show');
  out.title = document.querySelector('#modal-title').textContent;
  out.slotCount = document.querySelectorAll('.mt-slot').length;
  out.pickCount = document.querySelectorAll('.mt-item').length;
  out.gunCount = document.querySelectorAll('.mt-gun').length;
  out.statRows = document.querySelectorAll('.mt-stat').length;
  // 装一个补偿器 + 扩容弹匣 + 4 倍镜
  ModSystem.install(Game.save, 'rifle77', 'comp2');
  ModSystem.install(Game.save, 'rifle77', 'mag_x');
  ModSystem.install(Game.save, 'rifle77', 'sight_4x');
  const eff = ModSystem.effective(Game.save, 'rifle77');
  const base = ModSystem.base('rifle77');
  out.eff = { recoil: eff.recoil, mag: eff.mag, spread: eff.spread, range: eff.range, move: eff.move, reload: eff.reload };
  out.base = base;
  out.modValue = ModSystem.value(Game.save, 'rifle77');
  ModUI.open(Game.save);
  await wait(400);
  out.score = UI.gearScore(Game.save, 'green');
  out.weaponValue = WEAPONS.rifle77.value;
  out.gridStats = document.querySelectorAll('.mt-stat').length;
  out.sums = [...document.querySelectorAll('.mt-sums b')].map(b=>b.textContent.trim());
  // 手枪平台槽位应为 2
  ModUI._wid = 'pistol'; ModUI.render(Game.save);
  await wait(200);
  out.pistolSlots = document.querySelectorAll('.mt-slot').length;
  // 切回步枪 + 短枪管做一张图
  ModUI._wid = 'rifle77'; ModUI.render(Game.save);
  await wait(300);
  } catch (e) { out.fatal = String(e && e.stack || e); }
  return JSON.stringify(out);
})()
`;
fs.writeFileSync(path.join(os.tmpdir(), 'mod-test.js'), script);
const shot = process.argv[2] || 'D:\\FFFFFFF\\docs\\assets\\modbench.png';
run('file:///D:/FFFFFFF/index.html?mobile=1', path.join(os.tmpdir(), 'mod-test.js'), shot, { w: 430, h: 900, wait: 3000 })
  .then(r => { console.log(r.out); console.log('LOGS:', r.logs.slice(0, 20).join('\n')); })
  .catch(e => { console.error('ERR', e); process.exit(1); });
