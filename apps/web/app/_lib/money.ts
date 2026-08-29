/**
 * True when the typed text carries more than two decimal places.
 *
 * This has to be judged on the text, never on the parsed number. In binary
 * floating point `16.99 * 100` is 1698.9999999999998, so the obvious
 * `Math.round(value * 100) !== value * 100` test rejects ordinary prices:
 * 16.99, 0.07, 1.13 and 2.675 all fail it.
 *
 * Trailing zeros do not count, so "16.990" is two decimal places, not three.
 */
export function hasMoreThanTwoDecimals(raw: string): boolean {
  const match = /^[+-]?\d*\.(\d+)$/.exec(raw.trim());
  if (!match) {
    return false;
  }
  return match[1].replace(/0+$/, '').length > 2;
}
