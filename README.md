# SVG 编辑器 · Lab 2

[小组讨论文档](doc/discussion.md) · [实验报告与验收步骤](doc/README.md) · [源码指标](docs/metrics/README.md)

`p2` 包含插件式 SVG 命令行编辑器、VS Code 文件标记与大纲扩展，以及 DSH 的 SVG 检查工具。第一阶段保留在 `final` 标签。

使用 Node.js 22 和 npm，在仓库根目录执行以下命令。测试会编译 TypeScript。

```sh
npm ci
npm test
npm run cli
```

在交互终端输入以下命令，观察复合框标题、未保存标记和撤销结果。按 Ctrl+D 退出。

```text
init
create box n1 120 100 160 60 "开始"
set n1 label "处理数据"
tree
undo
tree
stats
```

[VS Code 安装与宿主测试](vscode/README.md) · [DSH 离线与在线演示](dsh/README.md) · [三组 CLI 会话](doc/transcript/)
