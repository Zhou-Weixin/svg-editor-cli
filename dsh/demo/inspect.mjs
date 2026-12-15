import { createRuntime } from "./runtime.mjs";

const tools = createRuntime();
const examples = [
  '<svg>\n<rect id="a"/>\n<g id="a"><text/></g></svg>',
  '<svg>\n<rect id="a"/>\n<g id="node"><text id="title"/></g></svg>',
];
for (const [index, svg] of examples.entries()) {
  console.log(index === 0 ? "检查原稿" : "\n检查修订稿");
  console.log(svg);
  const result = await tools.execute({
    callId: "demo-" + index,
    name: "svg_inspect",
    arguments: { svg },
    signal: new AbortController().signal,
  });
  for (const block of result.content) console.log(block.text);
  if (result.isError) process.exitCode = 1;
}
