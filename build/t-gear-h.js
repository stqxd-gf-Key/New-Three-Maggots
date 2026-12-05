const run = require('./cdp.js');
const fs = require('fs'); const os = require('os'); const path = require('path');
const script = `
(async () => {
  const out = {}; const wait = ms => new Promise(r => setTimeout(r, ms));
  try {
    localStorage.clear(); Auth.guest(); Game.gotoHangar(); await wait(300);
    Game.save.credits = 5000000; Game.persist();
    GearUI.open(Game.save); await wait(300);
    GearUI.openSlotPicker(Game.save, 'helmet'); await wait(300);
    out.html = document.querySelector('#modal-body').innerHTML.slice(0, 700);
    const b = document.querySelector('.gp-buy');
    out.firstBtn = b.outerHTML;
    out.datasetId = b.dataset.id;
    out.attr = b.getAttribute('data-id');
    out.listIds = GEAR_BY_SLOT('helmet').map(d => d.id);
    return JSON.stringify(out, null, 1);
  } catch(e) { return JSON.stringify({fatal: String(e && e.stack || e)}); }
})()`;
fs.writeFileSync(path.join(os.tmpdir(), 'gear-h.js'), script);
run('file:///D:/FFFFFFF/index.html', path.join(os.tmpdir(), 'gear-h.js'), null, { wait: 2500 })
  .then(r => { console.log(r.out); }).catch(e => console.error('ERR', e));
