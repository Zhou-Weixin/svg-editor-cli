import { Plugin, XmlValue } from "../../api";
import { BoxAttributes } from "./BoxAttributes";
import { BoxProvider } from "./BoxProvider";

export default {
  activate(ctx, options) {
    const { fill = "#4a90d9" } = options;
    if (typeof fill !== "string" || !fill.trim()) throw new Error("fill must be a nonempty string");
    XmlValue.check(fill, "fill");
    ctx.shape(new BoxProvider(ctx.create, fill));
    ctx.attribute(new BoxAttributes());
  },
} satisfies Plugin;
