import { Numbers } from "./Numbers";
import { XmlValue } from "./XmlValue";

export type Movement = { done: string; undone: string };

const presentation = ["fill", "stroke", "stroke-width"];

export abstract class Shape {
  private readonly properties = new Map<string, string>();
  abstract readonly type: string;

  protected constructor(readonly id: string, readonly geometry: readonly string[]) {}

  static checkId(id: string): void {
    if (typeof id !== "string" || !id || /\s/.test(id)) throw new Error(`invalid id: ${id}`);
    XmlValue.check(id, "id");
  }

  get label(): string {
    return `${this.type}#${this.id}`;
  }

  // A domain shape may have a different name from its serialized SVG element.
  get commandLabel(): string {
    return this.label;
  }

  get creationMessage(): string {
    return `${this.commandLabel} created`;
  }

  get content(): string | undefined {
    return undefined;
  }

  set(attr: string, value: string): void {
    if (!presentation.includes(attr) && !this.geometry.includes(attr)) {
      throw new Error(`unknown attribute: ${attr}`);
    }
    if (this.geometry.includes(attr) || attr === "stroke-width") {
      const number = Numbers.parse(value, attr);
      if (["width", "height", "r", "rx", "ry", "stroke-width"].includes(attr) && number < 0) {
        throw new Error(`${attr} must be nonnegative`);
      }
      value = String(number);
    }
    XmlValue.check(value, attr);
    this.properties.set(attr, value);
  }

  attributes(): ReadonlyMap<string, string> {
    return new Map(this.properties);
  }

  loadAttribute(attr: string, value: string): void {
    if (this.geometry.includes(attr)) {
      this.set(attr, Numbers.stripSvgPixelUnit(value));
    } else if (attr !== "id") {
      this.properties.set(attr, value);
    }
  }

  protected number(attr: string): number {
    return Number(this.properties.get(attr) ?? 0);
  }

  protected shift(attr: string, delta: number): void {
    this.set(attr, String(this.number(attr) + delta));
  }

  protected prependTransform(transform: string): void {
    const ownTransform = this.properties.get("transform");
    this.properties.set("transform", ownTransform ? `${transform} ${ownTransform}` : transform);
  }

  inheritGroupAttributes(group: Shape): void {
    const attrs = group.attributes();
    const transform = attrs.get("transform");
    if (transform) this.prependTransform(transform);
    for (const attr of presentation) {
      const value = attrs.get(attr);
      if (value !== undefined && !this.properties.has(attr)) this.properties.set(attr, value);
    }
  }

  protected movePoint(x: string, y: string, dx: number, dy: number): Movement {
    const undone = `to (${this.number(x)},${this.number(y)})`;
    this.shift(x, dx);
    this.shift(y, dy);
    return { done: `to (${this.number(x)},${this.number(y)})`, undone };
  }

  abstract move(dx: number, dy: number): Movement;

  scale(factor: number): void {
    for (const attr of this.geometry) this.set(attr, String(this.number(attr) * factor));
    const transform = this.properties.get("transform");
    if (transform && factor !== 1) {
      // Conjugate the transform so scaled coordinates still render at the scaled world position.
      if (!Number.isFinite(1 / factor)) throw new Error("scale factor is too small for transform");
      this.properties.set("transform", `scale(${factor}) ${transform} scale(${1 / factor})`);
    }
  }

  protected geometryDetails(): string {
    return this.geometry.map(attr => `${attr}=${this.number(attr)}`).join(" ");
  }

  summary(): string {
    const styles = presentation.flatMap(attr => {
      const value = this.properties.get(attr);
      return value === undefined ? [] : [`${attr}=${value}`];
    });
    return [this.geometryDetails(), ...styles].filter(Boolean).join(" ");
  }

  details(): string[] {
    const geometry = this.geometryDetails();
    const other = [...this.properties].filter(([key]) => !this.geometry.includes(key));
    return [
      ...(geometry ? [geometry] : []),
      ...other.map(([key, value]) => `${key}=${value}`),
    ];
  }

  copy(): Shape {
    const clone = this.emptyCopy();
    for (const [key, value] of this.properties) clone.properties.set(key, value);
    return clone;
  }

  protected abstract emptyCopy(): Shape;
}
