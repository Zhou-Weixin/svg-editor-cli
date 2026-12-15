const { spawnSync } = require("node:child_process");
const { mkdtempSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join, resolve } = require("node:path");

const root = resolve(__dirname, "..");
const profile = mkdtempSync(join(tmpdir(), "svg-outline-host-"));
try {
  const result = spawnSync(process.argv[2] || "code", [
    "--wait", "--new-window", "--disable-extensions", "--disable-workspace-trust",
    "--skip-welcome", "--skip-release-notes", "--disable-updates",
    "--user-data-dir=" + join(profile, "user"),
    "--extensions-dir=" + join(profile, "extensions"),
    "--extensionDevelopmentPath=" + root,
    "--extensionTestsPath=" + join(__dirname, "host.cjs"),
    join(root, "examples"),
  ], { stdio: "inherit" });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  rmSync(profile, { recursive: true, force: true });
}
