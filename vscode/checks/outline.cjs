const test = require("node:test");
const assert = require("node:assert/strict");
const { Outline } = require("../dist/Outline");

test("source ranges survive nesting, CRLF and edits", () => {
  const outline = new Outline();
  const source = '<svg>\r\n<!--🍎--><g id="outer"><g><rect id="start"/><text>开始</text></g></g></svg>';
  const [root] = outline.parse(source);
  const [rect, text] = root.children[0].children[0].children;
  assert.equal(rect.name, "rect#start");
  assert.equal(text.name, "text");
  assert.equal(source.slice(rect.start, rect.end), '<rect id="start"/>');
  assert.equal(source.slice(text.start, text.end), "<text>开始</text>");
  assert.deepEqual(outline.parse("<svg><g>"), []);
  assert.equal(outline.parse(source.replace("outer", "new"))[0].children[0].name, "g#new");
});
