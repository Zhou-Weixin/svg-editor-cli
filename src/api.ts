import type { Shape } from "./model/Shape";
import type { SvgDocument } from "./model/SvgDocument";
import type { Command } from "./commands/Command";
import type { EditFeedback } from "./editor/EditSession";

export { XmlValue } from "./model/XmlValue";
export { Movement, Shape } from "./model/Shape";
export { Group } from "./model/Group";
export { SvgDocument } from "./model/SvgDocument";
export { Command } from "./commands/Command";
export { ActionCommand } from "./commands/ActionCommand";

export interface ShapeProvider {
  readonly name: string;
  create(id: string, parameters: readonly string[]): Shape;
  restore(id: string): Shape;
  readonly svgTag?: string;
}

export interface TreeDecorator {
  readonly name: string;
  /** Read-only snapshots. Match nodes across hooks by ID, not object identity. */
  prepare?(document: SvgDocument, saved: SvgDocument): void;
  suffix(shape?: Shape): string;
}

export interface AttributeHandler {
  readonly name: string;
  /** Evaluate against an isolated snapshot. Only apply receives the editable draft. */
  handles(shape: Shape, attr: string): boolean;
  apply(shape: Shape, attr: string, value: string): EditFeedback;
}

export interface PluginContext {
  document(): SvgDocument;
  create(type: string, id: string, params: readonly string[]): Shape;
  shape(provider: ShapeProvider): void;
  command(command: Command): void;
  decorator(decorator: TreeDecorator): void;
  attribute(handler: AttributeHandler): void;
}

export interface Plugin {
  activate(context: PluginContext, options: Readonly<Record<string, unknown>>): void;
}
