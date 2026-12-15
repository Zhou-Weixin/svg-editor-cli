import { SaxesParser } from "saxes";

export type Entry = {
  name: string;
  start: number;
  end: number;
  tagLength: number;
  children: Entry[];
};

export class Outline {
  parse(source: string): Entry[] {
    const roots: Entry[] = [];
    const stack: Entry[] = [];
    const parser = new SaxesParser({ xmlns: true });
    let start = 0;
    parser.on("opentagstart", () => {
      start = source.lastIndexOf("<", parser.position - 1);
    });
    parser.on("opentag", tag => {
      const id = tag.attributes.id?.value;
      const name = tag.uri === "http://www.w3.org/2000/svg" ? tag.local : tag.name;
      const entry: Entry = {
        name: id ? `${name}#${id}` : name,
        start, end: parser.position, tagLength: tag.name.length, children: [],
      };
      (stack.at(-1)?.children ?? roots).push(entry);
      stack.push(entry);
    });
    parser.on("closetag", () => {
      const current = stack.pop();
      if (current) current.end = parser.position;
    });
    try {
      parser.write(source).close();
      return roots;
    } catch {
      // A partially typed document will be parsed again on the next change.
      return [];
    }
  }
}
