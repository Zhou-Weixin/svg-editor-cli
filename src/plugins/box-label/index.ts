import { Group, Plugin, Shape, TreeDecorator } from "../../api";

export class BoxLabel implements TreeDecorator {
  readonly name = "box-type-label";

  suffix(shape?: Shape): string {
    return shape instanceof Group && shape.composite && shape.attributes().get("data-kind") === "box"
      ? "(box)" : "";
  }
}

export default {
  activate(ctx) {
    ctx.decorator(new BoxLabel());
  },
} satisfies Plugin;
