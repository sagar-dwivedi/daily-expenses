import type { Lesson } from './types';

export const regulationAndRecords: Lesson = {
  id: 'regulation-and-records',
  title: 'Regulation and records',
  outcome: 'Separate rules in force from proposals.',
  steps: [
    {
      title: 'A rule has a status',
      blocks: [
        {
          kind: 'text',
          body: 'Regulators propose rules, adopt them, delay them and sometimes withdraw them. Building for the wrong stage wastes months. In the US, as of 29 December 2026:',
        },
        {
          kind: 'terms',
          items: [
            {
              term: 'Form 13F: in force',
              detail: 'Large managers report their US stock holdings every quarter.',
            },
            {
              term: 'Form PF changes: delayed',
              detail: 'New questions on a confidential report about private funds. Now due from 1 July 2027.',
            },
          ],
        },
        {
          kind: 'quiz',
          prompt: 'A regulator proposes a new report. What should your team do first?',
          options: ['Build it now', 'Track it, and check you keep the data it would need', 'Ignore it'],
          answer: 1,
          why: 'A proposal can change or disappear, so don’t build the form yet. But you can’t go back and collect history you never stored.',
        },
      ],
    },
    {
      title: 'Form 13F',
      blocks: [
        {
          kind: 'text',
          body: 'A manager with at least $100M in certain US-listed securities files this list of holdings within 45 days of the end of each quarter. It becomes public.',
        },
        { kind: 'code', code: 'quarter ends   30 September\nfiling due     14 November' },
        {
          kind: 'quiz',
          prompt: 'On 14 November you read that a fund holds a stock. What do you actually know?',
          options: [
            'It holds the stock today',
            'It is betting on a rise',
            'It held the stock on 30 September',
          ],
          answer: 2,
          why: 'The data is up to 45 days old. It also leaves out short positions, so the fund may even be betting against the company overall.',
        },
      ],
    },
    {
      title: 'Crossing 5%',
      blocks: [
        {
          kind: 'text',
          body: 'Anyone who comes to own more than 5% of a listed US company’s voting shares must tell the public. The main form, Schedule 13D, is due within five business days. Some passive investors can use a shorter form.',
        },
        {
          kind: 'code',
          code: 'one manager controls three funds\n\nfund A   2.4%\nfund B   1.9%\nfund C   1.1%',
        },
        {
          kind: 'quiz',
          prompt: 'Your alert checks each fund against 5%. What does it say here?',
          options: ['Nothing, but the manager is over', 'It alerts correctly', 'Nothing, and that is right'],
          answer: 0,
          why: 'Together the funds hold 5.4%. The manager who controls the votes generally has to add them up, so check the total every day, across all funds.',
        },
      ],
    },
    {
      title: 'Prove what happened',
      blocks: [
        {
          kind: 'text',
          body: 'US advisers must keep a record of each order, including who recommended it and who placed it. Most records must be kept for at least five years.',
        },
        {
          kind: 'quiz',
          prompt:
            'A trader entered the wrong reason on an order and asks you to fix it in the database. What do you do?',
          options: [
            'Update the row',
            'Add a correction that keeps the original',
            'Delete the order and enter it again',
          ],
          answer: 1,
          why: 'An audit trail has to show what was recorded, when, and who changed it. It is the same rule as for positions and restated data: add events, never overwrite.',
        },
      ],
    },
  ],
  sources: [
    { title: 'Rule 13f-1: quarterly holdings', url: 'https://www.law.cornell.edu/cfr/text/17/240.13f-1' },
    { title: 'Rule 13d-1: crossing 5%', url: 'https://www.law.cornell.edu/cfr/text/17/240.13d-1' },
    { title: 'Rule 204-2: books and records', url: 'https://www.law.cornell.edu/cfr/text/17/275.204-2' },
    {
      title: 'CFTC: Form PF date moved to July 2027',
      url: 'https://www.cftc.gov/PressRoom/PressReleases/9290-26',
    },
  ],
};
