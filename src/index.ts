import { SvgCli } from "./cli/SvgCli";

void new SvgCli().run().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error("error: " + message.replace(/[\r\n]+/g, " "));
  process.exitCode = 1;
});
