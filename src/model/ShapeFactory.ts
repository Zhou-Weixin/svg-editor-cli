import type { ShapeProvider } from "../api";
import { Shape } from "./Shape";
import { XmlValue } from "./XmlValue";

export class ShapeFactory {
  constructor(private readonly providers: ReadonlyMap<string, ShapeProvider>) {}

  make(type: string, id: string, parameters: readonly string[] = []): Shape {
    return this.provider(type, id).create(id, parameters);
  }

  restore(tag: string, id: string, kind?: string): Shape {
    const custom = kind ? this.providers.get(kind) : undefined;
    const type = custom?.svgTag === tag ? custom.name : tag;
    const provider = this.provider(type, id);
    if (provider.svgTag && provider.svgTag !== tag) throw new Error(`invalid element: <${tag}>`);
    return provider.restore(id);
  }

  private provider(type: string, id: string): ShapeProvider {
    const provider = this.providers.get(type);
    if (!provider) throw new Error(`unknown shape type: ${type} (is the plugin loaded?)`);
    if (!id || /\s/.test(id)) throw new Error(`invalid id: ${id}`);
    XmlValue.check(id, "id");
    return provider;
  }
}
