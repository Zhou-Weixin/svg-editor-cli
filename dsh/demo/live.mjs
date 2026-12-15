import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

if (!process.env.DEEPSEEK_API_KEY) throw new Error("需要 DEEPSEEK_API_KEY。离线演示请运行 npm run demo。");
const { calls } = JSON.parse(readFileSync(new URL("session.json", import.meta.url), "utf8"));
const task = [
  "只调用 svg_inspect 两次，分别检查下列原稿、修订稿。禁止使用其他工具或读写文件。最终只按原稿和修订稿顺序逐字输出两次检查结果，不要解释。原稿：",
  calls[0].svg, "修订稿：", calls[1].svg,
].join("\n");

const cwd = mkdtempSync(join(tmpdir(), "svg-inspect-"));
try {
  const patch = join(cwd, "check.yml");
  const plugin = fileURLToPath(new URL("../dist/index.js", import.meta.url));
  writeFileSync(patch, JSON.stringify([
    ...["session-title-llm", "tool-bash", "tool-fs", "tool-fs-search"].map(id => ({ id, disabled: true })),
    { insert: [{ id: "svg-inspector", name: plugin }] },
  ]));
  const child = spawnSync("dsh", ["--profile", "headless", "--patch", patch, task], {
    cwd, stdio: "inherit", timeout: 120000,
    env: {
      PATH: process.env.PATH, HOME: cwd, DSH_HOME: join(cwd, "home"),
      DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY,
      DSH_TELEMETRY_MODE: "DISABLED", DSH_PERMISSION_MODE: "read-only",
    },
  });
  if (child.error) throw child.error;
  process.exitCode = child.status ?? 1;
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
