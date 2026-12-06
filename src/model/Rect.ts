import { Shape } from "./Shape";

export class Rect extends Shape {
  readonly type = "rect";

  constructor(id: string) {
    super(id, ["x", "y", "width", "height"]);
  }

  move(dx: number, dy: number): string {
    this.shift("x", dx);
    this.shift("y", dy);
    return `to (${this.number("x")},${this.number("y")})`;
  }

  protected geometryDetails(): string {
    return `x=${this.number("x")} y=${this.number("y")} w=${this.number("width")} h=${this.number("height")}`;
  }

  protected emptyCopy(): Rect {
    return new Rect(this.id);
  }
}
