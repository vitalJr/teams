import * as ImagePicker from 'expo-image-picker';
import {
  CHAT_PICKER_OPTIONS,
  pickImage,
} from '../src/modules/profile/photo-picker';

jest.mock('expo-image-manipulator', () => ({
  ImageManipulator: { manipulate: jest.fn() },
  SaveFormat: { JPEG: 'jpeg' },
}));
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(),
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));

const picker = jest.mocked(ImagePicker);
const GRANTED = { granted: true } as ImagePicker.PermissionResponse;
const DENIED = { granted: false } as ImagePicker.PermissionResponse;
const PICKED = {
  canceled: false,
  assets: [{ uri: 'file://photo.jpg', width: 400, height: 300 }],
} as ImagePicker.ImagePickerResult;
const PICKED_OUTCOME = {
  status: 'picked',
  image: { uri: 'file://photo.jpg', width: 400, height: 300 },
};
const launchFailure = () => new Error('picker could not open');

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

describe('pickImage from the gallery', () => {
  it('should open the system picker without asking for permission', async () => {
    picker.launchImageLibraryAsync.mockResolvedValueOnce(PICKED);

    await expect(pickImage('library')).resolves.toEqual(PICKED_OUTCOME);
    expect(picker.requestMediaLibraryPermissionsAsync).not.toHaveBeenCalled();
  });

  it('should report a cancelled choice', async () => {
    picker.launchImageLibraryAsync.mockResolvedValueOnce({
      canceled: true,
      assets: null,
    });

    await expect(pickImage('library')).resolves.toEqual({
      status: 'cancelled',
    });
  });

  it('should open the picker again after the permission is granted', async () => {
    picker.launchImageLibraryAsync
      .mockRejectedValueOnce(launchFailure())
      .mockResolvedValueOnce(PICKED);
    picker.requestMediaLibraryPermissionsAsync.mockResolvedValueOnce(GRANTED);

    await expect(pickImage('library')).resolves.toEqual(PICKED_OUTCOME);
    expect(picker.launchImageLibraryAsync).toHaveBeenCalledTimes(2);
  });

  it('should report the denied permission when the picker needs it', async () => {
    picker.launchImageLibraryAsync.mockRejectedValueOnce(launchFailure());
    picker.requestMediaLibraryPermissionsAsync.mockResolvedValueOnce(DENIED);

    await expect(pickImage('library')).resolves.toEqual({
      status: 'permission-denied',
    });
  });

  it('should report an unavailable picker when it still does not open', async () => {
    picker.launchImageLibraryAsync.mockRejectedValue(launchFailure());
    picker.requestMediaLibraryPermissionsAsync.mockResolvedValueOnce(GRANTED);

    await expect(pickImage('library')).resolves.toEqual({
      status: 'unavailable',
    });
  });
});

describe('pickImage from the camera', () => {
  it('should ask for the camera permission and open the camera', async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValueOnce(GRANTED);
    picker.launchCameraAsync.mockResolvedValueOnce(PICKED);

    await expect(pickImage('camera')).resolves.toEqual(PICKED_OUTCOME);
  });

  it('should not open the camera without the permission', async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValueOnce(DENIED);

    await expect(pickImage('camera')).resolves.toEqual({
      status: 'permission-denied',
    });
    expect(picker.launchCameraAsync).not.toHaveBeenCalled();
  });

  it('should report an unavailable camera instead of an unusable image', async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValueOnce(GRANTED);
    picker.launchCameraAsync.mockRejectedValueOnce(launchFailure());

    await expect(pickImage('camera')).resolves.toEqual({
      status: 'unavailable',
    });
  });
});

describe('pickImage for the chat (S-ATT-3)', () => {
  it('should open the gallery without the square crop of the profile photo', async () => {
    picker.launchImageLibraryAsync.mockResolvedValueOnce(PICKED);

    await pickImage('library', CHAT_PICKER_OPTIONS);

    expect(picker.launchImageLibraryAsync).toHaveBeenCalledWith(
      expect.objectContaining({ allowsEditing: false, mediaTypes: ['images'] }),
    );
  });

  it('should open the camera with the chat options', async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValueOnce(GRANTED);
    picker.launchCameraAsync.mockResolvedValueOnce(PICKED);

    await pickImage('camera', CHAT_PICKER_OPTIONS);

    expect(picker.launchCameraAsync).toHaveBeenCalledWith(CHAT_PICKER_OPTIONS);
  });

  it('should keep the square crop for the profile photo by default', async () => {
    picker.launchImageLibraryAsync.mockResolvedValueOnce(PICKED);

    await pickImage('library');

    expect(picker.launchImageLibraryAsync).toHaveBeenCalledWith(
      expect.objectContaining({ allowsEditing: true, aspect: [1, 1] }),
    );
  });
});
