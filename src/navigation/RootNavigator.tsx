import { NavigationContainer } from '@react-navigation/native';
import {
  createNativeStackNavigator,
  type NativeStackNavigationOptions,
} from '@react-navigation/native-stack';
import React, { useMemo } from 'react';
import { ChatHeaderTitle } from '../components/chat/ChatHeaderTitle';
import { LoadingView } from '../components/ui';
import { useAccountDeletionState } from '../hooks/useAccountDeletion';
import { useAuthState } from '../hooks/useAuth';
import { useProfile } from '../hooks/useProfile';
import { useReduceMotion } from '../hooks/useReduceMotion';
import { useTheme } from '../hooks/useTheme';
import { AddContactScreen } from '../screens/contacts/AddContactScreen';
import { ChangePasswordScreen } from '../screens/account/ChangePasswordScreen';
import { DeleteAccountConfirmScreen } from '../screens/account/DeleteAccountConfirmScreen';
import { DeleteAccountScreen } from '../screens/account/DeleteAccountScreen';
import { DeletionIncompleteScreen } from '../screens/account/DeletionIncompleteScreen';
import { DeletionUncertainScreen } from '../screens/account/DeletionUncertainScreen';
import { EditProfileScreen } from '../screens/account/EditProfileScreen';
import { MyProfileScreen } from '../screens/account/MyProfileScreen';
import { ScrapsScreen } from '../screens/social/ScrapsScreen';
import { NewPostScreen } from '../screens/social/NewPostScreen';
import { PostLikesScreen } from '../screens/social/PostLikesScreen';
import { PostScreen } from '../screens/social/PostScreen';
import { PostPhotoViewerScreen } from '../screens/social/PostPhotoViewerScreen';
import { PhotosScreen } from '../screens/social/PhotosScreen';
import { VisitorsScreen } from '../screens/social/VisitorsScreen';
import { ReportScreen } from '../screens/social/ReportScreen';
import { TestimonialFormScreen } from '../screens/social/TestimonialFormScreen';
import { TestimonialsScreen } from '../screens/social/TestimonialsScreen';
import { BlockedUsersScreen } from '../screens/contacts/BlockedUsersScreen';
import { ArchivedConversationsScreen } from '../screens/chat/ArchivedConversationsScreen';
import {
  ConversationsScreen,
  conversationsScreenOptions,
} from '../screens/chat/ConversationsScreen';
import { ChatScreen } from '../screens/chat/ChatScreen';
import { GroupChatScreen } from '../screens/chat/GroupChatScreen';
import { AddGroupMembersScreen } from '../screens/groups/AddGroupMembersScreen';
import { GroupInfoScreen } from '../screens/groups/GroupInfoScreen';
import { NewGroupNameScreen } from '../screens/groups/NewGroupNameScreen';
import { NewGroupScreen } from '../screens/groups/NewGroupScreen';
import { RenameGroupScreen } from '../screens/groups/RenameGroupScreen';
import { ContactProfileScreen } from '../screens/contacts/ContactProfileScreen';
import { CompleteProfileScreen } from '../screens/auth/CompleteProfileScreen';
import { ForgotPasswordScreen } from '../screens/auth/ForgotPasswordScreen';
import { HomeScreen } from '../screens/home/HomeScreen';
import { ImageViewerScreen } from '../screens/chat/ImageViewerScreen';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { ProfileErrorScreen } from '../screens/auth/ProfileErrorScreen';
import { SignUpScreen } from '../screens/auth/SignUpScreen';
import { groupHeaderAccessibilityLabel } from '../lib/group-chat';
import { VISITORS_TITLE } from '../lib/visits';
import { AccountDeletionWatcher } from './AccountDeletionWatcher';
import { InAppNoticeWatcher } from './InAppNoticeWatcher';
import { navigationRef } from './navigationRef';
import { PresenceWatcher } from './PresenceWatcher';
import { VisitCleanupWatcher } from './VisitCleanupWatcher';
import { navigationThemeFor } from './navigationTheme';
import type { RootScreenProps, RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

// As telas disponíveis dependem da sessão: deslogado nunca alcança Home/Chat,
// e o botão "voltar" não leva de volta ao login depois de entrar.
// Logado, o perfil decide: sem perfil válido só existe "Complete seu cadastro",
// e se a leitura falhou só existe a tela de erro (BR-SEC-004 / BR-SEC-004a).
// Antes de tudo, a exclusão da conta: resultado incerto (BR-DEL-013) ou
// exclusão incompleta (BR-DEL-005) são as únicas telas da sessão.
export function RootNavigator() {
  const user = useAuthState();
  const profile = useProfile();
  const deletionPhase = useAccountDeletionState().phase;
  const theme = useTheme();
  const navigationTheme = useMemo(() => navigationThemeFor(theme), [theme]);
  const screenOptions = useMemo(
    () => ({ headerTintColor: theme.colors.primary }),
    [theme],
  );
  const isReducedMotion = useReduceMotion();
  const imageViewerOptions = useMemo(
    () => imageViewerOptionsFor(isReducedMotion),
    [isReducedMotion],
  );

  const sessionDeletion = user === null ? 'none' : deletionPhase;
  const isProfilePending =
    profile.status === 'loading' || profile.status === 'accountDeletion';
  if (
    user === undefined ||
    (user !== null && sessionDeletion === 'none' && isProfilePending)
  ) {
    return <LoadingView />;
  }

  return (
    <NavigationContainer ref={navigationRef} theme={navigationTheme}>
      <Stack.Navigator screenOptions={screenOptions}>
        {user === null ? (
          <>
            <Stack.Screen
              name="Login"
              component={LoginScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="SignUp"
              component={SignUpScreen}
              options={{ title: 'Criar conta' }}
            />
            <Stack.Screen
              name="ForgotPassword"
              component={ForgotPasswordScreen}
              options={{ title: 'Recuperar senha' }}
            />
          </>
        ) : sessionDeletion === 'uncertain' ? (
          <Stack.Screen
            name="DeletionUncertain"
            component={DeletionUncertainScreen}
            options={{ headerShown: false }}
          />
        ) : sessionDeletion === 'incomplete' ? (
          <Stack.Screen
            name="DeletionIncomplete"
            component={DeletionIncompleteScreen}
            options={{ headerShown: false }}
          />
        ) : profile.status === 'error' ? (
          <Stack.Screen
            name="ProfileError"
            component={ProfileErrorScreen}
            options={{ headerShown: false }}
          />
        ) : profile.status === 'incomplete' ? (
          <Stack.Screen
            name="CompleteProfile"
            component={CompleteProfileScreen}
            options={{ headerShown: false }}
          />
        ) : (
          <>
            <Stack.Screen
              name="Home"
              component={HomeScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="AddContact"
              component={AddContactScreen}
              options={{ title: 'Adicionar contato' }}
            />
            <Stack.Screen
              name="BlockedUsers"
              component={BlockedUsersScreen}
              options={{ title: 'Usuários bloqueados' }}
            />
            <Stack.Screen
              name="Conversations"
              component={ConversationsScreen}
              options={conversationsScreenOptions}
            />
            <Stack.Screen
              name="ArchivedConversations"
              component={ArchivedConversationsScreen}
              options={{ title: 'Arquivadas' }}
            />
            <Stack.Screen
              name="EditProfile"
              component={EditProfileScreen}
              options={{ title: 'Editar perfil' }}
            />
            <Stack.Screen
              name="MyProfile"
              component={MyProfileScreen}
              options={{ title: 'Meu perfil' }}
            />
            <Stack.Screen
              name="Scraps"
              component={ScrapsScreen}
              // O título ("Recados de {nome}" ou "Meus recados") vem da tela.
              options={{ title: 'Recados' }}
            />
            <Stack.Screen
              name="Testimonials"
              component={TestimonialsScreen}
              // O título ("Depoimentos de {nome}" ou "Meus depoimentos") vem da tela.
              options={{ title: 'Depoimentos' }}
            />
            <Stack.Screen
              name="TestimonialForm"
              component={TestimonialFormScreen}
              options={{ presentation: 'modal', title: 'Depoimento' }}
            />
            <Stack.Screen
              name="NewPost"
              component={NewPostScreen}
              options={{ presentation: 'modal', title: 'Nova postagem' }}
            />
            <Stack.Screen
              name="Report"
              component={ReportScreen}
              // O título ("Denunciar recado" etc.) vem da tela.
              options={{ presentation: 'modal', title: 'Denunciar' }}
            />
            <Stack.Screen
              name="Post"
              component={PostScreen}
              options={{ title: 'Postagem' }}
            />
            <Stack.Screen
              name="PostLikes"
              component={PostLikesScreen}
              options={{ title: 'Curtidas' }}
            />
            <Stack.Screen
              name="Photos"
              component={PhotosScreen}
              // O título ("Fotos de {nome}" ou "Minhas fotos") vem da tela.
              options={{ title: 'Fotos' }}
            />
            <Stack.Screen
              name="Visitors"
              component={VisitorsScreen}
              options={{ title: VISITORS_TITLE }}
            />
            <Stack.Screen
              name="ChangePassword"
              component={ChangePasswordScreen}
              options={{ title: 'Trocar senha' }}
            />
            <Stack.Screen
              name="DeleteAccount"
              component={DeleteAccountScreen}
              options={{ title: 'Excluir conta' }}
            />
            <Stack.Screen
              name="DeleteAccountConfirm"
              component={DeleteAccountConfirmScreen}
              options={{ title: 'Confirmar exclusão' }}
            />
            <Stack.Screen
              name="Chat"
              component={ChatScreen}
              options={chatOptions}
            />
            <Stack.Screen
              name="GroupChat"
              component={GroupChatScreen}
              options={groupChatOptions}
            />
            <Stack.Screen
              name="NewGroup"
              component={NewGroupScreen}
              options={{ title: 'Novo grupo' }}
            />
            <Stack.Screen
              name="NewGroupName"
              component={NewGroupNameScreen}
              options={{ title: 'Nome do grupo' }}
            />
            <Stack.Screen
              name="GroupInfo"
              component={GroupInfoScreen}
              options={{ title: 'Dados do grupo', headerShadowVisible: false }}
            />
            <Stack.Screen
              name="RenameGroup"
              component={RenameGroupScreen}
              options={{ title: 'Renomear grupo' }}
            />
            <Stack.Screen
              name="AddGroupMembers"
              component={AddGroupMembersScreen}
              options={{ title: 'Adicionar membros' }}
            />
            <Stack.Screen
              name="ContactProfile"
              component={ContactProfileScreen}
              // "…" (remover e bloquear) vem da tela enquanto é contato (D-SOC-10).
              options={{ title: 'Perfil' }}
            />
            <Stack.Screen
              name="ImageViewer"
              component={ImageViewerScreen}
              options={imageViewerOptions}
            />
            <Stack.Screen
              name="PostPhotoViewer"
              component={PostPhotoViewerScreen}
              options={imageViewerOptions}
            />
          </>
        )}
      </Stack.Navigator>
      {user !== null &&
        sessionDeletion === 'none' &&
        profile.status === 'complete' && (
          <>
            <AccountDeletionWatcher uid={user.uid} />
            <InAppNoticeWatcher />
            <PresenceWatcher uid={user.uid} />
            <VisitCleanupWatcher uid={user.uid} />
          </>
        )}
    </NavigationContainer>
  );
}

/** Header do chat: avatar + nome do contato. */
function chatOptions({
  route,
}: Pick<RootScreenProps<'Chat'>, 'route'>): NativeStackNavigationOptions {
  const { name, contactId } = route.params;
  return {
    title: name,
    headerTitle: () => <ChatHeaderTitle name={name} uid={contactId} />,
  };
}

/** Header do chat do grupo até a tela ler o grupo: avatar + nome do resumo. */
function groupChatOptions({
  route,
}: Pick<RootScreenProps<'GroupChat'>, 'route'>): NativeStackNavigationOptions {
  const { name, groupId } = route.params;
  return {
    title: name,
    headerTitle: () => (
      <ChatHeaderTitle
        name={name}
        uid={groupId}
        accessibilityLabel={groupHeaderAccessibilityLabel(name, undefined)}
      />
    ),
  };
}

/** Visualizador de imagem: tela cheia, sem cabeçalho, em fade (components.md). */
function imageViewerOptionsFor(
  isReducedMotion: boolean,
): NativeStackNavigationOptions {
  return {
    headerShown: false,
    presentation: 'fullScreenModal',
    animation: isReducedMotion ? 'none' : 'fade',
    orientation: 'portrait',
  };
}
