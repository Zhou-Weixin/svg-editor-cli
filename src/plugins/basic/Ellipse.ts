import { Movement, Shape } from "../../api";

export class Ellipse extends Shape {
  readonly type = "ellipse";

  constructor(id: string) {
    super(id, ["cx", "cy", "rx", "ry"]);
  }

  move(dx: number, dy: number): Movement {
    return this.movePoint("cx", "cy", dx, dy);
  }

  protected emptyCopy(): Ellipse {
    return new Ellipse(this.id);
  }
}
