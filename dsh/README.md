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
