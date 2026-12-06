import { Command } from "./Command";

export class ActionCommand extends Command {
  constructor(
    syntax: string,
    min: number,
    max: number,
    private readonly action: (args: readonly string[]) => string,
  ) {
    super(syntax, min, max);
  }

  protected run(args: readonly string[]): string {
    return this.action(args);
  }
}
