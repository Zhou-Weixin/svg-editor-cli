import { SaxesParser, SaxesTagNS } from "saxes";
import { Group } from "../model/Group";
import { Numbers } from "../model/Numbers";
import { Shape } from "../model/Shape";
import { ShapeFactory } from "../model/ShapeFactory";
import { SvgDocument } from "../model/SvgDocument";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

type Element = {
  tag: SaxesTagNS;
  children: Element[];
  text: string;
};

export class SvgCodec {
  constructor(private readonly factory: ShapeFactory) {}

  decode(source: string): { document: SvgDocument; warnings: string[] } {
    const root = this.parse(source);
    const attributes = this.attributes(root);
    const viewBox = attributes.get("viewBox")?.trim().split(/[\s,]+/);
    const width = this.dimension(attributes.get("width") ?? viewBox?.[2] ?? "800", "width");
    const height = this.dimension(attributes.get("height") ?? viewBox?.[3] ?? "600", "height");
    attributes.delete("width");
    attributes.delete("height");
    const document = new SvgDocument(width, height, attributes);
    const warnings: string[] = [];
    const ids = new Set<string>();
    const counters = new Map<string, number>();
    this.collectIds(root.children, ids);

    const load = (element: Element): Shape => {
      const { local: type, uri } = element.tag;
      if (uri && uri !== SVG_NAMESPACE) throw new Error(`unsupported SVG element: <${element.tag.name}>`);
      const attrs = this.attributes(element);
      let id = attrs.get("id");
      if (id === undefined) {
        let next = counters.get(type) ?? 0;
        do {
          next += 1;
          id = `${type}${next}`;
        } while (ids.has(id));
        counters.set(type, next);
        ids.add(id);
        warnings.push(`warning: assigned id ${id} to unnamed <${type}>`);
      }

      const shape = this.factory.restore(type, id, attrs.get("data-kind"));
      for (const [key, value] of attrs) shape.loadAttribute(key, value);
      if (shape instanceof Group) {
        for (const child of element.children) shape.add(load(child));
      } else if (element.children.length) {
        throw new Error(`nested elements are not supported in <${type}>`);
      }
      if (shape.content !== undefined) {
        shape.set("text", element.text);
      } else if (element.text.trim()) {
        throw new Error(`unexpected text in <${type}>`);
      }
      return shape;
    };

    for (const child of root.children) document.insert(load(child));
    document.validate();
    return { document, warnings };
  }

  private parse(source: string): Element {
    const stack: Element[] = [];
    let root: Element | undefined;
    const parser = new SaxesParser({ xmlns: true });
    parser.on("doctype", () => { throw new Error("DOCTYPE is not supported"); });
    parser.on("opentag", tag => {
      const element: Element = { tag, children: [], text: "" };
      const parent = stack.at(-1);
      if (parent) parent.children.push(element);
      else root = element;
      stack.push(element);
    });
    parser.on("closetag", () => { stack.pop(); });
    const appendText = (text: string) => {
      const element = stack.at(-1);
      if (element) element.text += text;
    };
    parser.on("text", appendText);
    parser.on("cdata", appendText);
    parser.write(source).close();
    if (!root || root.tag.local !== "svg" || (root.tag.uri && root.tag.uri !== SVG_NAMESPACE)) {
      throw new Error("expected an <svg> root");
    }
    if (root.text.trim()) throw new Error("unexpected text in <svg>");
    return root;
  }

  private attributes(element: Element): Map<string, string> {
    return new Map(Object.values(element.tag.attributes)
      .filter(attr => attr.name !== "xmlns")
      .map(attr => [attr.name, attr.value]));
  }

  private collectIds(elements: readonly Element[], ids: Set<string>): void {
    for (const element of elements) {
      const id = element.tag.attributes.id?.value;
      if (id !== undefined) {
        if (ids.has(id)) throw new Error(`id already exists: ${id}`);
        ids.add(id);
      }
      this.collectIds(element.children, ids);
    }
  }

  private dimension(value: string, label: string): number {
    return Numbers.positive(Numbers.stripSvgPixelUnit(value), label);
  }

  encode(document: SvgDocument): string {
    const lines = ['<?xml version="1.0" encoding="UTF-8"?>'];
    lines.push(`<svg${this.renderAttributes(document.attributes())}>`);
    for (const shape of document.children) this.renderShape(shape, "  ", lines);
    lines.push("</svg>", "");
    return lines.join("\n");
  }

  private renderShape(shape: Shape, indent: string, lines: string[]): void {
    const attrs = new Map([["id", shape.id], ...shape.attributes()]);
    const open = `${indent}<${shape.type}${this.renderAttributes(attrs)}`;
    if (shape instanceof Group && shape.children.length) {
      lines.push(`${open}>`);
      for (const child of shape.children) this.renderShape(child, indent + "  ", lines);
      lines.push(`${indent}</${shape.type}>`);
    } else if (shape.content !== undefined) {
      lines.push(`${open}>${this.escape(shape.content)}</${shape.type}>`);
    } else {
      lines.push(`${open}/>`);
    }
  }

  private renderAttributes(attributes: ReadonlyMap<string, string>): string {
    return [...attributes].map(([key, value]) =>
      ` ${key}="${this.escape(value).replaceAll('"', "&quot;").replaceAll("\t", "&#9;").replaceAll("\n", "&#10;")}"`,
    ).join("");
  }

  private escape(value: string): string {
    return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll("\r", "&#13;");
  }
}
