import { AppError } from '../src/lib/errors';
import type { PreparedImage } from '../src/modules/chat/chat.schema';
import { createImageSendFlow } from '../src/modules/chat/image-send-flow';
import type { PickOutcome } from '../src/modules/profile/photo-picker';

const PHOTO = { uri: 'file://photo.jpg', width: 4000, height: 3000 };
const PREPARED: PreparedImage = {
  fullImage: 'data:image/jpeg;base64,FULL',
  thumbnail: 'data:image/jpeg;base64,THUMB',
  width: 1024,
  height: 768,
};
const REFUSED_MESSAGE = 'Não foi possível enviar esta imagem. Escolha outra.';

/** O fluxo com um campo do chat simulado e as dependências em `jest.fn`. */
function setUp({
  outcome = { status: 'picked', image: PHOTO } as PickOutcome,
  prepare = jest.fn(async () => PREPARED),
  fieldText = '',
} = {}) {
  const field = { text: fieldText };
  const deps = {
    pick: jest.fn(async () => outcome),
    prepare,
    send: jest.fn(),
    takeFieldText: jest.fn(() => {
      const taken = field.text;
      field.text = '';
      return taken;
    }),
    giveBackToField: jest.fn((text: string) => {
      field.text = text;
    }),
    notify: jest.fn(),
    alertRefused: jest.fn(async () => undefined),
    onChange: jest.fn(),
  };
  const flow = createImageSendFlow(deps);
  return { flow, deps, field };
}

describe('createImageSendFlow (FR-ATT-001, BR-ATT-012)', () => {
  it('should open the preview with the field text as the caption and empty the field', async () => {
    const { flow, field } = setUp({ fieldText: 'olha isso' });

    await flow.choose('library');

    expect(flow.getView().preview).toEqual({
      image: PHOTO,
      caption: 'olha isso',
    });
    expect(field.text).toBe('');
  });

  it('should keep the text in the field when the camera or gallery is cancelled', async () => {
    const { flow, field, deps } = setUp({
      fieldText: 'olha isso',
      outcome: { status: 'cancelled' },
    });

    await flow.choose('camera');

    expect(flow.getView().preview).toBeNull();
    expect(field.text).toBe('olha isso');
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('should give the edited caption back to the field on Cancelar', async () => {
    const { flow, field, deps } = setUp({ fieldText: 'olha isso' });
    await flow.choose('library');
    flow.setCaption('olha isso!');

    flow.cancel();

    expect(flow.getView().preview).toBeNull();
    expect(field.text).toBe('olha isso!');
    expect(deps.send).not.toHaveBeenCalled();
  });

  it('should compress and queue the image with the caption, leaving the field empty', async () => {
    const { flow, field, deps } = setUp({ fieldText: 'olha isso' });
    await flow.choose('library');

    await flow.send();

    expect(deps.prepare).toHaveBeenCalledWith(PHOTO);
    expect(deps.send).toHaveBeenCalledWith(PREPARED, 'olha isso');
    expect(flow.getView()).toEqual({ preview: null, isSending: false });
    expect(field.text).toBe('');
  });

  it('should show the preview as sending while the image is compressed', async () => {
    let finishPreparing: (image: PreparedImage) => void = () => {};
    const prepare = jest.fn(
      () =>
        new Promise<PreparedImage>(resolve => {
          finishPreparing = resolve;
        }),
    );
    const { flow, deps } = setUp({ prepare });
    await flow.choose('library');

    const sending = flow.send();
    flow.cancel();
    await flow.send();

    expect(flow.getView().isSending).toBe(true);
    expect(deps.prepare).toHaveBeenCalledTimes(1);
    finishPreparing(PREPARED);
    await sending;
    expect(deps.send).toHaveBeenCalledTimes(1);
  });

  it('should alert, close the preview and give the caption back when the image is refused', async () => {
    const prepare = jest.fn(async () => {
      throw new AppError('image-unusable', REFUSED_MESSAGE);
    });
    const { flow, field, deps } = setUp({ fieldText: 'olha isso', prepare });
    await flow.choose('library');

    await flow.send();

    expect(deps.alertRefused).toHaveBeenCalledWith(REFUSED_MESSAGE);
    expect(deps.send).not.toHaveBeenCalled();
    expect(flow.getView().preview).toBeNull();
    expect(field.text).toBe('olha isso');
  });

  it('should keep the preview open until the refusal alert is closed', async () => {
    let closeAlert: () => void = () => {};
    const prepare = jest.fn(async () => {
      throw new AppError('image-unusable', REFUSED_MESSAGE);
    });
    const { flow, deps } = setUp({ prepare });
    deps.alertRefused.mockImplementationOnce(
      () =>
        new Promise<undefined>(resolve => {
          closeAlert = () => resolve(undefined);
        }),
    );
    await flow.choose('library');

    const sending = flow.send();
    await Promise.resolve();
    await Promise.resolve();

    expect(flow.getView().preview).not.toBeNull();
    closeAlert();
    await sending;
    expect(flow.getView().preview).toBeNull();
  });

  it('should explain a denied permission for the chosen source', async () => {
    const { flow, field, deps } = setUp({
      fieldText: 'olha isso',
      outcome: { status: 'permission-denied' },
    });

    await flow.choose('camera');

    expect(deps.notify).toHaveBeenCalledWith({
      kind: 'permission',
      source: 'camera',
    });
    expect(field.text).toBe('olha isso');
  });

  it('should report a camera or gallery that did not open', async () => {
    const { flow, deps } = setUp({ outcome: { status: 'unavailable' } });

    await flow.choose('library');

    expect(deps.notify).toHaveBeenCalledWith({ kind: 'unavailable' });
    expect(flow.getView().preview).toBeNull();
  });

  it('should send an image without caption when the field was empty', async () => {
    const { flow, deps } = setUp();
    await flow.choose('camera');

    await flow.send();

    expect(deps.send).toHaveBeenCalledWith(PREPARED, '');
  });

  it('should publish every change to the screen', async () => {
    const { flow, deps } = setUp();

    await flow.choose('library');
    flow.setCaption('praia');

    expect(deps.onChange).toHaveBeenLastCalledWith({
      preview: { image: PHOTO, caption: 'praia' },
      isSending: false,
    });
  });
});
