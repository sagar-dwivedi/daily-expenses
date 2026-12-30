import type { Lesson } from './types';

export const firmsAndFees: Lesson = {
  id: 'firms-and-fees',
  title: 'Firms, roles and fees',
  outcome: 'Know who does what in a fund, and how it gets paid.',
  steps: [
    {
      title: 'What the buy side is',
      blocks: [
        {
          kind: 'text',
          body: 'The buy side invests money, its own or its clients’. The sell side, mostly banks and brokers, sells it trade execution, financing and research. Two kinds of buy-side firm matter most here.',
        },
        {
          kind: 'terms',
          items: [
            {
              term: 'Asset manager',
              detail:
                'Runs money for institutions and the public, often through mutual funds and ETFs. Usually measured against a benchmark, such as a stock index.',
            },
            {
              term: 'Hedge fund',
              detail:
                'A private fund open mainly to institutions and wealthy investors. It can often lock up their money for a year or more.',
            },
          ],
        },
        {
          kind: 'quiz',
          prompt: 'A hedge fund sells shares through a bank’s trading desk. Which one is the buy side?',
          options: ['The hedge fund', 'The bank', 'Whoever buys the shares'],
          answer: 0,
          why: 'The label describes the firm’s role, not the direction of the trade. The fund invests money, so it is buy side even when it sells.',
        },
      ],
    },
    {
      title: 'Who uses your system',
      blocks: [
        {
          kind: 'text',
          body: 'Titles differ between firms, and small firms merge these roles. What matters to an engineer is what each person needs, and what a wrong number does to them.',
        },
        {
          kind: 'terms',
          items: [
            {
              term: 'Analyst',
              detail: 'Researches companies and pitches ideas. Bad data means recommending on stale figures.',
            },
            {
              term: 'Portfolio manager (PM)',
              detail:
                'Decides what to own and how much. Bad data means sizing a trade against the wrong position.',
            },
            {
              term: 'Trader',
              detail: 'Chooses how and when to trade. A missing fill means buying too much or too little.',
            },
            {
              term: 'Risk manager',
              detail:
                'Measures exposure independently of the PM. A dropped position means a missed limit breach.',
            },
            {
              term: 'Operations',
              detail: 'Books, settles and reconciles trades. Bad data means failed settlements.',
            },
            {
              term: 'Compliance',
              detail:
                'Enforces the law and the client’s rules. A missing check means a breach nobody stopped.',
            },
          ],
        },
        {
          kind: 'quiz',
          prompt: 'One fill never reaches your position table. Who is affected?',
          options: ['Only the trader', 'Only operations', 'Everyone who reads positions'],
          answer: 2,
          why: 'The PM sizes from the wrong position, risk measures the wrong exposure and operations finds a mismatch. Positions feed almost everything.',
        },
      ],
    },
    {
      title: 'Where the profit should come from',
      blocks: [
        {
          kind: 'text',
          body: 'Long means the fund profits if the price rises. Short means it sold borrowed shares, and profits if the price falls. A strategy names the kind of bet:',
        },
        {
          kind: 'terms',
          items: [
            { term: 'Equity hedge', detail: 'Long some stocks and short others.' },
            { term: 'Event-driven', detail: 'Trades companies involved in deals, such as mergers.' },
            { term: 'Macro', detail: 'Trades on movements in the wider economy.' },
            { term: 'Relative value', detail: 'Trades price gaps between related securities.' },
          ],
        },
        {
          kind: 'code',
          code: 'cash offer      $50\nprice today     $48\nif deal breaks  $35\n\ndeal closes:  50 − 48 = +$2\ndeal breaks:  35 − 48 = −$13',
        },
        {
          kind: 'quiz',
          prompt: 'How likely must this deal be to close for buying at $48 to break even?',
          options: ['About 50%', 'About 67%', 'About 87%'],
          answer: 2,
          why: 'Risking $13 to make $2 breaks even at 13 ÷ 15, about 87%, ignoring the time value of money. A small, likely gain can hide a large, rare loss.',
        },
      ],
    },
    {
      title: 'How the firm gets paid',
      blocks: [
        {
          kind: 'terms',
          items: [
            {
              term: 'Management fee',
              detail:
                'A percentage of assets, paid win or lose. The SEC describes 1% to 2% as typical for hedge funds.',
            },
            {
              term: 'Performance fee',
              detail: 'A share of profits. The SEC describes 15% to 20% as typical for hedge funds.',
            },
            {
              term: 'High-water mark',
              detail: 'The value an account must get back above before performance fees resume.',
            },
          ],
        },
        {
          kind: 'text',
          body: 'Take $100M with a 2% management fee on the starting value, and 20% of gains above the mark, charged yearly:',
        },
        {
          kind: 'code',
          code: 'start            $100.00M\n+20% return      $120.00M\n− 2% management    $2.00M\n                 $118.00M\n− 20% × 18.00      $3.60M\nend, new mark    $114.40M',
        },
        {
          kind: 'quiz',
          prompt: 'In year 2 the account loses 10%. Which fees are charged?',
          options: ['Neither', 'Management only', 'Performance only', 'Both'],
          answer: 1,
          why: 'The management fee is 2% of $114.40M, about $2.29M, even in a losing year. There is no gain, so there is no performance fee.',
        },
      ],
    },
    {
      title: 'Debug the fee run',
      blocks: [
        {
          kind: 'text',
          body: 'Year 2 ends at $100.67M. In year 3 the account gains 20%, reaching $118.79M after the management fee. This code runs at the start of each year:',
        },
        {
          kind: 'code',
          code: 'account.mark = account.value\n\n// later, at year end\ngain = max(0, valueAfterMgmt − account.mark)\nperfFee = gain × 0.20',
        },
        {
          kind: 'quiz',
          prompt: 'The client is charged $3.62M instead of $0.88M. What is the bug?',
          options: ['The fee rate is wrong', 'The mark is reset each year', 'max(0, …) hides a loss'],
          answer: 1,
          why: 'The mark should still be $114.40M, so the fee is 20% × 4.39 = $0.88M. Resetting it charges the client for winning back an earlier loss. Test that the mark never falls because of a loss.',
        },
        {
          kind: 'text',
          body: 'Real accounts are harder. Each investor has their own mark, set by when they joined, and withdrawals scale it down.',
        },
      ],
    },
  ],
  sources: [
    {
      title: 'SEC Investor.gov: hedge funds',
      url: 'https://www.investor.gov/introduction-investing/investing-basics/investment-products/private-investment-funds/hedge-funds',
    },
    { title: 'HFR: hedge fund strategy definitions', url: 'https://www.hfr.com/?p=9425' },
  ],
};
