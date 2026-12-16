import { SaxesParser } from "saxes";

interface OutlineNode {
  tag: string;
  local: string;
  line: number;
  id?: string;
  width?: string;
  height?: string;
  dataKind?: string;
  text: string;
  children: OutlineNode[];
}

function formatTextPreview(raw: string): string | undefined {
  const collapsed = raw.replace(/\s+/g, " ").trim();
  if (!collapsed) return undefined;
  const clipped = collapsed.length > 30 ? `${collapsed.slice(0, 27)}...` : collapsed;
  return JSON.stringify(clipped);
}

function formatNodeLabel(node: OutlineNode, isRoot: boolean): string {
  const base = node.id ? `${node.tag}#${node.id}` : node.tag;
  const parts = [`L${node.line} ${base}`];
  if (isRoot && node.width && node.height) {
    parts.push(`(${node.width}x${node.height})`);
  }
  if (node.dataKind === "box") {
    const hasRect = node.children.some(child => child.local === "rect");
    const hasText = node.children.some(child => child.local === "text");
    parts.push(hasRect && hasText ? "(box)" : "(box, incomplete)");
  }
  if (node.local === "text") {
    const preview = formatTextPreview(node.text);
    if (preview) parts.push(preview);
  }
  return parts.join(" ");
}

function renderTree(node: OutlineNode, lines: string[], prefix = "", isLast = true, isRoot = true): void {
  const connector = isRoot ? "" : (isLast ? "└── " : "├── ");
  lines.push(`${prefix}${connector}${formatNodeLabel(node, isRoot)}`);
  const childPrefix = isRoot ? "" : `${prefix}${isLast ? "    " : "│   "}`;
  node.children.forEach((child, index) => {
    renderTree(child, lines, childPrefix, index === node.children.length - 1, false);
  });
}

export class SvgOutline {
  outline(source: string): string {
    const parser = new SaxesParser({ xmlns: true });
    const stack: OutlineNode[] = [];
    const tagCounts = new Map<string, number>();
    let rootNode: OutlineNode | undefined;
    let totalElements = 0;
    let containers = 0;
    let boxes = 0;
    let line = 1;

    parser.on("doctype", () => { throw new Error("DOCTYPE is not supported"); });
    parser.on("opentagstart", () => {
      line = parser.column === 0 ? parser.line - 1 : parser.line;
    });
    parser.on("opentag", tag => {
      const isRoot = !rootNode;
      if (isRoot && (tag.local !== "svg" || (tag.uri && tag.uri !== "http://www.w3.org/2000/svg"))) {
        throw new Error("expected an SVG document");
      }
      const idValue = tag.attributes.id?.value;
      const node: OutlineNode = {
        tag: tag.name,
        local: tag.local,
        line,
        id: idValue && !/\s/.test(idValue) ? idValue : undefined,
        width: tag.attributes.width?.value,
        height: tag.attributes.height?.value,
        dataKind: tag.attributes["data-kind"]?.value,
        text: "",
        children: [],
      };
      if (isRoot) {
        rootNode = node;
      } else {
        stack[stack.length - 1].children.push(node);
        totalElements++;
        tagCounts.set(tag.name, (tagCounts.get(tag.name) ?? 0) + 1);
        if (tag.local === "g") containers++;
        if (node.dataKind === "box") boxes++;
      }
      stack.push(node);
    });
    parser.on("text", text => {
      const current = stack[stack.length - 1];
      if (current && current.local === "text") {
        current.text += text;
      }
    });
    parser.on("closetag", () => {
      stack.pop();
    });

    try {
      parser.write(source).close();
    } catch (error) {
      return `Invalid SVG: ${error instanceof Error ? error.message : String(error)}`;
    }
    if (!rootNode) {
      return "Invalid SVG: expected an SVG document";
    }

    const lines: string[] = [];
    renderTree(rootNode, lines);

    if (totalElements === 0) {
      lines.push("Summary: 0 elements");
    } else {
      const breakdown = [...tagCounts.entries()].map(([name, count]) => `${name}: ${count}`).join(", ");
      const extra: string[] = [];
      if (containers > 0) extra.push(`containers: ${containers}`);
      if (boxes > 0) extra.push(`boxes: ${boxes}`);
      const suffix = extra.length > 0 ? `; ${extra.join(", ")}` : "";
      lines.push(`Summary: ${totalElements} elements (${breakdown}${suffix})`);
    }
    return lines.join("\n");
  }
}
