import { Command } from "../commands/Command";

export class CommandRegistry {
  constructor(private readonly commands: Map<string, Command>) {}

  register(...commands: readonly Command[]): void {
    for (const command of commands) {
      const name = command.syntax.split(" ", 1)[0];
      if (this.commands.has(name)) throw new Error(`duplicate command: ${name}`);
      this.commands.set(name, command);
    }
  }

  execute([name, ...args]: readonly string[]): string {
    const command = this.commands.get(name);
    if (!command) throw new Error(`unknown command: ${name}`);
    return command.execute(args);
  }

  help(): string {
    return [...this.commands.values()].map(command => command.syntax).join("\n");
  }
}
