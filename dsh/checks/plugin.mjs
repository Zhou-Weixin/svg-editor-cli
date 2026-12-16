import { test } from "node:test";
import assert from "node:assert/strict";
import { createRuntime } from "../demo/runtime.mjs";

test("register and execute the SVG tool in the DSH tool runtime", async () => {
  const tools = createRuntime();
  const tool = tools.get("svg_inspect");
  const svg = '<svg>\n<rect id="a"/>\n<g id="a"><text/></g></svg>';
  const report = await tool.execute({ svg }, {});
  assert.equal(report, '3 elements, 2 ID issues\nline 3: duplicate id "a" (first on line 2)\nline 3: missing id on <text>');
  assert.match(await tool.execute({ svg: "<svg>" }, {}), /^Invalid SVG:/);
  assert.equal(await tool.execute({ svg: '<svg><rect id="a"/></svg>' }, {}), "1 elements, 0 ID issues");
  assert.deepEqual(tool.output.render({ svg }, report), [{ type: "text", text: report }]);
});

test("distinguish missing, whitespace and duplicate IDs at their opening lines", async () => {
  const tools = createRuntime();
  const svg = [
    '<svg id="root">',
    '<rect',
    '  id="A"/>',
    '<g id="a"/><text id="A"/>',
    '<rect id="two words"/><g id=""/>',
    '<circle id="root"/></svg>',
  ].join("\r\n");
  const report = await tools.execute({
    name: "svg_inspect", callId: "inspect-test", arguments: { svg }, signal: new AbortController().signal,
  });
  assert.equal(report.isError, false);
  assert.equal(report.value, [
    "6 elements, 4 ID issues",
    'line 4: duplicate id "A" (first on line 2)',
    'line 5: invalid id "two words" on <rect>',
    'line 5: invalid id "" on <g>',
    'line 6: duplicate id "root" (first on line 1)',
  ].join("\n"));
});

test("opening lines stay accurate for all XML 1.1 line endings after a tag name", async () => {
  const tool = createRuntime().get("svg_inspect");
  for (const newline of ["\r", "\n", "\r\n", "\u0085", "\u2028", "\r\u0085"]) {
    const svg = '<?xml version="1.1"?><svg>\n<rect' + newline + ' width="10"/></svg>';
    assert.match(await tool.execute({ svg }, {}), /\nline 2: missing id on <rect>$/);
  }
});

test("detect dangling internal #id references while allowing valid forward and external refs", async () => {
  const tool = createRuntime().get("svg_inspect");
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">',
    '  <use id="u1" href="#target-later"/>',
    '  <use id="u2" xlink:href="#missing-use"/>',
    '  <rect id="r1" fill="url(#grad-missing)" clip-path="url(\'#clip-ok\')"/>',
    '  <a id="link1" href="https://example.com#section"><rect id="r2"/></a>',
    '  <defs id="d1"><rect id="target-later"/><clipPath id="clip-ok"/></defs>',
    '</svg>',
  ].join("\n");
  const report = await tool.execute({ svg }, {});
  assert.equal(report, [
    "8 elements, 2 ID issues",
    'line 3: dangling reference "#missing-use" on <use>',
    'line 4: dangling reference "#grad-missing" on <rect>',
  ].join("\n"));
});
