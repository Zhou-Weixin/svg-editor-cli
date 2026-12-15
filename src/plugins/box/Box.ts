import { Group, Shape } from "../../api";

export class Box extends Group {
  constructor(id: string) {
    super(id);
    this.loadAttribute("data-kind", "box");
  }

  get commandLabel(): string {
    return `box#${this.id}`;
  }

  get creationMessage(): string {
    const parts = [this.label, this.part("rect").label, this.part("label").label];
    return `${this.commandLabel} created (${parts.join(" + ")})`;
  }

  get composite(): boolean {
    return true;
  }

  protected newGroup(): Box {
    return new Box(this.id);
  }

  part(role: "rect" | "label"): Shape {
    const id = `${this.id}-${role}`;
    const expected = role === "label" ? "text" : "rect";
    const child = this.children.find(item => item.id === id);
    if (!child || child.type !== expected) throw new Error(`invalid box: expected ${expected}#${id}`);
    return child;
  }

  validate(): void {
    this.part("rect");
    this.part("label");
  }
}
