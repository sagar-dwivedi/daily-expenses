// Parses "150", "150.5" or "150.50" into paise. Returns null for anything else.
export function parseRupeesToPaise(input: string): number | null {
  const trimmed = input.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;

  const [rupees, paise = ''] = trimmed.split('.');
  const total = Number(rupees) * 100 + Number(paise.padEnd(2, '0'));
  return total > 0 ? total : null;
}

export function formatPaise(paise: number): string {
  return `₹${(paise / 100).toFixed(2)}`;
}
