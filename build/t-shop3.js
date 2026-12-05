const run = require('./cdp.js');
const fs = require('fs'); const os = require('os'); const path = require('path');
const mobile = process.argv[3] === 'mobile';
const script = `
(async () => {
  const out = {}; const wait = ms => new Promise(r => setTimeout(r, ms));
  try {
    localStorage.clear(); Auth.guest(); Game.gotoHangar(); await wait(400);
    Game.save.credits = 900000;
    Game.save.ownedWeapons = ['rifle77','smg9','shot12'];
    UI.selectedWorm = 0;
    Game.persist(); UI.renderHangar(Game.save);
    document.querySelector('#btn-hangar-shop').click(); await wait(400);
    out.title = document.querySelector('#modal-title').textContent;
    out.tabs = [...document.querySelectorAll('.shop-tab')].map(t=>t.textContent.trim());
    out.items = document.querySelectorAll('.shop-item').length;
    out.note = document.querySelector('.shop-note').innerText.slice(0, 80);
    out.overflow = document.querySelector('#modal-body').scrollWidth > document.querySelector('#modal-body').clientWidth + 2;
    return JSON.stringify(out);
  } catch(e) { return JSON.stringify({fatal: String(e && e.stack || e)}); }
})()`;
fs.writeFileSync(path.join(os.tmpdir(), 'shop-shot.js'), script);
run('file:///D:/FFFFFFF/index.html' + (mobile ? '?mobile=1' : ''), path.join(os.tmpdir(), 'shop-shot.js'),
  process.argv[2] || null, { w: mobile ? 430 : 1366, h: mobile ? 900 : 860, wait: 2500 })
  .then(r => { console.log(r.out); }).catch(e => { console.error('ERR', e); process.exit(1); });
