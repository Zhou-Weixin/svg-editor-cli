import { Group } from "../model/Group";
import { Shape } from "../model/Shape";
import { SvgDocument } from "../model/SvgDocument";

export class ShapeView {
  tree(document: SvgDocument, id?: string): string {
    const lines: string[] = [];
    if (id === undefined) {
      lines.push(`svg (${document.dimensions})`);
      this.renderChildren(document.children, "", lines);
    } else {
      const shape = document.shape(id);
      lines.push(this.describe(shape));
      if (shape instanceof Group) this.renderChildren(shape.children, "", lines);
    }
    return lines.join("\n");
  }

  show(document: SvgDocument, id: string): string {
    const shape = document.shape(id);
    return [
      `${shape.label}  parent=${document.parentLabel(id)}`,
      ...shape.details().map(detail => "  " + detail),
    ].join("\n");
  }

  private renderChildren(children: readonly Shape[], prefix: string, lines: string[]): void {
    children.forEach((shape, index) => {
      const last = index === children.length - 1;
      lines.push(prefix + (last ? "└── " : "├── ") + this.describe(shape));
      if (shape instanceof Group) {
        this.renderChildren(shape.children, prefix + (last ? "    " : "│   "), lines);
      }
    });
  }

  private describe(shape: Shape): string {
    const summary = shape.summary();
    return summary ? `${shape.label.padEnd(15)}  ${summary}` : shape.label;
  }
}
