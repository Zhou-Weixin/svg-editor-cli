import { PluginContext, ShapeProvider } from "../../api";
import { Box } from "./Box";

export class BoxProvider implements ShapeProvider {
  readonly name = "box";
  readonly svgTag = "g";

  constructor(private readonly createPart: PluginContext["create"], private readonly fill: string) {}

  create(id: string, parameters: readonly string[]): Box {
    if (parameters.length !== 5) throw new Error("wrong number of parameters for box");
    const [x, y, width, height, title] = parameters;
    const box = new Box(id);
    box.add(this.createPart("rect", id + "-rect", [x, y, width, height, this.fill]));
    const labelX = Number(x) + 20;
    const labelY = Number(y) + Number(height) / 2 + 5;
    box.add(this.createPart("text", id + "-label", [String(labelX), String(labelY), title]));
    return box;
  }

  restore(id: string): Box {
    return new Box(id);
  }
}
