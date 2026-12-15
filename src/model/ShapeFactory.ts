import type { ShapeProvider } from "../api";
import { Shape } from "./Shape";

export class ShapeFactory {
  constructor(private readonly providers: ReadonlyMap<string, ShapeProvider>) {}

  make(type: string, id: string, parameters: readonly string[] = []): Shape {
    return this.checkResult(this.provider(type, id).create(id, parameters), id);
  }

  restore(tag: string, id: string, kind?: string): Shape {
    const custom = kind ? this.providers.get(kind) : undefined;
    const type = custom?.svgTag === tag ? custom.name : tag;
    const provider = this.provider(type, id);
    if (provider.svgTag && provider.svgTag !== tag) throw new Error(`invalid element: <${tag}>`);
    return this.checkResult(provider.restore(id), id);
  }

  private checkResult(shape: Shape, id: string): Shape {
    if (!(shape instanceof Shape) || shape.id !== id) {
      throw new Error(`invalid shape provider result: expected shape with id ${id}`);
    }
    return shape;
  }

  private provider(type: string, id: string): ShapeProvider {
    const provider = this.providers.get(type);
    if (!provider) throw new Error(`unknown shape type: ${type} (is the plugin loaded?)`);
    Shape.checkId(id);
    return provider;
  }
}
