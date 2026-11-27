/** "$29.99" or "Item total: $29.99" -> 29.99. Throws instead of silently returning NaN. */
export function parsePrice(text: string): number {
  const match = /\$(\d+(?:\.\d{1,2})?)/.exec(text);
  if (!match?.[1]) throw new Error(`Cannot parse a price from "${text}"`);
  return Number(match[1]);
}

/** Sum money in cents to avoid floating point drift (0.1 + 0.2 !== 0.3). */
export const sumPrices = (values: readonly number[]): number =>
  Math.round(values.reduce((total, v) => total + Math.round(v * 100), 0)) / 100;

export const formatPrice = (value: number): string => `$${value.toFixed(2)}`;
