import { Movement, Shape } from "../../api";
import { XmlValue } from "../../api";

export class Text extends Shape {
  readonly type = "text";
  private value = "";

  constructor(id: string) {
    super(id, ["x", "y"]);
  }

  get content(): string {
    return this.value;
  }

  set(attr: string, value: string): void {
    if (attr === "text") {
      XmlValue.check(value, attr);
      this.value = value;
      return;
    }
    super.set(attr, value);
  }

  move(dx: number, dy: number): Movement {
    return this.movePoint("x", "y", dx, dy);
  }

  protected geometryDetails(): string {
    return `(${this.number("x")},${this.number("y")}) ${JSON.stringify(this.value)}`;
  }

  protected emptyCopy(): Text {
    const clone = new Text(this.id);
    clone.value = this.value;
    return clone;
  }
}
