// 用 acorn 级别的手写扫描查 ES6+ 语法残留（Win7 浏览器会整文件语法错误）
const fs = require('fs');
const path = 'D:/FFFFFFF/js/';
const files = fs.readdirSync(path).filter(f => f.endsWith('.js'));

// 逐条扫描：每个匹配给出文件+行号
const rules = [
  { name: '可选链 ?.', re: /\?\.(?!\.)/ },
  { name: '空值合并 ??', re: /\?\?/ },
  { name: '逻辑赋值 ||= &&=', re: /\|\|=|&&=/ },
  { name: '解构 let {a} =', re: /(?:const|let|var)\s*[\[{][^\]}]*[\]}]\s*=\s*/ },
  { name: '默认参数 function(a=1)', re: /function\s*[\w$]*\s*\([^)]*\w\s*=\s*[^=)]+\)/ },
  { name: 'class 语法', re: /^\s*class\s+[A-Za-z_$]/m },
  { name: '箭头函数 =>', re: /=>/ },
  { name: '模板字符串 `', re: /`/ },
  { name: '展开 ...', re: /\.\.\.[A-Za-z_$\[{]/ },
  { name: '计算属性名 {[x]:', re: /\{\s*\[[^\]]+\]\s*:/ },
  { name: 'async 函数', re: /\basync\s+(?:function|\()/ },
  { name: 'await', re: /\bawait\s+/ },
  { name: 'for...of', re: /for\s*\(\s*(?:const|let|var)\s+\w+\s+of\s/ },
  { name: 'Object 简写方法', re: /^\s*[A-Za-z_$][\w$]*\s*\([^)]*\)\s*\{/m },
];

const skip = new Set(['compat.js']); // 兼容层本身用 ES5 写，但内部必然含一些现代写法说明

let total = 0;
for (const f of files) {
  const src = fs.readFileSync(path + f, 'utf8');
  const lines = src.split(/\r?\n/);
  const found = {};
  lines.forEach((ln, i) => {
    // 跳过注释行
    const t = ln.trim();
    if (t.startsWith('//') || t.startsWith('/*') || t.startsWith('*')) return;
    for (const r of rules) {
      if (r.re.test(ln)) {
        (found[r.name] = found[r.name] || []).push(i + 1);
      }
    }
  });
  const keys = Object.keys(found);
  if (keys.length) {
    console.log(`\n### ${f}`);
    for (const k of keys) {
      const n = found[k].length;
      const sample = found[k].slice(0, 3).join(', ');
      console.log(`  ${k.padEnd(22)} ${String(n).padStart(4)} 处   行: ${sample}${n > 3 ? ' ...' : ''}`);
      total += n;
    }
  }
}
console.log(`\n总计 ${total} 处疑似 ES6+ 语法`);
