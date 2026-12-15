import { createInterface } from "node:readline";
import { ActionCommand } from "../commands/ActionCommand";
import { DocumentCommands } from "../commands/DocumentCommands";
import { EditCommands } from "../commands/EditCommands";
import { Extensions } from "../editor/Extensions";
import { EditSession } from "../editor/EditSession";
import { SvgCodec } from "../io/SvgCodec";
import { SvgFiles } from "../io/SvgFiles";
import { ShapeFactory } from "../model/ShapeFactory";
import { CommandRegistry } from "./CommandRegistry";
import { ShapeView } from "./ShapeView";
import { Tokenizer } from "./Tokenizer";

export class SvgCli {
  private readonly tokenizer = new Tokenizer();
  private readonly registry: CommandRegistry;

  constructor(session: EditSession, extensions: Extensions) {
    this.registry = new CommandRegistry(extensions.commands);
    const factory = new ShapeFactory(extensions.shapes);
    const files = new SvgFiles(new SvgCodec(factory));
    const view = new ShapeView(extensions.decorators, session);
    this.registry.register(
      ...new DocumentCommands(session, files).entries(),
      ...new EditCommands(session, factory, extensions).entries(),
      new ActionCommand("tree [id]", 0, 1, ([id]) => view.tree(session.document, id)),
      new ActionCommand("show <id>", 1, 1, ([id]) => view.show(session.document, id)),
      new ActionCommand("help", 0, 0, () => this.registry.help()),
      new ActionCommand("undo", 0, 0, () => session.undo()),
      new ActionCommand("redo", 0, 0, () => session.redo()),
    );
  }

  runLine(line: string): string | undefined {
    try {
      const tokens = this.tokenizer.parse(line);
      if (tokens.length) return this.registry.execute(tokens);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return "error: " + message.replace(/[\r\n]+/g, " ");
    }
  }

  async run(): Promise<void> {
    const interactive = Boolean(process.stdin.isTTY && process.stdout.isTTY);
    const lines = createInterface({
      input: process.stdin,
      output: interactive ? process.stdout : undefined,
      terminal: interactive,
      prompt: "svg> ",
      crlfDelay: Infinity,
    });
    if (interactive) {
      console.log("svg-editor 1.0 — type 'help' for commands");
      lines.prompt();
    }
    for await (const line of lines) {
      const output = this.runLine(line);
      if (output !== undefined) console.log(output);
      if (interactive) lines.prompt();
    }
  }
}
