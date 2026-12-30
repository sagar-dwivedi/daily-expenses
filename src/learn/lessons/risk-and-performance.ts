import type { Lesson } from './types';

export const riskAndPerformance: Lesson = {
  id: 'risk-and-performance',
  title: 'Risk, performance and attribution',
  outcome: 'Say what a risk number shows, and what it can’t.',
  steps: [
    {
      title: 'What moves together',
      blocks: [
        {
          kind: 'terms',
          items: [
            { term: 'Volatility', detail: 'How widely returns spread around their average.' },
            { term: 'Correlation', detail: 'From −1 to 1. Whether two holdings move together.' },
          ],
        },
        {
          kind: 'text',
          body: 'Put half the money in a stock with 30% volatility and half in one with 20%. The result depends on correlation:',
        },
        {
          kind: 'code',
          code: 'correlation    portfolio volatility\n    1                25%\n    0                18%\n   −1                 5%',
        },
        {
          kind: 'quiz',
          prompt: 'Your report averages the volatility of each holding. What is wrong with that?',
          options: ['It is too low', 'Nothing', 'It ignores diversification, so it is usually too high'],
          answer: 2,
          why: 'The average, 25%, is only right when everything moves together. Portfolio risk can’t be added up holding by holding.',
        },
      ],
    },
    {
      title: 'Value at risk',
      blocks: [
        {
          kind: 'text',
          body: 'Value at risk, or VaR, is a loss you expect to exceed only rarely. Take a $10M portfolio with 1.2% daily volatility, assuming returns follow a bell curve:',
        },
        {
          kind: 'code',
          code: '99% one-day VaR    $279,000\naverage loss on\n  days beyond it   $320,000',
        },
        {
          kind: 'quiz',
          prompt: 'What does the $279,000 tell you?',
          options: [
            'The most the fund can lose in a day',
            'On about 1 day in 100, the loss should be larger',
            'The expected loss tomorrow',
          ],
          answer: 1,
          why: 'VaR says how often, not how bad. Real markets have more extreme days than a bell curve, so firms also test specific disasters, called stress tests.',
        },
      ],
    },
    {
      title: 'Skill or luck?',
      blocks: [
        {
          kind: 'terms',
          items: [
            { term: 'Sharpe ratio', detail: 'Return above a safe rate, divided by volatility.' },
            { term: 'Drawdown', detail: 'The fall from the highest point so far.' },
          ],
        },
        {
          kind: 'code',
          code: '12 monthly returns (%)\n4 −3 2 5 −6 1 3 −2 4 0 −1 5\n\nSharpe, yearly     0.69\nstandard error    ~1.0\nworst drawdown    −6.0%',
        },
        {
          kind: 'quiz',
          prompt:
            'The standard error is the uncertainty in the estimate. What do these 12 months prove about skill?',
          options: ['Very little', 'The manager is skilled', 'The manager is unskilled'],
          answer: 0,
          why: 'An estimate of 0.69, give or take 1.0, could easily be zero. Show the number of months beside any Sharpe ratio.',
        },
      ],
    },
    {
      title: 'Where the return came from',
      blocks: [
        {
          kind: 'text',
          body: 'Attribution explains the gap between a fund and its benchmark. This fund holds two sectors:',
        },
        {
          kind: 'code',
          code: '            weight       return\n          fund  index  fund  index\ntech       60%    50%   12%    10%\nenergy     40%    50%    3%     4%\n\nfund 8.4% − index 7.0% = 1.4%\n\nallocation    0.6%\nselection     0.5%\ninteraction   0.3%',
        },
        {
          kind: 'terms',
          items: [
            { term: 'Allocation', detail: 'From holding more or less of a sector than the index.' },
            { term: 'Selection', detail: 'From picking better stocks inside each sector.' },
            { term: 'Interaction', detail: 'From both together.' },
          ],
        },
        {
          kind: 'quiz',
          prompt:
            'After a code change the three parts add up to 1.2%, but the gap is still 1.4%. What do you do?',
          options: ['Label 0.2% as “other”', 'Scale the parts up', 'Find the bug'],
          answer: 2,
          why: 'For a single period the parts must add up exactly. A gap usually means a missing holding, or weights and returns from different dates.',
        },
      ],
    },
  ],
  sources: [
    {
      title: 'CFA Institute: measuring and managing market risk',
      url: 'https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/measuring-managing-market-risk',
    },
    { title: 'William Sharpe: the Sharpe ratio', url: 'https://web.stanford.edu/~wfsharpe/art/sr/sr.htm' },
    {
      title: 'Morningstar: performance attribution method',
      url: 'https://morningstardirect.morningstar.com/clientcomm/Morningstar-Equity-Performance-Attribution-Methodology.pdf',
    },
  ],
};
