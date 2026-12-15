const assert = require("node:assert/strict");
const test = require("node:test");
const { Group, SvgDocument } = require("../dist/api");
const { SvgCli } = require("../dist/cli/SvgCli");
const { EditSession } = require("../dist/editor/EditSession");
const { Extensions } = require("../dist/editor/Extensions");
const { ShapeFactory } = require("../dist/model/ShapeFactory");

test("the full incoming subtree must be valid before inserting any node", () => {
  const doc = new SvgDocument(80, 60);
  doc.insert(new Group("taken"));
  for (const id of ["taken", "outer", "", "two words", "bad\x01"]) {
    const outer = new Group("outer");
    const nested = new Group("nested");
    outer.add(nested);
    nested.add(new Group(id));
    assert.throws(() => doc.insert(outer, "taken"), /id already exists|invalid id|invalid XML character/);
    assert.equal(doc.count, 1);
  }
  const cycle = new Group("cycle");
  cycle.add(cycle);
  assert.throws(() => doc.insert(cycle), /id already exists: cycle/);
  assert.equal(doc.count, 1);
});

test("providers must return the requested id when creating or restoring a shape", () => {
  const provider = { create: () => new Group("other"), restore: () => new Group("other") };
  const factory = new ShapeFactory(new Map([["custom", provider]]));
  assert.throws(() => factory.make("custom", "expected"), /expected/);
  assert.throws(() => factory.restore("custom", "expected"), /expected/);
});

test("read-only hooks cannot modify the current document, save point, or other hooks' input", () => {
  const session = new EditSession();
  const extensions = new Extensions();
  const cli = new SvgCli(session, extensions);
  const document = new SvgDocument(80, 60);
  document.insert(new Group("scene"));
  session.replace(document);
  extensions.attributes.set("probe", {
    handles(shape) {
      shape.set("fill", "red");
      return false;
    },
  });
  assert.equal(cli.runLine("set scene stroke black"), "g#scene updated: stroke=black");
  assert.equal(session.document.shape("scene").attributes().has("fill"), false);
  extensions.decorators.set("mutator", {
    prepare(current, saved) {
      current.resize(1, 1);
      saved.resize(2, 2);
    },
    suffix(shape) {
      shape?.set("fill", "green");
      return "";
    },
  });
  extensions.decorators.set("observer", {
    suffix(shape) {
      return shape?.attributes().get("fill") ?? "";
    },
  });
  assert.equal(cli.runLine("tree"), "svg (80x60)\n└── g#scene          stroke=black");
  assert.equal(session.saved.dimensions, "80x60");
  assert.equal(session.document.dimensions, "80x60");
  assert.equal(cli.runLine("show scene"), "g#scene  parent=svg\n  stroke=black");
  cli.runLine("undo");
  assert.equal(cli.runLine("show scene"), "g#scene  parent=svg");
  cli.runLine("redo");
  assert.equal(cli.runLine("show scene"), "g#scene  parent=svg\n  stroke=black");
});
