import { Circle } from "./Circle";
import { Ellipse } from "./Ellipse";
import { Group } from "./Group";
import { Line } from "./Line";
import { Rect } from "./Rect";
import { Shape } from "./Shape";
import { Text } from "./Text";
import { XmlValue } from "./XmlValue";

type ShapeDefinition = {
  build: new (id: string) => Shape;
  extra?: { name: string; required: boolean };
};

export class ShapeFactory {
  private readonly definitions = new Map<string, ShapeDefinition>([
    ["rect", { build: Rect, extra: { name: "fill", required: false } }],
    ["circle", { build: Circle, extra: { name: "fill", required: false } }],
    ["ellipse", { build: Ellipse, extra: { name: "fill", required: false } }],
    ["line", { build: Line, extra: { name: "stroke", required: false } }],
    ["text", { build: Text, extra: { name: "text", required: true } }],
    ["g", { build: Group }],
  ]);

  make(type: string, id: string, parameters?: readonly string[]): Shape {
    const entry = this.definitions.get(type);
    if (!entry) throw new Error(`unknown shape type: ${type} (is the plugin loaded?)`);
    if (!id || /\s/.test(id)) throw new Error(`invalid id: ${id}`);
    XmlValue.check(id, "id");
    const shape = new entry.build(id);
    if (parameters === undefined) return shape;

    const required = shape.geometry.length + Number(entry.extra?.required ?? false);
    const maximum = shape.geometry.length + Number(entry.extra !== undefined);
    if (parameters.length < required || parameters.length > maximum) {
      throw new Error(`wrong number of parameters for ${type}`);
    }
    shape.geometry.forEach((attr, index) => shape.set(attr, parameters[index]));
    if (entry.extra && parameters.length > shape.geometry.length) {
      shape.set(entry.extra.name, parameters[shape.geometry.length]);
    }
    return shape;
  }
}
