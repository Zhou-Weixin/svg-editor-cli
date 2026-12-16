import { defineTool, type ToolRuntime } from "@deepseek-ai/dsh-tools";
import { SvgInspector } from "./SvgInspector.js";
import { SvgOutline } from "./SvgOutline.js";

export const name = "svg-inspector";
export const inject = ["tools"];

export function apply(ctx: { tools: Pick<ToolRuntime, "register"> }): void {
  const inspector = new SvgInspector();
  const outliner = new SvgOutline();

  ctx.tools.register(defineTool({
    name: "svg_inspect",
    description: "Check SVG text for malformed XML, missing/invalid/duplicate element IDs, and dangling internal #id references before editing it by ID.",
    parameters: { svg: { type: "string", required: true, description: "Complete SVG XML source" } },
    output: {
      schema: { type: "string" },
      render: (_, value) => [{ type: "text", text: value }],
    },
    async execute({ svg }) {
      return inspector.inspect(svg);
    },
  }));

  ctx.tools.register(defineTool({
    name: "svg_outline",
    description: "Generate an indented element hierarchy outline (with line numbers, IDs, box markers, and text previews) and element summary for an SVG document.",
    parameters: { svg: { type: "string", required: true, description: "Complete SVG XML source" } },
    output: {
      schema: { type: "string" },
      render: (_, value) => [{ type: "text", text: value }],
    },
    async execute({ svg }) {
      return outliner.outline(svg);
    },
  }));
}
