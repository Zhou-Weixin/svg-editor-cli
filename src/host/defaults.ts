import type { Plugin } from "../api";
import type { PluginLoader } from "./PluginLoader";

export function installDefaults(loader: PluginLoader): void {
  // Check each module's default export at compile time, but evaluate it in its own error boundary.
  function install<T extends { default: Plugin }>(path: string): void {
    loader.installModule(path, () => require(path + "/package.json"), () => require(path) as T);
  }

  install<typeof import("../plugins/stats/index")>("../plugins/stats");
  install<typeof import("../plugins/dir/index")>("../plugins/dir");
  install<typeof import("../plugins/box/index")>("../plugins/box");
  install<typeof import("../plugins/box-label/index")>("../plugins/box-label");
  install<typeof import("../plugins/modified-star/index")>("../plugins/modified-star");
}
