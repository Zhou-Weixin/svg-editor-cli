import { Shape, ShapeProvider } from "../../api";

export class BasicProvider implements ShapeProvider {
  constructor(
    readonly name: string,
    private readonly build: new (id: string) => Shape,
    private readonly extra?: string,
    private readonly mandatory = false,
  ) {}

  restore(id: string): Shape {
    return new this.build(id);
  }

  create(id: string, parameters: readonly string[]): Shape {
    const shape = this.restore(id);
    const required = shape.geometry.length + Number(this.mandatory);
    const maximum = shape.geometry.length + Number(this.extra !== undefined);
    if (parameters.length < required || parameters.length > maximum) {
      throw new Error(`wrong number of parameters for ${this.name}`);
    }
    shape.geometry.forEach((attr, index) => shape.set(attr, parameters[index]));
    if (this.extra && parameters.length > shape.geometry.length) {
      shape.set(this.extra, parameters[shape.geometry.length]);
    }
    return shape;
  }
}
