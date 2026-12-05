const run = require('../build/cdp.js');
const fs = require('fs');
const os = require('os');
const path = require('path');

const script = `
(async () => {
  const out = {};
  const wait = ms => new Promise(r => setTimeout(r, ms));
  try {
    localStorage.clear();
    Auth.guest();
    Game.gotoHangar();
    await wait(300);

    // ---------- A：云端有存档，换新设备登录 → 必须拿回云存档 ----------
    Auth.mode = 'login';
    Auth.user = { username: 'Key', hash: 'h' };
    Auth.mergeProfile({
      username: 'Key', credits: 888888, raids: 26, extracts: 9, kills: 94,
      save_data: {
        credits: 777777, lastSaved: Date.now() - 1000,
        stash: [{ id: 'tear', value: 18730029 }],
        unlockedMaps: ['pipes', 'nest'],
        gear: { helmet: 'helmet3' },
        mods: { rifle77: { muzzle: 'comp2' } }, ownedMods: ['comp2'],
        stats: { raids: 26, extracts: 9, kills: 94, earned: 5000000 },
        loadout: { weapons: { green: 'ar90' } }
      }
    });
    out.A_credits = Game.save.credits;
    out.A_stashLen = (Game.save.stash || []).length;
    out.A_stashValue = (Game.save.stash[0] || {}).value;
    out.A_ownedMods = Game.save.ownedMods;
    out.A_weapon = Game.save.loadout.weapons.green;
    out.A_owner = Game.save.owner;
    out.A_gear = (Game.save.gear || {}).helmet;

    // ---------- B：同一个账号再次登录，本机更新（离线打了几把）→ 保留本机 ----------
    Game.save.credits = 900000;
    Game.persist();                      // lastSaved = now
    Auth.mergeProfile({
      username: 'Key', credits: 777777, raids: 26, extracts: 9, kills: 94,
      save_data: { credits: 777777, lastSaved: Date.now() - 600000 }
    });
    out.B_credits = Game.save.credits;   // 应为 900000（本机更新）

    // ---------- C：另一个账号在云端的存档 → 不能被本机 900000 顶掉 ----------
    Auth.mode = 'login';
    Auth.user = { username: 'Other', hash: 'o' };
    Auth.mergeProfile({
      username: 'Other', credits: 2000000, raids: 1, extracts: 1, kills: 3,
      save_data: { credits: 2000000, lastSaved: Date.now() - 999999, stash: [] }
    });
    out.C_credits = Game.save.credits;   // 必须还是 2000000

    // ---------- D：newbie 注册，云端 990000 → 990000，且 Other 存档已归档 ----------
    Auth.mode = 'register';
    Auth.user = { username: 'Bobby', hash: 'b' };
    Auth.mergeProfile({ username: 'Bobby', credits: 990000, raids: 0, extracts: 0, kills: 0, save_data: null });
    out.D_credits = Game.save.credits;
    out.D_otherArchived = (Store.archiveGet('acct:other') || {}).credits;

    // ---------- E：新号跑一把，改枪台/装备能正常保存 ----------
    Game.save.credits = 500000;
    ModSystem.install(Game.save, 'rifle77', 'comp2');
    GearStats.equip(Game.save, 'vest2');
    Game.persist();
    const reloaded = Store.load();
    out.E_mods = Object.keys(reloaded.mods.rifle77 || {});
    out.E_gear = reloaded.gear.vest;
    out.E_credits = reloaded.credits;
    out.E_owner = reloaded.owner;

    out.archives = Object.keys(Store.archiveLoad());
    return JSON.stringify(out, null, 1);
  } catch (e) { return JSON.stringify({ fatal: String(e && e.stack || e) }); }
})()
`;
fs.writeFileSync(path.join(os.tmpdir(), 'acct-reg.js'), script);
run('file:///D:/FFFFFFF/index.html', path.join(os.tmpdir(), 'acct-reg.js'), null, { w: 1280, h: 800, wait: 2500 })
  .then(r => { console.log(r.out); console.log('LOGS:', r.logs.slice(0, 15).join('\n')); })
  .catch(e => { console.error('ERR', e); process.exit(1); });
