import { SaxesParser } from "saxes";

interface IdReference {
  line: number;
  tag: string;
  target: string;
}

const URL_REF_PATTERN = /url\(\s*['"]?#([^'"\s)]+)['"]?\s*\)/g;

function extractReferences(attributes: Record<string, { local: string; value: string }>): string[] {
  const refs: string[] = [];
  for (const attr of Object.values(attributes)) {
    const value = attr.value.trim();
    if (attr.local === "href" && value.startsWith("#") && value.length > 1) {
      refs.push(value.slice(1));
      continue;
    }
    URL_REF_PATTERN.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = URL_REF_PATTERN.exec(value)) !== null) {
      refs.push(match[1]);
    }
  }
  return refs;
}

export class SvgInspector {
  inspect(source: string): string {
    const parser = new SaxesParser({ xmlns: true });
    const ids = new Map<string, number>();
    const refs: IdReference[] = [];
    const issues: string[] = [];
    let root = true;
    let count = 0;
    let line = 1;
    parser.on("doctype", () => { throw new Error("DOCTYPE is not supported"); });
    parser.on("opentagstart", () => {
      // Saxes consumes the first delimiter after the tag name before this event.
      line = parser.column === 0 ? parser.line - 1 : parser.line;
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
      for (const target of extractReferences(tag.attributes)) {
        refs.push({ line, tag: tag.name, target });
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
    for (const ref of refs) {
      if (!ids.has(ref.target)) {
        issues.push(`line ${ref.line}: dangling reference "#${ref.target}" on <${ref.tag}>`);
      }
    }
    return [`${count} elements, ${issues.length} ID issues`, ...issues].join("\n");
  }
}
