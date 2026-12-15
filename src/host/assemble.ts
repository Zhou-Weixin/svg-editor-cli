import { SvgCli } from "../cli/SvgCli";
import { EditSession } from "../editor/EditSession";
import { Extensions } from "../editor/Extensions";
import basic from "../plugins/basic/index";
import manifest from "../plugins/basic/package.json";
import { PluginLoader } from "./PluginLoader";

export function assemble(args: string[]): SvgCli {
  const session = new EditSession();
  const extensions = new Extensions();
  const cli = new SvgCli(session, extensions);
  const loader = new PluginLoader(extensions, () => session.document.copy());
  loader.install(manifest, basic);
  if (args.length === 0) {
    const defaults: typeof import("./defaults") = require("./defaults");
    defaults.installDefaults(loader);
  } else if (args.length === 2 && args[0] === "--config") loader.configure(args[1]);
  else if (args.length !== 1 || args[0] !== "--base") console.error("error: invalid plugin config");
  return cli;
}
