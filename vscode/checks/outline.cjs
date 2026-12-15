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

test("namespaced labels show SVG local names but select the complete source tag", () => {
  const { readFileSync } = require("node:fs");
  const { join } = require("node:path");
  const source = readFileSync(join(__dirname, "../examples/icons.svg/nested.SVG"), "utf8");
  const [root] = new Outline().parse(source);
  assert.equal(root.name, "svg");
  const [group] = root.children;
  assert.equal(group.name, "g#node");
  const [circle] = group.children;
  assert.equal(circle.name, "circle#dot");
  assert.equal(source.slice(circle.start + 1, circle.start + 1 + circle.tagLength), "s:circle");
});

test("broken prefixes clear the outline and foreign tags keep their qualified names", () => {
  const outline = new Outline();
  assert.deepEqual(outline.parse("<svg><s:g/></svg>"), []);
  const [root] = outline.parse('<svg xmlns:f="urn:example"><f:g id="foreign"/><text id="a&amp;b"/></svg>');
  assert.deepEqual(root.children.map(child => child.name), ["f:g#foreign", "text#a&b"]);
});
