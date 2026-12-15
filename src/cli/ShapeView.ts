import type { TreeDecorator } from "../api";
import { EditSession } from "../editor/EditSession";
import { Group } from "../model/Group";
import { Shape } from "../model/Shape";
import { SvgDocument } from "../model/SvgDocument";

export class ShapeView {
  constructor(
    private readonly decorators: ReadonlyMap<string, TreeDecorator>,
    private readonly session: EditSession,
  ) {}

  private decorate(line: string, shape?: Shape): string {
    const labels = [...this.decorators.values()].map(decorator => decorator.suffix(shape?.copy()));
    return [line, ...labels.filter(Boolean)].join(" ");
  }

  tree(document: SvgDocument, id?: string): string {
    for (const decorator of this.decorators.values()) {
      decorator.prepare?.(document.copy(), this.session.saved.copy());
    }
    const lines: string[] = [];
    if (id === undefined) {
      lines.push(this.decorate(`svg (${document.dimensions})`));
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
    return this.decorate(summary ? `${shape.label.padEnd(15)}  ${summary}` : shape.label, shape);
  }
}
