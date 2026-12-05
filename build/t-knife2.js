const run = require('./cdp.js');
const fs = require('fs'); const os = require('os'); const path = require('path');
const script = `
(async () => {
  const out = {}; const wait = ms => new Promise(r => setTimeout(r, ms));
  const press = (k) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
  };
  const release = (k) => {
    window.dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true }));
  };
  try {
    localStorage.clear(); Auth.guest(); Game.gotoHangar(); await wait(300);
    Game.save.ownedWeapons = Object.keys(WEAPONS).filter(id=>id!=='knife');
    Game.save.loadout.weapons.green = 'rifle77';
    UI.selectedWorm = 0; UI.knifeMode = false;
    UI.selectedMap = 0; UI.selectedDiff = 0;
    Game.startRaid();
    await wait(1500);
    const g = Game.g, w = g.active;

    // 真实按键 V
    press('v'); release('v');
    await wait(80);
    out.pressV_type = w.weapon.type;
    out.pressV_hud = document.querySelector('#hud-weapon').textContent;
    out.pressV_reload = document.querySelector('#hud-reload').textContent;
    out.pressV_mag = document.querySelector('#hud-mag').textContent;
    out.pressV_feed = [...document.querySelectorAll('#event-feed .feed-line, #event-feed div')].map(d=>d.textContent).slice(-2);

    // 再按 V
    await wait(400);
    press('v'); release('v');
    await wait(80);
    out.pressV2_type = w.weapon.type;
    out.pressV2_hud = document.querySelector('#hud-weapon').textContent;
    out.pressV2_mag = document.querySelector('#hud-mag').textContent;

    // 切刀后截图用状态：切到刀
    await wait(400);
    press('v'); release('v');
    await wait(300);
    out.finalType = w.weapon.type;

    // 再测：打到一半切刀，弹匣保留
    return JSON.stringify(out, null, 1);
  } catch(e) { return JSON.stringify({fatal: String(e && e.stack || e)}); }
})()`;
fs.writeFileSync(path.join(os.tmpdir(), 'knife-key.js'), script);
run('file:///D:/FFFFFFF/index.html', path.join(os.tmpdir(), 'knife-key.js'), process.argv[2] || null, { w: 1280, h: 800, wait: 2500 })
  .then(r => { console.log(r.out); console.log('LOGS:', r.logs.slice(0,10).join('\n')); })
  .catch(e => { console.error('ERR', e); process.exit(1); });
