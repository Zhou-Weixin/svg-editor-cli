const { test } = require("node:test");
const assert = require("node:assert/strict");
const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = require("node:fs");
const { join } = require("node:path");
const { tmpdir } = require("node:os");
const { DirCommand } = require("../dist/plugins/dir");
const { LocalDirectory } = require("../dist/plugins/dir/LocalDirectory");
const { assemble } = require("../dist/host/assemble");

test("dir handles empty, hidden, sorted and unreadable directories", context => {
  const path = mkdtempSync(join(tmpdir(), "dir-example-"));
  context.after(() => rmSync(path, { recursive: true, force: true }));
  const local = new DirCommand(new LocalDirectory(), () => path);
  assert.equal(local.execute([]), "(empty directory)");
  const entries = ["z", ".env", "apple", "docs", "bin"].map(name => {
    const directory = name === "docs" || name === "bin";
    if (directory) mkdirSync(join(path, name));
    else writeFileSync(join(path, name), "");
    return { name, directory };
  });
  const expected = "[DIR]  bin\n[DIR]  docs\n[FILE]  .env\n[FILE]  apple\n[FILE]  z";
  const fake = new DirCommand({ list: () => entries.reverse() });
  assert.equal(fake.execute([]), expected);
  assert.equal(fake.execute([]), expected);
  assert.equal(local.execute([]), expected);
  assert.throws(() => local.execute(["x"]), /usage: dir/);
  const failure = new DirCommand({ list() { throw Error(); } }, () => path);
  assert.throws(() => failure.execute([]), { message: "cannot read directory: " + path });
});

test("stats counts depth first and both commands preserve history", () => {
  const cli = assemble([]);
  const run = line => cli.runLine(line);
  assert.match(run("dir"), /\[FILE\]  package.json/);
  run("init");
  assert.equal(run("stats"), "(total 0, containers 0)");
  run("create g group");
  run("create circle a 1 1 1 in group");
  run("create rect b 1 2 3 4");
  run("create circle c 1 1 1");
  assert.equal(run("stats"), "circle: 2  rect: 1  (total 3, containers 1)");
  run("dir");
  assert.equal(run("undo"), "circle#c deleted");
  run("dir");
  assert.equal(run("redo"), "circle#c created");
  assert.equal(assemble(["--base"]).runLine("dir"), "error: unknown command: dir");
});
