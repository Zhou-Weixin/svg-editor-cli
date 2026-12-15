const test = require("node:test");
const assert = require("node:assert/strict");
const { mkdtempSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { assemble } = require("../dist/host/assemble");
const { Extensions } = require("../dist/editor/Extensions");
const { EditSession } = require("../dist/editor/EditSession");
const { SvgDocument, Group } = require("../dist/api");
const { ModifiedStar } = require("../dist/plugins/modified-star");

test("independent dirty tracking compares current content with the save point", () => {
  const star = new ModifiedStar();
  const doc = new SvgDocument(10, 10);
  const saved = doc.copy();
  const group = new Group("a");
  doc.insert(group);
  star.prepare(doc, saved);
  assert.equal(star.suffix(group), "*");
  assert.equal(star.suffix(), "*");
  star.prepare(doc, doc.copy());
  assert.equal(star.suffix(group), "");
  assert.equal(star.suffix(), "");
});

test("dirty flags coexist with type labels and follow save, undo and redo", context => {
  const temp = mkdtempSync(join(tmpdir(), "svg-dirty-"));
  context.after(() => rmSync(temp, { recursive: true, force: true }));
  const cli = assemble([]);
  const run = line => cli.runLine(line);
  run("init");
  run('create box a 0 0 50 20 "Title"');
  assert.match(run("tree"), /g#a \(box\) \*/);
  run(`save "${join(temp, "doc.svg")}"`);
  const saved = run("tree");
  assert.doesNotMatch(saved, /\*/);
  run("set a label changed");
  const edited = run("tree");
  assert.match(edited, /^svg \(800x600\) \*\n└── g#a \(box\) \*/);
  assert.match(edited, /"changed" \*/);
  run("undo");
  assert.equal(run("tree"), saved);
  run("redo");
  assert.equal(run("tree"), edited);
});

test("handler conflict and partial failure preserve document and redo", () => {
  const registry = new Extensions();
  const session = new EditSession();
  session.replace(new SvgDocument(10, 10));
  session.edit(doc => {
    doc.insert(new Group("a"));
    return { done: "added", undone: "removed" };
  });
  session.edit(doc => {
    doc.shape("a").set("fill", "blue");
    return { done: "blue", undone: "clear" };
  });
  session.undo();
  const broken = {
    handles: () => true,
    apply(shape) {
      shape.set("fill", "red");
      throw Error("failed during update");
    },
  };
  const apply = () => session.edit(doc => registry.set(doc.shape("a"), "fill", "red"));
  registry.attributes.set("first", broken);
  assert.throws(apply, /failed during update/);
  registry.attributes.set("second", broken);
  assert.throws(apply, /ambiguous attribute/);
  assert.equal(session.document.shape("a").attributes().has("fill"), false);
  assert.equal(session.redo(), "blue");
});
