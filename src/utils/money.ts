// Parses "150", "150.5" or "150.50" into paise. Returns null for anything else.
export function parseRupeesToPaise(input: string): number | null {
  const trimmed = input.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;

  const [rupees, paise = ''] = trimmed.split('.');
  const total = Number(rupees) * 100 + Number(paise.padEnd(2, '0'));
  return total > 0 ? total : null;
}

// Cleans an amount as it is typed: digits and one decimal point only, at most two decimals and
// seven whole digits. A comma (some keyboards) counts as the point. Stops bad input at the key
// press instead of reporting it after the fact.
export function sanitizeAmountInput(input: string): string {
  const cleaned = input.replace(',', '.').replace(/[^\d.]/g, '');
  const [whole, ...rest] = cleaned.split('.');
  const decimals = rest.join('').slice(0, 2);
  const head = whole.slice(0, 7);
  return rest.length > 0 ? `${head}.${decimals}` : head;
}

export function formatPaise(paise: number): string {
  return `₹${(paise / 100).toFixed(2)}`;
}
