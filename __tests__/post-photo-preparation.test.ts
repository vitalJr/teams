// Foto da postagem (STEP-SOC-04, BR-SOC-005): a mesma compressão do chat e a
// prévia de até 480 px e 54.639 caracteres.
import { ImageManipulator } from 'expo-image-manipulator';
import { PREVIEW_MAX_LENGTH } from '../src/lib/posts';
import { preparePostPhoto, PREVIEW_QUALITIES } from '../src/modules/social/post-photo-preparation';

jest.mock('expo-image-manipulator', () => ({
  ImageManipulator: { manipulate: jest.fn() },
  SaveFormat: { JPEG: 'jpeg' },
}));

type FakeImage = { width: number; height: number; saveAsync: jest.Mock };

const PREFIX_LENGTH = 'data:image/jpeg;base64,'.length;
const TOO_BIG_PREVIEW = 'A'.repeat(PREVIEW_MAX_LENGTH - PREFIX_LENGTH + 1);

function fakeImage(
  width: number,
  height: number,
  base64ByQuality: (quality: number) => string = () => 'AAAA',
): FakeImage {
  return {
    width,
    height,
    saveAsync: jest.fn(async ({ compress }: { compress: number }) => ({
      uri: 'file://saved.jpg',
      width,
      height,
      base64: base64ByQuality(compress),
    })),
  };
}

const manipulate = jest.mocked(ImageManipulator.manipulate);

function renderInOrder(...images: FakeImage[]) {
  const resize = jest.fn();
  images.forEach(image => {
    const context = {
      resize: (size: unknown) => {
        resize(size);
        return context;
      },
      renderAsync: async () => image,
    };
    manipulate.mockReturnValueOnce(context as never);
  });
  return resize;
}

const PICKED = { uri: 'file://photo.jpg', width: 4000, height: 3000 };

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

it('should return the full photo, the preview and the saved size', async () => {
  renderInOrder(fakeImage(1024, 768), fakeImage(480, 360));

  await expect(preparePostPhoto(PICKED)).resolves.toEqual({
    fullImage: 'data:image/jpeg;base64,AAAA',
    preview: 'data:image/jpeg;base64,AAAA',
    width: 1024,
    height: 768,
  });
});

it('should read the photo already reduced to 1024 px', async () => {
  renderInOrder(fakeImage(1024, 768), fakeImage(480, 360));

  await preparePostPhoto(PICKED);

  expect(manipulate).toHaveBeenNthCalledWith(1, 'file://photo.jpg', { maxWidth: 1024, maxHeight: 1024 });
});

it('should resize the preview to at most 480 px on the longest side', async () => {
  const resize = renderInOrder(fakeImage(1024, 768), fakeImage(480, 360));

  await preparePostPhoto(PICKED);

  expect(resize).toHaveBeenCalledWith({ width: 480, height: 360 });
});

it('should retry the preview with the lower quality when it does not fit', async () => {
  const preview = fakeImage(480, 360, quality => (quality === PREVIEW_QUALITIES[0] ? TOO_BIG_PREVIEW : 'BBBB'));
  renderInOrder(fakeImage(1024, 768), preview);

  const prepared = await preparePostPhoto(PICKED);

  expect(prepared.preview).toBe('data:image/jpeg;base64,BBBB');
  expect(preview.saveAsync).toHaveBeenCalledTimes(2);
});

it('should refuse with the image message when the preview never fits', async () => {
  renderInOrder(fakeImage(1024, 768), fakeImage(480, 360, () => TOO_BIG_PREVIEW));

  await expect(preparePostPhoto(PICKED)).rejects.toThrow('Não foi possível enviar esta imagem. Escolha outra.');
});

it('should refuse with the image message when the photo cannot be read', async () => {
  manipulate.mockImplementationOnce(() => {
    throw new Error('decode');
  });

  await expect(preparePostPhoto(PICKED)).rejects.toThrow('Não foi possível enviar esta imagem. Escolha outra.');
});
