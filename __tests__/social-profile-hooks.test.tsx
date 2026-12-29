// Hooks do perfil rico (STEP-SOC-01): leitura ao vivo (A31) com perda de
// acesso e sem conexão, e o "Salvar" de Editar perfil com o W32.
import React, { act } from 'react';
import { createRoot, type Root } from 'test-renderer';
import { useSaveProfile } from '../src/hooks/useSaveProfile';
import { useSocialProfile } from '../src/hooks/useSocialProfile';
import type { RichProfile } from '../src/lib/rich-profile';

let mockIsConnected = true;
let mockIsOffline = false;
const mockReportDenied = jest.fn();
const mockSubscribe = jest.fn();
const mockSaveRichProfile = jest.fn();
const mockSaveProfileChanges = jest.fn();

jest.mock('../src/hooks/useConnection', () => ({
  useIsConnected: () => mockIsConnected,
  useIsOffline: () => mockIsOffline,
}));
jest.mock('../src/hooks/useAuth', () => ({
  useCurrentUser: () => ({ uid: 'me' }),
}));
jest.mock('../src/hooks/useMyActiveGroupIds', () => ({
  useMyActiveGroupIds: () => [],
}));
jest.mock('../src/lib/listener-denials', () => ({
  reportListenerDenied: () => mockReportDenied(),
}));
jest.mock('../src/modules/social/social-profile.service', () => ({
  subscribeSocialProfile: (...args: unknown[]) => mockSubscribe(...args),
  saveMyRichProfile: (...args: unknown[]) => mockSaveRichProfile(...args),
}));
jest.mock('../src/modules/profile/profile.service', () => ({
  saveProfileChanges: (...args: unknown[]) => mockSaveProfileChanges(...args),
}));

type ProfileListener = {
  onData: (profile: RichProfile | null) => void;
  onError: (error: Error) => void;
};

let root: Root;
let social: ReturnType<typeof useSocialProfile>;
let saving: ReturnType<typeof useSaveProfile>;
let listener: ProfileListener;

function SocialProbe({ isEnabled = true }: { isEnabled?: boolean }) {
  social = useSocialProfile('ana', isEnabled);
  return null;
}

function SaveProbe() {
  saving = useSaveProfile();
  return null;
}

const richProfile = { mood: 'Feliz', aboutMe: '', interests: '' };

beforeEach(() => {
  root = createRoot();
  mockIsConnected = true;
  mockIsOffline = false;
  jest.clearAllMocks();
  mockSubscribe.mockImplementation((_uid, onData, onError) => {
    listener = { onData, onError };
    return jest.fn();
  });
  mockSaveProfileChanges.mockResolvedValue({});
  mockSaveRichProfile.mockResolvedValue(undefined);
});

afterEach(async () => {
  await act(async () => root.unmount());
});

describe('useSocialProfile (A31)', () => {
  it('should deliver the profile read from socialProfiles/{uid}', async () => {
    await act(async () => root.render(<SocialProbe />));
    expect(mockSubscribe).toHaveBeenCalledWith('ana', expect.any(Function), expect.any(Function));

    await act(async () => listener.onData({ mood: 'Feliz' }));

    expect(social).toMatchObject({
      status: 'ready',
      data: { access: 'allowed', profile: { mood: 'Feliz' } },
    });
  });

  it('should turn a cancellation by the rules into lost access and report it', async () => {
    await act(async () => root.render(<SocialProbe />));

    await act(async () =>
      listener.onError(Object.assign(new Error('denied'), { code: 'PERMISSION_DENIED' })),
    );

    expect(social).toMatchObject({ status: 'ready', data: { access: 'denied' } });
    expect(mockReportDenied).toHaveBeenCalledTimes(1);
  });

  it('should show other errors as an error state', async () => {
    await act(async () => root.render(<SocialProbe />));

    await act(async () => listener.onError(new Error('boom')));

    expect(social.status).toBe('error');
  });

  it('should become an error while offline and still loading', async () => {
    mockIsOffline = true;
    await act(async () => root.render(<SocialProbe />));

    expect(social.status).toBe('error');
  });

  it('should keep the profile already loaded when the connection drops', async () => {
    await act(async () => root.render(<SocialProbe />));
    await act(async () => listener.onData({ mood: 'Feliz' }));
    mockIsOffline = true;

    await act(async () => root.render(<SocialProbe />));

    expect(social.status).toBe('ready');
  });

  it('should not subscribe when disabled', async () => {
    await act(async () => root.render(<SocialProbe isEnabled={false} />));

    expect(mockSubscribe).not.toHaveBeenCalled();
  });
});

describe('useSaveProfile with the rich profile (W32)', () => {
  it('should save only the rich profile and finish without a message', async () => {
    await act(async () => root.render(<SaveProbe />));

    let remaining: unknown;
    await act(async () => {
      remaining = await saving.save({ richProfile }, true);
    });

    expect(mockSaveRichProfile).toHaveBeenCalledWith('me', richProfile);
    expect(saving.message).toBeNull();
    expect(saving.isDone).toBe(true);
    expect(remaining).toMatchObject({ richProfile: undefined });
  });

  it('should not write anything offline and say "Sem conexão com a internet."', async () => {
    mockIsConnected = false;
    await act(async () => root.render(<SaveProbe />));

    await act(async () => {
      await saving.save({ richProfile }, true);
    });

    expect(mockSaveRichProfile).not.toHaveBeenCalled();
    expect(mockSaveProfileChanges).not.toHaveBeenCalled();
    expect(saving.message).toBe('Sem conexão com a internet.');
  });

  it('should keep the rich profile pending and show the message when W32 fails', async () => {
    mockSaveRichProfile.mockRejectedValueOnce(new Error('timeout'));
    await act(async () => root.render(<SaveProbe />));

    let remaining: unknown;
    await act(async () => {
      remaining = await saving.save({ richProfile }, true);
    });

    expect(saving.message).toBe('Não foi possível salvar. Tente de novo.');
    expect(saving.isDone).toBe(false);
    expect(remaining).toMatchObject({ richProfile });
  });

  it('should save the name and the rich profile in the same tap', async () => {
    mockSaveProfileChanges.mockResolvedValueOnce({ name: { status: 'saved' } });
    await act(async () => root.render(<SaveProbe />));

    await act(async () => {
      await saving.save({ name: 'Ana', richProfile }, true);
    });

    expect(mockSaveProfileChanges).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Ana', photo: undefined }),
    );
    expect(mockSaveRichProfile).toHaveBeenCalledTimes(1);
    expect(saving.isDone).toBe(true);
  });

  it('should not call W32 when the rich profile did not change', async () => {
    mockSaveProfileChanges.mockResolvedValueOnce({ name: { status: 'saved' } });
    await act(async () => root.render(<SaveProbe />));

    await act(async () => {
      await saving.save({ name: 'Ana' }, true);
    });

    expect(mockSaveRichProfile).not.toHaveBeenCalled();
  });
});
