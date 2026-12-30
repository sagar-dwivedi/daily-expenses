import type { Lesson } from './types';

export const corporateActionsAndFx: Lesson = {
  id: 'corporate-actions-and-fx',
  title: 'Corporate actions and FX',
  outcome: 'Apply splits, dividends and currency moves without creating fake P&L.',
  steps: [
    {
      title: 'Stock splits',
      blocks: [
        {
          kind: 'text',
          body: 'A corporate action is an event started by the company that changes what holders own. In a 2-for-1 split, each share becomes two, each worth about half as much.',
        },
        {
          kind: 'code',
          code: 'before   100 shares, cost $90 = $9,000\nafter    200 shares, cost $45 = $9,000',
        },
        {
          kind: 'quiz',
          prompt:
            'The stock closes at $90, splits 2-for-1, and closes at $46 the next day. Your system missed the split. What does it report?',
          options: ['A 49% loss', 'A 2% gain', 'No change'],
          answer: 0,
          why: 'It compares $46 with $90. The true move is $45 to $46, a gain of about 2%. A sudden drop near one half is a good alert for a missed split.',
        },
      ],
    },
    {
      title: 'Dividends',
      blocks: [
        {
          kind: 'terms',
          items: [
            { term: 'Ex-date', detail: 'The first day a buyer no longer gets the dividend.' },
            { term: 'Pay date', detail: 'The day the cash arrives.' },
          ],
        },
        {
          kind: 'text',
          body: 'The price tends to drop by about the dividend on the ex-date. So the fund books the money then, as a receivable: cash it is owed but doesn’t have yet.',
        },
        {
          kind: 'code',
          code: '200 shares × $0.50 = $100\n\nex-date   receivable +$100\npay date  receivable −$100, cash +$100',
        },
        {
          kind: 'quiz',
          prompt: 'A fund is short 200 shares over the ex-date. What happens?',
          options: ['It receives $100', 'Nothing', 'It owes $100'],
          answer: 2,
          why: 'The lender of the shares is still due the dividend, and the short seller has to pay it. With signed quantities, −200 × $0.50 gives this for free.',
        },
      ],
    },
    {
      title: 'Order matters',
      blocks: [
        {
          kind: 'text',
          body: 'Trades get booked late. If you apply events as they arrive, instead of by when they happened, the position goes wrong.',
        },
        {
          kind: 'code',
          code: '1 June   fund buys 100 shares\n3 June   2-for-1 split\n5 June   the 1 June trade is finally booked',
        },
        {
          kind: 'quiz',
          prompt: 'By how much should the position rise when the late trade is booked?',
          options: ['100 shares', '200 shares', '50 shares'],
          answer: 1,
          why: 'The fund held 100 shares when the split happened, so they became 200. Keep trades and corporate actions as events, sort them by when they took effect and rebuild the position.',
        },
      ],
    },
    {
      title: 'Price or currency?',
      blocks: [
        {
          kind: 'text',
          body: 'A US fund buys 100 shares of a European stock. The PM wants to know how much came from the stock and how much from the euro.',
        },
        {
          kind: 'code',
          code: 'bought  €50, €1 = $1.10  → $5,500\nnow     €55, €1 = $1.05  → $5,775\n\nprice     100 × 5 × 1.10    = +$550\ncurrency  5,500 × −0.05     = −$275\ntotal                       = +$275',
        },
        {
          kind: 'text',
          body: 'This is one common way to split it. Others divide the overlap differently but reach the same total, so write down which one you use.',
        },
        {
          kind: 'quiz',
          prompt: 'Two systems both show +$275, but one shows a price gain of $525. What is most likely?',
          options: [
            'One has a wrong exchange rate',
            'One missed a trade',
            'They split price and currency differently',
          ],
          answer: 2,
          why: 'Using today’s rate gives 100 × 5 × 1.05 = $525 for price and −$250 for currency. Same total, different convention.',
        },
      ],
    },
  ],
  sources: [
    { title: 'SEC: short selling and Regulation SHO', url: 'https://www.sec.gov/investor/pubs/regsho.htm' },
    { title: 'Yahoo: how adjusted prices work', url: 'https://help.yahoo.com/kb/SLN28256.html' },
  ],
};
