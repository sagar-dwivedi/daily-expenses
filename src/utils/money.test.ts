import { formatPaise, parseRupeesToPaise } from './money';

describe('parseRupeesToPaise', () => {
  it('converts whole and decimal rupee strings to paise', () => {
    expect(parseRupeesToPaise('150')).toBe(15000);
    expect(parseRupeesToPaise('150.5')).toBe(15050);
    expect(parseRupeesToPaise(' 150.50 ')).toBe(15050);
  });

  it('rejects malformed, zero and negative amounts', () => {
    expect(parseRupeesToPaise('')).toBeNull();
    expect(parseRupeesToPaise('0')).toBeNull();
    expect(parseRupeesToPaise('-5')).toBeNull();
    expect(parseRupeesToPaise('1.234')).toBeNull();
    expect(parseRupeesToPaise('abc')).toBeNull();
  });
});

describe('formatPaise', () => {
  it('formats paise as rupees with two decimals', () => {
    expect(formatPaise(15050)).toBe('₹150.50');
  });
});
