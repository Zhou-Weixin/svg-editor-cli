const assert = require("node:assert/strict");
const vscode = require("vscode");
const { SvgBadge } = require("../dist/SvgBadge");

exports.run = async () => {
  const extension = vscode.extensions.getExtension("svg-lab.svg-outline");
  await extension.activate();
  const root = vscode.workspace.workspaceFolders[0].uri;
  const file = vscode.Uri.joinPath(root, "example.svg");
  const badge = new SvgBadge();
  assert.equal((await badge.provideFileDecoration(file)).badge, "[]");
  assert.equal(await badge.provideFileDecoration(vscode.Uri.joinPath(root, "notes.txt")), undefined);
  assert.equal(await badge.provideFileDecoration(root), undefined);
  const sample = await vscode.workspace.openTextDocument(file);
  const source = sample.getText();
  const document = await vscode.workspace.openTextDocument({
    content: source, language: "xml",
  });
  const editor = await vscode.window.showTextDocument(document);
  const symbols = uri => vscode.commands.executeCommand("vscode.executeDocumentSymbolProvider", uri);
  const [svg] = await symbols(file);
  const [rect, group] = svg.children[0].children;
  assert.equal(rect.name, "rect#start");
  assert.equal(rect.selectionRange.start.line, 2);
  assert.equal(group.children[0].name, "text");
  await editor.edit(edit => edit.insert(document.positionAt(0), "<"));
  await vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor");
  await vscode.window.showTextDocument(sample);
  console.log("SVG host checks passed");
};
