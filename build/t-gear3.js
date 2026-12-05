const run = require('./cdp.js');
const fs = require('fs'); const os = require('os'); const path = require('path');
const script = `
(async () => {
  const out = {}; const wait = ms => new Promise(r => setTimeout(r, ms));
  try {
    localStorage.clear(); Auth.guest(); Game.gotoHangar(); await wait(300);
    Game.save.credits = 9000000;
    Game.save.gear.vest = 'vest2';
    Game.persist();
    GearUI.open(Game.save); await wait(200);
    document.querySelector('.gs-slot[data-slot="vest"]').click(); await wait(400);
    out.rows = document.querySelectorAll('.gp-row').length;
    out.ids = [...document.querySelectorAll('.gp-buy')].map(b=>b.dataset.id);
    out.on = document.querySelectorAll('.gp-row.on').length;
    return JSON.stringify(out);
  } catch(e) { return JSON.stringify({fatal: String(e && e.stack || e)}); }
})()`;
fs.writeFileSync(path.join(os.tmpdir(), 'gear-shot.js'), script);
const mobile = process.argv[3] === 'mobile';
run('file:///D:/FFFFFFF/index.html' + (mobile ? '?mobile=1' : ''), path.join(os.tmpdir(), 'gear-shot.js'),
  process.argv[2] || null, { w: mobile ? 430 : 1280, h: mobile ? 900 : 860, wait: 2500 })
  .then(r => { console.log(r.out); }).catch(e => { console.error('ERR', e); process.exit(1); });
