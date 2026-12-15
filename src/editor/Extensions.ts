import type { AttributeHandler, ShapeProvider, TreeDecorator } from "../api";
import { Command } from "../commands/Command";
import { Shape } from "../model/Shape";
import { EditFeedback } from "./EditSession";

export class Extensions {
  readonly shapes = new Map<string, ShapeProvider>();
  readonly decorators = new Map<string, TreeDecorator>();
  readonly attributes = new Map<string, AttributeHandler>();
  readonly commands = new Map<string, Command>();

  set(shape: Shape, attr: string, value: string): EditFeedback | undefined {
    const matches = [...this.attributes.values()].filter(handler => handler.handles(shape.copy(), attr));
    if (matches.length > 1) throw new Error(`ambiguous attribute: ${attr}`);
    if (!matches.length) return;
    const feedback = matches[0].apply(shape, attr, value);
    if (typeof feedback?.done !== "string" || typeof feedback.undone !== "string") {
      throw new Error(`invalid attribute feedback: ${matches[0].name}`);
    }
    return feedback;
  }
}
