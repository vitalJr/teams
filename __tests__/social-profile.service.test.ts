// Perfil rico no banco (STEP-SOC-01): leitura A31 e gravação W32.
import { TimeoutError } from '../src/lib/timeout';
import { parseSocialProfile } from '../src/modules/social/social-profile.schema';
import {
  saveMyRichProfile,
  subscribeSocialProfile,
} from '../src/modules/social/social-profile.service';

type Listener = (snapshot: { val: () => unknown }) => void;

const mockListeners = new Map<string, { onData: Listener; onError: (error: Error) => void }>();
const mockSet = jest.fn(
  (_path: string, _value: unknown): Promise<void> => Promise.resolve(),
);

jest.mock('firebase/database', () => ({
  ref: (_db: unknown, path = '') => path,
  serverTimestamp: () => 'TS',
  set: (path: string, value: unknown) => mockSet(path, value),
  onValue: (path: string, onData: Listener, onError: (error: Error) => void) => {
    mockListeners.set(path, { onData, onError });
    return jest.fn();
  },
}));
jest.mock('../src/config/firebase', () => ({ db: {} }));

beforeEach(() => {
  mockListeners.clear();
  mockSet.mockClear();
  jest.useRealTimers();
});

describe('subscribeSocialProfile (A31)', () => {
  it('should listen to socialProfiles/{uid} and deliver only the filled fields', () => {
    const onData = jest.fn();
    subscribeSocialProfile('ana', onData, jest.fn());

    mockListeners.get('socialProfiles/ana')?.onData({
      val: () => ({ mood: 'Feliz', aboutMe: 'Oi', updatedAt: 1 }),
    });

    expect(onData).toHaveBeenCalledWith({ mood: 'Feliz', aboutMe: 'Oi' });
  });

  it('should deliver null when the profile does not exist', () => {
    const onData = jest.fn();
    subscribeSocialProfile('ana', onData, jest.fn());

    mockListeners.get('socialProfiles/ana')?.onData({ val: () => null });

    expect(onData).toHaveBeenCalledWith(null);
  });

  it('should pass the cancellation by the rules to onError', () => {
    const onError = jest.fn();
    subscribeSocialProfile('ana', jest.fn(), onError);
    const denied = Object.assign(new Error('denied'), { code: 'PERMISSION_DENIED' });

    mockListeners.get('socialProfiles/ana')?.onError(denied);

    expect(onError).toHaveBeenCalledWith(denied);
  });
});

describe('parseSocialProfile (tolerant reading)', () => {
  it('should drop a field in the wrong format and keep the others', () => {
    expect(parseSocialProfile({ mood: 42, interests: 'Fotos', updatedAt: 1 })).toEqual({
      interests: 'Fotos',
    });
  });

  it('should return null for only updatedAt (every field empty)', () => {
    expect(parseSocialProfile({ updatedAt: 1 })).toBeNull();
  });

  it('should return null for a value that is not an object', () => {
    expect(parseSocialProfile('oi')).toBeNull();
  });
});

describe('saveMyRichProfile (W32)', () => {
  it('should set the whole node with the trimmed fields and the server time', async () => {
    await saveMyRichProfile('me', { mood: ' Feliz ', aboutMe: 'Oi', interests: '' });

    expect(mockSet).toHaveBeenCalledWith('socialProfiles/me', {
      mood: 'Feliz',
      aboutMe: 'Oi',
      updatedAt: 'TS',
    });
  });

  it('should write only updatedAt when every field was emptied', async () => {
    await saveMyRichProfile('me', { mood: '', aboutMe: '  ', interests: '' });

    expect(mockSet).toHaveBeenCalledWith('socialProfiles/me', { updatedAt: 'TS' });
  });

  it('should reject when the rules deny the write', async () => {
    mockSet.mockRejectedValueOnce(new Error('PERMISSION_DENIED'));

    await expect(
      saveMyRichProfile('me', { mood: 'Feliz', aboutMe: '', interests: '' }),
    ).rejects.toThrow('PERMISSION_DENIED');
  });

  it('should give up with TimeoutError after 15 s without an answer', async () => {
    jest.useFakeTimers();
    mockSet.mockReturnValueOnce(new Promise(() => undefined));

    const saving = saveMyRichProfile('me', { mood: 'Feliz', aboutMe: '', interests: '' });
    jest.advanceTimersByTime(15000);

    await expect(saving).rejects.toBeInstanceOf(TimeoutError);
  });
});
