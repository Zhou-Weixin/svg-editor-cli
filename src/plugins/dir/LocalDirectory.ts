import { readdirSync } from "node:fs";
import type { Directory } from "./Directory";

export class LocalDirectory implements Directory {
  list(path: string) {
    return readdirSync(path, { withFileTypes: true }).map(item => ({
      name: item.name,
      directory: item.isDirectory(),
    }));
  }
}
