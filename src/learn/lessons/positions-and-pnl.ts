import type { Lesson } from './types';

export const positionsAndPnl: Lesson = {
  id: 'positions-and-pnl',
  title: 'Positions and P&L',
  outcome: 'Turn a list of trades into a position, and split its profit into realized and unrealized.',
  steps: [
    {
      title: 'A position is a sum of trades',
      blocks: [
        {
          kind: 'text',
          body: 'A fund’s position in a stock is the running total of its trades. Buys add shares and sells subtract them. Above zero the fund is long, and gains when the price rises. Below zero it is short, and gains when the price falls.',
        },
        { kind: 'code', code: 'buy   100   → +100\nsell   40   →  +60\nsell   90   →  −30  (short)' },
        {
          kind: 'quiz',
          prompt: 'A fund holds 100 shares and sells 150. What is its position?',
          options: ['0 shares', 'Short 50 shares', 'The trade must be an error'],
          answer: 1,
          why: '100 − 150 = −50. Code that stops at zero, or treats a negative quantity as invalid, gets this wrong.',
        },
      ],
    },
    {
      title: 'Realized and unrealized',
      blocks: [
        {
          kind: 'text',
          body: 'P&L means profit and loss. It is realized on shares the fund has closed out, and unrealized on shares it still holds, valued at the current price.',
        },
        {
          kind: 'code',
          code: 'buy  100 @ $20\nsell  40 @ $25\nprice now  $24\n\nrealized    40 × (25 − 20) = $200\nunrealized  60 × (24 − 20) = $240',
        },
        {
          kind: 'quiz',
          prompt: 'The price then falls from $24 to $22, with no new trades. What changes?',
          options: ['Only realized P&L', 'Only unrealized P&L', 'Both'],
          answer: 1,
          why: 'Realized P&L changes when a trade closes shares. Unrealized becomes 60 × (22 − 20) = $120.',
        },
      ],
    },
    {
      title: 'Selling through zero',
      blocks: [
        {
          kind: 'text',
          body: 'One trade can close a long position and open a short one. Split it in two: close what the fund holds, then open the rest at the trade price.',
        },
        {
          kind: 'code',
          code: 'buy  100 @ $20\nsell 150 @ $25\n\nclose 100:  100 × (25 − 20) = $500 realized\nopen   50:  short 50 @ $25',
        },
        {
          kind: 'quiz',
          prompt: 'The price moves to $23. What is the unrealized P&L on the short 50?',
          options: ['+$100', '−$100', '+$150'],
          answer: 0,
          why: '−50 × (23 − 25) = +$100. Keeping the quantity signed lets one formula handle long and short.',
        },
      ],
    },
  ],
  sources: [
    {
      title: 'IRS Publication 550: gains, losses and short sales',
      url: 'https://www.irs.gov/publications/p550',
    },
  ],
};
