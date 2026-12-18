import { File } from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library/legacy';
import {
  isSavePermissionGranted,
  saveImageToDevice,
} from '../src/modules/chat/image-save.service';

jest.mock('expo-file-system', () => {
  const MockFile = jest.fn().mockImplementation((directory, name) => ({
    uri: `${directory}/${name}`,
    exists: true,
    write: jest.fn().mockResolvedValue(undefined),
    delete: jest.fn(),
  }));
  return { File: MockFile, Paths: { cache: 'file:///cache' } };
});
jest.mock('expo-media-library/legacy', () => ({
  requestPermissionsAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  saveToLibraryAsync: jest.fn(),
}));

const mediaLibrary = jest.mocked(MediaLibrary);
const MockFile = jest.mocked(File);
const GRANTED = { granted: true } as MediaLibrary.PermissionResponse;
const DENIED = { granted: false } as MediaLibrary.PermissionResponse;
const DATA_URL = 'data:image/jpeg;base64,QUJD';
const TEMPORARY_FILE_URI = 'file:///cache/prosa-msg-1.jpg';

const lastTemporaryFile = () =>
  MockFile.mock.results.at(-1)?.value as {
    write: jest.Mock;
    delete: jest.Mock;
  };

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  mediaLibrary.requestPermissionsAsync.mockResolvedValue(GRANTED);
  mediaLibrary.saveToLibraryAsync.mockResolvedValue(undefined);
});

afterEach(() => jest.restoreAllMocks());

describe('saveImageToDevice', () => {
  it('should ask only for the write permission to photos', async () => {
    await saveImageToDevice(DATA_URL, 'msg-1');

    expect(mediaLibrary.requestPermissionsAsync).toHaveBeenCalledWith(true, [
      'photo',
    ]);
  });

  it('should save the session image to the gallery from a temporary file', async () => {
    await expect(saveImageToDevice(DATA_URL, 'msg-1')).resolves.toBe('saved');

    expect(lastTemporaryFile().write).toHaveBeenCalledWith('QUJD', {
      encoding: 'base64',
    });
    expect(mediaLibrary.saveToLibraryAsync).toHaveBeenCalledWith(
      TEMPORARY_FILE_URI,
    );
  });

  it('should delete the temporary file after saving', async () => {
    await saveImageToDevice(DATA_URL, 'msg-1');

    expect(lastTemporaryFile().delete).toHaveBeenCalled();
  });

  it('should save a local file image directly', async () => {
    await expect(
      saveImageToDevice('file:///photos/mine.jpg', 'msg-1'),
    ).resolves.toBe('saved');

    expect(MockFile).not.toHaveBeenCalled();
    expect(mediaLibrary.saveToLibraryAsync).toHaveBeenCalledWith(
      'file:///photos/mine.jpg',
    );
  });

  it('should save nothing when the permission is denied', async () => {
    mediaLibrary.requestPermissionsAsync.mockResolvedValueOnce(DENIED);

    await expect(saveImageToDevice(DATA_URL, 'msg-1')).resolves.toBe(
      'permission-denied',
    );
    expect(mediaLibrary.saveToLibraryAsync).not.toHaveBeenCalled();
  });

  it('should save after the permission is granted in the settings', async () => {
    mediaLibrary.requestPermissionsAsync
      .mockResolvedValueOnce(DENIED)
      .mockResolvedValueOnce(GRANTED);

    await saveImageToDevice(DATA_URL, 'msg-1');

    await expect(saveImageToDevice(DATA_URL, 'msg-1')).resolves.toBe('saved');
  });

  it('should fail when the gallery refuses the image', async () => {
    mediaLibrary.saveToLibraryAsync.mockRejectedValueOnce(new Error('disk'));

    await expect(saveImageToDevice(DATA_URL, 'msg-1')).resolves.toBe('failed');
  });

  it('should still delete the temporary file when saving fails', async () => {
    mediaLibrary.saveToLibraryAsync.mockRejectedValueOnce(new Error('disk'));

    await saveImageToDevice(DATA_URL, 'msg-1');

    expect(lastTemporaryFile().delete).toHaveBeenCalled();
  });

  it('should fail when the permission request fails', async () => {
    mediaLibrary.requestPermissionsAsync.mockRejectedValueOnce(
      new Error('unavailable'),
    );

    await expect(saveImageToDevice(DATA_URL, 'msg-1')).resolves.toBe('failed');
  });

  it('should fail for an image in an unknown format', async () => {
    await expect(
      saveImageToDevice('data:image/png;base64,QUJD', 'msg-1'),
    ).resolves.toBe('failed');
    expect(mediaLibrary.saveToLibraryAsync).not.toHaveBeenCalled();
  });
});

describe('isSavePermissionGranted', () => {
  it('should check the same write-only permission', async () => {
    mediaLibrary.getPermissionsAsync.mockResolvedValueOnce(GRANTED);

    await expect(isSavePermissionGranted()).resolves.toBe(true);
    expect(mediaLibrary.getPermissionsAsync).toHaveBeenCalledWith(true, [
      'photo',
    ]);
  });

  it('should report a permission still denied', async () => {
    mediaLibrary.getPermissionsAsync.mockResolvedValueOnce(DENIED);

    await expect(isSavePermissionGranted()).resolves.toBe(false);
  });
});
