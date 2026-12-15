import { Movement, Shape } from "../../api";

export class Rect extends Shape {
  readonly type = "rect";

  constructor(id: string) {
    super(id, ["x", "y", "width", "height"]);
  }

  move(dx: number, dy: number): Movement {
    return this.movePoint("x", "y", dx, dy);
  }

  protected geometryDetails(): string {
    return `x=${this.number("x")} y=${this.number("y")} w=${this.number("width")} h=${this.number("height")}`;
  }

  protected emptyCopy(): Rect {
    return new Rect(this.id);
  }
}
