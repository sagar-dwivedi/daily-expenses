import { formatPaise, parseRupeesToPaise, sanitizeAmountInput } from './money';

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
    expect(parseRupeesToPaise('9'.repeat(20))).toBeNull(); // too big to hold exactly
  });
});

describe('formatPaise', () => {
  it('formats paise as rupees with two decimals', () => {
    expect(formatPaise(15050)).toBe('₹150.50');
    expect(formatPaise(0)).toBe('₹0.00');
  });

  it('groups digits the Indian way: thousands, then lakhs and crores', () => {
    expect(formatPaise(123456)).toBe('₹1,234.56');
    expect(formatPaise(12345650)).toBe('₹1,23,456.50');
    expect(formatPaise(1234567800)).toBe('₹1,23,45,678.00');
  });
});

describe('sanitizeAmountInput', () => {
  it('keeps valid amounts as typed', () => {
    expect(sanitizeAmountInput('150')).toBe('150');
    expect(sanitizeAmountInput('150.')).toBe('150.');
    expect(sanitizeAmountInput('150.5')).toBe('150.5');
    expect(sanitizeAmountInput('.5')).toBe('.5');
  });

  it('drops anything that is not a digit or a single decimal point', () => {
    expect(sanitizeAmountInput('1a2-3')).toBe('123');
    expect(sanitizeAmountInput('1.2.3')).toBe('1.23');
    expect(sanitizeAmountInput('12,5')).toBe('12.5');
  });

  it('limits decimals to two and whole digits to seven', () => {
    expect(sanitizeAmountInput('1.234')).toBe('1.23');
    expect(sanitizeAmountInput('123456789')).toBe('1234567');
  });
});
