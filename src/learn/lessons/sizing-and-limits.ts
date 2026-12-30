import type { Lesson } from './types';

export const sizingAndLimits: Lesson = {
  id: 'sizing-and-limits',
  title: 'Sizing, exposure and limits',
  outcome: 'Turn a view into an order that passes its checks.',
  steps: [
    {
      title: 'From opinion to numbers',
      blocks: [
        {
          kind: 'text',
          body: 'An analyst rarely gives one price target. A common format is three scenarios, each with a probability. For Acme, at $30 today:',
        },
        {
          kind: 'code',
          code: 'bull   $45 × 25% = 11.25\nbase   $36 × 50% = 18.00\nbear   $20 × 25% =  5.00\n\nexpected price   $34.25  (+14.2%)',
        },
        {
          kind: 'quiz',
          prompt: 'An analyst enters 30%, 50% and 30%. What should the system do?',
          options: ['Refuse to save it', 'Save it as entered', 'Quietly scale it to 100%'],
          answer: 0,
          why: 'Probabilities must add up to 100%. Scaling them silently changes the analyst’s opinion without telling them.',
        },
      ],
    },
    {
      title: 'How much to buy',
      blocks: [
        {
          kind: 'text',
          body: 'One common approach is a loss budget: decide how much of the fund you can afford to lose if the bear case happens, then work backwards. This is a convention, and firms differ.',
        },
        {
          kind: 'code',
          code: 'loss budget   1% of the fund\nbear case     $30 → $20 = −33.3%\n\nposition = 1% ÷ 33.3% = 3% of the fund',
        },
        {
          kind: 'quiz',
          prompt: 'New research raises the bear case to $24. What is the largest position now?',
          options: ['3%', '4%', '5%'],
          answer: 2,
          why: '$30 to $24 is a 20% fall, and 1% ÷ 20% = 5%. The size depends heavily on a guess, which is why other limits sit on top.',
        },
      ],
    },
    {
      title: 'Gross, net and beta',
      blocks: [
        {
          kind: 'terms',
          items: [
            { term: 'Gross exposure', detail: 'Longs plus shorts. How big the bets are.' },
            { term: 'Net exposure', detail: 'Longs minus shorts. Which way they lean.' },
            { term: 'Beta', detail: 'How much a holding tends to move when the market moves 1%.' },
          ],
        },
        {
          kind: 'code',
          code: 'fund value 100\nlongs  150, beta 1.3\nshorts 100, beta 0.9\n\ngross     150 + 100 = 250%\nnet       150 − 100 =  50%\nbeta net  195 −  90 = 105%',
        },
        {
          kind: 'quiz',
          prompt: 'The market falls 20%. Roughly what does the fund lose, if the betas hold?',
          options: ['10%', '21%', '50%'],
          answer: 1,
          why: '105% × 20% = 21%. The 50% net figure suggested only 10%, because it ignored that the longs move more than the shorts.',
        },
      ],
    },
    {
      title: 'Check before you trade',
      blocks: [
        { kind: 'text', body: 'The fund may hold at most 5% in one company. It is worth $100M.' },
        {
          kind: 'code',
          code: 'already held     $3.0M\nopen orders      $1.5M\nthis new order   $0.6M\n\ncheck: (held + new) ÷ fund ≤ 5%',
        },
        {
          kind: 'quiz',
          prompt: 'What does this check do with the new order?',
          options: ['Passes it, wrongly', 'Blocks it, correctly', 'Passes it, correctly'],
          answer: 0,
          why: 'It sees 3.6%. With the open orders the fund would reach 5.1%, over the limit. Always count orders that are still working.',
        },
        {
          kind: 'text',
          body: 'If a price is missing or old, block the order and say why. A check that passes when it can’t calculate isn’t a check.',
        },
      ],
    },
  ],
  sources: [
    {
      title: 'CFA Institute: measuring and managing market risk',
      url: 'https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/measuring-managing-market-risk',
    },
  ],
};
