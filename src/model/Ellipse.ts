import { Shape } from "./Shape";

export class Ellipse extends Shape {
  readonly type = "ellipse";

  constructor(id: string) {
    super(id, ["cx", "cy", "rx", "ry"]);
  }

  move(dx: number, dy: number): string {
    this.shift("cx", dx);
    this.shift("cy", dy);
    return `to (${this.number("cx")},${this.number("cy")})`;
  }

  protected emptyCopy(): Ellipse {
    return new Ellipse(this.id);
  }
}
