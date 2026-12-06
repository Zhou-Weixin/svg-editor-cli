import { EditFeedback, EditSession } from "../editor/EditSession";
import { SvgDocument } from "../model/SvgDocument";
import { Command } from "./Command";

export class EditCommand extends Command {
  constructor(
    syntax: string,
    min: number,
    max: number,
    private readonly session: EditSession,
    private readonly apply: (draft: SvgDocument, args: readonly string[]) => EditFeedback,
  ) {
    super(syntax, min, max);
  }

  protected run(args: readonly string[]): string {
    return this.session.edit(draft => this.apply(draft, args));
  }
}
