const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { join, resolve } = require("node:path");
const { tmpdir } = require("node:os");
const { mkdtempSync, mkdirSync, readFileSync, copyFileSync, rmSync } = require("node:fs");

const fixtures = resolve(__dirname, "../doc/transcript");
const cli = resolve(__dirname, "../dist/index.js");
const config = resolve(__dirname, "../plugins.config.json");

for (const name of ["cli-1", "box", "commands"]) {
  test(`${name}: code and config output match byte for byte`, context => {
    const cwd = mkdtempSync(join(tmpdir(), "svg-replay-"));
    context.after(() => rmSync(cwd, { recursive: true, force: true }));
    mkdirSync(join(cwd, "docs"));
    copyFileSync(join(fixtures, "other.svg"), join(cwd, "other.svg"));
    const input = readFileSync(join(fixtures, name + ".txt"));
    const run = (...args) => {
      const result = spawnSync(process.execPath, [cli, ...args], { input, cwd });
      assert.equal(result.status, 0, result.stderr.toString());
      assert.equal(result.stderr.length, 0, result.stderr.toString());
      return result.stdout;
    };
    const output = run();
    assert.deepEqual(run("--config", config), output);
    assert.deepEqual(output, readFileSync(join(fixtures, name + ".out")));
    if (name === "cli-1") {
      assert.deepEqual(run("--base"), readFileSync(join(fixtures, "final.out")));
    }
  });
}
