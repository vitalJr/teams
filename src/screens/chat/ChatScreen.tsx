import { useHeaderHeight } from '@react-navigation/elements';
import React, { useCallback, useLayoutEffect } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { ChatFooter } from '../../components/chat/ChatFooter';
import { ChatHeaderTitle } from '../../components/chat/ChatHeaderTitle';
import { ChatOptionsButton } from '../../components/chat/ChatOptionsButton';
import { ChatSkeleton } from '../../components/chat/ChatSkeleton';
import { ContactActionsSheet } from '../../components/contacts/ContactActionsSheet';
import { FailedMessageSheet } from '../../components/chat/FailedMessageSheet';
import { ImageSendPreview } from '../../components/chat/ImageSendPreview';
import { MessageList } from '../../components/chat/MessageList';
import type { ColorTokens } from '../../components/theme';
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
import { useChatMessages } from '../../hooks/useChatMessages';
import { useChatPartnerCopy } from '../../hooks/useChatPartnerCopy';
import { useIsOffline } from '../../hooks/useConnection';
import { useImageSend } from '../../hooks/useImageSend';
import { useMarkChatAsRead } from '../../hooks/useMarkChatAsRead';
import { useFailedMessageMenu, useSendMessage } from '../../hooks/useOutbox';
import { usePublicProfiles } from '../../hooks/usePublicProfiles';
import { useReadOnlyNotice } from '../../hooks/useReadOnlyNotice';
import { useReturnedText } from '../../hooks/useReturnedText';
import { useThemedStyles } from '../../hooks/useTheme';
import { chatIdFor } from '../../lib/keys';
import { chatDisplayName } from '../../lib/public-profiles';
import { MESSAGE_MAX_LENGTH } from '../../modules/chat/chat.schema';
import type { RootScreenProps } from '../../navigation/types';

export function ChatScreen({ navigation, route }: RootScreenProps<'Chat'>) {
  const { contactId, name: openedWith } = route.params;
  const styles = useThemedStyles(createStyles);
  const user = useCurrentUser();
  const headerHeight = useHeaderHeight();
  const isOffline = useIsOffline();
  const { live, messages, edge, loadOlder } = useChatMessages(contactId);
  const chatId = chatIdFor(user.uid, contactId);
  const pressImage = useChatImages(chatId);
  const send = useSendMessage(contactId);
  const draft = useComposerDraft();
  // A prévia fica fora do rodapé: se a conversa virar somente leitura com ela
  // aberta, o envio segue e falha com o motivo do texto (FR-ATT-006).
  const imageSend = useImageSend(contactId, {
    take: draft.take,
    restore: draft.restore,
  });
  const failedMenu = useFailedMessageMenu();
  // Só o "somente leitura" confirmado troca o campo pelo aviso (FR-CON-001):
  // carregando ou sem conexão, o campo continua e as regras decidem o envio.
  const access = useChatAccess(contactId);
  const isReadOnly = access === 'readOnly';
  const summary = useChatPartnerCopy(contactId);
  // Só com a conversa aberta confirmada: enquanto carrega, uma conversa
  // somente leitura não pode mostrar o nome do perfil (BR-PRF-005).
  const publicProfiles = usePublicProfiles(
    access === 'open' ? [contactId] : [],
  );
  const publicPerson = publicProfiles.get(contactId);
  const name = chatDisplayName({
    isReadOnly,
    openedWith,
    summaryName: summary.status === 'ready' ? summary.data?.name : undefined,
    publicName: publicPerson?.name,
  });
  useReturnedText(contactId, access, draft.restore);
  const blockedUsers = useBlockedUsers();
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
  const contactMenu = useChatContactMenu(
    { id: contactId, name },
    {
      canRemove: !isReadOnly,
      canBlock: !isInBlockedList(blockedUsers, contactId),
      onViewProfile: openProfile,
    },
  );
  const readOnlyNotice = useReadOnlyNotice(
    { id: contactId, name },
    blockedUsers,
  );

  useLayoutEffect(() => {
    navigation.setOptions({
      title: name,
      headerTitle: headerTitleFor(
        name,
        contactId,
        publicPerson?.photo,
        openProfile,
      ),
      headerRight: optionsButtonFor(contactMenu.open),
    });
  }, [
    navigation,
    name,
    contactId,
    publicPerson?.photo,
    openProfile,
    contactMenu.open,
  ]);

  const isNewChat = live.status === 'ready' && messages.length === 0;
  // Sem a página do servidor (ex.: abriu o chat sem internet), as minhas
  // mensagens "enviando" já aparecem; o topo mostra que o resto está carregando.
  const isPendingOnly = live.status === 'loading' && messages.length > 0;
  const showsList = (live.status === 'ready' && !isNewChat) || isPendingOnly;
  useMarkChatAsRead(contactId, live.status === 'ready');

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
            myUid={user.uid}
            partnerName={name}
            historyEdge={isPendingOnly ? 'loading' : edge}
            onLoadOlder={loadOlder}
            onPressFailed={failedMenu.open}
            onPressImage={pressImage}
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
      <ContactActionsSheet {...contactMenu.sheet} />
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
 * Avatar + nome exibido no cabeçalho (o nome muda ao vivo, BR-PRF-003); o
 * toque abre o Perfil do contato.
 */
function headerTitleFor(
  name: string,
  uid: string,
  photo: string | undefined,
  onPress: () => void,
) {
  return () => (
    <ChatHeaderTitle name={name} uid={uid} photo={photo} onPress={onPress} />
  );
}

/** "Mais opções": sempre presente no 1:1, com pelo menos "Ver perfil" (§12.1). */
function optionsButtonFor(onPress: () => void) {
  return () => <ChatOptionsButton onPress={onPress} />;
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    messages: { flex: 1 },
  });
