import type { Lesson } from './types';

export const instruments: Lesson = {
  id: 'instruments',
  title: 'Instruments',
  outcome: 'Separate what a holding is worth from the exposure it creates.',
  steps: [
    {
      title: 'Stocks and bonds',
      blocks: [
        { kind: 'text', body: 'An instrument is anything a fund can trade. The two basic ones:' },
        {
          kind: 'terms',
          items: [
            { term: 'Stock', detail: 'A share of ownership in a company. Also called equity.' },
            {
              term: 'Bond',
              detail:
                'A loan that can be traded. It pays interest, called the coupon, and then repays its face value.',
            },
          ],
        },
        {
          kind: 'text',
          body: 'A bond’s price is today’s value of its future payments. Here is a two-year, $1,000 bond with a 4% coupon, when investors want a 5% return:',
        },
        {
          kind: 'code',
          code: 'year 1:    40 ÷ 1.05  =  $38.10\nyear 2: 1,040 ÷ 1.05² = $943.31\n\nprice                 = $981.41',
        },
        {
          kind: 'quiz',
          prompt: 'Interest rates rise. What tends to happen to the price of this bond?',
          options: ['It rises', 'It falls', 'It stays at face value'],
          answer: 1,
          why: 'Its payments are fixed, so buyers pay less for them when new bonds pay more.',
        },
      ],
    },
    {
      title: 'Derivatives',
      blocks: [
        {
          kind: 'text',
          body: 'A derivative is a contract whose value comes from something else, such as a stock or an index.',
        },
        {
          kind: 'terms',
          items: [
            { term: 'Future', detail: 'An agreement to buy or sell at a set price on a future date.' },
            {
              term: 'Option',
              detail:
                'The right, but not the obligation, to buy (a call) or sell (a put) at a fixed strike price. The buyer pays a premium for it.',
            },
            {
              term: 'Swap',
              detail: 'A private agreement to exchange payments, such as fixed interest for floating.',
            },
          ],
        },
        {
          kind: 'code',
          code: 'buy 1 call, strike $50, premium $3\nmultiplier 100 shares\n\ncost = 3 × 100 = $300',
        },
        {
          kind: 'quiz',
          prompt: 'The stock is at $60 when the call expires. What is the profit after the premium?',
          options: ['$700', '$1,000', '$5,700'],
          answer: 0,
          why: 'The right to buy at $50 is worth (60 − 50) × 100 = $1,000. Subtract the $300 premium.',
        },
      ],
    },
    {
      title: 'Worth is not exposure',
      blocks: [
        {
          kind: 'terms',
          items: [
            { term: 'Market value', detail: 'What a position adds to the value of the fund.' },
            { term: 'Notional', detail: 'How much of the market the position is exposed to.' },
          ],
        },
        {
          kind: 'text',
          body: 'For a stock the two are the same. For a future they are not. Gains and losses are paid in cash each day, so once today’s cash has moved, the contract itself is worth nothing.',
        },
        {
          kind: 'code',
          code: '1 index future\nmultiplier 50, index at 6,000\n\nmarket value = $0\nnotional     = 50 × 6,000 = $300,000',
        },
        {
          kind: 'quiz',
          prompt: 'The fund is long this future and the index falls 1%. What happens?',
          options: ['Nothing, it is worth $0', 'The fund loses $50', 'The fund loses $3,000'],
          answer: 2,
          why: '1% of $300,000 is $3,000, paid in cash. A risk report built on market value would show no exposure at all.',
        },
      ],
    },
    {
      title: 'Model it in code',
      blocks: [
        {
          kind: 'text',
          body: 'Each kind of instrument needs its own math, so store the kind and switch on it.',
        },
        {
          kind: 'code',
          code: "function marketValue(i, qty, price) {\n  switch (i.kind) {\n    case 'stock':\n      return qty * price\n    case 'option':\n      return qty * price * i.multiplier\n    case 'bond':\n      return qty * i.face * price / 100\n    case 'future':\n      return 0\n  }\n}",
        },
        {
          kind: 'text',
          body: 'Bond prices are quoted per 100 of face value, so a price of 98.141 on a $1,000 bond means $981.41. This leaves out interest earned since the last coupon.',
        },
        {
          kind: 'quiz',
          prompt:
            'A new option is loaded without a multiplier, and the code defaults it to 1. What does the PM see?',
          options: ['An error on the position', 'A value 100 times too small', 'The correct value'],
          answer: 1,
          why: 'If the contract covers 100 shares, a $300 position shows as $3 and looks plausible. Reject missing contract terms instead of defaulting them.',
        },
      ],
    },
  ],
  sources: [
    {
      title: 'FINRA: bonds and interest rates',
      url: 'https://www.finra.org/investors/learn-to-invest/types-investments/bonds/bonds-and-interest-rates',
    },
  ],
};
