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
  const unusual = new DirCommand({ list: () => [{ name: "file\n[DIR]  ghost\r", directory: false }] });
  assert.equal(unusual.execute([]), '[FILE]  "file\\n[DIR]  ghost\\r"');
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

test("dir failure preserves dirty state, both history stacks and the last saved document", context => {
  const cwd = process.cwd();
  const path = mkdtempSync(join(tmpdir(), "dir-failure-"));
  context.after(() => rmSync(path, { recursive: true, force: true }));
  const cli = assemble([]);
  const run = line => cli.runLine(line);
  run("init");
  run("create rect a 1 2 3 4");
  const savedPath = join(path, "saved.svg");
  assert.match(run(`save "${savedPath}"`), /^saved to /);
  assert.match(run(`read "${savedPath}"`), /^read /);
  const saved = run("tree");
  run("set a fill red");
  const edited = run("tree");
  assert.match(edited, /fill=red \*/);
  run("set a fill blue");
  run("undo");

  context.mock.method(LocalDirectory.prototype, "list", () => { throw new Error("unreadable"); });
  assert.equal(run("dir"), "error: cannot read directory: " + cwd);
  assert.equal(process.cwd(), cwd);
  assert.equal(run("tree"), edited);
  assert.match(run("redo"), /fill=blue/);
  run("undo");
  assert.equal(run("tree"), edited);
  run("undo");
  assert.equal(run("tree"), saved);
  assert.equal(run("save"), `saved to ${savedPath} (1 elements)`);
});

test("configured commands are independently visible and dir follows the process cwd across IO", context => {
  const { spawnSync } = require("node:child_process");
  const container = mkdtempSync(join(tmpdir(), "dir-cli-"));
  context.after(() => rmSync(container, { recursive: true, force: true }));
  const cwd = join(container, "working");
  mkdirSync(cwd);
  mkdirSync(join(cwd, "items"));
  writeFileSync(join(cwd, "items", "nested.txt"), "");
  writeFileSync(join(cwd, ".hidden"), "");
  writeFileSync(join(container, "sample.svg"), '<svg><circle id="dot"/></svg>');
  const config = join(container, "config.json");
  const input = ["help", "dir", "read ../sample.svg", "stats", "save ../other.svg", "dir"].join("\n");
  for (const active of ["dir", "stats"]) {
    const plugins = ["stats", "dir"].map(name => ({
      module: join(__dirname, "../dist/plugins", name),
      enabled: name === active,
    }));
    writeFileSync(config, JSON.stringify({ plugins }));
    const result = spawnSync(process.execPath, [join(__dirname, "../dist/index.js"), "--config", config], {
      cwd, input, encoding: "utf8",
    });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, "");
    const lines = result.stdout.trimEnd().split("\n");
    const lastHelp = lines.indexOf("redo");
    assert.ok(lastHelp >= 0);
    const dir = active === "dir" ? ["[DIR]  items", "[FILE]  .hidden"] : ["error: unknown command: dir"];
    assert.deepEqual(lines.slice(lastHelp + 1), [
      active,
      ...dir,
      "read ../sample.svg (1 elements)",
      active === "stats" ? "circle: 1  (total 1, containers 0)" : "error: unknown command: stats",
      "saved to ../other.svg (1 elements)",
      ...dir,
    ]);
  }
});

test("standalone stats follows first depth-first encounter, ignoring empty groups as leaves", () => {
  const { Group } = require("../dist/api");
  const { StatsCommand } = require("../dist/plugins/stats");
  const inner = new Group("inner");
  const outer = new Group("outer");
  inner.add({ type: "line" });
  outer.add(inner);
  outer.add({ type: "circle" });
  const children = [outer, new Group("empty"), { type: "rect" }, { type: "line" }];
  const stats = new StatsCommand(() => ({ children }));
  assert.equal(stats.execute([]), "line: 2  circle: 1  rect: 1  (total 4, containers 3)");
  assert.throws(() => stats.execute(["unused"]), /usage: stats/);
});
