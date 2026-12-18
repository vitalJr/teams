import { messageBodyText } from '../src/lib/format';
import {
  createImagePressTracker,
  displayableImage,
  imageAccessibilityLabel,
  imageViewerAccessibilityLabel,
  imageFrameSize,
  imageMaxSide,
  imageViewerMetaLine,
  imageViewerSpokenDetails,
  shownAuthor,
  spokenAuthor,
} from '../src/lib/image-message';

describe('imageFrameSize (BR-ATT-006)', () => {
  it('should keep a 4:3 landscape photo at 240×180', () => {
    expect(imageFrameSize(1024, 768, 240)).toEqual({ width: 240, height: 180 });
  });

  it('should keep a 3:4 portrait photo at 180×240', () => {
    expect(imageFrameSize(768, 1024, 240)).toEqual({ width: 180, height: 240 });
  });

  it('should limit a very wide image to the 2:1 ratio', () => {
    expect(imageFrameSize(1024, 100, 240)).toEqual({ width: 240, height: 120 });
  });

  it('should limit a very tall image to the 1:2 ratio', () => {
    expect(imageFrameSize(50, 1024, 240)).toEqual({ width: 120, height: 240 });
  });

  it('should draw a square image as a 240×240 square', () => {
    expect(imageFrameSize(1, 1, 240)).toEqual({ width: 240, height: 240 });
  });
});

describe('imageMaxSide', () => {
  it('should use the design size on a common phone', () => {
    expect(imageMaxSide(240, 360 - 24)).toBe(240);
  });

  it('should fit 80% of a narrow list minus the bubble padding', () => {
    expect(imageMaxSide(240, 300)).toBe(232);
  });
});

describe('imageAccessibilityLabel (screens.md §17.9)', () => {
  it('should describe an image from the contact with the caption', () => {
    expect(
      imageAccessibilityLabel({
        author: 'Ana Souza',
        time: '13:41',
        caption: 'Vista do escritório novo',
      }),
    ).toBe('Foto enviada por Ana Souza, 13:41: Vista do escritório novo');
  });

  it('should add the status of my image', () => {
    expect(
      imageAccessibilityLabel({
        author: 'você',
        time: '10:02',
        caption: '',
        status: 'sent',
      }),
    ).toBe('Foto enviada por você, 10:02. Enviada.');
  });

  it('should say an image that failed to send can be retried', () => {
    expect(
      imageAccessibilityLabel({
        author: 'você',
        time: '10:02',
        caption: 'praia',
        status: 'failed',
        failureReason: null,
      }),
    ).toBe(
      'Foto enviada por você, 10:02: praia. Falha no envio, toque para tentar de novo.',
    );
  });

  it('should give the reason of an image refused for good', () => {
    expect(
      imageAccessibilityLabel({
        author: 'você',
        time: '10:02',
        caption: '',
        status: 'failed',
        failureReason: 'Não foi possível enviar. Vocês não são mais contatos.',
      }),
    ).toBe(
      'Foto enviada por você, 10:02. Falha no envio: Não foi possível enviar. Vocês não são mais contatos..',
    );
  });

  it('should end with "Carregando." while the image downloads', () => {
    expect(
      imageAccessibilityLabel({
        author: 'Ana',
        time: '10:02',
        caption: '',
        isLoading: true,
      }),
    ).toBe('Foto enviada por Ana, 10:02. Carregando.');
  });
});

describe('imageViewerAccessibilityLabel', () => {
  const base = { author: 'você', time: '10:02', caption: 'praia' };

  it('should say "Enviada" for my image confirmed by the server', () => {
    expect(imageViewerAccessibilityLabel({ ...base, isMine: true })).toBe(
      'Foto enviada por você, 10:02: praia. Enviada.',
    );
  });

  it('should say "Enviando" for my image still in the queue', () => {
    expect(
      imageViewerAccessibilityLabel({
        ...base,
        isMine: true,
        delivery: { status: 'sending', failureReason: null },
      }),
    ).toBe('Foto enviada por você, 10:02: praia. Enviando.');
  });

  it('should say my image failed and can be retried', () => {
    expect(
      imageViewerAccessibilityLabel({
        ...base,
        isMine: true,
        delivery: { status: 'failed', failureReason: null },
      }),
    ).toBe(
      'Foto enviada por você, 10:02: praia. Falha no envio, toque para tentar de novo.',
    );
  });

  it('should give the reason of my image refused for good', () => {
    expect(
      imageViewerAccessibilityLabel({
        ...base,
        isMine: true,
        delivery: {
          status: 'failed',
          failureReason:
            'Não foi possível enviar. Vocês não são mais contatos.',
        },
      }),
    ).toBe(
      'Foto enviada por você, 10:02: praia. Falha no envio: Não foi possível enviar. Vocês não são mais contatos..',
    );
  });

  it('should have no status for an image from the contact', () => {
    expect(
      imageViewerAccessibilityLabel({ ...base, author: 'Ana', isMine: false }),
    ).toBe('Foto enviada por Ana, 10:02: praia');
  });
});

describe('image authors', () => {
  it('should say "você" and show "Você" for my images', () => {
    expect(spokenAuthor(true, 'Ana')).toBe('você');
    expect(shownAuthor(true, 'Ana')).toBe('Você');
  });

  it('should use the contact name for the images of the contact', () => {
    expect(spokenAuthor(false, 'Ana')).toBe('Ana');
    expect(shownAuthor(false, 'Ana')).toBe('Ana');
  });
});

describe('image viewer texts', () => {
  const parts = { author: 'Ana Souza', dayLabel: 'Hoje', time: '13:41' };

  it('should show "{author} · {day}, {time}"', () => {
    expect(imageViewerMetaLine(parts)).toBe('Ana Souza · Hoje, 13:41');
  });

  it('should speak the caption before the author and date', () => {
    expect(imageViewerSpokenDetails({ ...parts, caption: 'Praia' })).toBe(
      'Praia. Ana Souza, Hoje, 13:41',
    );
  });

  it('should speak only the author and date without a caption', () => {
    expect(imageViewerSpokenDetails({ ...parts, caption: '' })).toBe(
      'Ana Souza, Hoje, 13:41',
    );
  });
});

describe('displayableImage', () => {
  const image = {
    thumbnail: 'data:image/jpeg;base64,AAAA',
    width: 1,
    height: 1,
  };

  it('should draw a valid image message as an image', () => {
    expect(displayableImage({ type: 'image', image })).toBe(image);
  });

  it('should show the unsupported notice for an image message without a valid image', () => {
    const message = { type: 'image', text: 'legenda', image: undefined };

    expect(displayableImage(message)).toBeUndefined();
    expect(messageBodyText(message)).toBe(
      'Mensagem não suportada nesta versão.',
    );
  });

  it('should ignore an image field on a text message', () => {
    expect(displayableImage({ type: 'text', image })).toBeUndefined();
  });
});

describe('createImagePressTracker (screens.md §17.3)', () => {
  it('should download, wait or open depending on the image state', () => {
    const tracker = createImagePressTracker();

    expect(tracker.press('a', undefined)).toBe('download');
    expect(tracker.press('a', 'error')).toBe('download');
    expect(tracker.press('a', 'loading')).toBe('wait');
    expect(tracker.press('a', 'loaded')).toBe('open');
  });

  it('should open only the last tapped image when its download ends', () => {
    const tracker = createImagePressTracker();
    tracker.press('a', undefined);
    tracker.press('b', undefined);

    expect(tracker.shouldOpenAfterDownload('a', true, true)).toBe(false);
    expect(tracker.shouldOpenAfterDownload('b', true, true)).toBe(true);
  });

  it('should open an image tapped again while it was still downloading', () => {
    const tracker = createImagePressTracker();
    tracker.press('a', undefined);
    tracker.press('b', undefined);
    tracker.press('a', 'loading');

    expect(tracker.shouldOpenAfterDownload('a', true, true)).toBe(true);
  });

  it('should not open after a failed download or when the chat is not on screen', () => {
    const tracker = createImagePressTracker();
    tracker.press('a', undefined);

    expect(tracker.shouldOpenAfterDownload('a', false, true)).toBe(false);
    expect(tracker.shouldOpenAfterDownload('a', true, false)).toBe(false);
  });
});
