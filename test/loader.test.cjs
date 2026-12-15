const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { cpSync, mkdtempSync, rmSync, mkdirSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");
const { tmpdir } = require("node:os");
const { Extensions } = require("../dist/editor/Extensions");
const { PluginLoader } = require("../dist/host/PluginLoader");

test("bad packages roll back every contribution and subsequent registrations still work", context => {
  const root = mkdtempSync(join(tmpdir(), "svg-plugins-"));
  context.after(() => rmSync(root, { recursive: true, force: true }));
  const config = join(root, "plugins.config.json");
  const extensions = new Extensions();
  const errors = [];
  const loader = new PluginLoader(extensions, () => assert.fail(), error => errors.push(error));
  const plugins = [{ module: "./absent" }, { module: "./skip", enabled: false }];
  function fixture(name, commands, code) {
    const directory = join(root, name);
    mkdirSync(directory);
    writeFileSync(join(directory, "package.json"), JSON.stringify({ name, contributes: { commands } }));
    writeFileSync(join(directory, "index.js"), code);
    plugins.push({ module: "./" + name, options: { value: 42 } });
  }
  const activate = body => `exports.default = { activate(ctx, options) {
    const add = syntax => ctx.command({ syntax, execute: () => options.value });
    ${body}
  }}`;
  fixture("empty", [], "");
  fixture("broken", [], "require('./missing-dependency')");
  fixture("wrong", ["different"], activate("add('temp')"));
  fixture("crash", ["temp"], activate("add('temp'); throw Error('oops')"));
  fixture("good", ["saved"], activate("add('saved')"));
  fixture("duplicate", ["temp", "saved"], activate("add('temp'); add('saved')"));
  fixture("malformed", [], "");
  writeFileSync(join(root, "malformed", "package.json"), "{");
  fixture("last", ["last"], activate("add('last')"));
  writeFileSync(config, JSON.stringify({ plugins }));
  loader.configure(config);
  assert.deepEqual([...extensions.commands.keys()], ["saved", "last"]);
  assert.equal(extensions.commands.get("saved").execute([]), 42);
  assert.equal(errors.length, 7);
  assert.equal(errors[0], "error: plugin not found: ./absent");
  assert.equal(errors[1], "error: plugin has no default export: ./empty");
  assert.match(errors[2], /^error: plugin failed to activate: broken/);
  assert.match(errors[3], /^error: plugin manifest mismatch: wrong/);
  assert.equal(errors[4], "error: plugin failed to activate: crash (oops)");
  assert.equal(errors[5], "error: duplicate registration: commands/saved");
  assert.match(errors[6], /^error: plugin failed to activate: \.\/malformed/);
  writeFileSync(config, "{");
  loader.configure(config);
  assert.equal(errors.at(-1), "error: invalid plugin config");
});

test("caught duplicate registration still rejects the entire plugin", () => {
  const registry = new Extensions();
  const errors = [];
  const loader = new PluginLoader(registry, () => assert.fail(), error => errors.push(error));
  const command = { syntax: "once", execute: () => "first" };
  loader.install({ name: "first", contributes: { commands: ["once"] } }, {
    activate(ctx) { ctx.command(command); },
  });
  loader.install({ name: "second", contributes: { decorators: ["partial"] } }, {
    activate(ctx) {
      ctx.decorator({ name: "partial", suffix: () => "*" });
      assert.throws(() => ctx.command(command), /duplicate registration/);
    },
  });
  assert.deepEqual(errors, ["error: duplicate registration: commands/once"]);
  assert.equal(registry.decorators.size, 0);
  assert.equal(registry.commands.get("once"), command);
});

test("malformed contribution declarations cannot pass through string coercion or ignored categories", () => {
  const registry = new Extensions();
  const errors = [];
  const loader = new PluginLoader(registry, () => assert.fail(), error => errors.push(error));
  for (const contributes of [{ commands: [42] }, { command: ["typo"] }, null, { shapes: "rect" }]) {
    loader.install({ name: "invalid", contributes }, {
      activate(ctx) { ctx.command({ syntax: "42", execute: () => "ok" }); },
    });
  }
  assert.equal(registry.commands.size, 0);
  assert.equal(errors.length, 4);
  for (const error of errors) assert.match(error, /^error: plugin manifest mismatch: invalid /);
});

test("async activation does not publish before rejection or stop later plugins", async () => {
  const registry = new Extensions();
  const errors = [];
  const loader = new PluginLoader(registry, () => assert.fail(), error => errors.push(error));
  loader.install({ name: "async", contributes: { commands: ["early"] } }, {
    async activate(ctx) {
      ctx.command({ syntax: "early", execute: () => 0 });
      await Promise.resolve();
      throw Error("rejected");
    },
  });
  loader.install({ name: "later", contributes: { commands: ["later"] } }, {
    activate(ctx) { ctx.command({ syntax: "later", execute: () => 1 }); },
  });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual([...registry.commands.keys()], ["later"]);
  assert.deepEqual(errors, ["error: plugin failed to activate: async (activate must be synchronous)"]);
});

test("one optional module failing during evaluation does not abort either startup mode", context => {
  const root = mkdtempSync(join(tmpdir(), "svg-startup-"));
  context.after(() => rmSync(root, { recursive: true, force: true }));
  const dist = join(root, "dist");
  cpSync(join(__dirname, "../dist"), dist, { recursive: true });
  cpSync(join(__dirname, "../plugins.config.json"), join(root, "plugins.config.json"));
  writeFileSync(join(dist, "plugins/dir/index.js"), "require('./missing-dependency')");
  for (const args of [[], ["--config", "plugins.config.json"]]) {
    const result = spawnSync(process.execPath, [join(dist, "index.js"), ...args], {
      cwd: root,
      input: 'init\ncreate box n 0 0 20 10 "A"\nstats\ndir\n',
      encoding: "utf8",
      env: { ...process.env, NODE_PATH: join(__dirname, "../node_modules") },
    });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stderr, /^error: plugin failed to activate: svg-dir .*missing-dependency/);
    assert.match(result.stdout, /rect: 1  text: 1  \(total 2, containers 1\)/);
    assert.match(result.stdout, /error: unknown command: dir/);
  }
});
