describe('haptics', () => {
  afterEach(() => jest.resetModules());

  it('plays the matching Android effect', () => {
    const performAndroidHapticsAsync = jest.fn().mockResolvedValue(undefined);
    jest.doMock('expo-haptics', () => ({
      performAndroidHapticsAsync,
      notificationAsync: jest.fn().mockResolvedValue(undefined),
      AndroidHaptics: { Confirm: 'confirm', Context_Click: 'context-click' },
      NotificationFeedbackType: { Success: 'success' },
    }));
    const { haptics } = require('./haptics') as typeof import('./haptics');
    haptics.added();
    haptics.deleted();
    expect(performAndroidHapticsAsync.mock.calls).toEqual([['confirm'], ['context-click']]);
  });

  it('does nothing, without throwing, when the native module is missing', () => {
    jest.doMock('expo-haptics', () => {
      throw new Error("Cannot find native module 'ExpoHaptics'");
    });
    const { haptics } = require('./haptics') as typeof import('./haptics');
    expect(() => {
      haptics.added();
      haptics.deleted();
      haptics.reward();
    }).not.toThrow();
  });
});
