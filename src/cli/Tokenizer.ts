export class Tokenizer {
  parse(line: string): string[] {
    if (/^\s*#/.test(line)) return [];
    const tokens: string[] = [];
    let current = "";
    let quoted = false;
    let started = false;

    for (let index = 0; index < line.length; index += 1) {
      const char = line[index];
      const next = line[index + 1];
      if (quoted && char === "\\" && (next === '"' || next === "\\")) {
        current += next;
        index += 1;
      } else if (char === '"') {
        quoted = !quoted;
        started = true;
      } else if (!quoted && /\s/.test(char)) {
        if (started) tokens.push(current);
        current = "";
        started = false;
      } else {
        current += char;
        started = true;
      }
    }

    if (quoted) throw new Error("unterminated double quote");
    if (started) tokens.push(current);
    return tokens;
  }
}
