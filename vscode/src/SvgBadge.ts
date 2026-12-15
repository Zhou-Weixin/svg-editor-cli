import * as vscode from "vscode";

export class SvgBadge implements vscode.FileDecorationProvider {
  async provideFileDecoration(uri: vscode.Uri): Promise<vscode.FileDecoration | undefined> {
    if (!/\.svg$/i.test(uri.path)) return;
    try {
      const stat = await vscode.workspace.fs.stat(uri);
      if (stat.type & vscode.FileType.File) return new vscode.FileDecoration("[]", "SVG");
    } catch {
      // The item may have disappeared since the Explorer requested a badge.
    }
  }
}
