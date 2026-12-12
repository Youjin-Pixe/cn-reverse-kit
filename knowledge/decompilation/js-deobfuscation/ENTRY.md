---
name: JS 混淆还原
description: 还原被压缩/混淆的 JavaScript：格式化 beautify、字符串数组与解码函数还原、控制流还原思路、以及 hook 运行时取值。触发词：JS 混淆、javascript 逆向、beautify、字符串数组、解混淆、webpack。
tags: [JavaScript, Web, 混淆, 还原, Node.js]
source: 
  - https://github.com/beautify-web/js-beautify
  - https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/eval
  - https://nodejs.org/api/vm.html
verified: 已核实（js-beautify 仓库与 MIT 许可、MDN eval 文档、Node.js vm 模块文档）；各类混淆器（obfuscator.io 等）的具体还原工具链需人工复核
---

# JS 混淆还原

## 适用场景
- 前端/Node 脚本被压缩或混淆（变量名无意义、字符串被数组化、控制流被改写）。
- 需要读懂签名/加密参数的生成逻辑。
- 前置：确认代码运行环境的依赖（浏览器 API、Node 内置模块）。

## 工具与命令
- js-beautify（MIT）：`npx js-beautify -f input.js -o out.js`，或库形式 `require('js-beautify')`
- Node.js `vm` 模块（官方文档）：在隔离上下文里执行片段，用于跑解码函数取值
  ```js
  const vm = require('vm');
  const ctx = vm.createContext({ console });
  vm.runInContext(code, ctx);
  ```
- 浏览器 DevTools：断点、单步、Scope 面板、Network 面板；`debugger` 语句触发暂停
- 运行时 hook：Frida（移动端 WebView）、或直接在页面里覆盖关键函数（`Function.prototype`、XHR/fetch）记录输入输出

## 操作步骤
1. 格式化：`js-beautify` 把压缩代码展开，恢复可读缩进与换行。
2. 结构盘点：找出字符串数组（常见 `_0x1234` 形式）、解码函数（接收索引返回字符串）、以及立即执行函数包装。
3. 还原字符串：
   - 静态：对解码函数做符号执行/折叠（把 `decode(0x1a)` 直接替换为结果），需要能处理数组移位与校验。
   - 动态：在 Node `vm` 或浏览器控制台里执行解码函数，批量 dump 索引→字符串映射表，再回填到代码。
4. 控制流还原：识别 while-switch 状态机与打散的分支，工具辅助有限，主要靠模式识别后手工整理（复杂样本需人工复核）。
5. 运行时验证：在浏览器里对目标函数下断点，比对输入输出与还原后的静态结论是否一致。
6. 记录：混淆类型、还原方法、关键函数与常量、验证方式。

## 判断依据
- 还原成功判据：关键函数的输入输出在独立环境中复现一致（与线上行为对拍）。
- 可读性判据：字符串全部可读、关键分支顺序与实际执行顺序一致。
- 静态还原与运行时观测冲突时，以运行时观测为准。

## 常见坑
- 混淆器常带「自保护」：检测格式化/断点/时间差，格式化后的代码可能无法直接运行。
- 字符串数组带移位与校验：必须先跑一次才能得到正确映射，纯静态折叠容易错。
- `eval`/`Function` 动态执行层会嵌套多层，需要逐层剥。
- Node `vm` 不是安全沙箱：只用于跑可信的解码片段，不要用来执行未知来源的完整脚本。
- 打包器（webpack/rollup）产物与混淆器叠加，先拆包再解混淆。
- 浏览器环境依赖（DOM、Canvas、WebGL）缺失时，Node 里跑出来的结果可能与线上不同。

## 术语对照
- 压缩 = minification；混淆 = obfuscation
- 格式化 = beautify / pretty-print
- 字符串数组 = string array；解码函数 = decoder function
- 控制流平坦化 = control flow flattening
- 打包 = bundling（webpack/rollup）
- 运行时取值 = runtime evaluation
