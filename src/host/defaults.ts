import type { PluginLoader } from "./PluginLoader";
import stats from "../plugins/stats/index";
import statsManifest from "../plugins/stats/package.json";
import dir from "../plugins/dir/index";
import dirManifest from "../plugins/dir/package.json";
import box from "../plugins/box/index";
import boxManifest from "../plugins/box/package.json";

export function installDefaults(loader: PluginLoader): void {
  loader.install(statsManifest, stats);
  loader.install(dirManifest, dir);
  loader.install(boxManifest, box);
}
