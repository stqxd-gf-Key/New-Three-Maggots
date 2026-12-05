/* 用 Babel 把 js/ 下所有脚本降级到 ES5（Win7 / IE11 可执行）
   用法: node build\transpile-es5.js
   输出: build\es5\js\*.js —— 打包脚本会优先用这个目录 */
const fs = require('fs');
const path = require('path');
const babel = require('./babeltool/node_modules/@babel/core');
const presetEnv = require('./babeltool/node_modules/@babel/preset-env');

const SRC = path.resolve(__dirname, '..', 'js');
const OUT = path.resolve(__dirname, 'es5', 'js');

fs.mkdirSync(OUT, { recursive: true });

const files = fs.readdirSync(SRC).filter(f => f.endsWith('.js')).sort();
let totalIn = 0, totalOut = 0, failed = 0;

for (const f of files) {
  const inPath = path.join(SRC, f);
  let src = fs.readFileSync(inPath, 'utf8');
  totalIn += Buffer.byteLength(src, 'utf8');

  // Babel 6/7 对顶层 await 会报错；本项目没有顶层 await，但保险起见先检查
  if (/^\s*await\s/m.test(src)) {
    console.log(`  WARN ${f.padEnd(14)} 含顶层 await，可能无法降级`);
  }

  try {
    const r = babel.transformSync(src, {
      configFile: false,
      babelrc: false,
      sourceType: 'script',      // 关键：这些都是普通 <script>，不是 ES module
      compact: false,
      comments: true,
      presets: [[presetEnv, {
        targets: { ie: '11' },
        modules: false,           // 不要转成 CommonJS
      }]],
      assumptions: {
        // 对应旧版 loose:true，体积更小、运行更快（本项目不依赖这些语义细节）
        setSpreadProperties: true,
        enumerableModuleMeta: true,
        noDocumentAll: true,
      },
      sourceType: 'script',
    });
    fs.writeFileSync(path.join(OUT, f), r.code, 'utf8');
    const outLen = Buffer.byteLength(r.code, 'utf8');
    totalOut += outLen;
    console.log(`  OK   ${f.padEnd(14)} ${String(Buffer.byteLength(src, 'utf8')).padStart(7)} -> ${String(outLen).padStart(7)}`);
  } catch (e) {
    failed++;
    console.log(`  FAIL ${f.padEnd(14)} ${e.message.split('\n')[0]}`);
  }
}

console.log(`\n${files.length - failed}/${files.length} 成功，原始 ${totalIn} 字节 -> ES5 ${totalOut} 字节 (+${Math.round((totalOut / Math.max(1, totalIn) - 1) * 100)}%)`);
process.exit(failed ? 1 : 0);
