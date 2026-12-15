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

test("type decorator distinguishes composite objects from downgraded groups without a box plugin", () => {
  const { BoxLabel } = require("../dist/plugins/box-label");
  class Composite extends Group {
    get composite() { return true; }
  }
  const label = new BoxLabel();
  const ordinary = new Group("ordinary");
  ordinary.loadAttribute("data-kind", "box");
  const composite = new Composite("custom");
  assert.equal(label.suffix(), "");
  assert.equal(label.suffix(ordinary), "");
  assert.equal(label.suffix(composite), "");
  composite.loadAttribute("data-kind", "box");
  assert.equal(label.suffix(composite), "(box)");
});

test("dirty markers reach ancestors and clear after undo, leaving siblings and other instances clean", () => {
  const session = new EditSession();
  const document = new SvgDocument(80, 60);
  document.insert(new Group("outer"));
  document.insert(new Group("inner"), "outer");
  document.insert(new Group("focus"), "inner");
  document.insert(new Group("sibling"), "outer");
  session.replace(document);
  const star = new ModifiedStar();
  const independent = new ModifiedStar();
  const labels = () => {
    star.prepare(session.document, session.saved);
    return [star.suffix(), ...["outer", "inner", "focus", "sibling"].map(id => star.suffix(session.document.shape(id)))];
  };
  const edit = value => session.edit(draft => {
    draft.shape("focus").set("fill", value);
    return { done: value, undone: "restored" };
  });
  const clean = ["", "", "", "", ""];
  const edited = ["*", "*", "*", "*", ""];
  edit("gold");
  assert.deepEqual(labels(), edited);
  assert.equal(independent.suffix(session.document.shape("focus")), "");
  session.markDocumentCommand();
  assert.deepEqual(labels(), clean);
  edit("blue");
  assert.deepEqual(labels(), edited);
  session.undo();
  assert.deepEqual(labels(), clean);
  session.redo();
  assert.deepEqual(labels(), edited);
});

test("recreating a group with the same attributes in another order restores its saved content", () => {
  const star = new ModifiedStar();
  const document = new SvgDocument(80, 60);
  const group = new Group("a");
  group.set("fill", "gold");
  group.set("stroke", "blue");
  document.insert(group);
  const saved = document.copy();
  document.delete("a");
  const replacement = new Group("a");
  replacement.set("stroke", "blue");
  replacement.set("fill", "gold");
  document.insert(replacement);
  star.prepare(document, saved);
  assert.equal(star.suffix(replacement), "");
  assert.equal(star.suffix(), "");
});
