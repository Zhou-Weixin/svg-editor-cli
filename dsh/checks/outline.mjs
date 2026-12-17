import { test } from "node:test";
import assert from "node:assert/strict";
import { createRuntime } from "../demo/runtime.mjs";

test("register and execute svg_outline with nested groups, boxes, and text previews", async () => {
  const tools = createRuntime();
  const svg = [
    '<svg width="800" height="600">',
    '  <g id="flowchart">',
    '    <g id="n1" data-kind="box">',
    '      <rect id="n1-rect" x="120" y="100" width="160" height="60"/>',
    '      <text id="n1-label">处理数据</text>',
    '    </g>',
    '    <line id="arrow1" x1="280" y1="130" x2="520" y2="130"/>',
    '  </g>',
    '</svg>',
  ].join("\n");

  const result = await tools.execute({
    name: "svg_outline",
    callId: "outline-1",
    arguments: { svg },
    signal: new AbortController().signal,
  });

  assert.equal(result.isError, false);
  assert.equal(result.value, [
    "L1 svg (800x600)",
    "└── L2 g#flowchart",
    "    ├── L3 g#n1 (box)",
    "    │   ├── L4 rect#n1-rect",
    '    │   └── L5 text#n1-label "处理数据"',
    "    └── L7 line#arrow1",
    "Summary: 5 elements (g: 2, rect: 1, text: 1, line: 1; containers: 2, boxes: 1)",
  ].join("\n"));
  assert.deepEqual(tools.get("svg_outline").output.render({ svg }, result.value), [
    { type: "text", text: result.value },
  ]);
});

test("svg_outline marks incomplete boxes and handles empty or invalid SVG", async () => {
  const tool = createRuntime().get("svg_outline");

  const incomplete = '<svg><g id="b1" data-kind="box"><rect id="b1-rect"/></g></svg>';
  assert.equal(await tool.execute({ svg: incomplete }, {}), [
    "L1 svg",
    "└── L1 g#b1 (box, incomplete)",
    "    └── L1 rect#b1-rect",
    "Summary: 2 elements (g: 1, rect: 1; containers: 1, boxes: 1)",
  ].join("\n"));

  assert.equal(await tool.execute({ svg: "<svg/>" }, {}), "L1 svg\nSummary: 0 elements");
  assert.match(await tool.execute({ svg: "<html/>" }, {}), /^Invalid SVG: expected an SVG document/);
  assert.match(await tool.execute({ svg: "<svg>" }, {}), /^Invalid SVG:/);
});
