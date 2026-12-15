# 源码指标

由 scripts/metrics.cjs 读取 Git 树生成。统计 TypeScript 源码物理行，每个有函数体的函数计 1，条件、循环、非默认 case、catch、逻辑短路和空值合并各加 1。VS Code 单列。

|范围|原行数|现行数|原复杂度|现复杂度|复杂度增量|
|---|---:|---:|---:|---:|---:|
|内核|1133|1115|313|315|2|
|装配处|7|162|2|64|62|
|插件|0|164|0|30|30|
|CLI 合计|1140|1441|315|409|94|
|VS Code|0|83|0|16|16|

|文件|范围|行数|复杂度|
|---|---|---:|---:|
|src/api.ts|内核|43|0|
|src/cli/CommandRegistry.ts|内核|23|8|
|src/cli/ShapeView.ts|内核|56|16|
|src/cli/SvgCli.ts|内核|63|17|
|src/cli/Tokenizer.ts|内核|32|13|
|src/commands/ActionCommand.ts|内核|16|2|
|src/commands/Command.ts|内核|10|4|
|src/commands/DocumentCommands.ts|内核|50|14|
|src/commands/EditCommand.ts|内核|19|3|
|src/commands/EditCommands.ts|内核|110|26|
|src/editor/EditSession.ts|内核|80|15|
|src/editor/Extensions.ts|内核|22|6|
|src/host/PluginLoader.ts|装配处|131|54|
|src/host/assemble.ts|装配处|19|7|
|src/host/defaults.ts|装配处|5|1|
|src/index.ts|装配处|7|2|
|src/io/SvgCodec.ts|内核|148|49|
|src/io/SvgFiles.ts|内核|40|10|
|src/model/Group.ts|内核|59|15|
|src/model/Numbers.ts|内核|18|6|
|src/model/Shape.ts|内核|119|41|
|src/model/ShapeFactory.ts|内核|27|11|
|src/model/SvgDocument.ts|内核|172|57|
|src/model/XmlValue.ts|内核|8|2|
|src/plugins/basic/BasicProvider.ts|插件|28|8|
|src/plugins/basic/Circle.ts|插件|17|3|
|src/plugins/basic/Ellipse.ts|插件|17|3|
|src/plugins/basic/Line.ts|插件|25|4|
|src/plugins/basic/Rect.ts|插件|21|4|
|src/plugins/basic/Text.ts|插件|38|7|
|src/plugins/basic/index.ts|插件|18|1|
|vscode/src/Outline.ts|VS Code|41|8|
|vscode/src/SvgBadge.ts|VS Code|13|4|
|vscode/src/SvgSymbols.ts|VS Code|19|3|
|vscode/src/extension.ts|VS Code|10|1|
