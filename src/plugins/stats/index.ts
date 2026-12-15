import { Command, Group, Plugin, Shape, SvgDocument } from "../../api";

export class StatsCommand extends Command {
  constructor(private readonly document: () => SvgDocument) {
    super("stats", 0);
  }

  protected run(): string {
    const counts = new Map<string, number>();
    let total = 0;
    let containers = 0;
    const visit = (shape: Shape) => {
      if (shape instanceof Group) {
        containers++;
        shape.children.forEach(visit);
      } else {
        counts.set(shape.type, (counts.get(shape.type) ?? 0) + 1);
        total++;
      }
    };
    this.document().children.forEach(visit);
    const results = [...counts].map(([key, value]) => `${key}: ${value}`);
    return [...results, `(total ${total}, containers ${containers})`].join("  ");
  }
}

export default {
  activate(ctx) {
    ctx.command(new StatsCommand(ctx.document));
  },
} satisfies Plugin;
