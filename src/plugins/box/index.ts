import { Plugin } from "../../api";
import { BoxAttributes } from "./BoxAttributes";
import { BoxProvider } from "./BoxProvider";

export default {
  activate(ctx, options) {
    const fill = options.fill ?? "#4a90d9";
    if (typeof fill !== "string") throw new Error("fill must be a string");
    ctx.shape(new BoxProvider(ctx.create, fill));
    ctx.attribute(new BoxAttributes());
  },
} satisfies Plugin;
