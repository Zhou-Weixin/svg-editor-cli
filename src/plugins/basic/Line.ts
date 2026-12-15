import { Movement, Shape } from "../../api";

export class Line extends Shape {
  readonly type = "line";

  constructor(id: string) {
    super(id, ["x1", "y1", "x2", "y2"]);
  }

  move(dx: number, dy: number): Movement {
    this.shift("x1", dx);
    this.shift("y1", dy);
    this.shift("x2", dx);
    this.shift("y2", dy);
    return { done: `by (${dx},${dy})`, undone: `by (${-dx},${-dy})` };
  }

  protected geometryDetails(): string {
    return `(${this.number("x1")},${this.number("y1")}) -> (${this.number("x2")},${this.number("y2")})`;
  }

  protected emptyCopy(): Line {
    return new Line(this.id);
  }
}
