import {
  noticeContentFor,
  shouldShowNotice,
  type NoticeContext,
} from '../src/modules/notices/in-app-notices';
import type {
  MessageNoticeEvent,
  NoticeEvent,
} from '../src/modules/notices/notice-events';
import type { ScrapNoticeEvent } from '../src/modules/notices/scrap-notices';
import type { TestimonialNoticeEvent } from '../src/modules/notices/testimonial-notices';

const MY_UID = 'me';
const ANA_UID = 'ana';

const messageFromAna: MessageNoticeEvent = {
  kind: 'message',
  peerUid: ANA_UID,
  senderUid: ANA_UID,
  name: 'Ana',
  messageType: 'text',
  text: 'Oi, tudo bem?',
  isArchived: false,
  isMuted: false,
};

const requestFromBia: NoticeEvent = {
  kind: 'requestReceived',
  fromUid: 'bia',
  name: 'Bia',
};

const acceptedByCaio: NoticeEvent = {
  kind: 'requestAccepted',
  contactUid: 'caio',
  name: 'Caio',
};

/** App aberto, conectado, nas abas, com Ana e Caio nos contatos. */
const idleContext: NoticeContext = {
  myUid: MY_UID,
  openChatPeerUid: null,
  contactIds: new Set([ANA_UID, 'caio']),
  isQuiet: false,
  isOfflineBannerVisible: false,
  isBlockingOverlayOpen: false,
};

const contextWith = (changes: Partial<NoticeContext>): NoticeContext => ({
  ...idleContext,
  ...changes,
});

describe('shouldShowNotice', () => {
  describe('new message (FR-PSH-001)', () => {
    it('should show a message from a contact while I am on another tab', () => {
      expect(shouldShowNotice(messageFromAna, idleContext)).toBe(true);
    });

    it('should show a message while another chat is open', () => {
      expect(
        shouldShowNotice(
          messageFromAna,
          contextWith({ openChatPeerUid: 'caio' }),
        ),
      ).toBe(true);
    });

    it('should not show a message while that same chat is open', () => {
      expect(
        shouldShowNotice(
          messageFromAna,
          contextWith({ openChatPeerUid: ANA_UID }),
        ),
      ).toBe(false);
    });

    it('should not show my own message sent from another device (BR-PSH-002)', () => {
      expect(
        shouldShowNotice({ ...messageFromAna, senderUid: MY_UID }, idleContext),
      ).toBe(false);
    });

    it('should not show a message from someone I blocked (BR-PSH-002)', () => {
      expect(
        shouldShowNotice(
          messageFromAna,
          contextWith({ contactIds: new Set(['caio']) }),
        ),
      ).toBe(false);
    });

    it('should not show a message of an archived conversation (BR-PSH-002, D-MSG-1)', () => {
      expect(
        shouldShowNotice({ ...messageFromAna, isArchived: true }, idleContext),
      ).toBe(false);
    });

    it('should not show a message of a muted conversation (BR-MUT-003)', () => {
      expect(
        shouldShowNotice({ ...messageFromAna, isMuted: true }, idleContext),
      ).toBe(false);
    });

    it('should show the message again after the notices are reactivated', () => {
      expect(
        shouldShowNotice({ ...messageFromAna, isMuted: false }, idleContext),
      ).toBe(true);
    });

    it('should not show a system message of an archived conversation', () => {
      expect(
        shouldShowNotice(
          { ...messageFromAna, messageType: 'system', isArchived: true },
          idleContext,
        ),
      ).toBe(false);
    });
  });

  describe('for every kind of event', () => {
    const allEvents: [string, NoticeEvent][] = [
      ['message', messageFromAna],
      ['request received', requestFromBia],
      ['request accepted', acceptedByCaio],
    ];

    it.each(allEvents)(
      'should not show a %s while the app is in the background or reconnecting (FR-PSH-003, BR-PSH-006)',
      (_label, event) => {
        expect(shouldShowNotice(event, contextWith({ isQuiet: true }))).toBe(
          false,
        );
      },
    );

    it.each(allEvents)(
      'should not show a %s while an ActionSheet, preview, viewer or Alert is open (BR-PSH-007)',
      (_label, event) => {
        expect(
          shouldShowNotice(event, contextWith({ isBlockingOverlayOpen: true })),
        ).toBe(false);
      },
    );

    it.each(allEvents)(
      'should not show a %s while the "Sem conexão" banner is visible (D36)',
      (_label, event) => {
        expect(
          shouldShowNotice(
            event,
            contextWith({ isOfflineBannerVisible: true }),
          ),
        ).toBe(false);
      },
    );
  });

  describe('requests (FR-PSH-002)', () => {
    it('should show a received request on any screen, including Recebidos (BR-PSH-008)', () => {
      expect(shouldShowNotice(requestFromBia, idleContext)).toBe(true);
    });

    it('should show a received request while a chat is open', () => {
      expect(
        shouldShowNotice(
          requestFromBia,
          contextWith({ openChatPeerUid: ANA_UID }),
        ),
      ).toBe(true);
    });

    it('should show that my request was accepted', () => {
      expect(shouldShowNotice(acceptedByCaio, idleContext)).toBe(true);
    });
  });
});

describe('noticeContentFor (screens.md §19)', () => {
  it('should show the name and the text of a text message', () => {
    expect(noticeContentFor(messageFromAna)).toEqual({
      leading: { kind: 'avatar', name: 'Ana', uid: ANA_UID, photo: undefined },
      title: 'Ana',
      text: 'Oi, tudo bem?',
      textIcon: undefined,
      announcement: 'Nova mensagem de Ana: Oi, tudo bem?',
      hint: 'Abre a conversa.',
      target: { kind: 'chat', contactId: ANA_UID, name: 'Ana' },
    });
  });

  it('should cut a 150-character text at 100 characters plus "…" (BR-PSH-001)', () => {
    const content = noticeContentFor({
      ...messageFromAna,
      text: 'a'.repeat(150),
    });

    expect(content.text).toBe(`${'a'.repeat(100)}…`);
    expect(content.announcement).toBe(
      `Nova mensagem de Ana: ${'a'.repeat(100)}…`,
    );
  });

  it('should keep a text of exactly 100 characters whole', () => {
    const text = 'b'.repeat(100);

    expect(noticeContentFor({ ...messageFromAna, text }).text).toBe(text);
  });

  it('should show "Foto" with the image icon for an image without caption', () => {
    const content = noticeContentFor({
      ...messageFromAna,
      messageType: 'image',
      text: '',
    });

    expect(content.text).toBe('Foto');
    expect(content.textIcon).toBe('image-outline');
    expect(content.announcement).toBe('Nova mensagem de Ana: Foto');
  });

  it('should show the caption with the image icon for an image with caption', () => {
    const content = noticeContentFor({
      ...messageFromAna,
      messageType: 'image',
      text: 'Praia',
    });

    expect(content.text).toBe('Praia');
    expect(content.textIcon).toBe('image-outline');
    expect(content.announcement).toBe('Nova mensagem de Ana: Foto, Praia');
  });

  it('should use the contact photo when it is known', () => {
    const content = noticeContentFor({ ...messageFromAna, photo: 'data:x' });

    expect(content.leading).toEqual({
      kind: 'avatar',
      name: 'Ana',
      uid: ANA_UID,
      photo: 'data:x',
    });
  });

  it('should describe a received request and open Pedidos → Recebidos', () => {
    expect(noticeContentFor(requestFromBia)).toEqual({
      leading: { kind: 'icon', icon: 'person-add-outline' },
      title: 'Novo pedido',
      text: 'Bia quer adicionar você.',
      announcement: 'Novo pedido. Bia quer adicionar você.',
      hint: 'Abre os pedidos recebidos.',
      target: { kind: 'receivedRequests' },
    });
  });

  it('should describe an accepted request and open the chat', () => {
    expect(noticeContentFor(acceptedByCaio)).toEqual({
      leading: { kind: 'icon', icon: 'people-outline' },
      title: 'Pedido aceito',
      text: 'Caio aceitou seu pedido.',
      announcement: 'Pedido aceito. Caio aceitou seu pedido.',
      hint: 'Abre a conversa.',
      target: { kind: 'chat', contactId: 'caio', name: 'Caio' },
    });
  });
});

describe('new scrap notice (STEP-SOC-02, BR-SOC-013)', () => {
  const scrapFromBruno: ScrapNoticeEvent = {
    kind: 'scrap',
    ownerUid: MY_UID,
    scrapId: 's1',
    authorUid: 'bruno',
    authorName: 'Bruno',
    text: 'Feliz aniversário!',
    isAuthorDeleted: false,
  };

  it('should show a new scrap while I am on another screen', () => {
    expect(shouldShowNotice(scrapFromBruno, idleContext)).toBe(true);
  });

  it('should show it while the scraps of another profile are open', () => {
    expect(
      shouldShowNotice(scrapFromBruno, contextWith({ openScrapsOwnerUid: 'carla' })),
    ).toBe(true);
  });

  it('should not show it while "Meus recados" is the visible screen (Q-SOC-7 = A)', () => {
    expect(
      shouldShowNotice(scrapFromBruno, contextWith({ openScrapsOwnerUid: MY_UID })),
    ).toBe(false);
  });

  it('should not show a scrap of someone I blocked', () => {
    expect(
      shouldShowNotice(scrapFromBruno, contextWith({ blockedIds: new Set(['bruno']) })),
    ).toBe(false);
  });

  it('should not show a scrap of a deleted author', () => {
    expect(
      shouldShowNotice({ ...scrapFromBruno, isAuthorDeleted: true }, idleContext),
    ).toBe(false);
  });

  it('should respect the quiet period, the offline banner and open overlays', () => {
    expect(shouldShowNotice(scrapFromBruno, contextWith({ isQuiet: true }))).toBe(false);
    expect(
      shouldShowNotice(scrapFromBruno, contextWith({ isOfflineBannerVisible: true })),
    ).toBe(false);
    expect(
      shouldShowNotice(scrapFromBruno, contextWith({ isBlockingOverlayOpen: true })),
    ).toBe(false);
  });

  it('should show "Novo recado de {nome}" with the text and open "Meus recados"', () => {
    const content = noticeContentFor(scrapFromBruno);
    expect(content).toEqual({
      leading: { kind: 'avatar', name: 'Bruno', uid: 'bruno', photo: undefined },
      title: 'Novo recado de Bruno',
      text: 'Feliz aniversário!',
      announcement: 'Novo recado de Bruno: Feliz aniversário!',
      hint: 'Abre seus recados.',
      target: { kind: 'myScraps', ownerUid: MY_UID },
    });
  });
});

describe('pending testimonial notice (STEP-SOC-03, BR-SOC-013)', () => {
  const testimonialFromBruno: TestimonialNoticeEvent = {
    kind: 'testimonial',
    ownerUid: MY_UID,
    authorUid: 'bruno',
    authorName: 'Bruno',
    isEdit: false,
    isAuthorDeleted: false,
  };

  it('should show a new pending testimonial while I am on another screen', () => {
    expect(shouldShowNotice(testimonialFromBruno, idleContext)).toBe(true);
  });

  it('should show it while the testimonials of another profile are open', () => {
    expect(
      shouldShowNotice(
        testimonialFromBruno,
        contextWith({ openTestimonialsOwnerUid: 'carla' }),
      ),
    ).toBe(true);
  });

  it('should not show it while my testimonials are visible, in any segment (Q-SOC-7 = A)', () => {
    expect(
      shouldShowNotice(
        testimonialFromBruno,
        contextWith({ openTestimonialsOwnerUid: MY_UID }),
      ),
    ).toBe(false);
  });

  it('should still show it while my scraps are open', () => {
    expect(
      shouldShowNotice(testimonialFromBruno, contextWith({ openScrapsOwnerUid: MY_UID })),
    ).toBe(true);
  });

  it('should not show a testimonial of someone I blocked or of a deleted author', () => {
    expect(
      shouldShowNotice(testimonialFromBruno, contextWith({ blockedIds: new Set(['bruno']) })),
    ).toBe(false);
    expect(
      shouldShowNotice({ ...testimonialFromBruno, isAuthorDeleted: true }, idleContext),
    ).toBe(false);
  });

  it('should follow the quiet period, the offline banner and blocking overlays', () => {
    expect(shouldShowNotice(testimonialFromBruno, contextWith({ isQuiet: true }))).toBe(false);
    expect(
      shouldShowNotice(testimonialFromBruno, contextWith({ isOfflineBannerVisible: true })),
    ).toBe(false);
    expect(
      shouldShowNotice(testimonialFromBruno, contextWith({ isBlockingOverlayOpen: true })),
    ).toBe(false);
  });

  it('should show "Novo depoimento de {nome}" and open my pending testimonials', () => {
    expect(noticeContentFor(testimonialFromBruno)).toEqual({
      leading: { kind: 'avatar', name: 'Bruno', uid: 'bruno', photo: undefined },
      title: 'Novo depoimento de Bruno',
      text: 'Aguardando sua aprovação.',
      announcement: 'Novo depoimento de Bruno. Aguardando sua aprovação.',
      hint: 'Abre seus depoimentos pendentes.',
      target: { kind: 'myPendingTestimonials', ownerUid: MY_UID },
    });
  });

  it('should show "{nome} editou o depoimento" for an edited one', () => {
    expect(noticeContentFor({ ...testimonialFromBruno, isEdit: true }).title).toBe(
      'Bruno editou o depoimento',
    );
  });
});
