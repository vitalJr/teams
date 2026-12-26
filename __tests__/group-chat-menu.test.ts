import { groupChatMenuItems } from '../src/hooks/useGroupChatMenu';
import { newConversationItems } from '../src/hooks/useNewConversationMenu';

const noop = () => undefined;

describe('groupChatMenuItems (screens.md §26.4)', () => {
  it('should show "Dados do grupo", "Sair do grupo" and "Apagar conversa" to an active member', () => {
    const items = groupChatMenuItems({
      onOpenInfo: noop,
      onLeave: noop,
      onClear: noop,
    });
    expect(items.map(item => item.label)).toEqual([
      'Dados do grupo',
      'Sair do grupo',
      'Apagar conversa',
    ]);
    expect(items[1]).toMatchObject({
      icon: 'exit-outline',
      isDestructive: true,
    });
  });

  it('should not offer "Sair do grupo" to someone who left', () => {
    const items = groupChatMenuItems({ onOpenInfo: noop, onClear: noop });
    expect(items.map(item => item.label)).toEqual([
      'Dados do grupo',
      'Apagar conversa',
    ]);
  });

  it('should be empty while nothing is known', () => {
    expect(groupChatMenuItems({})).toEqual([]);
  });
});

describe('newConversationItems (D48)', () => {
  it('should offer "Novo grupo" and "Adicionar contato"', () => {
    const onNewGroup = jest.fn();
    const items = newConversationItems({ onNewGroup, onAddContact: noop });
    expect(items.map(item => [item.label, item.icon])).toEqual([
      ['Novo grupo', 'people-outline'],
      ['Adicionar contato', 'person-add-outline'],
    ]);
    items[0]?.onPress();
    expect(onNewGroup).toHaveBeenCalledTimes(1);
  });
});
