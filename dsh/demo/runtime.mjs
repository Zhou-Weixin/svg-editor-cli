import { Context } from "@deepseek-ai/cordis";
import { ToolRuntime } from "@deepseek-ai/dsh-tools";
import { apply } from "../dist/index.js";

export function createRuntime() {
  const ctx = new Context();
  ctx.provide("systemPrompt", { tools() {} });
  const tools = new ToolRuntime(ctx);
  apply({ tools });
  return tools;
}
