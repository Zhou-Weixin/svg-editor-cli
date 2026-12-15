import { Group, Plugin } from "../../api";
import { BasicProvider } from "./BasicProvider";
import { Circle } from "./Circle";
import { Ellipse } from "./Ellipse";
import { Line } from "./Line";
import { Rect } from "./Rect";
import { Text } from "./Text";

export default {
  activate(ctx) {
    ctx.shape(new BasicProvider("rect", Rect, "fill"));
    ctx.shape(new BasicProvider("circle", Circle, "fill"));
    ctx.shape(new BasicProvider("ellipse", Ellipse, "fill"));
    ctx.shape(new BasicProvider("line", Line, "stroke"));
    ctx.shape(new BasicProvider("text", Text, "text", true));
    ctx.shape(new BasicProvider("g", Group));
  },
} satisfies Plugin;
