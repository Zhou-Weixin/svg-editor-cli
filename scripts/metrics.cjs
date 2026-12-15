const ts = require("typescript");
const { execFileSync } = require("node:child_process");
const { mkdirSync, writeFileSync } = require("node:fs");

const { resolve } = require("node:path");
const root = resolve(__dirname, "..");
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" });
const target = process.argv[2] ?? "HEAD";
const branches = new Set([
  ts.SyntaxKind.IfStatement, ts.SyntaxKind.CaseClause, ts.SyntaxKind.CatchClause,
  ts.SyntaxKind.ConditionalExpression, ts.SyntaxKind.ForStatement, ts.SyntaxKind.ForOfStatement,
  ts.SyntaxKind.ForInStatement, ts.SyntaxKind.WhileStatement, ts.SyntaxKind.DoStatement,
  ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken,
]);

function complexity(source) {
  let number = 0;
  function visit(node) {
    if ((ts.isFunctionLike(node) && node.body) || branches.has(node.kind)) number++;
    ts.forEachChild(node, visit);
  }
  visit(ts.createSourceFile("input.ts", source, ts.ScriptTarget.Latest));
  return number;
}

function scope(file) {
  if (file.startsWith("vscode/")) return "VS Code";
  if (file.startsWith("src/plugins/")) return "插件";
  if (file === "src/index.ts" || file.startsWith("src/host/")) return "装配处";
  return "内核";
}

const responsibilities = {
  "src/api.ts": "公开领域类型与扩展契约",
  "src/index.ts": "启动 CLI",
  "src/cli/CommandRegistry.ts": "按名称分发命令并生成帮助",
  "src/cli/ShapeView.ts": "渲染结构树、标签和属性",
  "src/cli/SvgCli.ts": "组装基础命令并驱动终端交互",
  "src/cli/Tokenizer.ts": "解析引号、参数和注释",
  "src/commands/ActionCommand.ts": "执行单个非编辑操作",
  "src/commands/Command.ts": "定义命令契约与参数数量检查",
  "src/commands/DocumentCommands.ts": "处理文档创建、读写和画布尺寸",
  "src/commands/EditCommand.ts": "在编辑事务中执行命令",
  "src/commands/EditCommands.ts": "实现图形与层级编辑操作",
  "src/editor/EditSession.ts": "管理文档快照、保存点与历史",
  "src/editor/Extensions.ts": "存储扩展并选择属性处理器",
  "src/host/PluginLoader.ts": "解析配置、校验清单并暂存注册",
  "src/host/assemble.ts": "创建会话并选择装配方式",
  "src/host/defaults.ts": "按代码顺序安装可选插件",
  "src/io/SvgCodec.ts": "转换 XML 与图形树并补全 ID",
  "src/io/SvgFiles.ts": "读取和原子写入文件",
  "src/model/Circle.ts": "圆形的几何属性、移动与复制",
  "src/model/Ellipse.ts": "椭圆的几何属性、移动与复制",
  "src/model/Line.ts": "线段端点、移动与复制",
  "src/model/Rect.ts": "矩形的几何属性、移动与复制",
  "src/model/Text.ts": "文本内容、移动与复制",
  "src/model/Group.ts": "管理子节点和组合变换",
  "src/model/Numbers.ts": "校验数字并解析像素单位",
  "src/model/Shape.ts": "封装图形属性和通用变换",
  "src/model/ShapeFactory.ts": "按已注册提供者创建和还原图形",
  "src/model/SvgDocument.ts": "维护画布、层级和 ID 唯一性",
  "src/model/XmlValue.ts": "验证 XML 字符范围",
  "src/plugins/basic/BasicProvider.ts": "按几何字段与附加属性构造基础图形",
  "src/plugins/basic/index.ts": "注册六种基础图形",
  "src/plugins/basic": "实现对应图形的移动、显示与复制",
  "src/plugins/box/Box.ts": "维护组合框必要子部件",
  "src/plugins/box/BoxAttributes.ts": "将填充色与标题分派到子部件",
  "src/plugins/box/BoxProvider.ts": "创建或读回复合框",
  "src/plugins/box/index.ts": "安装复合框与属性处理器",
  "src/plugins/dir/Directory.ts": "定义目录访问接口",
  "src/plugins/dir/LocalDirectory.ts": "将本地目录项转换为命令数据",
  "src/plugins/dir/index.ts": "排序、格式化并注册目录命令",
  "src/plugins/stats": "按类型统计叶子与容器",
  "src/plugins/modified-star": "比较保存点并标注变化",
  "src/plugins/box-label": "框类型标记",
  "vscode/src/Outline.ts": "解析 XML 节点及源码范围",
  "vscode/src/SvgBadge.ts": "为 SVG 文件返回标记",
  "vscode/src/SvgSymbols.ts": "生成可定位的大纲节点",
  "vscode/src/extension.ts": "向 VS Code 注册提供者",
};

function measure(revision) {
  const commit = git("rev-parse", "--verify", "--end-of-options", `${revision}^{commit}`).trim();
  const files = git("ls-tree", "-rz", "--name-only", commit, "--", "src", "vscode/src");
  return files.split("\0").filter(file => file.endsWith(".ts")).map(file => {
    const source = git("show", `${commit}:${file}`);
    return { file, scope: scope(file), lines: source.split("\n").length - Number(source.endsWith("\n") || !source), complexity: complexity(source) };
  });
}

const previous = measure("final");
const current = measure(target);
const report = [
  "# 源码指标", "",
  "由 scripts/metrics.cjs 读取 Git 树生成。统计 TypeScript 源码物理行，每个有函数体的函数计 1，条件、循环、非默认 case、catch、逻辑短路和空值合并各加 1。VS Code 单列。", "",
  "|范围|原行数|现行数|原复杂度|现复杂度|复杂度增量|", "|---|---:|---:|---:|---:|---:|",
];
for (const name of ["内核", "装配处", "插件", "CLI 合计", "VS Code"]) {
  function sum(rows, key) {
    return rows.filter(row => name === "CLI 合计" ? row.scope !== "VS Code" : row.scope === name)
      .reduce((total, row) => total + row[key], 0);
  }
  const before = sum(previous, "complexity");
  const after = sum(current, "complexity");
  report.push(`|${name}|${sum(previous, "lines")}|${sum(current, "lines")}|${before}|${after}|${after - before}|`);
}
report.push("", "|文件|范围|文件职责|行数|复杂度|", "|---|---|---|---:|---:|");
for (const row of current) {
  const directory = row.file.slice(0, row.file.lastIndexOf("/"));
  const purpose = responsibilities[row.file] ?? responsibilities[directory];
  if (!purpose) throw new Error("Missing module description for " + row.file);
  report.push(`|${row.file}|${row.scope}|${purpose}|${row.lines}|${row.complexity}|`);
}
const output = resolve(root, "docs/metrics");
mkdirSync(output, { recursive: true });
writeFileSync(resolve(output, "README.md"), report.join("\n") + "\n");
