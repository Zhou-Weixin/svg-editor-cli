import { Command, Plugin } from "../../api";
import type { Directory } from "./Directory";
import { LocalDirectory } from "./LocalDirectory";

export class DirCommand extends Command {
  constructor(private readonly directory: Directory, private readonly cwd = process.cwd) {
    super("dir", 0);
  }

  protected run(): string {
    const path = this.cwd();
    try {
      const items = this.directory.list(path).filter(item => item.name !== "." && item.name !== "..");
      items.sort((a, b) => {
        if (a.directory !== b.directory) return a.directory ? -1 : 1;
        if (a.name === b.name) return 0;
        return a.name < b.name ? -1 : 1;
      });
      return items.map(item => {
        const name = /[\r\n]/.test(item.name) ? JSON.stringify(item.name) : item.name;
        return `${item.directory ? "[DIR]" : "[FILE]"}  ${name}`;
      }).join("\n") || "(empty directory)";
    } catch {
      throw new Error(`cannot read directory: ${path}`);
    }
  }
}

export default {
  activate(ctx) {
    ctx.command(new DirCommand(new LocalDirectory()));
  },
} satisfies Plugin;
