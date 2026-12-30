import type { Lesson } from './types';

export const navAndReturns: Lesson = {
  id: 'nav-and-returns',
  title: 'NAV and returns',
  outcome: 'Calculate what a fund is worth and how it performed.',
  steps: [
    {
      title: 'What a fund is worth',
      blocks: [
        {
          kind: 'text',
          body: 'Net asset value, or NAV, is what the fund owns minus what it owes. Divide by the fund’s shares to get the price of one share.',
        },
        {
          kind: 'code',
          code: 'holdings         105,000,000\ncash               2,000,000\nowed to fund         650,000\nfund owes         −1,200,000\nunpaid fees          −41,096\nNAV              106,408,904\n\n÷ 4,000,000 shares = $26.60',
        },
        {
          kind: 'quiz',
          prompt:
            'The fund spends $1M of cash on shares at the current market price. Ignoring fees, what happens to NAV?',
          options: ['It rises by $1M', 'It falls by $1M', 'It doesn’t change'],
          answer: 2,
          why: 'Cash falls by $1M and holdings rise by $1M. That makes a good automated test: buying at the current price must never move NAV.',
        },
      ],
    },
    {
      title: 'Clients trade at this number',
      blocks: [
        {
          kind: 'text',
          body: 'Investors in a US mutual fund buy and sell at NAV. The law requires the next NAV calculated after their order arrives, not the last one published.',
        },
        {
          kind: 'code',
          code: 'yesterday’s NAV   $26.60\norder arrives     11:00\ntoday’s NAV       $27.10  (after close)',
        },
        {
          kind: 'quiz',
          prompt: 'What price does this order get?',
          options: ['$26.60', '$27.10', 'The average of both'],
          answer: 1,
          why: 'If clients could buy at yesterday’s price after good news, they would profit at the expense of everyone already in the fund.',
        },
      ],
    },
    {
      title: 'Daily P&L',
      blocks: [
        {
          kind: 'text',
          body: 'Holdings can grow because prices rose or because the PM bought more. Only the first is profit.',
        },
        {
          kind: 'code',
          code: 'start  1,000 shares, close $20.00\nbuy      500 at $21.00\nsell     200 at $21.50\nend    1,300 shares, close $22.00\ncosts  $10\n\nvalue change  28,600 − 20,000 = 8,600\nnet spent     10,500 −  4,300 = 6,200',
        },
        {
          kind: 'quiz',
          prompt: 'What was the profit for the day?',
          options: ['$2,390', '$8,600', '$8,590'],
          answer: 0,
          why: '8,600 − 6,200 − 10 = $2,390. Forgetting to remove the money put in is the classic bug, and it looks like a very good day.',
        },
      ],
    },
    {
      title: 'Two honest returns',
      blocks: [
        {
          kind: 'text',
          body: 'A client invests $100, and it gains 20%. They add $100, and it then loses 10%.',
        },
        { kind: 'code', code: '100 → 120\n120 + 100 = 220\n220 → 198' },
        {
          kind: 'terms',
          items: [
            {
              term: 'Time-weighted: +8%',
              detail: '1.20 × 0.90 = 1.08. Ignores when money came in, so it judges the manager.',
            },
            {
              term: 'Money-weighted: about −0.67% a year',
              detail: 'Counts when money came in, so it shows the client’s own experience.',
            },
          ],
        },
        {
          kind: 'quiz',
          prompt: 'The client paid in $200 and has $198, but the report says +8%. Is it wrong?',
          options: [
            'Yes, a loss can’t show as a gain',
            'No, it measures the manager, not the client’s money',
            'Yes, it should say −1%',
          ],
          answer: 1,
          why: 'Most of the client’s money arrived just before the loss, which wasn’t the manager’s choice. Always label which return you show.',
        },
      ],
    },
  ],
  sources: [
    { title: 'Rule 22c-1: pricing of fund shares', url: 'https://www.law.cornell.edu/cfr/text/17/270.22c-1' },
    {
      title: 'GIPS standards for firms, 2020',
      url: 'https://www.gipsstandards.org/wp-content/uploads/2021/03/2020_gips_standards_firms.pdf',
    },
  ],
};
