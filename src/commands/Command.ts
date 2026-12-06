export abstract class Command {
  constructor(readonly syntax: string, private readonly min: number, private readonly max = min) {}

  execute(args: readonly string[]): string {
    if (args.length < this.min || args.length > this.max) throw new Error(`usage: ${this.syntax}`);
    return this.run(args);
  }

  protected abstract run(args: readonly string[]): string;
}
