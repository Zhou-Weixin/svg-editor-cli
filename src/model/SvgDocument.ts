import { Group } from "./Group";
import { Shape } from "./Shape";

type Location = { shape: Shape; parent: Group };

export class SvgDocument {
  private readonly root = new Group("");
  private widthValue: number;
  private heightValue: number;
  private readonly properties: Map<string, string>;

  constructor(width: number, height: number, attributes: ReadonlyMap<string, string> = new Map()) {
    this.widthValue = width;
    this.heightValue = height;
    const rootId = attributes.get("id");
    if (rootId !== undefined) Shape.checkId(rootId);
    this.properties = new Map(attributes);
  }

  get width(): number {
    return this.widthValue;
  }

  get height(): number {
    return this.heightValue;
  }

  get dimensions(): string {
    return `${this.width}x${this.height}`;
  }

  get children(): readonly Shape[] {
    return this.root.children;
  }

  attributes(): ReadonlyMap<string, string> {
    return new Map([
      ["xmlns", "http://www.w3.org/2000/svg"],
      ["width", String(this.width)],
      ["height", String(this.height)],
      ["viewBox", `0 0 ${this.width} ${this.height}`],
      ...this.properties,
    ]);
  }

  resize(width: number, height: number): void {
    this.widthValue = width;
    this.heightValue = height;
    this.properties.delete("viewBox");
  }

  copy(): SvgDocument {
    const clone = new SvgDocument(this.width, this.height, this.properties);
    for (const shape of this.children) clone.root.add(shape.copy());
    return clone;
  }

  get count(): number {
    return this.locations().length;
  }

  private locations(parent = this.root): Location[] {
    const result: Location[] = [];
    for (const shape of parent.children) {
      result.push({ shape, parent });
      if (shape instanceof Group) {
        for (const location of this.locations(shape)) result.push(location);
      }
    }
    return result;
  }

  private locate(id: string): Location {
    const location = this.locations().find(entry => entry.shape.id === id);
    if (!location) throw new Error(`no such shape: ${id}`);
    return location;
  }

  shape(id: string): Shape {
    return this.locate(id).shape;
  }

  parentLabel(id: string): string {
    const { parent } = this.locate(id);
    return parent === this.root ? "svg" : parent.label;
  }

  private container(id: string): Group {
    const target = this.locations().find(entry => entry.shape.id === id)?.shape;
    if (!target) throw new Error(`no such container: ${id}`);
    if (!(target instanceof Group)) throw new Error(`not a container: ${id}`);
    return target;
  }

  validate(): void {
    const ids = new Set<string>();
    for (const shape of this.children) this.validateSubtree(shape, ids);
  }

  private validateSubtree(shape: Shape, ids: Set<string>): void {
    Shape.checkId(shape.id);
    if (shape.id === this.properties.get("id") || ids.has(shape.id)) {
      throw new Error(`id already exists: ${shape.id}`);
    }
    ids.add(shape.id);
    if (shape instanceof Group) {
      for (const child of shape.children) this.validateSubtree(child, ids);
      shape.validate();
    }
  }

  insert(shape: Shape, parentId?: string): void {
    this.validateSubtree(shape, new Set(this.locations().map(entry => entry.shape.id)));
    const parent = parentId === undefined ? this.root : this.container(parentId);
    parent.add(shape);
  }

  delete(id: string): Shape {
    const { parent, shape } = this.locate(id);
    parent.remove(shape);
    return shape;
  }

  group(group: Group, ids: readonly string[]): void {
    const selected = new Set(ids);
    if (selected.size !== ids.length) throw new Error("duplicate shape in group");
    const all = this.locations();
    const existing = new Set(all.map(({ shape }) => shape.id));
    this.validateSubtree(group, new Set(existing));
    for (const id of ids) {
      if (!existing.has(id)) throw new Error(`no such shape: ${id}`);
    }
    const members = all.filter(({ shape }) => selected.has(shape.id));
    for (const { shape } of members) {
      if (shape instanceof Group && this.locations(shape).some(child => selected.has(child.shape.id))) {
        throw new Error(`cannot group a container into its own descendant: ${shape.id}`);
      }
    }
    for (const { parent, shape } of members) {
      parent.remove(shape);
      group.add(shape);
    }
    this.root.add(group);
  }

  ungroup(id: string): number {
    const { parent, shape } = this.locate(id);
    if (!(shape instanceof Group)) throw new Error(`not a container: ${id}`);
    if (shape.composite) throw new Error(`cannot ungroup composite shape: ${id}`);
    if (parent === this.root) throw new Error(`cannot ungroup top-level container: ${id}`);
    const children = shape.children;
    for (const child of children) child.inheritGroupAttributes(shape);
    parent.replace(shape, children);
    return children.length;
  }

  addTo(groupId: string, id: string): void {
    const group = this.container(groupId);
    const { parent, shape } = this.locate(id);
    if (shape === group || (shape instanceof Group && this.locations(shape).some(entry => entry.shape === group))) {
      throw new Error(`cannot group a container into its own descendant: ${id}`);
    }
    parent.remove(shape);
    group.add(shape);
  }

  reorder(id: string, front: boolean): void {
    const { parent, shape } = this.locate(id);
    if (front) {
      parent.remove(shape);
      parent.add(shape);
    } else {
      parent.sendToBack(shape);
    }
  }
}
