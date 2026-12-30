export type Quiz = {
  kind: 'quiz';
  prompt: string;
  options: string[];
  /** Index into options. */
  answer: number;
  why: string;
};

export type Term = { term: string; detail: string };

export type Block =
  { kind: 'text'; body: string } | { kind: 'code'; code: string } | { kind: 'terms'; items: Term[] } | Quiz;

/** One screen of a lesson. */
export type Step = { title: string; blocks: Block[] };

export type Source = { title: string; url: string };

export type Lesson = {
  /** Used in the URL and in saved progress, so never change it once shipped. */
  id: string;
  title: string;
  outcome: string;
  steps: Step[];
  sources: Source[];
};
