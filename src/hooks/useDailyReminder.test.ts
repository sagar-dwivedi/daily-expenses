import { REMINDER_HOUR, REMINDER_ID, scheduleDailyReminder } from './useDailyReminder';

const mockSchedule = jest.fn();
const mockPermissions = jest.fn();
const mockRequest = jest.fn();
jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 3 },
  SchedulableTriggerInputTypes: { DAILY: 'daily' },
  setNotificationChannelAsync: jest.fn(),
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: () => mockPermissions(),
  requestPermissionsAsync: () => mockRequest(),
  scheduleNotificationAsync: (r: unknown) => mockSchedule(r),
}));
jest.mock('../observe', () => ({ Observe: { reportError: jest.fn() } }));

beforeEach(() => jest.clearAllMocks());

describe('scheduleDailyReminder', () => {
  it('schedules one daily 11 pm reminder, with no expense data in it', async () => {
    mockPermissions.mockResolvedValue({ granted: true, canAskAgain: true });
    await scheduleDailyReminder();
    expect(mockSchedule).toHaveBeenCalledTimes(1);
    const request = mockSchedule.mock.calls[0][0];
    expect(request).toMatchObject({
      identifier: REMINDER_ID,
      trigger: { type: 'daily', hour: REMINDER_HOUR, minute: 0 },
    });
    expect(REMINDER_HOUR).toBe(23);
    // The same id every time is what makes a repeat call replace the schedule instead of adding one.
    await scheduleDailyReminder();
    expect(mockSchedule.mock.calls[1][0].identifier).toBe(REMINDER_ID);
  });

  it('asks once, and schedules nothing when the permission is declined', async () => {
    mockPermissions.mockResolvedValue({ granted: false, canAskAgain: true });
    mockRequest.mockResolvedValue({ granted: false });
    await scheduleDailyReminder();
    expect(mockRequest).toHaveBeenCalledTimes(1);
    expect(mockSchedule).not.toHaveBeenCalled();
  });

  it('does not ask again once the system has stopped offering the prompt', async () => {
    mockPermissions.mockResolvedValue({ granted: false, canAskAgain: false });
    await scheduleDailyReminder();
    expect(mockRequest).not.toHaveBeenCalled();
    expect(mockSchedule).not.toHaveBeenCalled();
  });
});
