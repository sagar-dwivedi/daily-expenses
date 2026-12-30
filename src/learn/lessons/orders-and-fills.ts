import type { Lesson } from './types';

export const ordersAndFills: Lesson = {
  id: 'orders-and-fills',
  title: 'Orders and fills',
  outcome: 'Handle duplicate, late and corrected messages.',
  steps: [
    {
      title: 'From decision to fill',
      blocks: [
        {
          kind: 'text',
          body: 'A PM decides to buy. That becomes an order, which the trader sends to a broker. The broker rarely buys everything at once, so the order comes back as several smaller executions, called fills.',
        },
        {
          kind: 'terms',
          items: [
            { term: 'Market order', detail: 'Trade promptly at whatever price is available.' },
            { term: 'Limit order', detail: 'Trade only at this price or better.' },
            { term: 'Stop order', detail: 'Becomes an active order once the price reaches a trigger.' },
          ],
        },
        {
          kind: 'quiz',
          prompt: 'A limit order to buy at $30.00 is sent. The stock is offered at $30.40. What happens?',
          options: ['It buys at $30.40', 'It is rejected', 'It waits, and may never fill'],
          answer: 2,
          why: 'A limit order gives certainty about price, not about trading. Your system has to handle orders that stay open or only partly fill.',
        },
      ],
    },
    {
      title: 'An order is a state machine',
      blocks: [
        {
          kind: 'code',
          code: 'NEW → WORKING → PARTIAL → FILLED\n\nalso: REJECTED, CANCELLED',
        },
        {
          kind: 'text',
          body: 'This is a simplified version; real trading protocols have more states. Don’t store the state by hand. Work it out from the fills, because fills can be taken back: a broker can correct a fill, or cancel it entirely, which is called a bust.',
        },
        {
          kind: 'code',
          code: 'order   buy 1,000\nfill A      600\nfill B      400   → FILLED\nbust B     −400   → ?',
        },
        {
          kind: 'quiz',
          prompt: 'What state is the order in after the bust?',
          options: ['PARTIAL', 'FILLED', 'CANCELLED'],
          answer: 0,
          why: 'Only 600 of 1,000 shares are done. Code that treats FILLED as final would leave the fund believing it owns 400 shares it doesn’t.',
        },
      ],
    },
    {
      title: 'The same message twice',
      blocks: [
        {
          kind: 'text',
          body: 'Connections drop and messages are sent again. FIX, the common trading protocol, even has a flag for a possible duplicate. So this code is a bug:',
        },
        { kind: 'code', code: 'onFill(fill) {\n  order.filled += fill.qty\n}' },
        {
          kind: 'quiz',
          prompt: 'What is the safest fix?',
          options: [
            'Ignore fills with the same quantity and price',
            'Store fills by broker session, date and execution ID',
            'Ignore fills that arrive within one second',
          ],
          answer: 1,
          why: 'Two real fills can share a quantity, a price and a time. Storing each fill under its own key means a repeat overwrites itself, and the total stays right.',
        },
      ],
    },
    {
      title: 'A fill after you cancel',
      blocks: [
        {
          kind: 'text',
          body: 'A cancel is a request. Until the broker confirms it, the order can still trade.',
        },
        {
          kind: 'code',
          code: '10:00:00.100  you ask to cancel\n10:00:00.120  broker fills 200\n10:00:00.150  broker confirms cancel',
        },
        {
          kind: 'quiz',
          prompt: 'The 200-share fill arrives after you sent the cancel. What should the system do?',
          options: ['Reject it', 'Hold it until tomorrow', 'Record it'],
          answer: 2,
          why: 'The trade happened, so the fund owns the shares. Dropping the fill makes your position wrong, and the trader may buy the same 200 again.',
        },
      ],
    },
    {
      title: 'What trading really cost',
      blocks: [
        {
          kind: 'text',
          body: 'Implementation shortfall compares what happened with a perfect trade at the price when the PM decided. Here the PM wanted 10,000 shares at $50.00:',
        },
        {
          kind: 'code',
          code: 'price when order arrived   $50.10\nbought 8,000 at            $50.25\nclosing price              $50.60\n\ndelay      8,000 × 0.10 =   $800\nexecution  8,000 × 0.15 = $1,200\nmissed     2,000 × 0.60 = $1,200\nfees                    =    $80\n                          $3,280',
        },
        {
          kind: 'text',
          body: 'That is 0.656% of the $500,000 the PM wanted to invest. Traders say 65.6 basis points; one basis point is a hundredth of a percent.',
        },
        {
          kind: 'quiz',
          prompt: 'Your system never stored the price when the PM decided. What can’t you calculate later?',
          options: ['The total shortfall', 'The fees', 'The average fill price'],
          answer: 0,
          why: 'The decision price is the baseline for the whole measure. Record it, with its time, when the decision is made.',
        },
      ],
    },
  ],
  sources: [
    {
      title: 'FINRA: order types',
      url: 'https://www.finra.org/investors/investing/investment-products/stocks/order-types',
    },
    {
      title: 'FIX 4.4 dictionary: execution types (OnixS)',
      url: 'https://www.onixs.biz/fix-dictionary/4.4/tagNum_150.html',
    },
    {
      title: 'CFA Institute: trade strategy and execution',
      url: 'https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/trade-strategy-execution',
    },
  ],
};
