const assert = require("node:assert/strict");
const test = require("node:test");
const { join } = require("node:path");
const { mkdtempSync, rmSync, writeFileSync, readFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { assemble } = require("../dist/host/assemble");
const { default: plugin } = require("../dist/plugins/box");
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
  assert.match(base.runLine("set a-label text Revised"), /updated/);
  assert.match(base.runLine(`save "${file}"`), /^saved/);
  assert.match(run(`read "${file}"`), /^read /);
  assert.match(run("show a-label"), /"Revised"/);
  assert.equal(run("set a label OK"), 'box#a label updated: "OK"');
  const before = run("tree");
  writeFileSync(file, '<svg><g id="z" data-kind="box"/></svg>');
  assert.match(run(`read "${file}"`), /invalid box/);
  assert.equal(run("tree"), before);
});

test("standalone registration checks fill options before publishing contributions", () => {
  const providers = [];
  const handlers = [];
  const context = {
    shape: provider => providers.push(provider),
    attribute: handler => handlers.push(handler),
    create: (type, id, args) => ({ type, id, args }),
  };
  for (const fill of [null, false, 42, " ", "red\u0000"]) {
    assert.throws(() => plugin.activate(context, { fill }), /fill/);
  }
  assert.equal(providers.length, 0);
  assert.equal(handlers.length, 0);
  plugin.activate(context, { fill: "gold" });
  const box = providers[0].create("n", ["0", "0", "100", "20", "Title"]);
  assert.equal(box.part("rect").args[4], "gold");
  assert.equal(handlers[0].handles(box, "label"), true);
  assert.equal(handlers[0].handles(box, "opacity"), false);
  assert.throws(() => handlers[0].apply(box, "opacity", "0.5"), /unknown attribute/);
});

test("box feedback identifies the affected part and distinguishes undo from redo", () => {
  const cli = assemble([]);
  const run = line => cli.runLine(line);
  run("init");
  run('create box n2 520 100 160 60 "处理数据"');
  assert.equal(run("set n2 fill #f5a623"), "box#n2 fill propagated to n2-rect");
  assert.equal(run('set n2 label "处理数据 v2"'), 'box#n2 label updated: "处理数据 v2"');
  assert.equal(run("undo"), 'box#n2 label restored: "处理数据"');
  assert.equal(run("redo"), 'box#n2 label updated: "处理数据 v2"');
});

test("malformed parts and duplicate IDs reject the entire read without clearing redo", context => {
  const root = mkdtempSync(join(tmpdir(), "svg-invalid-box-"));
  context.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, "invalid.svg");
  const cli = assemble([]);
  const run = line => cli.runLine(line);
  run("init");
  run('create box a 10 20 60 40 "Original"');
  run("set a label Changed");
  run("undo");
  const before = run("tree");
  for (const [parts, error] of [
    ['<circle id="n-rect"/><text id="n-label"/>', /expected rect#n-rect/],
    ['<rect id="n-rect"/><rect id="n-label"/>', /expected text#n-label/],
    ['<rect id="n-rect"/><g id="inner"><text id="n-label"/></g>', /expected text#n-label/],
    ['<rect id="n-rect"/><text id="n-label"/><g id="n-label"/>', /id already exists: n-label/],
  ]) {
    writeFileSync(file, '<svg><g id="n" data-kind="box">' + parts + '</g></svg>');
    assert.match(run(`read "${file}"`), error);
    assert.equal(run("tree"), before);
  }
  assert.equal(run("redo"), 'box#a label updated: "Changed"');
});
