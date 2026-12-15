import { test } from "node:test";
import assert from "node:assert/strict";
import { Context } from "@deepseek-ai/cordis";
import { ToolRuntime } from "@deepseek-ai/dsh-tools";
import { apply } from "../dist/index.js";

test("register and execute the SVG tool in the DSH tool runtime", async () => {
  const ctx = new Context();
  ctx.provide("systemPrompt", { tools() {} });
  const tools = new ToolRuntime(ctx);
  apply({ tools });
  const tool = tools.get("svg_inspect");
  const svg = '<svg>\n<rect id="a"/>\n<g id="a"><text/></g></svg>';
  const report = await tool.execute({ svg }, {});
  assert.equal(report, '3 elements, 2 ID issues\nline 3: duplicate id "a" (first on line 2)\nline 3: missing id on <text>');
  assert.match(await tool.execute({ svg: "<svg>" }, {}), /^Invalid SVG:/);
  assert.equal(await tool.execute({ svg: '<svg><rect id="a"/></svg>' }, {}), "1 elements, 0 ID issues");
  assert.deepEqual(tool.output.render({ svg }, report), [{ type: "text", text: report }]);
});
