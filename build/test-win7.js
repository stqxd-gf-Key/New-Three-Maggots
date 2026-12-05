// 模拟 Win7/IE11 环境：抽掉所有现代 API，验证 compat.js 能否补齐
const fs = require('fs');
const vm = require('vm');
const base = 'D:/FFFFFFF/js/';

const sandbox = {
  console, Math, JSON, Date, Object, Array, String, Number, Boolean, Infinity, NaN,
  setTimeout: (fn) => fn(), clearTimeout: () => {}, setInterval: () => {}, clearInterval: () => {},
  btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
  atob: (s) => Buffer.from(s, 'base64').toString('binary'),
};
sandbox.window = sandbox;
vm.createContext(sandbox);

// 模拟 old IE：删掉现代 API（在 context 内删除才有效）
vm.runInContext(`
  delete Promise; delete fetch; delete TextEncoder; delete Set; delete Map;
  delete Array.from;
  delete String.prototype.includes;
  delete String.prototype.padStart;
  delete String.prototype.startsWith;
  delete Array.prototype.includes;
  delete Object.entries;
  delete Object.values;
  delete Object.fromEntries;
  delete Object.assign;
`, sandbox);

const T = (expr) => vm.runInContext(expr, sandbox);

// 老浏览器虽无 fetch，但有 XMLHttpRequest（fetch 垫片依赖它）
sandbox.XMLHttpRequest = function () {
  this.readyState = 0; this.status = 0; this.statusText = '';
  this.responseText = '';
  this._h = {};
  this.open = (m, u) => { this._m = m; this._u = u; this.readyState = 1; };
  this.setRequestHeader = (k, v) => { this._h[k] = v; };
  this.getResponseHeader = (k) => this._h['__resp_' + k.toLowerCase()] || null;
  this.send = (body) => {
    // 模拟服务端返回
    this.readyState = 4; this.status = 200; this.statusText = 'OK';
    this._h['__resp_content-type'] = 'application/json';
    this.responseText = JSON.stringify({ ok: true, echo: body || null, method: this._m, url: this._u });
    if (this.onreadystatechange) this.onreadystatechange();
  };
};
let pass = 0, fail = 0;
const ok = (name, cond, extra) => {
  if (cond) { pass++; console.log('  PASS  ' + name); }
  else { fail++; console.log('  FAIL  ' + name + (extra !== undefined ? ' -> ' + extra : '')); }
};

console.log('=== 模拟环境确认（补丁前应该是缺的）===');
ok('无 Promise', T('typeof Promise') === 'undefined');
ok('无 fetch', T('typeof fetch') === 'undefined');
ok('无 TextEncoder', T('typeof TextEncoder') === 'undefined');
ok('无 Array.from', T('typeof Array.from') === 'undefined');
ok('无 Object.entries', T('typeof Object.entries') === 'undefined');
ok('无 String.includes', T('typeof String.prototype.includes') === 'undefined');

console.log('\n=== 加载 compat.js ===');
const code = fs.readFileSync(base + 'compat.js', 'utf8');
try {
  vm.runInContext(code, sandbox, { filename: 'compat.js' });
  console.log('  加载成功');
} catch (e) {
  console.log('  加载失败: ' + e.message);
  process.exit(1);
}

console.log('\n=== 补丁后验证 ===');
ok('Promise 已补', T('typeof Promise') === 'function', T('typeof Promise'));
ok('Promise.resolve 可用', T('typeof Promise.resolve') === 'function');
ok('Promise 实例 then 可执行', (() => {
  T('Promise.resolve(42).then(function(v){ __r = v; })');
  return T('__r') === 42;
})(), T('__r'));
ok('fetch 已补', T('typeof fetch') === 'function', T('typeof fetch'));
ok('fetch 走 XHR 能取回 JSON', (() => {
  let got = null;
  T(`fetch("https://x/rpc/register_player",{method:"POST",headers:{"Content-Type":"application/json"},body:'{"a":1}'})
       .then(function(r){ return r.json(); })
       .then(function(d){ __fetchResult = d; });`);
  got = T('__fetchResult');
  return got && got.ok === true && got.method === 'POST' && got.echo === '{"a":1}';
})(), T('__fetchResult && JSON.stringify(__fetchResult)'));
ok('Set 已补', T('typeof Set') === 'function');

const te = T('new TextEncoder().encode("AB")');
ok('TextEncoder 编码 ASCII', te.length === 2 && te[0] === 65 && te[1] === 66);

const te2 = T('Array.from(new TextEncoder().encode("蛆"))');
ok('TextEncoder 编码中文「蛆」为 3 字节', te2.length === 3, te2.join(','));

const te3 = T('Array.from(new TextEncoder().encode("😀"))');
ok('TextEncoder 编码 emoji 为 4 字节(代理对)', te3.length === 4, te3.join(','));

ok('Array.from(NodeList 风格)', (() => {
  const r = T('Array.from({length:3,0:"a",1:"b",2:"c"}).length');
  return r === 3;
})());
ok('String.includes', T('"hello".includes("ell")') === true);
ok('String.padStart', T('"7".padStart(3,"0")') === '007');
ok('Array.includes', T('[1,2,3].includes(2)') === true);
ok('Object.entries', T('Object.entries({a:1,b:2}).length') === 2);
ok('Object.fromEntries', T('Object.fromEntries([["x",1],["y",2]]).y') === 2);
ok('Object.values', T('Object.values({a:5,b:7})[1]') === 7);
ok('Object.assign', T('Object.assign({},{z:9}).z') === 9);
ok('__GRUB_COMPAT__ 标记已设置', T('__GRUB_COMPAT__') === true);

console.log('\n=== 关键：util.js 的存档加密流程能跑通 ===');
const utilSrc = fs.readFileSync(base + 'util.js', 'utf8');
const xorMatch = utilSrc.match(/function xorBytes[\s\S]*?\n\}/);
try {
  vm.runInContext(xorMatch[0], sandbox, { filename: 'util-xor' });

  const ascii = T(`
    var b = new TextEncoder().encode("ABC");
    var orig = Array.from(b).join(",");
    xorBytes(b, "key");
    var enc = Array.from(b).join(",");
    xorBytes(b, "key");
    JSON.stringify({orig:orig, enc:enc, dec:Array.from(b).join(",")})
  `);
  const a = JSON.parse(ascii);
  ok('xorBytes 加密确实改变了数据', a.orig !== a.enc, ascii);
  ok('xorBytes 两次异或可完整还原', a.orig === a.dec, ascii);

  const zh = T(`
    var s = "三个蛆行动存档测试";
    var b2 = new TextEncoder().encode(s);
    var n = b2.length;
    var orig2 = Array.from(b2).join(",");
    xorBytes(b2, "ThreeGrubs|2026|local");
    xorBytes(b2, "ThreeGrubs|2026|local");
    JSON.stringify({len:n, same: orig2 === Array.from(b2).join(",")})
  `);
  const z = JSON.parse(zh);
  ok('中文 9 字 → 27 字节', z.len === 27, 'len=' + z.len);
  ok('中文存档 xor 往返无损', z.same === true, zh);
} catch (e) {
  ok('xorBytes 流程', false, e.message);
}

console.log('\n=== auth.js 的纯 JS SHA-256 兜底 ===');
const authSrc = fs.readFileSync(base + 'auth.js', 'utf8');
const lines = authSrc.split(/\r?\n/);
let start = -1, end = -1;
for (let i = 0; i < lines.length; i++) {
  if (start < 0 && /纯 JS SHA-256/.test(lines[i])) start = i;
  if (start >= 0 && end < 0 && /sha256Hex|function sha256/.test(lines[i])) {
    // 找到函数结束处：向后找到第一个顶格 }
    for (let j = i; j < lines.length; j++) {
      if (/^\}/.test(lines[j])) { end = j; break; }
    }
    break;
  }
}
if (start >= 0 && end > start) {
  const seg = lines.slice(start, end + 1).join('\n').replace(/^const /gm, 'var ');
  try {
    vm.runInContext(seg, sandbox, { filename: 'auth-sha' });
    const digest = T('sha256Hex("abc")');
    ok('SHA-256("abc") 结果正确', digest === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', digest);
    const d2 = T('sha256Hex("三个蛆")');
    ok('SHA-256 中文可算（64 位十六进制）', typeof d2 === 'string' && d2.length === 64, d2);
  } catch (e) {
    ok('SHA-256 兜底', false, e.message);
  }
} else {
  console.log('  SKIP 未定位到 SHA-256 段（start=' + start + ' end=' + end + '）');
}

console.log(`\n========== ${pass} passed, ${fail} failed ==========`);
process.exit(fail ? 1 : 0);
