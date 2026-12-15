import { defineTool, type ToolRuntime } from "@deepseek-ai/dsh-tools";
import { SvgInspector } from "./SvgInspector.js";

export const name = "svg-inspector";
export const inject = ["tools"];

export function apply(ctx: { tools: Pick<ToolRuntime, "register"> }): void {
  const inspector = new SvgInspector();
  ctx.tools.register(defineTool({
    name: "svg_inspect",
    description: "Check SVG text for malformed XML and missing, invalid or duplicate element IDs before editing it by ID.",
    parameters: { svg: { type: "string", required: true, description: "Complete SVG XML source" } },
    output: {
      schema: { type: "string" },
      render: (_, value) => [{ type: "text", text: value }],
    },
    async execute({ svg }) {
      return inspector.inspect(svg);
    },
  }));
}
