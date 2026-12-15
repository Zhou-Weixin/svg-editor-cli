const { test } = require("node:test");
const assert = require("node:assert/strict");
const { mkdtempSync, rmSync, mkdirSync, writeFileSync } = require("node:fs");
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
  fixture("last", ["last"], activate("add('last')"));
  writeFileSync(config, JSON.stringify({ plugins }));
  loader.configure(config);
  assert.deepEqual([...extensions.commands.keys()], ["saved", "last"]);
  assert.equal(extensions.commands.get("saved").execute([]), 42);
  assert.equal(errors.length, 6);
  assert.equal(errors[0], "error: plugin not found: ./absent");
  assert.equal(errors[1], "error: plugin has no default export: ./empty");
  assert.match(errors[2], /^error: plugin failed to activate: broken/);
  assert.match(errors[3], /^error: plugin manifest mismatch: wrong/);
  assert.equal(errors[4], "error: plugin failed to activate: crash (oops)");
  assert.equal(errors[5], "error: duplicate registration: commands/saved");
  writeFileSync(config, "{");
  loader.configure(config);
  assert.equal(errors.at(-1), "error: invalid plugin config");
});
