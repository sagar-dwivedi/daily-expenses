import type { Lesson } from './types';

export const capstone: Lesson = {
  id: 'capstone',
  title: 'Capstone: a mini portfolio system',
  outcome: 'Trace one idea from research to a reconciled NAV.',
  steps: [
    {
      title: 'Size the idea',
      blocks: [
        {
          kind: 'text',
          body: 'Follow one trade through everything you’ve learned. Your fund has $1,000,000, all in cash. The analyst likes Acme at $30, with a bear case of $20. The loss budget is 1% of the fund.',
        },
        {
          kind: 'quiz',
          prompt: 'How many shares do you buy?',
          options: ['333', '1,000', '3,333'],
          answer: 1,
          why: 'The bear case is a 33.3% fall, so the position is 1% ÷ 33.3% = 3% of the fund. That is $30,000, or 1,000 shares.',
        },
      ],
    },
    {
      title: 'Handle the fills',
      blocks: [
        { kind: 'text', body: 'On Thursday 31 December 2026, the broker sends three messages:' },
        {
          kind: 'code',
          code: 'id e1   buy 600 @ $30.00\nid e1   buy 600 @ $30.00\nid e2   buy 400 @ $30.10',
        },
        {
          kind: 'quiz',
          prompt: 'What does the fund own, and what did it cost?',
          options: ['1,600 shares, $48,040', '1,000 shares, $30,000', '1,000 shares, $30,040'],
          answer: 2,
          why: 'The second e1 is a repeat. 600 × 30.00 + 400 × 30.10 = 18,000 + 12,040 = $30,040.',
        },
      ],
    },
    {
      title: 'Calculate NAV',
      blocks: [
        {
          kind: 'text',
          body: 'Acme closes at $31. The trade hasn’t settled, so the cash hasn’t left yet. Ignore fees.',
        },
        {
          kind: 'code',
          code: 'cash              1,000,000\nAcme 1,000 × 31      31,000\nowed to broker            ?',
        },
        {
          kind: 'quiz',
          prompt: 'What is the NAV?',
          options: ['$1,000,960', '$1,031,000', '$1,000,000'],
          answer: 0,
          why: 'The fund owes $30,040, so NAV is 1,000,000 + 31,000 − 30,040. Forgetting the unpaid trade would overstate the fund by about 3%.',
        },
      ],
    },
    {
      title: 'Reconcile',
      blocks: [
        { kind: 'code', code: 'that evening\n\nyour book    1,000 Acme\ncustodian        0 Acme' },
        {
          kind: 'quiz',
          prompt: 'Is something wrong, and when should this match?',
          options: [
            'Yes, call the broker now',
            'No, it should match on Friday 1 January',
            'No, it should match on Monday 4 January',
          ],
          answer: 2,
          why: 'The custodian counts settled shares. T+1 skips the New Year holiday and the weekend. Record the break as timing, with 4 January as the date to check it.',
        },
      ],
    },
    {
      title: 'Build it',
      blocks: [
        {
          kind: 'text',
          body: 'To make this stick, write it on your computer in any language. Small functions are enough:',
        },
        {
          kind: 'terms',
          items: [
            { term: 'onReport(order, message)', detail: 'Repeats and busts leave the right total.' },
            { term: 'applyFill(position, fill)', detail: 'Handles selling through zero.' },
            { term: 'settlementDate(date, holidays)', detail: 'Skips weekends and holidays.' },
            { term: 'nav(holdings, cash, owed)', detail: 'Doesn’t move when you buy at the market price.' },
            { term: 'reconcile(ours, theirs)', detail: 'Compares by account and security.' },
          ],
        },
        {
          kind: 'quiz',
          prompt:
            'You replay the whole day’s messages through your system a second time. What should change?',
          options: ['The position doubles', 'Nothing', 'Only the cash'],
          answer: 1,
          why: 'If replaying changes nothing, duplicates and restarts are safe. It is one of the most useful tests you can write for a system like this.',
        },
      ],
    },
  ],
  sources: [
    { title: 'FCA: about T+1 settlement', url: 'https://www.fca.org.uk/markets/about-t1-settlement' },
    {
      title: 'NYSE: 2027 trading calendar',
      url: 'https://www.nyse.com/publicdocs/nyse/ICE_NYSE_2027_Yearly_Trading_Calendar.pdf',
    },
  ],
};
