export interface Directory {
  list(path: string): { name: string; directory: boolean }[];
}
