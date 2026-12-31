import { useHeaderHeight } from '@react-navigation/elements';
import React, { useCallback, useEffect, useLayoutEffect, useMemo } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import { ChatFooter } from '../../components/chat/ChatFooter';
import { ChatHeaderTitle } from '../../components/chat/ChatHeaderTitle';
import { ChatOptionsButton } from '../../components/chat/ChatOptionsButton';
import { ChatSkeleton } from '../../components/chat/ChatSkeleton';
import { ContactActionsSheet } from '../../components/contacts/ContactActionsSheet';
import { FailedMessageSheet } from '../../components/chat/FailedMessageSheet';
import { ImageSendPreview } from '../../components/chat/ImageSendPreview';
import { MessageList } from '../../components/chat/MessageList';
import { sizes, type ColorTokens } from '../../components/theme';
import {
  ActionSheet,
  ConnectionBanner,
  EmptyState,
  ErrorState,
} from '../../components/ui';
import { useCurrentUser } from '../../hooks/useAuth';
import { isInBlockedList, useBlockedUsers } from '../../hooks/useBlockedUsers';
import { useChatAccess } from '../../hooks/useChatAccess';
import { useChatContactMenu } from '../../hooks/useChatContactMenu';
import { useChatImages } from '../../hooks/useChatImages';
import { useComposerDraft } from '../../hooks/useComposerDraft';
import { useContactPresence } from '../../hooks/useContactPresence';
import {
  useDeletedUser,
  useWasDeletedWhileOpen,
} from '../../hooks/useDeletedUsers';
import { useContactPrivacySettings } from '../../hooks/useContactPrivacySettings';
import { useChatMessages } from '../../hooks/useChatMessages';
import { useChatPartnerCopy } from '../../hooks/useChatPartnerCopy';
import { useClearConversation } from '../../hooks/useClearConversation';
import { useChatMute } from '../../hooks/useConversationMute';
import { useChatPin } from '../../hooks/useConversationPin';
import { useIsOffline } from '../../hooks/useConnection';
import { useImageSend } from '../../hooks/useImageSend';
import { useMarkChatAsRead } from '../../hooks/useMarkChatAsRead';
import { useMessageEdit } from '../../hooks/useMessageEdit';
import { useMessageMenu } from '../../hooks/useMessageMenu';
import { useNow } from '../../hooks/useNow';
import {
  useFailedMessageMenu,
  useSendImage,
  useSendMessage,
} from '../../hooks/useOutbox';
import { usePublicProfiles } from '../../hooks/usePublicProfiles';
import { useReadOnlyNotice } from '../../hooks/useReadOnlyNotice';
import { useReadReceipts } from '../../hooks/useReadReceipts';
import { useReturnedText } from '../../hooks/useReturnedText';
import { useThemedStyles } from '../../hooks/useTheme';
import { useChatTypers, useTypingSender } from '../../hooks/useTyping';
import { DELETED_USER_NAME } from '../../lib/deleted-users';
import { chatIdFor } from '../../lib/keys';
import { presenceSubtitle } from '../../lib/presence';
import { newestIncomingId } from '../../lib/read-receipts';
import { chatDisplayName } from '../../lib/public-profiles';
import { typingLabel } from '../../lib/typing';
import { MESSAGE_MAX_LENGTH } from '../../modules/chat/chat.schema';
import type { RootScreenProps } from '../../navigation/types';

export function ChatScreen({ navigation, route }: RootScreenProps<'Chat'>) {
  const { contactId, name: openedWith } = route.params;
  const styles = useThemedStyles(createStyles);
  const user = useCurrentUser();
  const headerHeight = useHeaderHeight();
  const isOffline = useIsOffline();
  const { live, messages, newest, isEmpty, edge, loadOlder } =
    useChatMessages(contactId);
  const chatId = chatIdFor(user.uid, contactId);
  const pressImage = useChatImages(chatId);
  const send = useSendMessage(contactId);
  const draft = useComposerDraft();
  // A prévia fica fora do rodapé: se a conversa virar somente leitura com ela
  // aberta, o envio segue e falha com o motivo do texto (FR-ATT-006).
  const sendImage = useSendImage(contactId);
  const imageSend = useImageSend(sendImage, {
    take: draft.take,
    restore: draft.restore,
  });
  const failedMenu = useFailedMessageMenu();
  // Só o "somente leitura" confirmado troca o campo pelo aviso (FR-CON-001):
  // carregando ou sem conexão, o campo continua e as regras decidem o envio.
  const access = useChatAccess(contactId);
  // Conta excluída (FR-DEL-002): escuta o marcador com o chat aberto, para o
  // campo virar o aviso na hora. Sem marcador, nada muda.
  const isPartnerDeleted = useDeletedUser(contactId, { isLive: true });
  const isPartnerDeletedWhileOpen = useWasDeletedWhileOpen(contactId);
  const isReadOnly = access === 'readOnly' || isPartnerDeleted;
  const summary = useChatPartnerCopy(contactId);
  // Só com a conversa aberta confirmada: enquanto carrega, uma conversa
  // somente leitura não pode mostrar o nome do perfil (BR-PRF-005).
  const publicProfiles = usePublicProfiles(
    access === 'open' ? [contactId] : [],
  );
  const publicPerson = publicProfiles.get(contactId);
  const name = isPartnerDeleted
    ? DELETED_USER_NAME
    : chatDisplayName({
        isReadOnly,
        openedWith,
        summaryName:
          summary.status === 'ready' ? summary.data?.name : undefined,
        publicName: publicPerson?.name,
      });
  useReturnedText(chatId, access, draft.restore);
  const blockedUsers = useBlockedUsers();
  const isBlocked = isInBlockedList(blockedUsers, contactId);
  // Presença só com contato, sem bloqueio e sem conta excluída; some sem a
  // minha conexão (§23.1, D37, §16.1).
  const canSeePartner = access === 'open' && !isBlocked && !isPartnerDeleted;
  const presence = useContactPresence(contactId, canSeePartner);
  const contactPrivacy = useContactPrivacySettings(contactId, canSeePartner);
  // A cada minuto: "hoje às 23:50" vira "ontem às 23:50" na meia-noite (BR-PRS-009).
  const now = useNow(60_000);
  const subtitle = presenceSubtitle({ presence, isOffline, now }) ?? undefined;
  // "digitando…" só onde posso enviar: somente leitura e bloqueio não mostram (§28).
  const canType = canSeePartner;
  const typers = useChatTypers(chatId, canType && !isOffline);
  const typingText = typingLabel(typers, false) ?? undefined;
  // As três entradas abrem a mesma rota (screens.md §12.1).
  const openProfile = useCallback(
    () =>
      navigation.navigate('ContactProfile', {
        contactId,
        name,
        from: 'chat',
      }),
    [navigation, contactId, name],
  );
  const { confirmClear } = useClearConversation();
  // Assim que a gravação sai, volta para a lista de origem, que mostra o aviso.
  const wasArchived =
    summary.status === 'ready' && summary.data?.archivedAt !== undefined;
  const clearConversation = useCallback(() => {
    const { routes, index } = navigation.getState();
    confirmClear(chatId, {
      isAboveTabBar: routes[index - 1]?.name === 'Home',
      wasArchived,
      onStarted: () => navigation.goBack(),
    });
  }, [navigation, confirmClear, chatId, wasArchived]);
  // Vale em somente leitura e com bloqueio; o W50 precisa do resumo.
  const mute = useChatMute(
    chatId,
    summary.status === 'ready' ? summary.data : undefined,
  );
  const pin = useChatPin(chatId);
  const contactMenu = useChatContactMenu(
    { id: contactId, name },
    {
      canRemove: !isReadOnly,
      canBlock: !isBlocked,
      onViewProfile: openProfile,
      onTogglePin: pin.onTogglePin,
      isPinned: pin.isPinned,
      onToggleMute: mute.onToggleMute,
      isMuted: mute.isMuted,
      // Vale em somente leitura e com bloqueio; o W19 precisa do resumo.
      onClearConversation:
        summary.status === 'ready' && summary.data !== null
          ? clearConversation
          : undefined,
    },
  );
  // Sem o resumo lido não há "Apagar" nem "Editar": o W16 sairia sem a
  // marca da última e o W14 não saberia se reescreve a prévia.
  const summaryLastMessageId =
    summary.status === 'ready'
      ? summary.data?.lastMessageId ?? null
      : undefined;
  const recipients = useMemo(() => [contactId], [contactId]);
  const edit = useMessageEdit({
    chatId,
    recipients,
    summaryLastMessageId,
    isReadOnly,
    draft,
    messages,
  });
  // Editando, o texto do campo não é uma nova mensagem: sem "digitando…" (P-PRS-D3 = A).
  const isEditing = edit.composerEditing !== undefined;
  useTypingSender(chatId, canType && !isEditing, draft.text);
  // "Apagar para mim" vale também em conversa somente leitura e com bloqueio
  // (W16); "Editar" e "Apagar para todos", não (BR-MSG-013).
  const messageMenu = useMessageMenu(chatId, summaryLastMessageId, {
    // Enquanto os contatos carregam, também sem "Editar" (D51).
    isReadOnly: access !== 'open' || isPartnerDeleted,
    onEdit: edit.start,
    recipients,
  });
  const readOnlyNotice = useReadOnlyNotice(
    { id: contactId, name },
    blockedUsers,
    isPartnerDeleted,
    isPartnerDeletedWhileOpen,
  );

  // A conta foi excluída com o chat aberto: o teclado fecha com o campo (§16.1).
  useEffect(() => {
    if (isPartnerDeleted) {
      Keyboard.dismiss();
    }
  }, [isPartnerDeleted]);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: name,
      headerTitle: headerTitleFor({
        name,
        uid: contactId,
        photo: publicPerson?.photo,
        subtitle,
        typingText,
        onPress: openProfile,
        isDeleted: isPartnerDeleted,
        isMuted: mute.isMuted,
      }),
      // Sem "…" na conta excluída, com o mesmo espaço para o título não pular.
      headerRight: isPartnerDeleted
        ? headerSpacer
        : optionsButtonFor(contactMenu.open),
    });
  }, [
    navigation,
    name,
    contactId,
    publicPerson?.photo,
    subtitle,
    typingText,
    openProfile,
    contactMenu.open,
    isPartnerDeleted,
    mute.isMuted,
  ]);

  const isNewChat = live.status === 'ready' && isEmpty;
  // Sem a página do servidor (ex.: abriu o chat sem internet), as minhas
  // mensagens "enviando" já aparecem; o topo mostra que o resto está carregando.
  const isPendingOnly = live.status === 'loading' && messages.length > 0;
  const showsList = (live.status === 'ready' && !isNewChat) || isPendingOnly;
  // Confirmação de leitura só onde posso enviar (BR-PRS-011): somente
  // leitura e bloqueio só zeram o contador e mostram ✓.
  useMarkChatAsRead(chatId, live.status === 'ready', {
    canWriteReadReceipt: canType,
    newestIncomingId: newestIncomingId(messages, user.uid),
  });
  const readers = useMemo(() => [{ uid: contactId }], [contactId]);
  const isReadByOthers = useReadReceipts(
    chatId,
    readers,
    canType,
    contactPrivacy?.updatedAt,
  );

  // A bolha aparece na hora como "enviando" e o campo fica livre (FR-DLV-001).
  const handleSend = () => draft.submit(send.send);

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={headerHeight}
    >
      <ConnectionBanner isVisible={isOffline} />
      <View style={styles.messages}>
        {live.status === 'loading' && !isPendingOnly && <ChatSkeleton />}
        {live.status === 'error' && (
          <ErrorState message={live.message} onRetry={live.retry} />
        )}
        {isNewChat && (
          <EmptyState
            icon="chatbubbles-outline"
            title="Início da conversa"
            description={`Diga olá para ${name}!`}
          />
        )}
        {showsList && (
          <MessageList
            chatId={chatId}
            messages={messages}
            newestMessage={newest}
            canDelete={messageMenu.canDelete}
            canEdit={messageMenu.canEdit}
            myUid={user.uid}
            isReadByOthers={isReadByOthers}
            partnerName={name}
            historyEdge={isPendingOnly ? 'loading' : edge}
            onLoadOlder={loadOlder}
            onPressFailed={failedMenu.open}
            onPressImage={pressImage}
            onLongPressMessage={messageMenu.open}
            onMessageMenuAction={messageMenu.run}
          />
        )}
      </View>

      {/* O rascunho fica no estado da tela: se o contato voltar com o chat
          aberto, o texto reaparece; sair da tela o perde (BR-DLV-006). */}
      <ChatFooter
        isReadOnly={isReadOnly}
        readOnlyNotice={readOnlyNotice}
        sendError={send.error}
        composer={{
          text: draft.text,
          onChangeText: draft.onChangeText,
          onSend: handleSend,
          maxLength: MESSAGE_MAX_LENGTH,
          autoFocus: isNewChat,
          onAttach: imageSend.openSheet,
          editing: edit.composerEditing,
        }}
      />
      <ActionSheet {...imageSend.sheet} />
      {imageSend.preview !== null && (
        <ImageSendPreview
          uri={imageSend.preview.image.uri}
          caption={imageSend.preview.caption}
          onChangeCaption={imageSend.setCaption}
          maxLength={MESSAGE_MAX_LENGTH}
          isSending={imageSend.isSending}
          onCancel={imageSend.cancel}
          onSend={imageSend.send}
        />
      )}
      <ContactActionsSheet
        {...contactMenu.sheet}
        // Fecha sozinho quando a conta é excluída com ele aberto (§16.1).
        contactName={isPartnerDeleted ? null : contactMenu.sheet.contactName}
      />
      <ActionSheet {...messageMenu.sheet} />
      <FailedMessageSheet
        isVisible={failedMenu.selected !== null}
        canRetry={failedMenu.selected?.canRetry ?? false}
        canDelete={failedMenu.selected?.canDelete ?? false}
        onRetry={failedMenu.retry}
        onDelete={failedMenu.discard}
        onClose={failedMenu.close}
      />
    </KeyboardAvoidingView>
  );
}

/**
 * Avatar + nome exibido no cabeçalho (o nome muda ao vivo, BR-PRF-003) e a
 * presença como subtítulo; o toque abre o Perfil do contato.
 */
function headerTitleFor(props: React.ComponentProps<typeof ChatHeaderTitle>) {
  return () => <ChatHeaderTitle {...props} />;
}

/** Lugar vazio do "…" (conta excluída): o título fica onde estava. */
function headerSpacer() {
  return <View style={headerSpacerStyle} />;
}

const headerSpacerStyle = { width: sizes.touchTarget };

/** "Mais opções": sempre presente no 1:1, com pelo menos "Ver perfil" (§12.1). */
function optionsButtonFor(onPress: () => void) {
  return () => <ChatOptionsButton onPress={onPress} />;
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    messages: { flex: 1 },
  });
