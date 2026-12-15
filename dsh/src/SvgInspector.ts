import { SaxesParser } from "saxes";

export class SvgInspector {
  inspect(source: string): string {
    const parser = new SaxesParser({ xmlns: true });
    const ids = new Map<string, number>();
    const issues: string[] = [];
    let root = true;
    let count = 0;
    let line = 1;
    parser.on("doctype", () => { throw new Error("DOCTYPE is not supported"); });
    parser.on("opentagstart", () => {
      // Saxes consumes the first delimiter after the tag name before this event.
      const delimiter = source[parser.position - 1];
      line = parser.line - Number(delimiter === "\n" || delimiter === "\r");
    });
    parser.on("opentag", tag => {
      const id = tag.attributes.id?.value;
      if (root) {
        if (tag.local !== "svg" || (tag.uri && tag.uri !== "http://www.w3.org/2000/svg")) {
          throw new Error("expected an SVG document");
        }
        root = false;
      } else {
        count++;
        if (id === undefined) issues.push(`line ${line}: missing id on <${tag.name}>`);
      }
      if (id === undefined) return;
      if (!id || /\s/.test(id)) {
        issues.push(`line ${line}: invalid id ${JSON.stringify(id)} on <${tag.name}>`);
        return;
      }
      if (ids.has(id)) issues.push(`line ${line}: duplicate id ${JSON.stringify(id)} (first on line ${ids.get(id)})`);
      else ids.set(id, line);
    });
    try {
      parser.write(source).close();
    } catch (error) {
      return `Invalid SVG: ${error instanceof Error ? error.message : String(error)}`;
    }
    return [`${count} elements, ${issues.length} ID issues`, ...issues].join("\n");
  }
}
