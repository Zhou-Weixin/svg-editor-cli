import { Shape } from "./Shape";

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
      // XML 1.0 allows tabs, line endings and legal Unicode scalar values.
      if (/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/u.test(value)) {
        throw new Error("invalid XML character in text");
      }
      this.value = value;
      return;
    }
    super.set(attr, value);
  }

  move(dx: number, dy: number): string {
    this.shift("x", dx);
    this.shift("y", dy);
    return `to (${this.number("x")},${this.number("y")})`;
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
