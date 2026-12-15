import * as vscode from "vscode";
import { Entry, Outline } from "./Outline";

export class SvgSymbols implements vscode.DocumentSymbolProvider {
  private readonly outline = new Outline();

  provideDocumentSymbols(document: vscode.TextDocument): vscode.DocumentSymbol[] {
    const convert = (entry: Entry): vscode.DocumentSymbol => {
      const range = new vscode.Range(document.positionAt(entry.start), document.positionAt(entry.end));
      const name = new vscode.Range(document.positionAt(entry.start + 1),
        document.positionAt(entry.start + 1 + entry.tagLength));
      const kind = entry.children.length ? vscode.SymbolKind.Namespace : vscode.SymbolKind.Object;
      const symbol = new vscode.DocumentSymbol(entry.name, "", kind, range, name);
      symbol.children = entry.children.map(convert);
      return symbol;
    };
    return this.outline.parse(document.getText()).map(convert);
  }
}
