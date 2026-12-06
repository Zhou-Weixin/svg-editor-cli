export class XmlValue {
  static check(value: string, label: string): void {
    // XML 1.0 allows tabs, line endings and legal Unicode scalar values.
    if (/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/u.test(value)) {
      throw new Error(`invalid XML character in ${label}`);
    }
  }
}
