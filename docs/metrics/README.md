# 源码指标

由 scripts/metrics.cjs 读取 Git 树生成。统计 TypeScript 源码物理行，每个有函数体的函数计 1，条件、循环、非默认 case、catch、逻辑短路和空值合并各加 1。VS Code 单列。

|范围|原行数|现行数|原复杂度|现复杂度|复杂度增量|
|---|---:|---:|---:|---:|---:|
|内核|1133|1150|313|325|12|
|装配处|7|210|2|85|83|
|插件|0|406|0|103|103|
|CLI 合计|1140|1766|315|513|198|
|VS Code|0|84|0|17|17|

|文件|范围|文件职责|行数|复杂度|
|---|---|---|---:|---:|
|src/api.ts|内核|公开领域类型与扩展契约|45|0|
|src/cli/CommandRegistry.ts|内核|按名称分发命令并生成帮助|23|8|
|src/cli/ShapeView.ts|内核|渲染结构树、标签和属性|56|16|
|src/cli/SvgCli.ts|内核|组装基础命令并驱动终端交互|63|17|
|src/cli/Tokenizer.ts|内核|解析引号、参数和注释|32|13|
|src/commands/ActionCommand.ts|内核|执行单个非编辑操作|16|2|
|src/commands/Command.ts|内核|定义命令契约与参数数量检查|10|4|
|src/commands/DocumentCommands.ts|内核|处理文档创建、读写和画布尺寸|50|14|
|src/commands/EditCommand.ts|内核|在编辑事务中执行命令|19|3|
|src/commands/EditCommands.ts|内核|实现图形与层级编辑操作|110|26|
|src/editor/EditSession.ts|内核|管理文档快照、保存点与历史|90|16|
|src/editor/Extensions.ts|内核|存储扩展并选择属性处理器|22|6|
|src/host/PluginLoader.ts|装配处|解析配置、校验清单并暂存注册|168|72|
|src/host/assemble.ts|装配处|创建会话并选择装配方式|20|7|
|src/host/defaults.ts|装配处|按代码顺序安装可选插件|15|4|
|src/index.ts|装配处|启动 CLI|7|2|
|src/io/SvgCodec.ts|内核|转换 XML 与图形树并补全 ID|148|49|
|src/io/SvgFiles.ts|内核|读取和原子写入文件|40|10|
|src/model/Group.ts|内核|管理子节点和组合变换|59|15|
|src/model/Numbers.ts|内核|校验数字并解析像素单位|18|6|
|src/model/Shape.ts|内核|封装图形属性和通用变换|133|47|
|src/model/ShapeFactory.ts|内核|按已注册提供者创建和还原图形|32|12|
|src/model/SvgDocument.ts|内核|维护画布、层级和 ID 唯一性|176|59|
|src/model/XmlValue.ts|内核|验证 XML 字符范围|8|2|
|src/plugins/basic/BasicProvider.ts|插件|按几何字段与附加属性构造基础图形|28|8|
|src/plugins/basic/Circle.ts|插件|实现对应图形的移动、显示与复制|17|3|
|src/plugins/basic/Ellipse.ts|插件|实现对应图形的移动、显示与复制|17|3|
|src/plugins/basic/Line.ts|插件|实现对应图形的移动、显示与复制|25|4|
|src/plugins/basic/Rect.ts|插件|实现对应图形的移动、显示与复制|21|4|
|src/plugins/basic/Text.ts|插件|实现对应图形的移动、显示与复制|38|7|
|src/plugins/basic/index.ts|插件|注册六种基础图形|18|1|
|src/plugins/box-label/index.ts|插件|框类型标记|16|5|
|src/plugins/box/Box.ts|插件|维护组合框必要子部件|38|11|
|src/plugins/box/BoxAttributes.ts|插件|将填充色与标题分派到子部件|32|8|
|src/plugins/box/BoxProvider.ts|插件|创建或读回复合框|24|4|
|src/plugins/box/index.ts|插件|安装复合框与属性处理器|13|3|
|src/plugins/dir/Directory.ts|插件|定义目录访问接口|3|0|
|src/plugins/dir/LocalDirectory.ts|插件|将本地目录项转换为命令数据|11|2|
|src/plugins/dir/index.ts|插件|排序、格式化并注册目录命令|33|15|
|src/plugins/modified-star/index.ts|插件|比较保存点并标注变化|41|18|
|src/plugins/stats/index.ts|插件|按类型统计叶子与容器|31|7|
|vscode/src/Outline.ts|VS Code|解析 XML 节点及源码范围|42|9|
|vscode/src/SvgBadge.ts|VS Code|为 SVG 文件返回标记|13|4|
|vscode/src/SvgSymbols.ts|VS Code|生成可定位的大纲节点|19|3|
|vscode/src/extension.ts|VS Code|向 VS Code 注册提供者|10|1|
