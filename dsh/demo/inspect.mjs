import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRuntime } from "./runtime.mjs";

const tools = createRuntime();
const { calls } = JSON.parse(readFileSync(new URL("session.json", import.meta.url), "utf8"));
for (const [index, { name, svg, report }] of calls.entries()) {
  console.log(index === 0 ? "检查原稿" : "\n检查修订稿");
  console.log(svg);
  const result = await tools.execute({
    callId: "demo-" + index,
    name,
    arguments: { svg },
    signal: new AbortController().signal,
  });
  assert.equal(result.isError, false);
  const output = result.content.map(block => block.text).join("\n");
  console.log(output);
  assert.equal(output, report);
}
