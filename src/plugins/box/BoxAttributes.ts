import { AttributeHandler, Shape } from "../../api";
import { Box } from "./Box";

export class BoxAttributes implements AttributeHandler {
  readonly name = "box-attributes";

  handles(shape: Shape, attr: string): boolean {
    return shape instanceof Box && (attr === "fill" || attr === "label");
  }

  apply(shape: Shape, attr: string, value: string) {
    if (!(shape instanceof Box)) throw new Error("expected a box");
    const label = attr === "label";
    const part = shape.part(label ? "label" : "rect");
    const previous = label ? part.content : part.attributes().get("fill");
    part.set(label ? "text" : "fill", value);
    const format = (item?: string) => item === undefined
      ? `box#${shape.id} ${attr} removed`
      : `box#${shape.id} updated: ${attr}=${JSON.stringify(item)}`;
    return { done: format(value), undone: format(previous) };
  }
}
