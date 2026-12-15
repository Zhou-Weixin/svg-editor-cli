import { SvgDocument } from "../model/SvgDocument";

export type EditFeedback = { done: string; undone: string };

type HistoryEntry = {
  before: SvgDocument;
  after: SvgDocument;
  feedback: EditFeedback;
};

export class EditSession {
  private current?: SvgDocument;
  private baseline?: SvgDocument;

  get saved(): SvgDocument {
    return this.baseline ?? this.document;
  }

  private sourcePath?: string;
  private readonly past: HistoryEntry[] = [];
  private readonly future: HistoryEntry[] = [];
  private blocked = false;

  get document(): SvgDocument {
    if (!this.current) throw new Error("no document. use 'init' or 'read' first");
    return this.current;
  }

  get readPath(): string | undefined {
    return this.sourcePath;
  }

  replace(document: SvgDocument, sourcePath?: string): void {
    this.current = document;
    this.sourcePath = sourcePath;
    this.markDocumentCommand();
  }

  markDocumentCommand(saved = true): void {
    if (saved) this.baseline = this.document.copy();
    this.past.length = 0;
    this.future.length = 0;
    this.blocked = true;
  }

  edit(apply: (draft: SvgDocument) => EditFeedback): string {
    const before = this.document;
    const after = before.copy();
    const feedback = apply(after);
    after.validate();
    this.past.push({ before, after, feedback });
    this.future.length = 0;
    this.current = after;
    this.blocked = false;
    return feedback.done;
  }

  undo(): string {
    this.checkHistory();
    const last = this.past.pop();
    if (!last) throw new Error("nothing to undo");
    this.future.push(last);
    this.current = last.before;
    return last.feedback.undone;
  }

  redo(): string {
    this.checkHistory();
    const next = this.future.pop();
    if (!next) throw new Error("nothing to redo");
    this.past.push(next);
    this.current = next.after;
    return next.feedback.done;
  }

  private checkHistory(): void {
    void this.document;
    if (this.blocked) throw new Error("undo not allowed after io command");
  }
}
