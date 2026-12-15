# SVG Outline

在仓库根目录执行 `npm ci --prefix vscode`、`npm run build --prefix vscode`，再运行
`code --extensionDevelopmentPath="$PWD/vscode" "$PWD/vscode/examples"`。
在资源管理器中比较 example.svg 与 notes.txt 的标记。右键 SVG，选择“重新打开编辑器的方式 → 文本编辑器”，展开大纲并点击 rect#start，应跳到第 3 行。修改 id，暂时删除闭合标签再补回，检查大纲随之更新。运行 `npm test --prefix vscode` 检查解析和定位。

扩展激活时注册文件装饰和文档符号两个提供者，VS Code 负责按需回调、绘制树和定位，停用时统一释放注册。文件标记在原有条目上增加显示信息，效果接近 Decorator。经典装饰器会实现被包装对象的接口并委托调用，这里由宿主合并提供者返回的元数据。SvgSymbols 则充当 Adapter，把 SAX 解析结果和字符偏移转换成 VS Code 的 DocumentSymbol 与 Range。

CLI 和扩展共用 saxes 的事件解析思路。CLI 导入时会补 ID、验证已知类型并丢弃源码位置，大纲要保留无名节点、未知标签和精确范围，因此单独构造轻量的符号树。

## 宿主测试与演示

安装依赖后在仓库根目录运行 `npm run test:host --prefix vscode`。该脚本调用 PATH 中的 `code`，创建隔离的临时用户和扩展目录，运行完清理测试配置。也可指定桌面应用的可执行文件，例如在 macOS 上运行

```sh
npm run test:host --prefix vscode -- "/Applications/Visual Studio Code.app/Contents/MacOS/Code"
```

宿主检查通过时输出 `SVG host checks passed`。它直接核对装饰提供者的返回值，并经 VS Code 的 `vscode.executeDocumentSymbolProvider` 检查符号名、源码范围、编辑恢复。下表用于现场核对资源管理器和原生大纲。

|示例|资源管理器中的标记|文本编辑器中的大纲|
|---|---|---|
|`example.svg`|[]|展开 svg → g#flow，选择 rect#start 后应定位到第 3 行的 rect；g#label 下的 text 无 ID|
|`icons.svg` 目录|无|展开目录可见 nested.SVG|
|`icons.svg/nested.SVG`|[]|选择 circle#dot 后定位到第 3 行的 s:circle，包含命名空间前缀|
|`notes.txt`|无|由默认文本支持提供|

如果文件名右侧没有标记，检查 VS Code 设置中的 `explorer.decorations.badges`。标记使用两个 ASCII 字符，符合 [VS Code 1.90 的 FileDecoration.validate](https://github.com/microsoft/vscode/blob/1.90.0/src/vs/workbench/api/common/extHostTypes.ts#L3590-L3598) 的长度检查。
