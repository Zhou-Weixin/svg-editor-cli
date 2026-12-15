# DSH 中的 SVG 源码检查

智能体生成 SVG 后，如果两个元素用了相同的 ID，下一轮按 ID 修改时就会产生歧义。插件通过 DSH 的 tools 服务注册 `svg_inspect`，直接接收完整的 XML 字符串，在编辑前报告错误行、重复 ID 首次出现的位置和无名元素。

## 本地演示

在仓库根目录运行以下命令。

```sh
npm ci --prefix dsh
npm run --prefix dsh demo
npm test --prefix dsh
```

演示通过 Cordis Context 初始化 DSH ToolRuntime，给系统提示服务提供测试替身，调用插件的 apply 注册工具。两份内置 SVG 都经 ToolRuntime.execute 分派，再打印工具返回的文本。演示在本机完成，无需模型账号。第二份样例已将分组 ID 改为 node 并给文字补上 title，复查结果为 `3 elements, 0 ID issues`。

示例输入

```xml
<svg>
<rect id="a"/>
<g id="a"><text/></g></svg>
```

输出

```text
3 elements, 2 ID issues
line 3: duplicate id "a" (first on line 2)
line 3: missing id on <text>
```

统计范围为根节点以下的 XML 元素。根元素可以省略 ID，显式声明的根 ID 也参与全局查重。ID 区分大小写，空字符串和含空白的值会报错。多行标签按起始行定位。

## 真实模型会话

可直接查看[一次 DSH 会话的输入、工具返回值和模型回复](demo/session.json)。记录仅保留两次检查的样例、结果与最终回复。离线命令 `npm run --prefix dsh demo` 使用同一对输入重新调用工具，并断言结果与记录完全一致。

如需在线复现，在 PATH 中准备 `dsh`（实测版本 `0.1.0-rc.7`），通过运行环境提供 `DEEPSEEK_API_KEY`，再执行以下命令。它会把两份内置 SVG 发给模型，可能产生模型调用费用。

```sh
npm run --prefix dsh demo:live
```

[启动脚本](demo/live.mjs) 在临时目录创建独立的 headless 配置，通过 `--patch` 加载编译后的 `dist/index.js`，关闭文件和终端工具，运行结束清理临时配置。这个命令显示模型最终回复，模型是否调用工具以及如何转述结果可能随运行变化。现场若要核对行号或精确标签，请对照工具原始输出。一次实测中模型把 `<text>` 转写成了 `<text></text>`，两次检查的问题数都正确。

检查器不改文件。缺 ID 是按 ID 编辑时的风险提示，合法 SVG 也可以省略 ID。它不判断图形布局、样式或几何参数是否正确。
