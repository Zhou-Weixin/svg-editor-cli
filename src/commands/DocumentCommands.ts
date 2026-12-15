import { EditSession } from "../editor/EditSession";
import { SvgFiles } from "../io/SvgFiles";
import { Numbers } from "../model/Numbers";
import { SvgDocument } from "../model/SvgDocument";
import { ActionCommand } from "./ActionCommand";
import { Command } from "./Command";

export class DocumentCommands {
  constructor(private readonly session: EditSession, private readonly files: SvgFiles) {}

  entries(): Command[] {
    return [
      new ActionCommand("init [w] [h]", 0, 2, args => this.init(args)),
      new ActionCommand("read <file.svg>", 1, 1, ([path]) => this.read(path)),
      new ActionCommand("save [file.svg]", 0, 1, ([path]) => this.save(path)),
      new ActionCommand("canvas [w] [h]", 0, 2, args => this.canvas(args)),
    ];
  }

  private init([w = "800", h = "600"]: readonly string[]): string {
    const document = new SvgDocument(Numbers.positive(w, "width"), Numbers.positive(h, "height"));
    this.session.replace(document);
    return `canvas ${document.dimensions} created`;
  }

  private read(path: string): string {
    const { document, warnings } = this.files.read(path);
    this.session.replace(document, path);
    return [...warnings, `read ${path} (${document.count} elements)`].join("\n");
  }

  private save(path?: string): string {
    const document = this.session.document;
    const target = path ?? this.session.readPath;
    if (target === undefined) throw new Error("no read path. use 'save <file.svg>'");
    this.files.save(target, document);
    this.session.markDocumentCommand();
    return `saved to ${target} (${document.count} elements)`;
  }

  private canvas([w, h]: readonly string[]): string {
    const document = this.session.document;
    if (w === undefined) return `canvas ${document.dimensions}`;
    const width = Numbers.positive(w, "width");
    const height = h === undefined ? document.height : Numbers.positive(h, "height");
    document.resize(width, height);
    this.session.markDocumentCommand(false);
    return `canvas resized to ${document.dimensions}`;
  }
}
