const assert = require("node:assert/strict");
const test = require("node:test");
const { join } = require("node:path");
const { mkdtempSync, rmSync, writeFileSync, readFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { assemble } = require("../dist/host/assemble");
const { BoxProvider } = require("../dist/plugins/box/BoxProvider");

test("standalone box provider delegates part construction to the public context", () => {
  const parts = [];
  const provider = new BoxProvider((type, id, args) => {
    parts.push({ type, id, args });
    return { id, type };
  }, "blue");
  const box = provider.create("a", ["10", "20", "100", "40", "Hello"]);
  box.validate();
  assert.deepEqual(parts, [
    { type: "rect", id: "a-rect", args: ["10", "20", "100", "40", "blue"] },
    { type: "text", id: "a-label", args: ["30", "45", "Hello"] },
  ]);
});

test("box rejects collisions and protects its required children during editing and reload", context => {
  const root = mkdtempSync(join(tmpdir(), "svg-box-"));
  context.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, "diagram.svg");
  const cli = assemble([]);
  const run = line => cli.runLine(line);
  run("init");
  run("create g a-label");
  assert.equal(run('create box a 0 0 30 30 "A"'), "error: id already exists: a-label");
  assert.equal(run("show a"), "error: no such shape: a");
  run("delete a-label");
  run('create box a 0 0 30 30 "A"');
  run('create box b 0 0 30 30 "B" in a');
  assert.equal(run("stats"), "rect: 2  text: 2  (total 4, containers 2)");
  for (const command of ["delete a-label", "addto b a-rect", "group other a-label b", "ungroup a"]) {
    const before = run("tree");
    assert.match(run(command), /^error:/);
    assert.equal(run("tree"), before);
  }
  for (const [attr, value, id, previous] of [
    ["fill", "gold", "a-rect", "#4a90d9"], ["label", "编辑后", "a-label", '"A"'],
  ]) {
    run(`set a ${attr} ${value}`);
    assert.ok(run("show " + id).includes(value));
    run("undo");
    assert.ok(run("show " + id).includes(previous));
    run("redo");
    assert.ok(run("show " + id).includes(value));
  }
  run(`save "${file}"`);
  assert.match(readFileSync(file, "utf8"), /data-kind="box"/);
  assert.match(run(`read "${file}"`), /^read /);
  assert.match(run("set a label OK"), /updated/);
  const base = assemble(["--base"]);
  assert.match(base.runLine(`read "${file}"`), /^read /);
  assert.equal(base.runLine("set a label OK"), "error: unknown attribute: label");
  const before = run("tree");
  writeFileSync(file, '<svg><g id="z" data-kind="box"/></svg>');
  assert.match(run(`read "${file}"`), /invalid box/);
  assert.equal(run("tree"), before);
});
