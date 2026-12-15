# 源码指标

由 scripts/metrics.cjs 读取 Git 树生成。统计 TypeScript 源码物理行，每个有函数体的函数计 1，条件、循环、非默认 case、catch、逻辑短路和空值合并各加 1。VS Code 单列。

|范围|原行数|现行数|原复杂度|现复杂度|复杂度增量|
|---|---:|---:|---:|---:|---:|
|内核|1133|1115|313|315|2|
|装配处|7|177|2|64|62|
|插件|0|381|0|101|101|
|CLI 合计|1140|1673|315|480|165|
|VS Code|0|83|0|16|16|

|文件|范围|模块职责|行数|复杂度|
|---|---|---|---:|---:|
|src/api.ts|内核|公开领域类型与扩展契约|43|0|
|src/cli/CommandRegistry.ts|内核|读取命令和格式化输出|23|8|
|src/cli/ShapeView.ts|内核|读取命令和格式化输出|56|16|
|src/cli/SvgCli.ts|内核|读取命令和格式化输出|63|17|
|src/cli/Tokenizer.ts|内核|读取命令和格式化输出|32|13|
|src/commands/ActionCommand.ts|内核|参数校验与内置命令|16|2|
|src/commands/Command.ts|内核|参数校验与内置命令|10|4|
|src/commands/DocumentCommands.ts|内核|参数校验与内置命令|50|14|
|src/commands/EditCommand.ts|内核|参数校验与内置命令|19|3|
|src/commands/EditCommands.ts|内核|参数校验与内置命令|110|26|
|src/editor/EditSession.ts|内核|编辑历史、属性路由与扩展注册表|80|15|
|src/editor/Extensions.ts|内核|编辑历史、属性路由与扩展注册表|22|6|
|src/host/PluginLoader.ts|装配处|组装内核和加载插件|131|54|
|src/host/assemble.ts|装配处|组装内核和加载插件|20|7|
|src/host/defaults.ts|装配处|组装内核和加载插件|19|1|
|src/index.ts|装配处|启动 CLI|7|2|
|src/io/SvgCodec.ts|内核|文件操作和 SVG 编解码|148|49|
|src/io/SvgFiles.ts|内核|文件操作和 SVG 编解码|40|10|
|src/model/Group.ts|内核|文档层级、图形抽象与数值校验|59|15|
|src/model/Numbers.ts|内核|文档层级、图形抽象与数值校验|18|6|
|src/model/Shape.ts|内核|文档层级、图形抽象与数值校验|119|41|
|src/model/ShapeFactory.ts|内核|文档层级、图形抽象与数值校验|27|11|
|src/model/SvgDocument.ts|内核|文档层级、图形抽象与数值校验|172|57|
|src/model/XmlValue.ts|内核|文档层级、图形抽象与数值校验|8|2|
|src/plugins/basic/BasicProvider.ts|插件|基础图形的创建和读回|28|8|
|src/plugins/basic/Circle.ts|插件|基础图形的创建和读回|17|3|
|src/plugins/basic/Ellipse.ts|插件|基础图形的创建和读回|17|3|
|src/plugins/basic/Line.ts|插件|基础图形的创建和读回|25|4|
|src/plugins/basic/Rect.ts|插件|基础图形的创建和读回|21|4|
|src/plugins/basic/Text.ts|插件|基础图形的创建和读回|38|7|
|src/plugins/basic/index.ts|插件|基础图形的创建和读回|18|1|
|src/plugins/box-label/index.ts|插件|框类型标记|16|5|
|src/plugins/box/Box.ts|插件|组合框结构与属性处理|29|9|
|src/plugins/box/BoxAttributes.ts|插件|组合框结构与属性处理|22|10|
|src/plugins/box/BoxProvider.ts|插件|组合框结构与属性处理|24|4|
|src/plugins/box/index.ts|插件|组合框结构与属性处理|12|3|
|src/plugins/dir/Directory.ts|插件|目录查询和文件系统适配|3|0|
|src/plugins/dir/LocalDirectory.ts|插件|目录查询和文件系统适配|11|2|
|src/plugins/dir/index.ts|插件|目录查询和文件系统适配|31|14|
|src/plugins/modified-star/index.ts|插件|比较保存点并标注变化|38|17|
|src/plugins/stats/index.ts|插件|按类型统计叶子与容器|31|7|
|vscode/src/Outline.ts|VS Code|文件标记与原生大纲|41|8|
|vscode/src/SvgBadge.ts|VS Code|文件标记与原生大纲|13|4|
|vscode/src/SvgSymbols.ts|VS Code|文件标记与原生大纲|19|3|
|vscode/src/extension.ts|VS Code|文件标记与原生大纲|10|1|
