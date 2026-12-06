import { Shape } from "./Shape";

export class Circle extends Shape {
  readonly type = "circle";

  constructor(id: string) {
    super(id, ["cx", "cy", "r"]);
  }

  move(dx: number, dy: number): string {
    this.shift("cx", dx);
    this.shift("cy", dy);
    return `to (${this.number("cx")},${this.number("cy")})`;
  }

  protected emptyCopy(): Circle {
    return new Circle(this.id);
  }
}
