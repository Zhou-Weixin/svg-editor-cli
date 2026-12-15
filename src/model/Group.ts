import { Movement, Shape } from "./Shape";

export class Group extends Shape {
  readonly type = "g";
  private readonly members: Shape[] = [];

  constructor(id: string) {
    super(id, []);
  }

  get children(): readonly Shape[] {
    return [...this.members];
  }

  add(shape: Shape): void {
    this.members.push(shape);
  }

  remove(shape: Shape): void {
    this.replace(shape, []);
  }

  replace(shape: Shape, replacements: readonly Shape[]): void {
    const index = this.members.indexOf(shape);
    if (index < 0) throw new Error(`not a child: ${shape.id}`);
    this.members.splice(index, 1, ...replacements);
  }

  sendToBack(shape: Shape): void {
    this.remove(shape);
    this.members.unshift(shape);
  }

  move(dx: number, dy: number): Movement {
    this.prependTransform(`translate(${dx},${dy})`);
    return { done: `by (${dx},${dy})`, undone: `by (${-dx},${-dy})` };
  }

  scale(factor: number): void {
    super.scale(factor);
    for (const child of this.members) child.scale(factor);
  }

  get composite(): boolean {
    return false;
  }

  validate(): void {}

  protected newGroup(): Group {
    return new Group(this.id);
  }

  protected emptyCopy(): Group {
    const clone = this.newGroup();
    for (const child of this.members) clone.add(child.copy());
    return clone;
  }
}
