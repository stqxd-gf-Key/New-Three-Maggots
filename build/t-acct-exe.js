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

    // ---------- 场景 1：未登录把余额刷到 2199M ----------
    Game.save.credits = BAL.CREDIT_CAP;
    Game.save.owner = 'local';
    Game.persist();
    out.s1_guestCredits = Game.save.credits;
    out.s1_owner = Game.save.owner;

    // ---------- 场景 2：注册一个全新账号（云端无存档，服务端给 990000） ----------
    Auth.mode = 'register';
    Auth.user = { username: 'newbie', hash: 'x'.repeat(64) };
    Auth.mergeProfile({ username: 'newbie', credits: 990000, raids: 0, extracts: 0, kills: 0, save_data: null });
    out.s2_credits = Game.save.credits;
    out.s2_owner = Game.save.owner;
    out.s2_isCap = Game.save.credits >= BAL.CREDIT_CAP;
    out.s2_archivedLocal = !!Store.archiveGet('local');

    // ---------- 场景 3：另一个账号登录，本机有 newbie 的 2199M 存档 ----------
    Game.save.credits = BAL.CREDIT_CAP;   // 让 newbie 刷满
    Game.persist();
    Auth.mode = 'login';
    Auth.user = { username: 'Key', hash: 'y'.repeat(64) };
    Auth.mergeProfile({ username: 'Key', credits: 123456, raids: 5, extracts: 3, kills: 9, save_data: null });
    out.s3_credits = Game.save.credits;
    out.s3_owner = Game.save.owner;
    out.s3_newbieStillArchived = (Store.archiveGet('acct:newbie') || {}).credits;

    // ---------- 场景 4：注册第三个账号，本机是 Key 的档 ----------
    Game.save.credits = 5000; Game.persist();
    Auth.mode = 'register';
    Auth.user = { username: 'third', hash: 'z'.repeat(64) };
    Auth.mergeProfile({ username: 'third', credits: 990000, raids: 0, extracts: 0, kills: 0, save_data: null });
    out.s4_credits = Game.save.credits;
    out.s4_keyStillArchived = (Store.archiveGet('acct:key') || {}).credits;
    out.s4_thirdCredits = (Store.archiveGet('acct:third') || {}).credits;

    // ---------- 场景 5：切回 Key，应拿回 5000 ----------
    Auth.mode = 'login';
    Auth.user = { username: 'Key', hash: 'y'.repeat(64) };
    Auth.mergeProfile({ username: 'Key', credits: 5000, raids: 5, extracts: 3, kills: 9, save_data: null });
    out.s5_credits = Game.save.credits;
    out.s5_owner = Game.save.owner;

    // ---------- 场景 6：旧存档没有 owner 字段（老版本留下的 2199M） ----------
    const legacy = JSON.parse(JSON.stringify(Game.save));
    delete legacy.owner; legacy.credits = BAL.CREDIT_CAP; legacy.economyV2 = true;
    Store.save(legacy);
    Game.save = Store.load();
    if (!Game.save.owner) {
      let lu=''; try { lu = (localStorage.getItem('three_grubs_last_user')||'').trim().toLowerCase(); } catch(e){}
      Game.save.owner = lu ? 'acct:' + lu : 'local';
    }
    out.s6_owner = Game.save.owner;

    // ---------- 场景 7：logout ----------
    Auth.user = { username: 'Key', hash: 'y'.repeat(64) };
    Auth.logout(true);
    out.s7_owner = Game.save.owner;
    out.s7_credits = Game.save.credits;

    out.errors = window.__err || null;
    return JSON.stringify(out, null, 1);
  } catch (e) { return JSON.stringify({ fatal: String(e && e.stack || e) }); }
})()
`;
fs.writeFileSync(path.join(os.tmpdir(), 'acct-test.js'), script);
run('file:///D:/Games（FFFFFFF）/ThreeGrubs/ThreeGrubs-data/app/index.html', path.join(os.tmpdir(), 'acct-test.js'), null, { w: 1280, h: 800, wait: 2500 })
  .then(r => { console.log(r.out); console.log('LOGS:', r.logs.slice(0, 15).join('\n')); })
  .catch(e => { console.error('ERR', e); process.exit(1); });
