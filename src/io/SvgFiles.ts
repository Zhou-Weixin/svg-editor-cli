import { mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { SvgDocument } from "../model/SvgDocument";
import { SvgCodec } from "./SvgCodec";

export class SvgFiles {
  constructor(private readonly codec: SvgCodec) {}

  read(path: string): { document: SvgDocument; warnings: string[] } {
    let source: string;
    try {
      if (!path) throw new Error("empty path");
      source = readFileSync(path, "utf8");
    } catch {
      throw new Error(`cannot read file: ${path}`);
    }
    try {
      return this.codec.decode(source);
    } catch (error) {
      const cause = error instanceof Error ? error.message : String(error);
      throw new Error(`invalid svg: ${cause}`);
    }
  }

  save(path: string, document: SvgDocument): void {
    let temporary: string | undefined;
    try {
      if (!path) throw new Error("empty path");
      const target = resolve(path);
      temporary = mkdtempSync(join(dirname(target), ".svg-editor-"));
      const staged = join(temporary, "document.svg");
      writeFileSync(staged, this.codec.encode(document), "utf8");
      renameSync(staged, target);
    } catch {
      throw new Error(`cannot write file: ${path}`);
    } finally {
      if (temporary) rmSync(temporary, { recursive: true, force: true });
    }
  }
}
