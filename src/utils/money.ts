// Parses "150", "150.5" or "150.50" into paise. Returns null for anything else.
export function parseRupeesToPaise(input: string): number | null {
  const trimmed = input.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;

  const [rupees, paise = ''] = trimmed.split('.');
  const total = Number(rupees) * 100 + Number(paise.padEnd(2, '0'));
  return Number.isSafeInteger(total) && total > 0 ? total : null;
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

// Indian digit grouping (₹12,34,567.00). One shared formatter: building one per call is slow in lists.
const rupees = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function countLabel(count: number): string {
  if (count === 0) return 'No expenses yet';
  return count === 1 ? '1 expense' : `${count} expenses`;
}

export function formatPaise(paise: number): string {
  return `₹${rupees.format(paise / 100)}`;
}
