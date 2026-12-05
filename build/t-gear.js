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
    await wait(400);
    Game.save.credits = 5000000;
    Game.persist();
    UI.renderHangar(Game.save);

    // 打开装备面板
    document.querySelector('#btn-hangar-gear').click();
    await wait(400);
    out.modalOpen = document.querySelector('#modal').classList.contains('show');
    out.slotCount = document.querySelectorAll('.gs-slot').length;
    out.title = document.querySelector('#modal-title').textContent;

    // 点第一个槽位（头盔）
    const slot = document.querySelector('.gs-slot[data-slot="helmet"]');
    out.hasHelmetSlot = !!slot;
    if (slot) slot.click();
    await wait(400);
    out.pickerRows = document.querySelectorAll('.gp-row').length;
    out.buyBtns = document.querySelectorAll('.gp-buy').length;
    out.bodyHtmlLen = document.querySelector('#modal-body').innerHTML.length;

    // 点第一个“买下并装备”
    const buy = document.querySelector('.gp-buy');
    out.firstBuyText = buy ? buy.textContent : null;
    out.firstBuyId = buy ? buy.dataset.id : null;
    out.btnRect = buy ? JSON.stringify(buy.getBoundingClientRect()) : null;
    if (buy) buy.click();
    await wait(500);
    out.gearAfterBuy = Game.save.gear.helmet;
    out.creditsAfter = Game.save.credits;

    // 再点一次，换成另一个
    out.stillOpen = document.querySelector('#modal').classList.contains('show');
    out.rowsAfter = document.querySelectorAll('.gp-row').length;

    // 用真实鼠标事件点第 2 行
    const rows = [...document.querySelectorAll('.gp-row')];
    out.rowCount2 = rows.length;
    if (rows.length > 1) {
      const b2 = rows[1].querySelector('.gp-buy');
      const r = b2.getBoundingClientRect();
      out.row2 = JSON.stringify({ id: b2.dataset.id, x: r.x + r.width/2, y: r.y + r.height/2, w: r.width, h: r.height });
      out.hit = (document.elementFromPoint(r.x + r.width/2, r.y + r.height/2) || {}).className;
    }
    // 卸下按钮
    const off = document.querySelector('.gp-off');
    out.hasOff = !!off;
    if (off) { off.click(); await wait(300); }
    out.gearAfterOff = Game.save.gear.helmet;

    // 检查元素是否被遮挡
    const s = document.querySelector('.gs-slot[data-slot="vest"]');
    if (s) {
      const r = s.getBoundingClientRect();
      const el = document.elementFromPoint(r.x + r.width/2, r.y + r.height/2);
      out.vestHit = el ? (el.className || el.tagName) : 'none';
      out.vestInSlot = !!(el && el.closest && el.closest('.gs-slot'));
    }
    return JSON.stringify(out, null, 1);
  } catch (e) { return JSON.stringify({ fatal: String(e && e.stack || e) }); }
})()
`;
fs.writeFileSync(path.join(os.tmpdir(), 'gear-test.js'), script);
run('file:///D:/FFFFFFF/index.html', path.join(os.tmpdir(), 'gear-test.js'), process.argv[2] || null, { w: 1280, h: 860, wait: 2500 })
  .then(r => { console.log(r.out); console.log('LOGS:', r.logs.slice(0, 20).join('\n')); })
  .catch(e => { console.error('ERR', e); process.exit(1); });
