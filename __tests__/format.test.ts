import {
  badgeLabel,
  conversationAccessibilityLabel,
  countedLabel,
  conversationPreview,
  conversationSearchFields,
  messageBodyText,
  UNSUPPORTED_MESSAGE_TEXT,
  unreadMessagesLabel,
  pendingTabLabel,
  tabAccessibilityLabel,
  unreadTabLabel,
} from '../src/lib/format';
import { filterBySearch } from '../src/lib/search';

describe('badgeLabel', () => {
  it('should hide the badge when the count is zero', () => {
    expect(badgeLabel(0)).toBeNull();
  });

  it('should show the exact count up to 99', () => {
    expect(badgeLabel(1)).toBe('1');
    expect(badgeLabel(99)).toBe('99');
  });

  it('should cap the label at 99+', () => {
    expect(badgeLabel(100)).toBe('99+');
  });
});

describe('messageBodyText', () => {
  it('should show the text of a text message', () => {
    expect(messageBodyText({ type: 'text', text: 'oi' })).toBe('oi');
  });

  it('should show a neutral notice for a type this version does not know', () => {
    expect(messageBodyText({ type: 'image', text: '' })).toBe(
      UNSUPPORTED_MESSAGE_TEXT,
    );
    expect(UNSUPPORTED_MESSAGE_TEXT).toBe(
      'Mensagem não suportada nesta versão.',
    );
  });
});

describe('conversationPreview', () => {
  const text = (senderUid: string) => ({
    type: 'text',
    text: 'Combinado!',
    senderUid,
  });

  it('should prefix "Você: " when the last message is mine', () => {
    expect(conversationPreview(text('ana'), 'ana')).toBe('Você: Combinado!');
  });

  it('should show only the text when the last message is from the other person', () => {
    expect(conversationPreview(text('bia'), 'ana')).toBe('Combinado!');
  });

  it('should prefix the unsupported message notice when it is mine', () => {
    const message = { type: 'image', text: '', senderUid: 'ana' };

    expect(conversationPreview(message, 'ana')).toBe(
      `Você: ${UNSUPPORTED_MESSAGE_TEXT}`,
    );
  });
});

describe('conversationSearchFields', () => {
  const conversation = (
    id: string,
    name: string,
    lastMessage: string,
    lastMessageType = 'text',
  ) => ({ id, name, lastMessage, lastMessageType });

  const meeting = conversation('1', 'Ana', 'Reunião às 10h');
  const lunch = conversation('2', 'Bruno', 'Almoço?');
  const photo = conversation('3', 'Carla', '', 'image');
  const list = [meeting, lunch, photo];

  const search = (term: string) =>
    filterBySearch(list, term, conversationSearchFields).map(c => c.id);

  it('should find "reunião" in the preview when typing "reuniao"', () => {
    expect(search('reuniao')).toEqual(['1']);
  });

  it('should find a conversation by the name', () => {
    expect(search('BRU')).toEqual(['2']);
  });

  it('should search the app label shown for unsupported messages', () => {
    expect(search('não suportada')).toEqual(['3']);
  });

  it('should not match the "Você:" prefix', () => {
    expect(search('voce')).toEqual([]);
  });

  it('should keep the original order when several conversations match', () => {
    expect(search('a')).toEqual(['1', '2', '3']);
  });
});

describe('unreadMessagesLabel', () => {
  it('should say nothing when there are no unread messages', () => {
    expect(unreadMessagesLabel(0)).toBeNull();
  });

  it('should use the singular for one message', () => {
    expect(unreadMessagesLabel(1)).toBe('1 mensagem não lida');
  });

  it('should use the plural up to 99 messages', () => {
    expect(unreadMessagesLabel(99)).toBe('99 mensagens não lidas');
  });

  it('should say "mais de 99" above 99 messages', () => {
    expect(unreadMessagesLabel(120)).toBe('mais de 99 mensagens não lidas');
  });
});

describe('unreadTabLabel', () => {
  it('should be only the title when nothing is unread', () => {
    expect(unreadTabLabel('Conversas', 0)).toBe('Conversas');
  });

  it('should use the singular for one conversation', () => {
    expect(unreadTabLabel('Conversas', 1)).toBe('Conversas, 1 não lida');
  });

  it('should use the plural for more than one conversation', () => {
    expect(unreadTabLabel('Conversas', 2)).toBe('Conversas, 2 não lidas');
  });

  it('should say "mais de 99" above 99', () => {
    expect(unreadTabLabel('Conversas', 100)).toBe(
      'Conversas, mais de 99 não lidas',
    );
  });
});

describe('conversationAccessibilityLabel', () => {
  it('should read the count after the name, then the preview and the date', () => {
    expect(
      conversationAccessibilityLabel({
        name: 'Ana',
        unreadCount: 3,
        preview: 'Combinado!',
        spokenDate: 'às 14:05',
      }),
    ).toBe('Ana, 3 mensagens não lidas, Combinado!, às 14:05');
  });

  it('should leave the count out when nothing is unread', () => {
    expect(
      conversationAccessibilityLabel({
        name: 'Bruno Lima',
        unreadCount: 0,
        preview: 'Até amanhã',
        spokenDate: 'ontem',
      }),
    ).toBe('Bruno Lima, Até amanhã, ontem');
  });
});

describe('pendingTabLabel', () => {
  it('should be only the title when there are no requests', () => {
    expect(pendingTabLabel('Pedidos', 0)).toBe('Pedidos');
  });

  it('should use the singular for one request', () => {
    expect(pendingTabLabel('Pedidos', 1)).toBe('Pedidos, 1 pendente');
  });

  it('should use the plural for several requests', () => {
    expect(pendingTabLabel('Pedidos', 4)).toBe('Pedidos, 4 pendentes');
  });

  it('should cap the count above 99', () => {
    expect(pendingTabLabel('Pedidos', 120)).toBe(
      'Pedidos, mais de 99 pendentes',
    );
  });
});

describe('tabAccessibilityLabel', () => {
  it('should be the plain title when the badge count drops to zero', () => {
    expect(tabAccessibilityLabel('Conversas', 0, unreadTabLabel)).toBe(
      'Conversas',
    );
  });

  it('should read one unread conversation', () => {
    expect(tabAccessibilityLabel('Conversas', 1, unreadTabLabel)).toBe(
      'Conversas, 1 não lida',
    );
  });

  it('should read many unread conversations', () => {
    expect(tabAccessibilityLabel('Conversas', 5, unreadTabLabel)).toBe(
      'Conversas, 5 não lidas',
    );
  });

  it('should be the plain title when no request is pending', () => {
    expect(tabAccessibilityLabel('Pedidos', 0, pendingTabLabel)).toBe(
      'Pedidos',
    );
  });

  it('should read the pending requests', () => {
    expect(tabAccessibilityLabel('Pedidos', 3, pendingTabLabel)).toBe(
      'Pedidos, 3 pendentes',
    );
  });

  it('should keep the default label for a tab without a badge', () => {
    expect(
      tabAccessibilityLabel('Contatos', undefined, unreadTabLabel),
    ).toBeUndefined();
  });
});

describe('countedLabel', () => {
  it('should add the count in parentheses', () => {
    expect(countedLabel('Enviados', 2)).toBe('Enviados (2)');
  });

  it('should show zero when the list is empty', () => {
    expect(countedLabel('Recebidos', 0)).toBe('Recebidos (0)');
  });

  it('should show only the title while the list loads', () => {
    expect(countedLabel('Recebidos', undefined)).toBe('Recebidos');
  });
});
