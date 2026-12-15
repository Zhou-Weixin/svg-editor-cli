import { AttributeHandler, Shape } from "../../api";
import { Box } from "./Box";

export class BoxAttributes implements AttributeHandler {
  readonly name = "box-attributes";

  handles(shape: Shape, attr: string): boolean {
    return shape instanceof Box && (attr === "fill" || attr === "label");
  }

  apply(shape: Shape, attr: string, value: string) {
    if (!(shape instanceof Box)) throw new Error("expected a box");
    const name = shape.commandLabel;
    if (attr === "label") {
      const label = shape.part("label");
      const previous = label.content;
      label.set("text", value);
      return {
        done: `${name} label updated: ${JSON.stringify(value)}`,
        undone: `${name} label restored: ${JSON.stringify(previous)}`,
      };
    }
    if (attr !== "fill") throw new Error(`unknown attribute: ${attr}`);
    const rect = shape.part("rect");
    const previous = rect.attributes().get("fill");
    rect.set("fill", value);
    return {
      done: `${name} fill propagated to ${rect.id}`,
      undone: previous === undefined ? `${name} fill removed` : `${name} fill restored: ${previous}`,
    };
  }
}
