const ts = require("typescript");
const { execFileSync } = require("node:child_process");
const { mkdirSync, writeFileSync } = require("node:fs");

const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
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
  "src/cli": "读取命令和格式化输出",
  "src/commands": "参数校验与内置命令",
  "src/editor": "编辑历史、属性路由与扩展注册表",
  "src/io": "文件操作和 SVG 编解码",
  "src/model": "文档层级、图形抽象与数值校验",
  "src/host": "组装内核和加载插件",
  "src/plugins/basic": "基础图形的创建和读回",
  "src/plugins/box": "组合框结构与属性处理",
  "src/plugins/dir": "目录查询和文件系统适配",
  "src/plugins/stats": "按类型统计叶子与容器",
  "src/plugins/modified-star": "比较保存点并标注变化",
  "src/plugins/box-label": "框类型标记",
  "vscode/src": "文件标记与原生大纲",
};

function measure(revision) {
  const files = git("ls-tree", "-r", "--name-only", revision, "--", "src", "vscode/src");
  return files.split("\n").filter(file => file.endsWith(".ts")).map(file => {
    const source = git("show", `${revision}:${file}`);
    return { file, scope: scope(file), lines: source.trimEnd().split("\n").length, complexity: complexity(source) };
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
report.push("", "|文件|范围|模块职责|行数|复杂度|", "|---|---|---|---:|---:|");
for (const row of current) {
  const directory = row.file.slice(0, row.file.lastIndexOf("/"));
  const purpose = responsibilities[row.file] ?? responsibilities[directory];
  if (!purpose) throw new Error("Missing module description for " + row.file);
  report.push(`|${row.file}|${row.scope}|${purpose}|${row.lines}|${row.complexity}|`);
}
mkdirSync("docs/metrics", { recursive: true });
writeFileSync("docs/metrics/README.md", report.join("\n") + "\n");
