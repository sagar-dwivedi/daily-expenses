import type { Lesson } from './types';

export const statementsAndValuation: Lesson = {
  id: 'statements-and-valuation',
  title: 'Statements and valuation',
  outcome: 'Read a discounted cash flow model critically.',
  steps: [
    {
      title: 'Three statements',
      blocks: [
        { kind: 'text', body: 'Analysts start from three reports that every listed company publishes:' },
        {
          kind: 'terms',
          items: [
            { term: 'Income statement', detail: 'Sales and profit over a period.' },
            { term: 'Balance sheet', detail: 'What the company owns and owes on one date.' },
            { term: 'Cash flow statement', detail: 'Cash in and out over a period.' },
          ],
        },
        {
          kind: 'quiz',
          prompt: 'You add up four quarters to get a full year. For which figure is that wrong?',
          options: ['Revenue', 'Cash spent on equipment', 'Debt'],
          answer: 2,
          why: 'Debt is a balance on one date, so the year-end figure is the last quarter’s. Revenue and spending happen over a period, so they add up. Store which kind each figure is.',
        },
      ],
    },
    {
      title: 'Quick comparisons',
      blocks: [
        {
          kind: 'text',
          body: 'A multiple compares price with something the company earns. Acme is a made-up company with 50 million shares at $30:',
        },
        {
          kind: 'code',
          code: '($ millions)\nvalue of shares     1,500.0\nnet income             97.5\nP/E = 1,500 ÷ 97.5  =  15.4\n\n+ debt                300.0\n− cash               −107.5\nenterprise value    1,692.5',
        },
        {
          kind: 'text',
          body: 'P/E is price to earnings. Enterprise value is the cost of the whole business, including its debt. A low multiple isn’t proof of a bargain: slow growth or high risk also lowers it.',
        },
        {
          kind: 'quiz',
          prompt:
            'A company made a loss, so its P/E works out as −12. What should your screen for “P/E below 15” do?',
          options: ['Exclude it, the ratio has no meaning', 'Include it, −12 is below 15', 'Use +12 instead'],
          answer: 0,
          why: 'A negative P/E isn’t a cheap P/E. Store it as missing with a reason, or loss-making companies will flood every list of cheap stocks.',
        },
      ],
    },
    {
      title: 'Discounted cash flow',
      blocks: [
        {
          kind: 'text',
          body: 'A discounted cash flow model, or DCF, says a company is worth its future cash, converted into today’s money. The discount rate is the return investors require. Money further away counts for less.',
        },
        {
          kind: 'text',
          body: 'Nobody can forecast forever, so after about five years one number, the terminal value, covers everything later.',
        },
        {
          kind: 'code',
          code: 'Acme: value per share\n\n            long-run growth\ndiscount    2%      3%      4%\n  8%      34.55   38.48   44.30\n  9%      28.39   30.77   34.03\n 10%      23.80   25.28   27.21',
        },
        {
          kind: 'quiz',
          prompt:
            'The stock is at $30 and the model says $30.77. How sure should the analyst be that it is cheap?',
          options: ['Sure, the model is precise', 'Not very', 'Sure, if growth is 3%'],
          answer: 1,
          why: 'Moving one input by a single point swings the answer from about $25 to $38. In this model 85% of the value sits in the terminal value, so show a range, not one number.',
        },
      ],
    },
    {
      title: 'Debug the model',
      blocks: [
        {
          kind: 'code',
          code: 'pv = 0\nfor t in 1..5:\n  pv += cash[t] / (1 + rate)^t\n\nterminal = cash[6] / (rate − growth)\nvalue = pv + terminal',
        },
        {
          kind: 'quiz',
          prompt: 'This gives $46.66 a share for Acme instead of $30.77. What is wrong?',
          options: [
            'The loop should start at 0',
            'Growth should be added to the rate',
            'The terminal value isn’t discounted',
          ],
          answer: 2,
          why: 'It is a value five years from now, so divide it by (1 + rate)^5. The wrong answer looks believable, so keep a worked example as a test.',
        },
        {
          kind: 'text',
          body: 'Also reject inputs where growth is equal to or above the rate. The formula then divides by zero, or returns a negative value.',
        },
      ],
    },
  ],
  sources: [
    {
      title: 'Damodaran: discounted cash flow valuation',
      url: 'https://pages.stern.nyu.edu/adamodar/pdfiles/eqnotes/dcfallA.pdf',
    },
    {
      title: 'Damodaran: multiples and pricing',
      url: 'https://people.stern.nyu.edu/adamodar/pdfiles/eqnotes/Pricing.pdf',
    },
    {
      title: 'SEC: beginner’s guide to financial statements',
      url: 'https://www.sec.gov/about/reports-publications/investorpubsbegfinstmtguide',
    },
  ],
};
