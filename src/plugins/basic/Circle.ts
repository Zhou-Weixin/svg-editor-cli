import { Movement, Shape } from "../../api";

export class Circle extends Shape {
  readonly type = "circle";

  constructor(id: string) {
    super(id, ["cx", "cy", "r"]);
  }

  move(dx: number, dy: number): Movement {
    return this.movePoint("cx", "cy", dx, dy);
  }

  protected emptyCopy(): Circle {
    return new Circle(this.id);
  }
}
