const assert = require("node:assert/strict");
const test = require("node:test");
const { mkdtempSync, rmSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { assemble } = require("../dist/host/assemble");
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

test("an SVG root reserves its id for imports and edits without becoming an editable shape", context => {
  const directory = mkdtempSync(join(tmpdir(), "svg-root-"));
  context.after(() => rmSync(directory, { recursive: true, force: true }));
  const file = join(directory, "drawing.svg");
  const cli = assemble([]);
  const run = command => cli.runLine(command);
  const read = xml => {
    writeFileSync(file, xml);
    return run(`read "${file}"`);
  };
  assert.match(read('<svg id="rect1"><rect/></svg>'), /assigned id rect2 to unnamed <rect>/);
  assert.equal(run("show rect1"), "error: no such shape: rect1");
  assert.match(read('<svg id="n-rect"><g id="existing"/></svg>'), /^read /);
  run("create g extra");
  run("undo");
  const original = run("tree");
  assert.equal(read('<svg id="n-rect"><g id="n-rect"/></svg>'), "error: invalid svg: id already exists: n-rect");
  assert.match(read('<svg id="bad id"/>'), /^error: invalid svg: invalid id/);
  assert.equal(run('create box n 1 2 3 4 "Title"'), "error: id already exists: n-rect");
  assert.equal(run("group n-rect existing"), "error: id already exists: n-rect");
  assert.equal(run("group newGroup n-rect"), "error: no such shape: n-rect");
  assert.equal(run("tree"), original);
  assert.equal(run("redo"), "g#extra created");
});

test("final validation rejects a child colliding with the root after a plugin edit", () => {
  const document = new SvgDocument(80, 60, new Map([["id", "root"]]));
  document.insert(new Group("parent"));
  const session = new EditSession();
  session.replace(document);
  assert.throws(() => session.edit(draft => {
    draft.shape("parent").add(new Group("root"));
    return { done: "inserted", undone: "removed" };
  }), /id already exists: root/);
  assert.equal(session.document.count, 1);
});

test("a handler retaining its inputs cannot rewrite committed state, history or feedback", () => {
  const session = new EditSession();
  const extensions = new Extensions();
  const cli = new SvgCli(session, extensions);
  const document = new SvgDocument(80, 60);
  document.insert(new Group("scene"));
  session.replace(document);
  let retained;
  const feedback = { done: "painted", undone: "cleared" };
  extensions.attributes.set("paint", {
    handles: (_, attr) => attr === "paint",
    apply(shape, _, value) {
      retained = shape;
      shape.set("fill", value);
      return feedback;
    },
  });
  assert.equal(cli.runLine("set scene paint red"), "painted");
  retained.set("fill", "blue");
  feedback.undone = "changed";
  assert.match(cli.runLine("show scene"), /fill=red/);
  assert.equal(cli.runLine("undo"), "cleared");
  retained.set("fill", "gold");
  feedback.done = "changed";
  assert.equal(cli.runLine("redo"), "painted");
  assert.match(cli.runLine("show scene"), /fill=red/);
});

test("a failed snapshot of an imported shape preserves the prior document, path and redo", () => {
  const session = new EditSession();
  session.replace(new SvgDocument(80, 60), "previous.svg");
  session.edit(doc => {
    doc.insert(new Group("scene"));
    return { done: "created", undone: "removed" };
  });
  session.undo();
  const incoming = new SvgDocument(40, 40);
  const shape = new Group("invalid");
  shape.copy = () => { throw Error("copy failed"); };
  incoming.insert(shape);
  assert.throws(() => session.replace(incoming, "new.svg"), /copy failed/);
  assert.equal(session.document.dimensions, "80x60");
  assert.equal(session.readPath, "previous.svg");
  assert.equal(session.redo(), "created");
});

test("one set updates two children atomically and a failed retry preserves both history stacks", () => {
  const session = new EditSession();
  const extensions = new Extensions();
  const cli = new SvgCli(session, extensions);
  const doc = new SvgDocument(80, 60);
  const pair = new Group("pair");
  pair.add(new Group("left"));
  pair.add(new Group("right"));
  doc.insert(pair);
  session.replace(doc);
  extensions.attributes.set("pair-fill", {
    handles: (shape, attr) => shape.id === "pair" && attr === "fill",
    apply(shape, _, value) {
      shape.children[0].set("fill", value);
      if (value === "broken") throw Error("second part failed");
      shape.children[1].set("fill", value);
      return { done: "painted " + value, undone: "restored" };
    },
  });
  const run = line => cli.runLine(line);
  const original = run("tree");
  assert.equal(run("set pair fill red"), "painted red");
  const red = run("tree");
  assert.equal(red.match(/fill=red/g).length, 2);
  assert.equal(run("set pair fill blue"), "painted blue");
  const blue = run("tree");
  assert.equal(blue.match(/fill=blue/g).length, 2);
  assert.equal(run("undo"), "restored");
  assert.equal(run("tree"), red);
  assert.equal(run("set pair fill broken"), "error: second part failed");
  assert.equal(run("tree"), red);
  assert.equal(run("redo"), "painted blue");
  assert.equal(run("tree"), blue);
  run("undo");
  run("undo");
  assert.equal(run("tree"), original);
});
