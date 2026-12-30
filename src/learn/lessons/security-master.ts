import type { Lesson } from './types';

export const securityMaster: Lesson = {
  id: 'security-master',
  title: 'Security master',
  outcome: 'Identify a security correctly on any date.',
  steps: [
    {
      title: 'Tickers are not keys',
      blocks: [
        {
          kind: 'text',
          body: 'A ticker is the short symbol a stock trades under. It looks like a primary key, but it can change. On 9 June 2022, Facebook’s parent company moved from FB to META. It was the same company and the same shares.',
        },
        {
          kind: 'code',
          code: "SELECT * FROM prices\nWHERE ticker = 'META'\n  AND date >= '2022-01-01'",
        },
        {
          kind: 'quiz',
          prompt:
            'Prices are stored under the ticker used that day. What does this query return for the company?',
          options: ['The full year', 'Only 9 June onwards', 'Only prices before 9 June'],
          answer: 1,
          why: 'Earlier rows are stored under FB. Nothing fails: the history is just silently short.',
        },
      ],
    },
    {
      title: 'The identifiers you will meet',
      blocks: [
        {
          kind: 'terms',
          items: [
            { term: 'Ticker', detail: 'Short and readable. Can change.' },
            {
              term: 'CUSIP',
              detail:
                'Nine characters, for US and Canadian securities. The data is licensed, so check the terms before storing it.',
            },
            { term: 'FIGI', detail: 'An open identifier. It never changes and is never reused.' },
            { term: 'LEI', detail: 'Twenty characters. Identifies a legal entity, not a security.' },
          ],
        },
        {
          kind: 'quiz',
          prompt:
            'A company has two classes of shares and several bonds. Which identifier do they all share?',
          options: ['The issuer’s LEI', 'A CUSIP', 'A FIGI'],
          answer: 0,
          why: 'The LEI belongs to the company that issued them. It is useful for adding up exposure to one issuer, but can’t tell you which security was traded.',
        },
      ],
    },
    {
      title: 'Use your own ID',
      blocks: [
        {
          kind: 'text',
          body: 'The security master is the system that owns the answer to “which security is this?”. Give each security a permanent internal ID, and keep outside identifiers in a table with dates.',
        },
        {
          kind: 'code',
          code: 'id  scheme  value  valid_from  valid_to\n 7  ticker  FB     2012-05-18  2022-06-09\n 7  ticker  META   2022-06-09  9999-12-31',
        },
        {
          kind: 'text',
          body: 'Every other system stores only the 7. Here valid_to is the first day the ticker no longer applies.',
        },
        {
          kind: 'quiz',
          prompt: 'Which condition finds the right row for a trade date?',
          options: [
            'valid_from <= date AND date < valid_to',
            'valid_from <= date AND date <= valid_to',
            'valid_to = 9999-12-31',
          ],
          answer: 0,
          why: 'With <= on both sides, 9 June 2022 falls inside both rows. The last option only ever finds today’s ticker.',
        },
      ],
    },
    {
      title: 'When two records are one security',
      blocks: [
        {
          kind: 'text',
          body: 'Two data vendors spell a share class differently, and your loader creates IDs 7 and 12 for one security. Trades already point at both.',
        },
        {
          kind: 'code',
          code: 'id 7:   1,000 shares\nid 12:    500 shares\n\nlimit check per security: 1,200 shares',
        },
        {
          kind: 'quiz',
          prompt: 'What is the safest fix?',
          options: [
            'Delete 12 and its trades',
            'Give both a new ID, 13',
            'Keep 7 and record that 12 redirects to it',
          ],
          answer: 2,
          why: 'Old trades, reports and files still mention 12, so it must keep resolving. After the redirect the fund correctly shows 1,500 shares, which is over the limit both halves were passing.',
        },
        {
          kind: 'text',
          body: 'Two rules to test: an identifier points to at most one security on any date, and an internal ID is never reassigned.',
        },
      ],
    },
  ],
  sources: [
    {
      title: 'Meta: ticker change announcement, 2022',
      url: 'https://www.sec.gov/Archives/edgar/data/1326801/000132680122000070/may312022-exhibit991.htm',
    },
    { title: 'CUSIP Global Services: identifiers', url: 'https://www.cusip.com/identifiers.html' },
    { title: 'OpenFIGI: about FIGI', url: 'https://www.openfigi.com/about/figi' },
    {
      title: 'GLEIF: LEI code structure',
      url: 'https://www.gleif.org/en/about-lei/iso-17442-the-lei-code-structure',
    },
  ],
};
