export class Numbers {
  static stripSvgPixelUnit(value: string): string {
    return value.trim().replace(/px$/i, "");
  }

  static parse(value: string, label: string): number {
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(value) || !Number.isFinite(Number(value))) {
      throw new Error(`invalid number for ${label}: ${value}`);
    }
    return Number(value);
  }

  static positive(value: string, label: string): number {
    const number = this.parse(value, label);
    if (number <= 0) throw new Error(`${label} must be positive`);
    return number;
  }
}
