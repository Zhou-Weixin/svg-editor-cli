# SVG Outline

在仓库根目录执行 `npm ci --prefix vscode`、`npm run build --prefix vscode`，再运行
`code --extensionDevelopmentPath="$PWD/vscode" "$PWD/vscode/examples"`。
在资源管理器中比较 example.svg 与 notes.txt 的标记。右键 SVG，选择“重新打开编辑器的方式 → 文本编辑器”，展开大纲并点击 rect#start，应跳到第 3 行。修改 id，暂时删除闭合标签再补回，检查大纲随之更新。运行 `npm test --prefix vscode` 检查解析和定位。

扩展激活时注册文件装饰和文档符号两个提供者，VS Code 负责按需回调、绘制树和定位，停用时统一释放注册。文件标记在原有条目上增加显示信息，效果接近 Decorator。经典装饰器会实现被包装对象的接口并委托调用，这里由宿主合并提供者返回的元数据。SvgSymbols 则充当 Adapter，把 SAX 解析结果和字符偏移转换成 VS Code 的 DocumentSymbol 与 Range。

CLI 和扩展共用 saxes 的事件解析思路。CLI 导入时会补 ID、验证已知类型并丢弃源码位置，大纲要保留无名节点、未知标签和精确范围，因此单独构造轻量的符号树。

宿主测试需要 VS Code 提供的 vscode 模块。在仓库根目录构建后运行：

```sh
code --new-window --disable-extensions --extensionDevelopmentPath="$PWD/vscode" --extensionTestsPath="$PWD/vscode/checks/host.cjs" "$PWD/vscode/examples"
```

测试核对文件标记、大纲定位和临时文档从不完整 XML 恢复后的节点名。
