// 校验 ES5 产物：语法必须是 ES5，且所有文件都能在无现代 API 的环境里加载
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const babel = require('./babeltool/node_modules/@babel/core');

const DIR = path.resolve(__dirname, 'es5', 'js');
const files = fs.readdirSync(DIR).filter(f => f.endsWith('.js')).sort();

let pass = 0, fail = 0;
const ok = (n, c, e) => { if (c) { pass++; console.log('  PASS  ' + n); } else { fail++; console.log('  FAIL  ' + n + (e ? ' -> ' + e : '')); } };

// 用 Babel 的 parser 检查是否还有 ES6+ 语法
const parser = require('./babeltool/node_modules/@babel/core');
console.log('=== ES5 产物语法检查 ===');
const es6Patterns = [
  { n: 'let/const', re: /^\s*(?:const|let)\s+[A-Za-z_$]/m },
  { n: '箭头函数', re: /=>/ },
  { n: 'class', re: /^\s*class\s+[A-Za-z_$]/m },
  { n: '模板字符串', re: /`/ },
  { n: '可选链', re: /\?\.(?!\.)/ },
  { n: '空值合并', re: /\?\?/ },
  { n: 'for-of', re: /for\s*\(\s*(?:var|const|let)\s+\w+\s+of\s/ },
  { n: '展开语法', re: /\.\.\.[A-Za-z_$\[{]/ },
  { n: 'async 函数', re: /\basync\s+function|\basync\s*\(/ },
];
let bad = 0;
for (const f of files) {
  const src = fs.readFileSync(path.join(DIR, f), 'utf8');
  const hits = es6Patterns.filter(p => p.re.test(src)).map(p => p.n);
  if (hits.length) { bad++; console.log(`  ${f.padEnd(14)} 残留: ${hits.join(', ')}`); }
}
ok(`18 个文件均已无 ES6+ 语法`, bad === 0, bad + ' 个文件有残留');

// 逐文件在沙箱中加载（模拟老浏览器）
console.log('\n=== 老浏览器环境加载测试 ===');
function makeSandbox() {
  // 宽松的 DOM 桩：任何属性访问都返回一个可调用/可赋值的占位
  const makeEl = () => {
    const store = {
      style: { setProperty() {}, removeProperty() {}, getPropertyValue() { return ''; } },
      classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
      dataset: {},
      children: [],
      width: 800, height: 600,
      appendChild() {}, removeChild() {}, addEventListener() {}, removeEventListener() {},
      getContext() { return makeCtx(); },
      getBoundingClientRect() { return { left: 0, top: 0, width: 800, height: 600 }; },
      querySelector() { return makeEl(); }, querySelectorAll() { return []; },
      setAttribute() {}, getAttribute() { return null; },
      focus() {}, blur() {}, click() {},
    };
    return new Proxy(store, {
      get(t, k) { return k in t ? t[k] : undefined; },
      set(t, k, v) { t[k] = v; return true; },
    });
  };
  // 2D canvas context 桩
  const makeCtx = () => {
    const c = {
      canvas: { width: 800, height: 600 },
      save() {}, restore() {}, setTransform() {}, translate() {}, scale() {}, rotate() {},
      beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arc() {}, ellipse() {},
      rect() {}, fill() {}, stroke() {}, fillRect() {}, strokeRect() {}, clearRect() {},
      fillText() {}, strokeText() {}, measureText() { return { width: 10 }; },
      createRadialGradient() { return { addColorStop() {} }; },
      createLinearGradient() { return { addColorStop() {} }; },
      createPattern() { return null; },
      drawImage() {}, putImageData() {}, getImageData() { return { data: new Uint8ClampedArray(4) }; },
      setLineDash() {},
    };
    return c;
  };
  const sb = {
    console, Math, JSON, Date, Object, Array, String, Number, Boolean, Infinity, NaN,
    setTimeout: (fn) => { try { fn(); } catch (e) {} },
    clearTimeout: () => {}, setInterval: () => {}, clearInterval: () => {},
    btoa: (s) => Buffer.from(String(s), 'binary').toString('base64'),
    atob: (s) => Buffer.from(String(s), 'base64').toString('binary'),
    isNaN, parseInt, parseFloat, encodeURIComponent, decodeURIComponent,
    Uint8Array, Int8Array, Uint16Array, Int16Array, Uint32Array, Int32Array, Float32Array, Float64Array, ArrayBuffer, DataView,
    Error, TypeError, RangeError, SyntaxError, RegExp, Function,
    XMLHttpRequest: function () {
      this.readyState = 0; this.status = 0; this.responseText = ''; this._h = {};
      this.open = function () { this.readyState = 1; };
      this.setRequestHeader = function () {};
      this.getResponseHeader = function () { return null; };
      this.send = function () { this.readyState = 4; this.status = 200; this.responseText = '{}'; if (this.onreadystatechange) this.onreadystatechange(); };
    },
  };
  sb.window = sb;
  sb.document = {
    getElementById: () => makeEl(), querySelector: () => makeEl(), querySelectorAll: () => [],
    createElement: () => makeEl(),
    addEventListener: () => {}, body: makeEl(), documentElement: makeEl(), head: makeEl(),
  };
  sb.location = { href: 'http://x/', search: '', hostname: 'x' };
  sb.addEventListener = () => {};
  sb.removeEventListener = () => {};
  sb.dispatchEvent = () => {};
  sb.innerWidth = 1280; sb.innerHeight = 720;
  sb.devicePixelRatio = 1;
  sb.setTimeout = sb.setTimeout;
  sb.setInterval = sb.setInterval;
  sb.navigator = { userAgent: 'node' };
  sb.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
  sb.requestAnimationFrame = (fn) => 0;
  sb.cancelAnimationFrame = () => {};
  sb.performance = { now: () => 0 };
  sb.Audio = function () { return { play(){}, pause(){}, addEventListener(){} }; };
  vm.createContext(sb);
  vm.runInContext(`delete Promise; delete fetch; delete TextEncoder; delete Set; delete Map;
    delete Array.from; delete String.prototype.includes; delete String.prototype.padStart;
    delete String.prototype.startsWith; delete Array.prototype.includes;
    delete Object.entries; delete Object.values; delete Object.fromEntries; delete Object.assign;`, sb);
  return sb;
}

const sb = makeSandbox();
const loadOrder = ['compat.js', 'util.js', 'audio.js', 'data.js', 'gear.js', 'mod.js', 'render.js',
  'mapgen.js', 'entity.js', 'ui.js', 'gear-ui.js', 'mod-ui.js', 'game.js', 'cloud.js', 'auth.js', 'coop.js', 'mobile.js', 'main.js'];

for (const f of loadOrder) {
  const src = fs.readFileSync(path.join(DIR, f), 'utf8');
  try {
    vm.runInContext(src, sb, { filename: f });
    ok(`加载 ${f}`, true);
  } catch (e) {
    ok(`加载 ${f}`, false, e.message.split('\n')[0]);
  }
}

console.log('\n=== 核心对象存在性 ===');
for (const [label0, expr] of [
  ['__GRUB_COMPAT__', '__GRUB_COMPAT__ === true'],
  ['TextEncoder 已补', 'typeof TextEncoder === "function"'],
  ['Promise 已补', 'typeof Promise === "function"'],
  ['fetch 已补', 'typeof fetch === "function"'],
  ['Object.entries 已补', 'typeof Object.entries === "function"'],
  ['Array.from 已补', 'typeof Array.from === "function"'],
  ['Store 存在', 'typeof Store === "object"'],
  ['ITEMS 非空', 'typeof ITEMS === "object" && ITEMS.length > 0'],
  ['CONTAINERS 非空', 'typeof CONTAINERS === "object" && CONTAINERS.length > 0'],
  ['保险箱有 crack 字段', 'CONTAINERS.some(function(c){return c.id === "safe" && c.crack > 0})'],
  ['tear dropRate=0.0001', 'ITEMS_BY_ID.tear.dropRate === 0.0001'],
]) {
  try { ok(label0, vm.runInContext(expr, sb) === true); } catch (e) { ok(label0, false, e.message); }
}

console.log(`\n========== ${pass} passed, ${fail} failed ==========`);
process.exit(fail ? 1 : 0);
