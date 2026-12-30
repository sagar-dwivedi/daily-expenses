import type { Lesson } from './types';

export const allocationAndSettlement: Lesson = {
  id: 'allocation-and-settlement',
  title: 'Allocation and settlement',
  outcome: 'Split a block trade across funds and date its settlement.',
  steps: [
    {
      title: 'One order, several funds',
      blocks: [
        {
          kind: 'text',
          body: 'A manager often trades one large block for several funds, then divides it. That division is the allocation. Clients must be treated fairly, but no single method is required. Pro rata, in proportion to what each fund wanted, is common.',
        },
        {
          kind: 'code',
          code: 'wanted 10,000, filled 7,000\n\nfund   wanted   gets\nA       5,000   3,500\nB       3,000   2,100\nC       2,000   1,400',
        },
        {
          kind: 'quiz',
          prompt:
            'Three funds want equal shares of a 1,000-share fill. Your code gives each 333. What about the last share?',
          options: [
            'Drop it',
            'Always give it to the first fund',
            'Give it out by a written rule that rotates',
          ],
          answer: 2,
          why: 'Allocations must add up to the fill exactly. Always favouring one fund is a small unfairness repeated on every trade.',
        },
      ],
    },
    {
      title: 'Agreeing, then paying',
      blocks: [
        {
          kind: 'text',
          body: 'A trade isn’t finished when it executes. The two sides must agree the details, and then cash and shares change hands.',
        },
        {
          kind: 'terms',
          items: [
            { term: 'Confirmation', detail: 'The broker states the trade details.' },
            { term: 'Affirmation', detail: 'The buy side, or its agent, agrees they are right.' },
            { term: 'Settlement', detail: 'Cash and shares actually move.' },
            { term: 'Fail', detail: 'A trade that isn’t delivered on time.' },
          ],
        },
        {
          kind: 'text',
          body: 'US stocks settle one business day after the trade, written T+1. The US depository’s cut-off for affirming is 9:00 p.m. Eastern on the trade date.',
        },
        {
          kind: 'quiz',
          prompt: 'A trade misses the 9:00 p.m. cut-off. What does your system record?',
          options: ['Not affirmed, still due to settle', 'Failed', 'Cancelled'],
          answer: 0,
          why: 'Missing the cut-off makes settlement harder, but the trade has not failed. Keep affirmation and settlement as separate states.',
        },
      ],
    },
    {
      title: 'Debug the settlement date',
      blocks: [
        { kind: 'code', code: 'settles = addDays(tradeDate, 1)' },
        {
          kind: 'text',
          body: 'A US stock trades on Thursday 31 December 2026. The New York Stock Exchange is closed on Friday 1 January.',
        },
        {
          kind: 'quiz',
          prompt: 'When does it settle?',
          options: ['Friday 1 January', 'Monday 4 January', 'Saturday 2 January'],
          answer: 1,
          why: 'T+1 counts business days, so it skips the holiday and the weekend. Holiday calendars differ by market and change, so load them as data.',
        },
      ],
    },
    {
      title: 'The rule itself will change',
      blocks: [
        {
          kind: 'terms',
          items: [
            { term: 'United States', detail: 'T+1 is in force.' },
            {
              term: 'European Union and UK',
              detail: 'Scheduled to move from T+2 to T+1 on 11 October 2027.',
            },
          ],
        },
        { kind: 'text', body: 'These are the positions as of 29 December 2026.' },
        {
          kind: 'quiz',
          prompt: 'How should your system store the settlement cycle?',
          options: [
            'One constant, changed on the day',
            'Per market, with the dates each rule applies',
            'Per broker',
          ],
          answer: 1,
          why: 'After the switch you will still process and correct trades made before it. Each must use the rule for its own trade date.',
        },
      ],
    },
  ],
  sources: [
    {
      title: 'DTCC: trade affirmation questions answered',
      url: 'https://www.dtcc.com/insights/2024/trade-affirmations-key-questions-answered-as-t1-approaches',
    },
    { title: 'FCA: about T+1 settlement', url: 'https://www.fca.org.uk/markets/about-t1-settlement' },
    {
      title: 'NYSE: 2027 trading calendar',
      url: 'https://www.nyse.com/publicdocs/nyse/ICE_NYSE_2027_Yearly_Trading_Calendar.pdf',
    },
    { title: 'SEC: adviser standard of conduct', url: 'https://www.sec.gov/rules/interp/2019/ia-5248.pdf' },
  ],
};
