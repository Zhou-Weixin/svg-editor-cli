# DSH 中的 SVG 源码检查

智能体生成 SVG 后，如果两个元素用了相同的 ID，下一轮按 ID 修改时就会产生歧义。插件通过 DSH 的 tools 服务注册 `svg_inspect`，直接接收完整的 XML 字符串，在编辑前报告错误行、重复 ID 首次出现的位置和无名元素。

从仓库根目录运行 `npm ci --prefix dsh` 和 `npm test --prefix dsh`。测试建立本地 Cordis Context 和 DSH ToolRuntime，给系统提示服务提供测试替身，调用插件的 apply 注册工具，再经工具定义执行和渲染。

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

统计范围为根节点以下的 XML 元素。检查范围是 XML 结构、SVG 根元素与 ID。工具只处理传入的文本。
