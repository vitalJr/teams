import {
  characterCounter,
  composerAction,
  SENT_ECHO_WINDOW_MS,
  stripSentEcho,
} from '../src/lib/composer';

describe('characterCounter', () => {
  it('should stay hidden below 900 characters', () => {
    expect(characterCounter(899, 1000)).toBeNull();
  });

  it('should appear from 900 characters', () => {
    expect(characterCounter(900, 1000)).toEqual({
      label: '900/1000',
      isAtLimit: false,
    });
  });

  it('should flag the limit', () => {
    expect(characterCounter(1000, 1000)).toEqual({
      label: '1000/1000',
      isAtLimit: true,
    });
  });
});

describe('stripSentEcho', () => {
  const echo = { text: 'MsgUm', sentAt: 1000 };

  it('should drop the sent text from a late event that merged it with new typing', () => {
    expect(stripSentEcho('MsgUmMsgDois', echo, 1100)).toEqual({
      text: 'MsgDois',
      echo,
    });
  });

  it('should drop an echo of only the sent text', () => {
    expect(stripSentEcho('MsgUm', echo, 1100).text).toBe('');
  });

  it('should keep text that does not start with the sent text and end the echo', () => {
    expect(stripSentEcho('Oi', echo, 1100)).toEqual({ text: 'Oi', echo: null });
  });

  it('should keep the text as typed after the echo window', () => {
    expect(
      stripSentEcho('MsgUm de novo', echo, 1000 + SENT_ECHO_WINDOW_MS),
    ).toEqual({ text: 'MsgUm de novo', echo: null });
  });

  it('should keep the text as typed when nothing was just sent', () => {
    expect(stripSentEcho('MsgUm', null, 1100)).toEqual({
      text: 'MsgUm',
      echo: null,
    });
  });
});

describe('composerAction', () => {
  it('should send when there is text and no edit', () => {
    expect(composerAction('oi')).toEqual({
      icon: 'send',
      label: 'Enviar mensagem',
      isEnabled: true,
    });
  });

  it('should disable send for blank text', () => {
    expect(composerAction('   ').isEnabled).toBe(false);
  });

  it('should save the edit with a checkmark when the text changed', () => {
    expect(composerAction('olá', 'oi')).toEqual({
      icon: 'checkmark',
      label: 'Salvar edição',
      isEnabled: true,
    });
  });

  it('should disable save when the edited text is empty or equals the original', () => {
    expect(composerAction('', 'oi').isEnabled).toBe(false);
    expect(composerAction(' oi ', 'oi').isEnabled).toBe(false);
  });
});

describe('composerAction com outra mudança (menções, BR-MEN-008)', () => {
  it('should enable "Salvar edição" with the same text when the mentions changed', () => {
    expect(composerAction('@Ana oi', '@Ana oi', true).isEnabled).toBe(true);
  });

  it('should keep it disabled for the same text without other changes', () => {
    expect(composerAction('@Ana oi', '@Ana oi', false).isEnabled).toBe(false);
  });

  it('should keep it disabled for an empty text even with other changes', () => {
    expect(composerAction('  ', '@Ana oi', true).isEnabled).toBe(false);
  });
});
