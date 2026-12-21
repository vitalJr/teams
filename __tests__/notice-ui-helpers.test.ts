import { Alert, type AlertButton } from 'react-native';
import {
  isBlockingOverlayOpen,
  openBlockingOverlay,
  showAlert,
} from '../src/lib/blocking-overlays';
import { truncatePreview, visibleCharacters } from '../src/lib/format';
import { noticeDragOffset, noticeRelease } from '../src/lib/notice-gesture';

describe('truncatePreview (BR-PSH-001)', () => {
  it('should keep a short text unchanged', () => {
    expect(truncatePreview('Oi', 100)).toBe('Oi');
  });

  it('should keep the first 100 characters plus "…" for a longer text', () => {
    expect(truncatePreview('x'.repeat(101), 100)).toBe(`${'x'.repeat(100)}…`);
  });

  it('should turn line breaks into spaces', () => {
    expect(truncatePreview('Oi\nTudo bem?\r\nSim', 100)).toBe(
      'Oi Tudo bem? Sim',
    );
  });

  it('should not split an emoji made of two code units', () => {
    expect(truncatePreview(`${'a'.repeat(99)}😀😀`, 100)).toBe(
      `${'a'.repeat(99)}😀…`,
    );
  });

  it('should not split a family emoji joined with ZWJ', () => {
    const family = '👨‍👩‍👧';

    expect(truncatePreview(`${'a'.repeat(99)}${family}b`, 100)).toBe(
      `${'a'.repeat(99)}${family}…`,
    );
  });

  it('should not split a flag or a skin tone', () => {
    expect(visibleCharacters('🇧🇷👍🏽é')).toEqual(['🇧🇷', '👍🏽', 'é']);
  });

  it('should keep a letter with a combining accent as one character', () => {
    expect(visibleCharacters('éa')).toEqual(['é', 'a']);
  });
});

describe('noticeRelease (screens.md §19, "Gestos")', () => {
  it('should treat a movement under 8 as a tap', () => {
    expect(noticeRelease(3, -5, 0)).toBe('tap');
  });

  it('should dismiss when dragged up at least 24', () => {
    expect(noticeRelease(0, -24, 0)).toBe('dismiss');
  });

  it('should dismiss on a fast upward flick', () => {
    expect(noticeRelease(0, -10, -0.5)).toBe('dismiss');
  });

  it('should return to place after a short drag', () => {
    expect(noticeRelease(0, -20, -0.1)).toBe('return');
  });

  it('should do nothing on a horizontal drag', () => {
    expect(noticeRelease(80, 2, 0)).toBe('return');
  });

  it('should follow the finger up and resist down to 8', () => {
    expect(noticeDragOffset(-40)).toBe(-40);
    expect(noticeDragOffset(30)).toBe(8);
  });
});

describe('blocking overlays (BR-PSH-007)', () => {
  const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

  afterEach(() => alertSpy.mockClear());

  function shownButtons(): AlertButton[] {
    return alertSpy.mock.calls[0]?.[2] ?? [];
  }

  it('should report an open overlay until it closes', () => {
    const close = openBlockingOverlay();
    expect(isBlockingOverlayOpen()).toBe(true);

    close();
    close();

    expect(isBlockingOverlayOpen()).toBe(false);
  });

  it('should count an Alert as open until one of its buttons is pressed', () => {
    const onConfirm = jest.fn();
    showAlert('Sair da conta?', undefined, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', onPress: onConfirm },
    ]);
    expect(isBlockingOverlayOpen()).toBe(true);

    shownButtons()[1]?.onPress?.();

    expect(onConfirm).toHaveBeenCalled();
    expect(isBlockingOverlayOpen()).toBe(false);
  });

  it('should close an Alert with the default OK button', () => {
    showAlert('Não foi possível abrir a galeria.');

    expect(shownButtons().map(button => button.text)).toEqual(['OK']);
    shownButtons()[0]?.onPress?.();
    expect(isBlockingOverlayOpen()).toBe(false);
  });

  it('should close an Alert dismissed by tapping outside', () => {
    const onDismiss = jest.fn();
    showAlert('Erro', undefined, undefined, { cancelable: true, onDismiss });

    alertSpy.mock.calls[0]?.[3]?.onDismiss?.();

    expect(onDismiss).toHaveBeenCalled();
    expect(isBlockingOverlayOpen()).toBe(false);
  });
});
