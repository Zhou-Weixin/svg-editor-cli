# SVG 编辑器 · 插件实践与重构

## 快速运行

在仓库根目录使用 Node.js 22 和 npm 执行下列命令。

```sh
npm ci
npm test
npm run cli
```

默认入口按代码装配全部示例插件。构建完成后，也可以直接选择装配方式，以下命令适用于仓库根目录。交互模式按 Ctrl+D 结束。

```sh
node dist/index.js
node dist/index.js --config plugins.config.json
node dist/index.js --base
```

在 `svg>` 输入以下命令，可观察标题、颜色、类型计数和保存标记。`save` 会在当前目录写入文件。

```text
init
create box n1 120 100 160 60 "开始"
save example.svg
set n1 label "处理数据"
tree
undo
tree
redo
set n1 fill #f5a623
stats
dir
```

独立项目另有安装与演示步骤。参见 [VS Code 扩展](../vscode/README.md) 和 [DSH 的 SVG 检查工具](../dsh/README.md)。

## 架构与依赖

第一阶段的 ShapeFactory 持有六种图形的构造类，命令和显示也由 CLI 直接组装。扩展图形、属性和树标签时，需要分别找到工厂、编辑命令和显示代码。第二阶段把这些变化放到四个独立接口，宿主决定装入哪些实现，内核负责调用、验证文档结构和维护历史。

| 第一阶段 | 第二阶段 |
|---|---|
| ![原依赖图](architecture.svg) | ![插件依赖图](phase2.svg) |
| [PlantUML](architecture.puml) | [PlantUML](phase2.puml) |

- `src/host` 是装配入口，选择代码或配置方式，负责解析模块与清单、校验注册并报告错误。
- `src/api.ts` 是插件的公开入口，提供契约、领域类型以及命令基类。各插件只依赖公开入口、自身代码和所需的平台库。
- `src/cli` 负责终端和树视图，`src/commands` 封装命令，`src/editor` 管理历史及扩展注册表。`src/io` 和 `src/model` 分别承担 XML 读写和领域规则。
- `src/plugins/basic` 提供六种默认图形。组合结构由公开的 Group 抽象承载。其他插件通过上下文创建既有图形，避免直接导入其他插件包。

### 扩展点清单

| 契约 | 调用位置 | 实现和缺省行为 | 冲突或错误 |
|---|---|---|---|
| ShapeProvider | src/model/ShapeFactory.ts 的 make、restore | BasicProvider 与 BoxProvider。缺少扩展时创建未知类型报错，外部带类型标记的分组按 g 读取 | 缺失 create 或 restore 时拒绝注册。重复 ID、必要部件缺失时拒绝提交 |
| Command | src/cli/CommandRegistry.ts 的 execute、help | StatsCommand 和 DirCommand。禁用后从 help 消失，调用报 unknown command | 重名拒绝，参数数量错误回显 usage |
| TreeDecorator | src/cli/ShapeView.ts 的 tree、decorate | BoxLabel 与 ModifiedStar。禁用后仅输出原始结构树 | 缺失 suffix 时拒绝注册。渲染异常由 CLI 输出 error |
| AttributeHandler | src/commands/EditCommands.ts 的 set，src/editor/Extensions.ts 的 set | BoxAttributes 处理 fill 和 label。未命中时走原属性白名单 | 多个命中、处理失败或反馈缺失均拒绝此次编辑 |

### 双装配与错误隔离

代码方式在 `src/host/defaults.ts` 引入包的默认导出和清单。配置方式从 [plugins.config.json](../plugins.config.json) 的 plugins 数组依次解析 module，相对路径以配置文件为基准，包名走 Node 模块解析。enabled 为 false 时跳过，options 对象作为 activate 第二个参数。为 box 添加 `"options": {"fill":"gold"}` 可以更改初始颜色。

两种方式都调用 PluginLoader.install。activate 必须同步完成，返回 Promise 时加载器拒绝提交并处理异步拒绝。每个插件先把贡献写入暂存表，校验通过后整体加入正式注册表。配置缺失或格式错误时保留基础功能。找不到模块、缺少默认导出、模块执行失败、声明不匹配、重名或激活异常时分别输出错误，继续处理后续插件。

同一个起点 `95c5f4b` 上，两次接入 box 的提交可单独检查。

```sh
git diff --name-status 4605449^ 4605449
git diff --name-status 7a693f8^ 7a693f8
```

代码方式仅新增 box 包和测试、修改组合根。配置方式仅新增同一插件包和修改配置。两条历史在 `52f36b8` 合并。输出可通过 [三组会话](transcript/) 和 [回放测试](../test/replay.test.cjs) 复查。基础模式的期望输出由 `final` 独立构建生成。

### 目录适配器

DirCommand 作为客户端调用 Directory.list，LocalDirectory 把 Node 的 readdirSync 和 Dirent 转换为名称与目录标志。命令负责按目录优先、组内名称升序输出。符号链接及特殊条目统一标 [FILE]，跳过目标遍历。独立测试用内存列表模拟排序和异常，另在临时目录检查实际适配器。

## 设计决策

### ADR 1 · 属性冲突与事务

属性处理器接收当前编辑副本中的 Shape，通过公开方法定位和修改子部件。handles 在单独的图形副本上判断是否匹配，只有 apply 接收可提交的编辑副本。多个处理器命中时拒绝执行，避免依赖装载顺序。匹配后发生错误会中止编辑，且不会执行普通属性逻辑。EditSession 在处理器返回并通过结构检查后才登记一次历史，撤销与重做恢复完整快照。每次编辑需要复制文档，空间成本随文档和历史长度增加。

### ADR 2 · 复合图形的读回和保护

box 序列化为带 data-kind 标记的 g，必要的直接子元素是派生 ID 为 `<id>-rect` 和 `<id>-label` 的矩形和文本。缺插件时按普通组读取。已安装插件时，缺部件或类型错误会拒绝读入，重复 ID 一律拒绝。编辑在副本上进行，删除、移出必要部件或引入 ID 冲突会使验证失败。删除整个 box 和嵌套其他图形均可执行。

### ADR 3 · 未保存标记

init、read 和成功的 save 建立比较基准。新建、改属性、变换、父级或子节点顺序变化都会触发标记，变化向祖先传播。撤销到保存点即取消星号。两种标签按注册顺序拼接，默认先显示 (box)，再显示星号。ModifiedStar 的变化集合属于各自实例，每次展示重新比较文档。为隔离插件的意外写入，prepare 接收当前文档和保存点的副本，suffix 按节点读取独立副本。深层嵌套会增加复制子树的时间成本。

### ADR 4 · 清单校验

激活前校验 contributes 的类别与名称列表，激活后比较声明和暂存表中的实际贡献，缺省类别为空。插件自行捕获重名异常后，加载器仍会拒绝整批注册。逐插件提交使某个扩展出错时仍能使用之前注册的扩展。回滚范围是框架注册表，插件应把外部操作留在具体命令执行时。

## 验证与讨论记录

- 运行 `npm test` 覆盖原始命令、插件加载失败、局部修改回滚、组合框保护、标签和两种装配的一致性。目录回放使用固定内容的临时工作目录，输出保存在进程缓冲区。
- 执行 `node scripts/metrics.cjs HEAD` 由 Git 生成[源码统计](../docs/metrics/README.md)。生成脚本接受标签或提交作为参数，默认与 final 对比。第一阶段的 SvgCli 同时承担装配职责，统计按文件所属目录划分，所以部分组装逻辑计在原内核。增长主要集中在装配与插件。可以用两次 box 接入的文件差异验证本次重构的实际效果。
- 协作中先按作业确定阶段边界，再从第一阶段的测试和会话检查兼容性。最初的 VS Code 宿主测试只改动未命名文本，缺少对更新结果的断言。补上带 .svg 后缀的临时文档后，观察到无可用符号时宿主可能返回 undefined。验收同时检查空结果和修复 XML 后出现的新节点名。

### 分支集成复核

六个子代理从同一首版提交 `3b73864` 分别开发。集成时逐项检查分支差异，独立回放课程示例，保留分支合并记录。以下问题可以通过测试和提交历史复查。

|检查项目|观察与处理|验证位置|
|---|---|---|
|插件捕获了注册错误怎么办|试验插件先注册标签，再捕获命令重名异常。只检查 activate 是否抛错会漏掉这类冲突。加载器现在记录重名，整批回滚。|[加载器测试](../test/loader.test.cjs)|
|只读扩展能否影响撤销|故意让属性匹配器写入颜色、让树标签修改画布大小。调用方通过独立副本保护当前文档、其他插件的输入和保存点。|[框架测试](../test/framework.test.cjs)|
|两次回放的目录内容是否相同|原测试会留下第一次保存的文件。现在每次读回并移除回放生成的 SVG，比较两种装配的终端输出和导出文件。另按课程示例 §6.1 校正了填色、改标题和撤销的三行回显。|[回放测试](../test/replay.test.cjs) · [复合框样例](transcript/box.out)|
|根节点和子节点重复使用 ID 会怎样|DSH 检查能发现根 ID 冲突，CLI 曾把根 ID 分给无名子节点。复审时用 `<svg id="rect1"><rect/></svg>` 复现，现自动分配 `rect2`。导入、创建、分组及复合框派生 ID 都执行同一唯一性规则。|[根 ID 回归测试](../test/framework.test.cjs) · [DSH 检查](../dsh/checks/plugin.mjs)|

本轮在 Node.js 22 和 26 下分别运行了 38 项 CLI 测试、3 项大纲解析测试和 2 项 DSH 测试。另在 VS Code 扩展宿主检查原生接口。把 `final` 独立构建后，用相同的 `other.svg` 回放基础脚本，终端输出及保存的 `demo.svg` 与当前基础模式逐字节一致。

## VS Code 扩展演示

宿主调用 FileDecorationProvider 获取文件附加标记，调用 DocumentSymbolProvider 获取符号树与源码范围。扩展的注册、适配、与经典装饰器的关系和复用取舍见 [VS Code 实现说明](../vscode/README.md)。

资源管理器中两个 SVG 文件显示 `[]`。同名后缀的目录 `icons.svg` 和 `notes.txt` 可作对照。

![资源管理器的文件标记](../docs/images/vscode-svg-badge.png)

在原生大纲中点击 `rect#start`，编辑器光标跳到第 3 行第 6 列。嵌套分组中的无名文本显示为 `text`。

![大纲定位到矩形源码](../docs/images/vscode-svg-outline.png)

在第 3 行多输入一个 `<` 后，大纲暂时清空。撤销输入后 `rect#start` 重新出现。宿主测试还会检查修复后改名的节点。

![XML 不完整时的大纲](../docs/images/vscode-svg-incomplete.png)

## DSH 检查演示

按 ID 编辑图形前，先调用 `svg_inspect` 检查 XML、重复 ID、空白 ID 和无名元素。运行 `npm ci --prefix dsh` 后执行 `npm run --prefix dsh demo`，工具运行时依次检查原稿和修订稿。演示使用本地 Cordis 上下文及系统提示服务替身，结果来自 DSH ToolRuntime 分派。参见[工具输入、输出与测试步骤](../dsh/README.md)。
