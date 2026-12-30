import type { Lesson } from './lessons/types';

const mockStorage = new Map<string, string>();
let mockWriteFails = false;
jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: {
    getItemSync: (key: string) => mockStorage.get(key) ?? null,
    setItemSync: (key: string, value: string) => {
      if (mockWriteFails) throw new Error('disk full');
      mockStorage.set(key, value);
    },
  },
}));

const step = { title: '', blocks: [] };
const lesson = { id: 'a', title: '', outcome: '', steps: [step, step, step], sources: [] } satisfies Lesson;

/** Loads the module again, as restarting the app would. */
function restart(): typeof import('./progress') {
  jest.resetModules();
  return require('./progress');
}

beforeEach(() => {
  mockStorage.clear();
  mockWriteFails = false;
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

test('progress survives a restart', () => {
  restart().finishStep('a', 1);
  const app = restart();
  expect(app.stepsDone(app.getProgress(), lesson)).toBe(1);
});

test('going back over a finished step never lowers progress', () => {
  const app = restart();
  app.finishStep('a', 3);
  app.finishStep('a', 1);
  expect(app.stepsDone(app.getProgress(), lesson)).toBe(3);
  expect(app.isFinished(app.getProgress(), lesson)).toBe(true);
});

test('a lesson that got shorter in an update counts as finished', () => {
  const app = restart();
  app.finishStep('a', 9);
  expect(app.stepsDone(app.getProgress(), lesson)).toBe(3);
});

test.each(['not json', 'null', '[]', '{"a":"2"}', '{"a":-1}', '{"a":1.5}'])(
  'starts fresh when the saved data is %s',
  (saved) => {
    mockStorage.set('progress', saved);
    const app = restart();
    expect(app.stepsDone(app.getProgress(), lesson)).toBe(0);
  },
);

test('a failed save keeps progress until the app closes', () => {
  const app = restart();
  mockWriteFails = true;
  app.finishStep('a', 2);
  expect(app.stepsDone(app.getProgress(), lesson)).toBe(2);
  expect(console.warn).toHaveBeenCalled();
});
