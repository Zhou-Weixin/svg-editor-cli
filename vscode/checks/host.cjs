const assert = require("node:assert/strict");
const vscode = require("vscode");
const { SvgBadge } = require("../dist/SvgBadge");

exports.run = async () => {
  const extension = vscode.extensions.getExtension("svg-lab.svg-outline");
  await extension.activate();
  const root = vscode.workspace.workspaceFolders[0].uri;
  const file = vscode.Uri.joinPath(root, "example.svg");
  const directory = vscode.Uri.joinPath(root, "icons.svg");
  const nested = vscode.Uri.joinPath(directory, "nested.SVG");
  const badge = new SvgBadge();
  assert.equal((await badge.provideFileDecoration(file)).badge, "[]");
  assert.equal(await badge.provideFileDecoration(vscode.Uri.joinPath(root, "notes.txt")), undefined);
  assert.equal(await badge.provideFileDecoration(root), undefined);
  assert.equal(await badge.provideFileDecoration(directory), undefined);
  assert.equal((await badge.provideFileDecoration(nested)).badge, "[]");
  assert.equal(await badge.provideFileDecoration(vscode.Uri.joinPath(root, "missing.svg")), undefined);

  const sample = await vscode.workspace.openTextDocument(file);
  const uri = vscode.Uri.parse("untitled:/preview.svg");
  const document = await vscode.workspace.openTextDocument(uri);
  const editor = await vscode.window.showTextDocument(document);
  const symbols = target => vscode.commands.executeCommand("vscode.executeDocumentSymbolProvider", target);
  const [svg] = await symbols(file);
  const [rect, group] = svg.children[0].children;
  assert.equal(rect.name, "rect#start");
  assert.equal(rect.selectionRange.start.line, 2);
  assert.equal(group.children[0].name, "text");
  assert.equal(sample.getText(rect.selectionRange), "rect");
  const prefixed = await vscode.workspace.openTextDocument(nested);
  const [nestedRoot] = await symbols(nested);
  const circle = nestedRoot.children[0].children[0];
  assert.equal(circle.name, "circle#dot");
  assert.equal(prefixed.getText(circle.selectionRange), "s:circle");

  const replace = source => editor.edit(edit => {
    const range = new vscode.Range(document.positionAt(0), document.positionAt(document.getText().length));
    edit.replace(range, source);
  });
  try {
    await replace("<svg><g>");
    assert.deepEqual((await symbols(uri)) ?? [], []);
    await replace(sample.getText().replace("start", "updated"));
    const [updated] = await symbols(uri);
    assert.equal(updated.children[0].children[0].name, "rect#updated");
  } finally {
    await vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor");
  }
  console.log("SVG host checks passed");
};
