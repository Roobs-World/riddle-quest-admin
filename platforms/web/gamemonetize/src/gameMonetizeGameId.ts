/** A public opaque dashboard identifier; no numeric conversion or sample IDs. */
export function isGameMonetizeGameId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/u.test(value) &&
    !/^(?:your[_-]?game[_-]?id(?:[_-]?here)?|game[_-]?id|placeholder|example|test|demo)$/iu.test(value);
}
