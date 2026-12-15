import { Group, Plugin, Shape, SvgDocument, TreeDecorator } from "../../api";

export class ModifiedStar implements TreeDecorator {
  readonly name = "modified-star";
  private readonly changed = new Set<string>();

  prepare(document: SvgDocument, saved: SvgDocument): void {
    this.changed.clear();
    const baseline = new Map<string, string>();
    const walk = (item: Shape | SvgDocument, parent: string, compare: boolean): boolean => {
      const id = item instanceof Shape ? item.id : "";
      const children = item instanceof Group || item instanceof SvgDocument ? item.children : [];
      // XML attribute order is irrelevant, but child order determines stacking.
      const values = item.attributes();
      const attributes = [...values.keys()].sort().map(key => [key, values.get(key)]);
      const signature = JSON.stringify([
        parent, item instanceof Shape ? item.type : "svg", attributes,
        item instanceof Shape ? item.content : undefined, children.map(child => child.id),
      ]);
      if (!compare) baseline.set(id, signature);
      let dirty = compare && signature !== baseline.get(id);
      for (const child of children) {
        if (walk(child, id, compare)) dirty = true;
      }
      if (dirty) this.changed.add(id);
      return dirty;
    };
    walk(saved, "", false);
    walk(document, "", true);
  }

  suffix(shape?: Shape): string {
    return this.changed.has(shape?.id ?? "") ? "*" : "";
  }
}

export default {
  activate(ctx) {
    ctx.decorator(new ModifiedStar());
  },
} satisfies Plugin;
