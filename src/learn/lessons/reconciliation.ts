import type { Lesson } from './types';

export const reconciliation: Lesson = {
  id: 'reconciliation',
  title: 'Books and reconciliation',
  outcome: 'Explain why two records of the same position disagree.',
  steps: [
    {
      title: 'More than one set of books',
      blocks: [
        {
          kind: 'terms',
          items: [
            { term: 'Investment book (IBOR)', detail: 'The live view of positions, used to make trades.' },
            { term: 'Accounting book (ABOR)', detail: 'The controlled view behind the official NAV.' },
            { term: 'Custodian’s records', detail: 'What the bank holding the assets says it has.' },
          ],
        },
        {
          kind: 'text',
          body: 'The exact split varies by firm. They are allowed to differ during the day, but every difference needs an explanation.',
        },
        {
          kind: 'quiz',
          prompt: 'At 2 p.m. a PM wants to sell everything the fund holds. Which book should they use?',
          options: ['The live investment book', 'Last night’s accounting book', 'The custodian’s file'],
          answer: 0,
          why: 'It includes this morning’s trades. The others could be a day behind, and the PM would sell too much or too little.',
        },
      ],
    },
    {
      title: 'Explain this break',
      blocks: [
        { kind: 'text', body: 'Reconciliation compares two records. Each difference is called a break.' },
        {
          kind: 'code',
          code: 'your book    10,000\ncustodian     9,800\n\ntoday: bought 200\n       (settles tomorrow)',
        },
        {
          kind: 'quiz',
          prompt: 'What is the likely cause?',
          options: ['A lost trade', 'Timing', 'A wrong price'],
          answer: 1,
          why: 'Your book counts a trade when it is made. The custodian counts it when it settles. The break should clear tomorrow, and if it doesn’t, it needs a person.',
        },
      ],
    },
    {
      title: 'Clues in the numbers',
      blocks: [
        { kind: 'text', body: 'The common causes leave different traces:' },
        {
          kind: 'terms',
          items: [
            { term: 'Timing', detail: 'Matches a trade that hasn’t settled.' },
            { term: 'Missing fill', detail: 'Matches a fill in the broker’s file but not in yours.' },
            { term: 'Missed corporate action', detail: 'One side is a neat multiple of the other.' },
            { term: 'Wrong identifier', detail: 'Two breaks of the same size, in opposite directions.' },
          ],
        },
        { kind: 'code', code: 'your book     5,000\ncustodian    10,000\nno unsettled trades' },
        {
          kind: 'quiz',
          prompt: 'What do you check first?',
          options: ['The settlement calendar', 'The exchange rate', 'Whether the stock split 2-for-1'],
          answer: 2,
          why: 'Exactly double, with no trades to explain it, points to a split you didn’t process.',
        },
      ],
    },
    {
      title: 'Match at the right level',
      blocks: [
        {
          kind: 'code',
          code: '          yours   custodian\nfund A    1,100       1,000\nfund B      900       1,000\ntotal     2,000       2,000',
        },
        {
          kind: 'quiz',
          prompt: 'Your job compares totals per stock, and reports no breaks. Is that right?',
          options: [
            'No, both funds are wrong',
            'Yes, the totals match',
            'Yes, if both funds have the same PM',
          ],
          answer: 0,
          why: 'A trade was probably booked to the wrong fund. The two have different clients, so compare by account and security, never only by total.',
        },
        {
          kind: 'text',
          body: 'Treat a break as a record with a cause, an owner and an age. An old, unexplained break matters more than a large new one that settles tomorrow.',
        },
      ],
    },
  ],
  sources: [
    {
      title: 'NeoXam: investment and accounting books (a vendor’s page)',
      url: 'https://www.neoxam.com/datahub/ibor-vs-abor-vs-pbor-data-integration/',
    },
  ],
};
