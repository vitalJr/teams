import {
  createReturnedTexts,
  resolveReturnedText,
  type ReturnedMessage,
} from '../src/lib/returned-texts';

const pending = (
  id: string,
  chatId: string,
  text: string,
  senderUid = 'ana',
): ReturnedMessage => ({ id, chatId, senderUid, text });

const neverOnServer = async () => false;

describe('createReturnedTexts', () => {
  it('should keep only the last pending message of each conversation', () => {
    const returnedTexts = createReturnedTexts();
    returnedTexts.keep([
      pending('m1', 'ana_bia', 'oi'),
      pending('m2', 'ana_bia', 'tudo bem?'),
      pending('m3', 'ana_caio', 'me liga'),
      pending('m4', 'ana_bia', 'me liga'),
    ]);

    expect(returnedTexts.take('ana', 'ana_bia')?.id).toBe('m4');
    expect(returnedTexts.take('ana', 'ana_caio')?.id).toBe('m3');
  });

  it('should never give one account the text of another account', () => {
    const returnedTexts = createReturnedTexts();
    returnedTexts.keep([pending('m1', 'ana_bia', 'oi', 'ana')]);

    expect(returnedTexts.take('bia', 'ana_bia')).toBeUndefined();
    expect(returnedTexts.take('ana', 'ana_bia')?.text).toBe('oi');
  });

  it('should return the text only once, so leaving the conversation without sending loses it', () => {
    const returnedTexts = createReturnedTexts();
    returnedTexts.keep([pending('m1', 'ana_bia', 'oi')]);

    returnedTexts.take('ana', 'ana_bia');

    expect(returnedTexts.take('ana', 'ana_bia')).toBeUndefined();
  });

  it('should keep a text not used yet when the user signs out again with nothing pending there', () => {
    const returnedTexts = createReturnedTexts();
    returnedTexts.keep([pending('m1', 'ana_bia', 'oi')]);

    returnedTexts.keep([pending('m2', 'ana_caio', 'olá')]);

    expect(returnedTexts.take('ana', 'ana_bia')?.text).toBe('oi');
  });

  it('should discard every kept text when cleared (account deletion, BR-DLV-005)', () => {
    const returnedTexts = createReturnedTexts();
    returnedTexts.keep([
      pending('m1', 'ana_bia', 'oi'),
      pending('m2', 'ana_caio', 'olá'),
    ]);

    returnedTexts.clear();

    expect(returnedTexts.take('ana', 'ana_bia')).toBeUndefined();
    expect(returnedTexts.take('ana', 'ana_caio')).toBeUndefined();
  });
});

describe('resolveReturnedText', () => {
  it('should return nothing when there is no returned text', async () => {
    await expect(
      resolveReturnedText(undefined, {
        isReadOnly: false,
        isConnected: true,
        isOnServer: neverOnServer,
      }),
    ).resolves.toBeNull();
  });

  it('should return nothing for an image without caption (BR-ATT-008)', async () => {
    await expect(
      resolveReturnedText(pending('m1', 'ana_bia', ''), {
        isReadOnly: false,
        isConnected: true,
        isOnServer: neverOnServer,
      }),
    ).resolves.toBeNull();
  });

  it('should discard the text in a read-only conversation', async () => {
    await expect(
      resolveReturnedText(pending('m1', 'ana_bia', 'oi'), {
        isReadOnly: true,
        isConnected: true,
        isOnServer: neverOnServer,
      }),
    ).resolves.toBeNull();
  });

  it('should not return a message that already reached the server', async () => {
    await expect(
      resolveReturnedText(pending('m1', 'ana_bia', 'oi'), {
        isReadOnly: false,
        isConnected: true,
        isOnServer: async () => true,
      }),
    ).resolves.toBeNull();
  });

  it('should return the text when the message is not on the server', async () => {
    await expect(
      resolveReturnedText(pending('m1', 'ana_bia', 'oi'), {
        isReadOnly: false,
        isConnected: true,
        isOnServer: neverOnServer,
      }),
    ).resolves.toBe('oi');
  });

  it('should return the text without checking the server when offline', async () => {
    const isOnServer = jest.fn(async () => true);

    await expect(
      resolveReturnedText(pending('m1', 'ana_bia', 'oi'), {
        isReadOnly: false,
        isConnected: false,
        isOnServer,
      }),
    ).resolves.toBe('oi');
    expect(isOnServer).not.toHaveBeenCalled();
  });

  it('should return the text when the server check fails', async () => {
    await expect(
      resolveReturnedText(pending('m1', 'ana_bia', 'oi'), {
        isReadOnly: false,
        isConnected: true,
        isOnServer: async () => {
          throw new Error('timeout');
        },
      }),
    ).resolves.toBe('oi');
  });
});
