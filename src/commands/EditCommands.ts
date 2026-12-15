import { Extensions } from "../editor/Extensions";
import { EditFeedback, EditSession } from "../editor/EditSession";
import { Group } from "../model/Group";
import { Numbers } from "../model/Numbers";
import { ShapeFactory } from "../model/ShapeFactory";
import { SvgDocument } from "../model/SvgDocument";
import { Command } from "./Command";
import { EditCommand } from "./EditCommand";

export class EditCommands {
  constructor(
    private readonly session: EditSession,
    private readonly factory: ShapeFactory,
    private readonly extensions: Extensions,
  ) {}

  entries(): Command[] {
    return [
      this.command("create <type> <id> [params…] [in <containerId>]", 2, Infinity, this.create),
      this.command("delete <id>", 1, 1, this.delete),
      this.command("move <id> <dx> <dy>", 3, 3, this.move),
      this.command("scale <id> <factor>", 2, 2, this.scale),
      this.command("set <id> <attr> <value>", 3, 3, this.set),
      this.command("group <newGid> <id1> <id2>…", 2, Infinity, this.group),
      this.command("ungroup <gid>", 1, 1, this.ungroup),
      this.command("addto <gid> <id>", 2, 2, this.addTo),
      this.command("front <id>", 1, 1, (draft, [id]) => this.reorder(draft, id, true)),
      this.command("back <id>", 1, 1, (draft, [id]) => this.reorder(draft, id, false)),
    ];
  }

  private command(
    syntax: string,
    min: number,
    max: number,
    action: (draft: SvgDocument, args: readonly string[]) => EditFeedback,
  ): Command {
    return new EditCommand(syntax, min, max, this.session, action.bind(this));
  }

  private create(draft: SvgDocument, [type, id, ...params]: readonly string[]): EditFeedback {
    const hasParent = params.length >= 2 && params.at(-2) === "in";
    const parentId = hasParent ? params.at(-1) : undefined;
    const shape = this.factory.make(type, id, hasParent ? params.slice(0, -2) : params);
    draft.insert(shape, parentId);
    const placement = parentId === undefined ? "" : ` in g#${parentId}`;
    return { done: `${shape.creationMessage}${placement}`, undone: `${shape.commandLabel} deleted` };
  }

  private delete(draft: SvgDocument, [id]: readonly string[]): EditFeedback {
    const parent = draft.parentLabel(id);
    const shape = draft.delete(id);
    return { done: `${shape.commandLabel} deleted`, undone: `${shape.commandLabel} restored into ${parent}` };
  }

  private move(draft: SvgDocument, [id, x, y]: readonly string[]): EditFeedback {
    const dx = Numbers.parse(x, "dx");
    const dy = Numbers.parse(y, "dy");
    const shape = draft.shape(id);
    const { done, undone } = shape.move(dx, dy);
    return { done: `${shape.commandLabel} moved ${done}`, undone: `${shape.commandLabel} moved back ${undone}` };
  }

  private scale(draft: SvgDocument, [id, factor]: readonly string[]): EditFeedback {
    const shape = draft.shape(id);
    shape.scale(Numbers.positive(factor, "scale factor"));
    return { done: `${shape.commandLabel} scaled by ${factor}`, undone: `${shape.commandLabel} scale restored` };
  }

  private set(draft: SvgDocument, [id, attr, value]: readonly string[]): EditFeedback {
    const shape = draft.shape(id);
    const handled = this.extensions.set(shape, attr, value);
    if (handled) return handled;
    const previous = attr === "text" ? shape.content : shape.attributes().get(attr);
    shape.set(attr, value);
    const actual = attr === "text" ? shape.content : shape.attributes().get(attr);
    const format = (item: string | undefined) => item === undefined
      ? `${attr} removed`
      : `updated: ${attr}=${attr === "text" ? JSON.stringify(item) : item}`;
    return { done: `${shape.commandLabel} ${format(actual)}`, undone: `${shape.commandLabel} ${format(previous)}` };
  }

  private group(draft: SvgDocument, [id, ...ids]: readonly string[]): EditFeedback {
    const group = this.factory.make("g", id);
    if (!(group instanceof Group)) throw new Error("group type must be a container");
    draft.group(group, ids);
    return {
      done: `${group.label} created with ${ids.length} children`,
      undone: `${group.label} removed and children restored`,
    };
  }

  private ungroup(draft: SvgDocument, [id]: readonly string[]): EditFeedback {
    const count = draft.ungroup(id);
    return { done: `g#${id} dissolved, ${count} children promoted`, undone: `g#${id} restored` };
  }

  private addTo(draft: SvgDocument, [groupId, id]: readonly string[]): EditFeedback {
    const parent = draft.parentLabel(id);
    const label = draft.shape(id).commandLabel;
    draft.addTo(groupId, id);
    return { done: `${label} added to g#${groupId}`, undone: `${label} restored into ${parent}` };
  }

  private reorder(draft: SvgDocument, id: string, front: boolean): EditFeedback {
    const label = draft.shape(id).commandLabel;
    draft.reorder(id, front);
    return { done: `${label} moved to ${front ? "front" : "back"}`, undone: `${label} order restored` };
  }
}
