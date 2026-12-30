import { useObserve } from './observe';

// babel-jest hoists this above the import.
jest.mock('expo-observe', () => {
  throw new Error('missing native module');
});

test('the Expo Go stand-in returns the same markInteractive on every render', () => {
  expect(useObserve().markInteractive).toBe(useObserve().markInteractive);
});
