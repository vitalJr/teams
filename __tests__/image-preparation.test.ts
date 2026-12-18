import { ImageManipulator } from 'expo-image-manipulator';
import { IMAGE_ATTACHMENT_MAX_LENGTH } from '../src/modules/chat/chat.schema';
import {
  FULL_IMAGE_QUALITIES,
  THUMBNAIL_QUALITIES,
} from '../src/modules/chat/image-compression';
import { prepareChatImage } from '../src/modules/chat/image-preparation';

jest.mock('expo-image-manipulator', () => ({
  ImageManipulator: { manipulate: jest.fn() },
  SaveFormat: { JPEG: 'jpeg' },
}));

type FakeImage = {
  width: number;
  height: number;
  saveAsync: jest.Mock;
};

const PREFIX_LENGTH = 'data:image/jpeg;base64,'.length;
const TOO_BIG_FULL = 'A'.repeat(
  IMAGE_ATTACHMENT_MAX_LENGTH - PREFIX_LENGTH + 1,
);

/** Imagem já carregada que salva o base64 recebido, com as próprias dimensões. */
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

/** Cada `manipulate(...)` devolve a próxima imagem da lista ao renderizar. */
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

describe('prepareChatImage (BR-ATT-001, BR-ATT-002)', () => {
  it('should read the photo already reduced to 1024 px, without loading 12 MP', async () => {
    renderInOrder(fakeImage(1024, 768), fakeImage(64, 48));

    await prepareChatImage(PICKED);

    expect(manipulate).toHaveBeenNthCalledWith(1, 'file://photo.jpg', {
      maxWidth: 1024,
      maxHeight: 1024,
    });
  });

  it('should return a JPEG full image, a 64 px thumbnail and the saved dimensions', async () => {
    const resize = renderInOrder(fakeImage(1024, 768), fakeImage(64, 48));

    await expect(prepareChatImage(PICKED)).resolves.toEqual({
      fullImage: 'data:image/jpeg;base64,AAAA',
      thumbnail: 'data:image/jpeg;base64,AAAA',
      width: 1024,
      height: 768,
    });
    expect(resize).toHaveBeenCalledWith({ width: 64, height: 48 });
  });

  it('should resize again when the decoded photo is still above 1024 px', async () => {
    const resize = renderInOrder(
      fakeImage(2048, 1536),
      fakeImage(1024, 768),
      fakeImage(64, 48),
    );

    const prepared = await prepareChatImage(PICKED);

    expect(resize).toHaveBeenNthCalledWith(1, { width: 1024, height: 768 });
    expect(prepared.width).toBe(1024);
  });

  it('should keep a small image at its own size', async () => {
    const small = fakeImage(40, 30);
    renderInOrder(small);

    const prepared = await prepareChatImage({
      ...PICKED,
      width: 40,
      height: 30,
    });

    expect(prepared).toMatchObject({ width: 40, height: 30 });
    expect(manipulate).toHaveBeenCalledTimes(1);
  });

  it('should retry the full image with a lower quality before refusing it', async () => {
    const full = fakeImage(1024, 768, quality =>
      quality === FULL_IMAGE_QUALITIES[0] ? TOO_BIG_FULL : 'BBBB',
    );
    renderInOrder(full, fakeImage(64, 48));

    const prepared = await prepareChatImage(PICKED);

    expect(prepared.fullImage).toBe('data:image/jpeg;base64,BBBB');
    expect(
      full.saveAsync.mock.calls.map(([options]) => options.compress),
    ).toEqual([...FULL_IMAGE_QUALITIES]);
  });

  it('should refuse the image when even the lower quality is over 150 KB', async () => {
    renderInOrder(fakeImage(1024, 768, () => TOO_BIG_FULL));

    await expect(prepareChatImage(PICKED)).rejects.toMatchObject({
      code: 'image-unusable',
      message: 'Não foi possível enviar esta imagem. Escolha outra.',
    });
  });

  it('should retry the thumbnail with a lower quality before refusing it', async () => {
    const thumbnail = fakeImage(64, 48, () => 'A'.repeat(6000));
    renderInOrder(fakeImage(1024, 768), thumbnail);

    await expect(prepareChatImage(PICKED)).rejects.toMatchObject({
      code: 'image-unusable',
    });
    expect(
      thumbnail.saveAsync.mock.calls.map(([options]) => options.compress),
    ).toEqual([...THUMBNAIL_QUALITIES]);
  });

  it('should drop line breaks from the base64', async () => {
    renderInOrder(
      fakeImage(1024, 768, () => 'AA\nAA'),
      fakeImage(64, 48),
    );

    const prepared = await prepareChatImage(PICKED);

    expect(prepared.fullImage).toBe('data:image/jpeg;base64,AAAA');
  });

  it('should refuse an image that cannot be read', async () => {
    manipulate.mockImplementationOnce(() => {
      throw new Error('cannot decode');
    });

    await expect(prepareChatImage(PICKED)).rejects.toMatchObject({
      code: 'image-unusable',
      message: 'Não foi possível enviar esta imagem. Escolha outra.',
    });
  });
});
