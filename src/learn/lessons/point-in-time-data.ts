import type { Lesson } from './types';

export const pointInTimeData: Lesson = {
  id: 'point-in-time-data',
  title: 'Point-in-time data',
  outcome: 'Query only what was known on a given date.',
  steps: [
    {
      title: 'Numbers get rewritten',
      blocks: [
        {
          kind: 'text',
          body: 'Companies sometimes correct results they already published. This is called a restatement.',
        },
        {
          kind: 'code',
          code: 'revenue for 2025\n\n10 Feb 2026   reported as 1,000\n 4 Aug 2026   restated to 940',
        },
        {
          kind: 'quiz',
          prompt: 'You test how a strategy would have traded on 1 March 2026. Which revenue should it see?',
          options: ['940, the correct figure', '1,000', 'The average, 970'],
          answer: 1,
          why: 'Nobody knew about 940 in March. Using it lets the test see the future, which is called look-ahead bias.',
        },
      ],
    },
    {
      title: 'Two kinds of time',
      blocks: [
        {
          kind: 'terms',
          items: [
            { term: 'Valid time', detail: 'The period the fact is about. Here, the year 2025.' },
            { term: 'Record time', detail: 'When your system knew it. Here, from 10 February.' },
          ],
        },
        {
          kind: 'text',
          body: 'Storing both is called bitemporal data. Each version keeps the dates it was believed:',
        },
        {
          kind: 'code',
          code: 'period  value  known_from  known_to\n2025    1000   2026-02-10  2026-08-04\n2025     940   2026-08-04  9999-12-31\n\nWHERE period = 2025\n  AND known_from <= :as_of\n  AND :as_of < known_to',
        },
        {
          kind: 'quiz',
          prompt: 'What does the query return as of 15 January 2026?',
          options: ['1000', '940', 'No rows'],
          answer: 2,
          why: 'The year had ended, but nothing had been published. No rows is the right answer, and your code must handle it instead of falling back to the latest value.',
        },
      ],
    },
    {
      title: 'Never overwrite',
      blocks: [
        { kind: 'code', code: 'UPDATE revenue\nSET value = 940\nWHERE period = 2025' },
        {
          kind: 'quiz',
          prompt: 'This runs when the restatement arrives. What is lost?',
          options: ['What you believed before August', 'The current value', 'Nothing important'],
          answer: 0,
          why: 'You can no longer explain a decision made in March, or test it fairly. Close the old row by setting known_to, then insert a new one.',
        },
        {
          kind: 'text',
          body: 'The same idea covers analyst estimates, index membership and the ticker table from lesson 3.',
        },
      ],
    },
    {
      title: 'How backtests fool you',
      blocks: [
        {
          kind: 'text',
          body: 'A backtest runs a strategy on past data. Three mistakes make weak ideas look good:',
        },
        {
          kind: 'terms',
          items: [
            { term: 'Look-ahead', detail: 'Using information nobody had yet.' },
            { term: 'Survivorship', detail: 'Testing only companies that still exist.' },
            {
              term: 'Overfitting',
              detail:
                'Trying many versions and keeping the best. One study found that with five years of data, about 45 independent tries are enough to make a worthless strategy look good.',
            },
          ],
        },
        {
          kind: 'quiz',
          prompt:
            'You test 20 years of trading using today’s members of a stock index. Which mistake is this?',
          options: ['Overfitting', 'Survivorship', 'None, the index is public'],
          answer: 1,
          why: 'Today’s members are the winners that grew or lasted. Use the members as of each date. This is look-ahead too, since nobody knew the future list.',
        },
      ],
    },
  ],
  sources: [
    {
      title: 'Martin Fowler: bitemporal history',
      url: 'https://martinfowler.com/articles/bitemporal-history.html',
    },
    {
      title: 'Bailey and others: backtest overfitting',
      url: 'https://www.davidhbailey.com/dhbpapers/backtest-pseudo.pdf',
    },
  ],
};
